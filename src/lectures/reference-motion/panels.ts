/** The figures of sections 2 to 7. */
import { canvas, disc, path, segment } from '../../lib/canvas';
import { BLUE, GREEN, GREY, ORANGE, WHITE } from '../../lib/colors';
import { $, input } from '../../lib/dom';
import { arrow, label, named, press } from '../../lib/figure';
import { signed } from '../../lib/format';
import type { Point } from '../../lib/svg';
import { stepTime, walk } from '../walking/gait';
import { ANKLE, COM, HIP, LEG_X } from '../walking/legs';
import { SHOWN, SLOW } from '../walking/panels';
import { L1, L2, anglesFor, columns, footAt, kneeAt, limited, turnToward, type Angles } from './leg';

type Ctx = CanvasRenderingContext2D;
type View = (at: Point) => Point;
const { PI, abs, hypot, max, min } = Math;
export const degrees = (angle: number) => signed(((angle * 180) / PI).toFixed(0)) + '°';
const radians = (id: string) => (+input(id).value * PI) / 180;
const cm = (metres: number) => `${signed((100 * metres).toFixed(1))} cm`;
const plus = (a: Point, b: Point, k = 1): Point => [a[0] + k * b[0], a[1] + k * b[1]];
const apart = (a: Point, b: Point) => hypot(a[0] - b[0], a[1] - b[1]);

/** A view from the side that shows `up` metres above the hip and `down` metres below it, in the middle of the canvas. */
function side(id: string, up: number, down: number) {
  const { g, w, h } = canvas(id), k = min(h / (up + down), w / 0.34), P: View = ([x, z]) => [w / 2 + k * x, h / 2 + (k * (up - down)) / 2 - k * z];
  return { g, w, h, k, P };
}
function drawLeg(g: Ctx, P: View, q: Angles, color = GREY, joints = true, shank = color) {
  const hip = P([0, 0]), knee = P(kneeAt(q)), foot = P(footAt(q));
  g.lineCap = 'round'; g.strokeStyle = color; g.lineWidth = joints ? 14 : 6;
  segment(g, hip, knee); g.strokeStyle = shank; segment(g, knee, foot);
  g.lineCap = 'butt';
  if (!joints) return;
  g.fillStyle = GREEN; disc(g, hip, 11); disc(g, knee, 11);
  g.fillStyle = WHITE; disc(g, foot, 9);
}
function lean(g: Ctx, [x, y]: Point, angle: number, symbol: string) {
  g.strokeStyle = GREEN; g.lineWidth = 2.5; g.beginPath(); g.arc(x, y, 46, PI / 2, PI / 2 - angle, angle > 0); g.stroke();
  if (abs(angle) > 0.05) named(g, '', symbol, [x - Math.sign(angle) * (symbol.length > 3 ? 36 : 18), y + 42], GREEN);
}

/** Section 2: the same walk, seen from the room and seen from the body. */
export function frameFigure() {
  const TRACE = 2 * stepTime(SHOWN), LAPS = 5;
  let time = 0;
  const foot = (t: number, i: number): Point => { const f = walk(SHOWN, t).feet[i]; return [f.x, f.z]; };
  const body = (t: number): Point => [walk(SHOWN, t).body.x, HIP];
  const draw = (id: string, room: boolean) => {
    const { g, w, h } = canvas(id), k = min(h / 0.27, w / 0.5), at = body(time), middle = LAPS * SHOWN.step;
    const V = ([x, z]: Point): Point => [w / 2 + k * (x - (room ? middle : at[0])), h - 34 - k * z];
    g.strokeStyle = '#444'; g.lineWidth = 1; segment(g, [0, h - 34], [w, h - 34]);
    for (let x = -0.4; x < 0.9; x += 0.05) segment(g, V([x, 0]), plus(V([x, 0]), [-7, 9]));
    const trace = Array.from({ length: 101 }, (_, i) => time - TRACE + (i / 100) * TRACE);
    path(g, { color: BLUE }, trace.map(t => { const f = foot(t, 1), b = body(t); return V(room ? f : [f[0] - b[0] + at[0], f[1]]); }), 2.5);
    for (const i of [0, 1]) {
      const hip: Point = [at[0] + LEG_X - COM.x, HIP], f = foot(time, i), q = anglesFor([f[0] - hip[0], f[1] + ANKLE - hip[1]], true)!;
      const L: View = p => V(plus(hip, p));
      g.lineCap = 'round'; g.strokeStyle = i ? '#b5b5b5' : '#4d4d4d'; g.lineWidth = 9;
      segment(g, L([0, 0]), L(kneeAt(q))); segment(g, L(kneeAt(q)), L(footAt(q))); g.lineCap = 'butt';
      const [x, y] = V(f), ankle = L(footAt(q));
      g.fillStyle = g.strokeStyle = i ? BLUE : '#4d4d4d'; g.lineWidth = 6;
      g.beginPath(); g.moveTo(ankle[0], ankle[1]); g.lineTo(x + 0.028 * k, y - 4); g.lineTo(x - 0.028 * k, y - 4); g.closePath(); g.fill(); g.stroke();
    }
    const [x, y] = V(at);
    g.fillStyle = '#333'; g.beginPath(); g.roundRect(x - 0.05 * k, y - 0.075 * k, 0.1 * k, 0.085 * k, 8); g.fill();
    label(g, 'body', [x, y - 0.045 * k], WHITE);
    label(g, 'right foot', [V(foot(time, 1))[0], h - 14], BLUE);
    if (room) return;
    const from = V(at), to = plus(V(foot(time, 1)), [0, -6]);
    g.fillStyle = WHITE; disc(g, from, 6);
    arrow(g, from, to, WHITE);
    named(g, '', 'p^B', [(from[0] + to[0]) / 2 + 28, (from[1] + to[1]) / 2], WHITE);
  };
  return (passed: number) => {
    time = (time + passed * SLOW) % (2 * LAPS * stepTime(SHOWN));
    draw('roomFig', true); draw('bodyFig', false);
  };
}

/** Section 3: the reader turns the joints, and the foot follows. */
export function forwardFigure() {
  const angles = (): Angles => [radians('hip'), radians('knee')];
  const show = () => {
    const q = angles(), [x] = footAt(q);
    $('hipv').textContent = degrees(q[0]); $('kneev').textContent = degrees(q[1]);
    $('forwardNow').textContent = `The foot is ${cm(abs(x))} ${x < 0 ? 'behind' : 'ahead of'} the hip.`;
  };
  input('hip').oninput = input('knee').oninput = show;
  show();
  return () => {
    const { g, h, P } = side('forwardFig', 0.06, 0.19), q = angles(), knee = kneeAt(q), hipAt = P([0, 0]), kneeSpot = P(knee), footSpot = P(footAt(q)), rows = [h - 36, h - 14];
    g.strokeStyle = '#444'; g.lineWidth = 1; g.setLineDash([3, 5]);
    segment(g, hipAt, [hipAt[0], rows[0]]); segment(g, kneeSpot, [kneeSpot[0], rows[1]]); segment(g, footSpot, [footSpot[0], rows[1]]); g.setLineDash([]);
    drawLeg(g, P, q, BLUE, true, ORANGE);
    lean(g, hipAt, q[0], 'q_1'); lean(g, kneeSpot, q[0] + q[1], 'q_1 + q_2');
    const beside = (a: Point, b: Point, off: number): Point => { const [x, y] = P(plus(a, plus(b, a, -1), 0.5)), [dx, dy] = plus(P(b), P(a), -1), d = hypot(dx, dy); return [x + (off * dy) / d, y - (off * dx) / d]; };
    named(g, '', 'l_1', beside([0, 0], knee, q[0] < 0 ? -24 : 24), BLUE); named(g, '', 'l_2', beside(knee, footAt(q), q[0] + q[1] < 0 ? -24 : 24), ORANGE);
    arrow(g, [hipAt[0], rows[0]], [kneeSpot[0], rows[0]], BLUE);
    arrow(g, [kneeSpot[0], rows[1]], [footSpot[0], rows[1]], ORANGE);
  };
}

/** Section 4: the reader moves the foot, and the angles follow. */
export function inverseFigure() {
  let behind = true;
  const target = (): Point => [+input('ahead').value / 100, -input('below').value / 100];
  const show = () => {
    press(behind ? 'behind' : 'front', behind ? 'front' : 'behind');
    const q = anglesFor(target(), behind), hip = q && (q[0] * 180) / PI;
    $('aheadv').textContent = `${signed(input('ahead').value)} cm`; $('belowv').textContent = `${input('below').value} cm`;
    $('inverseNow').textContent = !q ? 'Not possible: the leg is too short.'
      : `Hip ${degrees(q[0])}, knee ${degrees(q[1])}.` + (hip! > 30 ? ' The hip of the robot stops at 30°.' : hip! < -70 ? ' The hip of the robot stops at −70°.' : abs(q[1]) > PI / 2 ? ' The knee of the robot stops at 90°.' : ' The robot can do this.');
  };
  input('ahead').oninput = input('below').oninput = show;
  $('behind').onclick = () => { behind = true; show(); };
  $('front').onclick = () => { behind = false; show(); };
  show();
  return () => {
    const { g, P } = side('inverseFig', 0.04, 0.2), to = target(), q = anglesFor(to, behind), other = anglesFor(to, !behind);
    drawReach(g, P);
    if (q && other) {
      drawLeg(g, P, other, '#3a3a3a', false);
      drawLeg(g, P, q);
      label(g, 'knee', plus(P(kneeAt(q)), [behind ? -24 : 24, 0]), WHITE, behind ? 'right' : 'left');
    } else {
      const along = Math.atan2(to[0], -to[1]);
      drawLeg(g, P, [along, 0], '#6b3a22');
    }
    label(g, 'hip', plus(P([0, 0]), [24, 0]), WHITE, 'left');
    g.strokeStyle = BLUE; g.lineWidth = 3; g.beginPath(); g.arc(...P(to), 15, 0, 7); g.stroke();
    label(g, 'the foot must be here', plus(P(to), [26, 0]), BLUE, 'left');
  };
}

function drawReach(g: Ctx, P: View, at: Point = [0, -L1 - L2]) {
  g.strokeStyle = '#444'; g.lineWidth = 1; g.setLineDash([4, 6]); g.beginPath(); g.arc(...P([0, 0]), P([L1 + L2, 0])[0] - P([0, 0])[0], 0.25, PI - 0.25); g.stroke(); g.setLineDash([]);
  label(g, 'as far as the leg reaches', plus(P(at), [0, 18]), '#777');
}
const along = (a: Angles, b: Angles, u: number): Angles => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
function drawColumns(g: Ctx, P: View, q: Angles, apart = 0) {
  const foot = footAt(q);
  columns(q).forEach((c, i) => {
    const [x, y] = P(plus(foot, c, 0.35));
    arrow(g, P(foot), [x, y], GREEN);
    label(g, i ? 'knee' : 'hip', [x + 10, y + i * apart], GREEN, 'left');
  });
}

/** Section 5: the search for the angles, one small step at a time. */
export function stepsFigure() {
  const TARGET: Point = [-0.045, -0.108], MOST = 0.25, CLOSE = 0.0005;
  let behind = true, history: Angles[] = [], moved = 1;
  const restart = () => {
    press(behind ? 'startBehind' : 'startFront', behind ? 'startFront' : 'startBehind');
    history = [behind ? [-0.5, 1.2] : [0.7, -1.2]];
    moved = 1;
    show();
  };
  const show = () => {
    const q = history.at(-1)!, left = apart(footAt(q), TARGET), n = history.length - 1, done = left < CLOSE;
    $('stepsNow').textContent = done ? `Arrived: hip ${degrees(q[0])}, knee ${degrees(q[1])}.` : `${n ? `Step ${n}` : 'Start'}: the foot is ${left < 0.001 ? `${(1000 * left).toFixed(1)} mm` : cm(left)} away.`;
    $<HTMLButtonElement>('take').textContent = done ? 'Start again' : 'Take a step';
  };
  $('take').onclick = () => {
    const q = history.at(-1)!;
    if (apart(footAt(q), TARGET) < CLOSE) { restart(); return; }
    const d = limited(turnToward(q, TARGET, 0.001), MOST);
    history.push([q[0] + d[0], q[1] + d[1]]);
    moved = 0;
    show();
  };
  $('startBehind').onclick = () => { behind = true; restart(); };
  $('startFront').onclick = () => { behind = false; restart(); };
  restart();
  return (passed: number) => {
    moved = min(1, moved + passed * 2.5);
    const { g, P } = side('stepsFig', 0.03, 0.17), now = history.at(-1)!, q = along(history.at(-2) ?? now, now, moved), foot = footAt(q);
    history.slice(0, -1).forEach(old => drawLeg(g, P, old, '#262626', false));
    drawLeg(g, P, q);
    label(g, 'hip', plus(P([0, 0]), [24, 0]), WHITE, 'left');
    g.strokeStyle = BLUE; g.lineWidth = 3; g.beginPath(); g.arc(...P(TARGET), 15, 0, 7); g.stroke();
    label(g, 'target', plus(P(TARGET), [-26, 0]), BLUE, 'right');
    if (moved < 1 || apart(foot, TARGET) < 0.004) return;
    drawColumns(g, P, q);
    arrow(g, P(foot), P(TARGET), ORANGE);
    named(g, 'error', 'e', plus(P(plus(foot, plus(TARGET, foot, -1), 0.5)), [0, 22]), ORANGE);
  };
}

/** Section 6: the search for a place that the leg cannot reach. It shows every try of a step, and gives up in the end. */
export function stuckFigure() {
  const TARGET: Point = [0.09, -0.15], STEPS = 3, START: Angles = [0, 0.4], MOST = 2, SWING = 0.6, TRY = 1.9, DULL = '#7a3a1e', NAMES = ['full step', '1/2 step', '1/4 step', '1/8 step'];
  let q = START, tries: Angles[] = [], steps = 0, clock = 0;
  const off = (at: Angles) => apart(footAt(at), TARGET), settled = () => clock >= tries.length * TRY + SWING;
  const step = () => {
    if (tries.length) q = tries.at(-1)!;
    clock = 0;
    if (steps === STEPS) { q = START; tries = []; steps = 0; return; }
    const d = limited(turnToward(q, TARGET, 0.001), MOST);
    const all = NAMES.map((_, n): Angles => [q[0] + d[0] / 2 ** n, q[1] + d[1] / 2 ** n]);
    tries = all.slice(0, all.findIndex(at => off(at) < off(q)) + 1);
    steps += 1;
  };
  $('try').onclick = step;
  const say = (i: number) => {
    const last = i === tries.length - 1, text = !tries.length ? `Start: the foot is ${cm(off(q))} away.`
      : settled() ? (steps === STEPS ? `No answer after ${STEPS} steps. The foot is still ${cm(off(tries[i]))} away.` : `Step ${steps} is done: the foot is ${cm(off(tries[i]))} away.`)
      : clock - i * TRY < SWING ? `Try the ${NAMES[i]}.` : last ? 'Closer. Take this step.' : 'Further away. Halve the step.';
    if ($('stuckNow').textContent !== text) $('stuckNow').textContent = text;
    $('try').textContent = steps === STEPS && settled() ? 'Start again' : 'Take a step';
  };
  return (passed: number) => {
    clock += passed;
    const { g, P } = side('stuckFig', 0.03, 0.2), i = min(Math.floor(clock / TRY), tries.length - 1), taking = clock - tries.length * TRY;
    const judged = (n: number) => n < i || (n === i && clock - n * TRY >= SWING), color = (n: number) => !judged(n) ? WHITE : n === tries.length - 1 ? GREEN : ORANGE;
    say(i);
    drawReach(g, P, [-0.05, -0.16]);
    const shown = tries.slice(0, i + 1), swing = min(1, (clock - i * TRY) / SWING);
    shown.forEach((at, n) => drawLeg(g, P, n < i ? at : along(q, at, swing), n < i ? DULL : color(n), false));
    drawLeg(g, P, tries.length ? along(q, tries[i], min(1, max(0, taking / SWING))) : q);
    label(g, 'hip', plus(P([0, 0]), [24, 0]), WHITE, 'left');
    g.strokeStyle = BLUE; g.lineWidth = 3; g.beginPath(); g.arc(...P(TARGET), 15, 0, 7); g.stroke();
    label(g, 'target', plus(P(TARGET), [26, 0]), BLUE, 'left');

    const { g: t, w } = canvas('triesFig'), left = 90, k = (w - left - 80) / 0.07, now = left + k * off(q);
    t.strokeStyle = GREY; t.lineWidth = 1.5; segment(t, [now, 22], [now, 134]);
    label(t, 'before this step', [now, 10], GREY);
    shown.forEach((at, n) => {
      const y = 40 + n * 27, end = left + k * off(at);
      label(t, NAMES[n], [16, y], color(n), 'left');
      if (!judged(n)) return;
      t.fillStyle = color(n); t.fillRect(left, y - 7, end - left, 14);
      label(t, cm(off(at)), [(now - end > 70 ? end : max(end, now)) + 10, y], color(n), 'left');
    });
  };
}

/** Section 7: one whole step of a leg that is almost straight. */
export function dampingFigure() {
  const UP = 0.01;
  const values = () => {
    const bend = radians('bend'), q: Angles = [-bend / 2, bend], foot = footAt(q), target: Point = [foot[0], foot[1] + UP], d = turnToward(q, target, +input('damp').value / 1000);
    return { q, target, d, after: [q[0] + d[0], q[1] + d[1]] as Angles };
  };
  const show = () => {
    const { target, d, after } = values(), off = apart(footAt(after), target);
    $('bendv').textContent = `${input('bend').value}°`; $('dampv').textContent = (+input('damp').value / 1000).toFixed(3);
    $('dampNow').textContent = `This step turns the knee by ${degrees(d[1])}. The foot then is ${cm(off)} from the target.`;
  };
  input('bend').oninput = input('damp').oninput = show;
  show();
  return () => {
    const { g, P } = side('dampFig', 0.13, 0.19), { q, target, after } = values();
    drawLeg(g, P, q);
    drawLeg(g, P, after, ORANGE, false);
    label(g, 'after this step', plus(P(kneeAt(after)), [-16, -14]), ORANGE, 'right');
    g.strokeStyle = BLUE; g.lineWidth = 3; g.beginPath(); g.arc(...P(target), 9, 0, 7); g.stroke();
    label(g, 'target, 1 cm up', plus(P(target), [-24, -4]), BLUE, 'right');
    label(g, 'hip', plus(P([0, 0]), [24, 0]), WHITE, 'left');
    drawColumns(g, P, q, 18);
  };
}
