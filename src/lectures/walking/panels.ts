/** The figures of sections 2 to 6. */
import { axes, canvas, disc, font, path, segment, type Box } from '../../lib/canvas';
import { BLUE, GREEN, GREY, ORANGE, WHITE } from '../../lib/colors';
import { $, input } from '../../lib/dom';
import { signed } from '../../lib/format';
import type { Point } from '../../lib/svg';
import { DEFAULT, FOOT, HEIGHT, OMEGA, SPACING, pendulum, stepTime, swing, walk, type Gait } from './gait';

type Ctx = CanvasRenderingContext2D;
/** All walks play at this part of the real speed. */
export const SLOW = 0.25;
/** The gait of the course with longer steps, so that the footprints do not cover each other. */
export const SHOWN: Gait = { ...DEFAULT, step: 0.04 };
const { abs, max, min, PI } = Math, DARK = '#2b2b2b';

const label = (g: Ctx, text: string, [x, y]: Point, color: string, align: CanvasTextAlign = 'center') => {
  g.font = font(14, '700'); g.textAlign = align; g.textBaseline = 'middle';
  g.lineWidth = 4; g.strokeStyle = '#111'; g.strokeText(text, x, y);
  g.fillStyle = color; g.fillText(text, x, y);
};
/** Words followed by a symbol of the equations; `dots` marks the second derivative. */
function named(g: Ctx, words: string, symbol: string, [x, y]: Point, color: string, dots = false) {
  const text = words && `${words} `, math = 'italic 700 20px KaTeX_Math, serif';
  g.font = font(14, '700'); const before = g.measureText(text).width;
  g.font = math; const width = g.measureText(symbol).width, left = x - (before + width) / 2;
  if (words) label(g, words, [left, y], color, 'left');
  g.font = math; g.textAlign = 'left'; g.textBaseline = 'middle';
  g.lineWidth = 4; g.strokeStyle = '#111'; g.strokeText(symbol, left + before, y - 1);
  g.fillStyle = color; g.fillText(symbol, left + before, y - 1);
  if (dots) [0.4, 0.95].forEach(part => disc(g, [left + before + width * part, y - 9], 1.6));
}
/** A thin line with end marks that measures a length. */
function measure(g: Ctx, a: Point, b: Point) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Point = [(-5 * (b[1] - a[1])) / d, (5 * (b[0] - a[0])) / d];
  g.strokeStyle = GREY; g.lineWidth = 1.5; segment(g, a, b);
  [a, b].forEach(e => segment(g, [e[0] - n[0], e[1] - n[1]], [e[0] + n[0], e[1] + n[1]]));
}
function arrow(g: Ctx, from: Point, to: Point, color: string) {
  const dx = to[0] - from[0], dy = to[1] - from[1], d = Math.hypot(dx, dy);
  if (d < 4) return;
  const u = [dx / d, dy / d], head = min(13, d), b: Point = [to[0] - u[0] * head, to[1] - u[1] * head], w = head * 0.45;
  g.strokeStyle = g.fillStyle = color; g.lineWidth = 4; segment(g, from, b);
  g.beginPath(); g.moveTo(...to); g.lineTo(b[0] - u[1] * w, b[1] + u[0] * w); g.lineTo(b[0] + u[1] * w, b[1] - u[0] * w); g.fill();
}
const press = (on: string, off: string) => { $(on).setAttribute('aria-pressed', 'true'); $(off).setAttribute('aria-pressed', 'false'); };

/** The walk from above, moving to the right: old footprints, both feet and the body. With `plan` also the paths of the body and of the push. */
export function drawTop(id: string, gait: Gait, time: number, plan: boolean) {
  const { g, w, h } = canvas(id), now = walk(gait, time), T = stepTime(gait), k = min(h / (SPACING + 0.085), w / 0.34), X = (x: number) => w * 0.5 + k * (x - now.body.x), Y = (y: number) => h / 2 - k * y;
  const foot = (x: number, y: number) => { g.beginPath(); g.roundRect(X(x - FOOT.length / 2), Y(y + FOOT.width / 2), k * FOOT.length, k * FOOT.width, 6); };
  const reach = w / 2 / k + FOOT.length, steps = plan ? 4 : min(40, Math.ceil(reach / gait.step));
  g.strokeStyle = '#3a3a3a'; g.lineWidth = 1;
  for (let i = now.k - steps; i <= now.k + steps; i++) {
    const at = walk(gait, (i + 0.5 * (gait.single / T)) * T).push;
    foot(at.x, at.y); g.stroke();
  }
  if (plan) {
    const times = Array.from({ length: 161 }, (_, i) => time + ((i - 80) / 80) * steps * T), moments = times.map(t => walk(gait, t));
    path(g, { color: BLUE }, moments.map((m): Point => [X(m.push.x), Y(m.push.y)]), 1.5);
    path(g, { color: WHITE }, moments.map((m): Point => [X(m.body.x), Y(m.body.y)]), 2.5);
  }
  now.feet.forEach(({ x, y, down }, i) => {
    foot(x, y);
    g.fillStyle = down ? GREEN : DARK; g.fill();
    g.strokeStyle = down ? GREEN : GREY; g.lineWidth = 2; g.stroke();
    if (!plan) label(g, i ? 'right' : 'left', [X(x), Y(y)], down ? '#fff' : GREY);
  });
  g.fillStyle = WHITE; disc(g, [X(now.body.x), Y(now.body.y)], 8);
  if (!plan) label(g, 'body', [X(now.body.x) + 14, Y(now.body.y) - 14], WHITE, 'left');
  arrow(g, [w - 64, h / 2], [w - 8, h / 2], GREY);
  if (plan) { g.fillStyle = BLUE; disc(g, [X(now.push.x), Y(now.push.y)], 6); }
}

/** Section 2: which foot is on the ground, from above and against time. */
export function timingFigure() {
  const WINDOW = 1.2;
  let gait = SHOWN, time = 0;
  const show = () => {
    const part = time / stepTime(gait);
    gait = { ...DEFAULT, step: +input('step').value / 100, single: +input('single').value / 100, double: +input('double').value / 100 };
    time = (part % 2) * stepTime(gait);
    $('stepv').textContent = `${input('step').value} cm`;
    $('singlev').textContent = `${gait.single.toFixed(2)} s`;
    $('doublev').textContent = `${gait.double.toFixed(2)} s`;
    $('timingNow').textContent = `${(1 / stepTime(gait)).toFixed(1)} steps a second, ${((100 * gait.step) / stepTime(gait)).toFixed(0)} cm/s`;
  };
  for (const id of ['step', 'single', 'double']) input(id).oninput = show;
  show();
  return (passed: number) => {
    time += passed * SLOW;
    drawTop('timingTop', gait, time, false);
    const { g, w, h } = canvas('timingFig'), box: Box = { l: 52, r: w - 10, t: 24, b: h - 40 }, T = stepTime(gait), row = (box.b - box.t) / 2;
    const X = (t: number) => box.l + (box.r - box.l) * (0.5 + (t - time) / WINDOW);
    g.save(); g.beginPath(); g.rect(box.l, 0, box.r - box.l, h); g.clip();
    const first = Math.floor((time - WINDOW / 2) / T) - 1;
    for (let k = first; k * T < time + WINDOW / 2; k++) {
      const side = abs(k % 2), y = box.t + side * row;
      // a foot is down while it carries alone, and in both phases with two feet around that
      const from = X(k * T - gait.double), to = X(k * T + T);
      g.fillStyle = GREEN; g.beginPath(); g.roundRect(from, y + 6, to - from, row - 12, 5); g.fill();
      if (gait.double > 0.012) { g.fillStyle = 'rgba(255,255,255,.13)'; g.fillRect(X(k * T + gait.single), box.t, X(k * T + T) - X(k * T + gait.single), box.b - box.t); }
    }
    g.restore();
    g.strokeStyle = WHITE; g.lineWidth = 2; segment(g, [X(time), box.t - 4], [X(time), box.b + 4]);
    label(g, 'now', [X(time), 10], WHITE);
    label(g, 'left', [box.l - 10, box.t + row / 2], GREY, 'right'); label(g, 'right', [box.l - 10, box.t + row * 1.5], GREY, 'right');
    g.font = font(12); g.fillStyle = GREY; g.textAlign = 'center'; g.textBaseline = 'middle';
    [-0.4, -0.2, 0.2, 0.4].forEach(t => g.fillText(`${signed(t)} s`, X(time + t), box.b + 14));
    g.fillText('time', X(time), box.b + 30);
  };
}

/** A view from the side that is `metres` wide, with the ground near the bottom. */
function side(id: string, metres: number, centre = 0) {
  const { g, w, h } = canvas(id), k = min(w / metres, (h - 70) / (HEIGHT + 0.03)), ground = h - 34, X = (x: number) => w / 2 + k * (x - centre), Y = (z: number) => ground - k * z;
  g.strokeStyle = '#444'; g.lineWidth = 1; segment(g, [0, ground], [w, ground]);
  const foot = (x: number, color: string, z = 0) => {
    g.fillStyle = color; g.beginPath(); g.roundRect(X(x - FOOT.length / 2), Y(z) - 12, k * FOOT.length, 12, 4); g.fill();
  };
  const height = () => {
    g.strokeStyle = '#333'; g.lineWidth = 1; g.setLineDash([3, 5]); segment(g, [24, Y(HEIGHT)], [w, Y(HEIGHT)]); g.setLineDash([]);
    measure(g, [24, Y(HEIGHT)], [24, ground]);
    named(g, 'height', 'h', [62, (Y(HEIGHT) + ground) / 2], GREY);
  };
  return { g, w, h, k, ground, X, Y, foot, height };
}

/** Section 3: a body at a constant height, pushed from one fixed place on the ground. */
export function fallFigure() {
  const GONE = 0.12;
  let running = false, time = 0;
  const start = () => +input('ahead').value / 100;
  const show = () => {
    running = false; time = 0;
    const cm = +input('ahead').value, acceleration = OMEGA ** 2 * start();
    $('aheadv').textContent = `${signed(cm)} cm`;
    $('fallNow').textContent = cm ? `It accelerates ${cm > 0 ? 'forward' : 'backward'}, at ${abs(acceleration).toFixed(1)} m/s².` : 'Exactly above the foot: no acceleration.';
  };
  input('ahead').oninput = show;
  $('letGo').onclick = () => { running = true; time = 0; };
  show();
  return (passed: number) => {
    if (running) time += passed * SLOW;
    let [x] = pendulum(start(), 0, 0, time);
    if (abs(x) > GONE) {
      const left = time - Math.acosh(GONE / abs(start())) / OMEGA;
      x = Math.sign(x) * GONE;
      if (left > 0.2) { running = false; time = 0; }
    }
    const { g, X, Y, foot, ground, height } = side('fallFig', 0.36), at: Point = [X(x), Y(HEIGHT)], drive = OMEGA ** 2 * x * 22;
    height();
    g.setLineDash([3, 5]); g.strokeStyle = '#444'; g.lineWidth = 1; segment(g, [X(0), ground], [X(0), 10]); g.setLineDash([]);
    foot(0, GREEN);
    g.strokeStyle = GREY; g.lineWidth = 4; segment(g, [X(0), ground - 12], at);
    if (abs(drive) > 6) {
      const from = at[0] + Math.sign(x) * 16, to = from + max(-120, min(120, drive));
      arrow(g, [from, at[1]], [to, at[1]], ORANGE);
      named(g, 'acceleration', 'c', [(from + to) / 2, at[1] - 24], ORANGE, true);
    }
    g.fillStyle = WHITE; disc(g, at, 13);
    named(g, 'body', 'c', [at[0], at[1] + 28], WHITE);
    if (abs(x) > 0.004) {
      measure(g, [X(0), at[1] - 54], [at[0], at[1] - 54]);
      named(g, '', 'c − p', [(X(0) + at[0]) / 2, at[1] - 72], GREY);
    }
    g.fillStyle = BLUE; disc(g, [X(0), ground], 7);
    named(g, 'ground pushes here', 'p', [X(0), ground + 20], BLUE);
  };
}

/** Section 4: the reader moves the push below the foot, and the body accelerates. */
export function pushFigure() {
  const values = () => {
    const x = +input('where').value / 100, p = +input('pushAt').value / 100;
    return { x, p, acceleration: OMEGA ** 2 * (x - p) };
  };
  const show = () => {
    const { acceleration } = values(), size = abs(acceleration).toFixed(1);
    $('wherev').textContent = `${signed(input('where').value)} cm`;
    $('pushAtv').textContent = `${signed(input('pushAt').value)} cm`;
    $('pushNow').textContent = abs(acceleration) < 0.01 ? 'The push is right below the body: no acceleration.' : acceleration > 0 ? `The push is behind the body: it accelerates forward, at ${size} m/s².` : `The push is ahead of the body: it accelerates backward, at ${size} m/s².`;
  };
  input('where').oninput = input('pushAt').oninput = show;
  show();
  return () => {
    const { x, p, acceleration } = values(), { g, X, Y, foot, ground, k, height } = side('pushFig', 0.36), at: Point = [X(x), Y(HEIGHT)];
    height();
    foot(0, GREEN);
    label(g, 'heel', [X(-FOOT.length / 2) - 10, ground - 12], GREY, 'right'); label(g, 'toe', [X(FOOT.length / 2) + 10, ground - 12], GREY, 'left');
    g.strokeStyle = '#555'; g.lineWidth = 1.5; g.setLineDash([4, 5]); segment(g, [X(p), ground], at); g.setLineDash([]);
    arrow(g, [X(p), ground], [X(p) + (at[0] - X(p)) * 0.55, ground - k * HEIGHT * 0.55], BLUE);
    if (abs(acceleration) > 0.01) {
      const from = at[0] + Math.sign(acceleration) * 16, to = from + max(-150, min(150, acceleration * 40));
      arrow(g, [from, at[1]], [to, at[1]], ORANGE);
      named(g, 'acceleration', 'c', [(from + to) / 2, at[1] - 24], ORANGE, true);
    }
    g.fillStyle = WHITE; disc(g, at, 13);
    named(g, 'body', 'c', [at[0], at[1] + 28], WHITE);
    g.fillStyle = BLUE; disc(g, [X(p), ground], 7);
    named(g, 'push (ZMP)', 'p', [X(p), ground + 20], BLUE);
  };
}

/** Section 5: the body over the next steps, when it starts with the planned speed or with a slightly different one. */
export function aheadFigure() {
  const gait = SHOWN, T = stepTime(gait), STEPS = 6, END = STEPS * T, LOST = 0.1, first = walk(gait, 0).body;
  const extra = () => (first.vx * +input('speed').value) / 100;
  /** A wrong speed adds a part that only grows. */
  const at = (t: number) => walk(gait, t).body.x + (extra() * Math.sinh(OMEGA * t)) / OMEGA;
  const times = Array.from({ length: 301 }, (_, i) => (i * END) / 300);
  let time = 0, lost = END;
  const show = () => {
    const v = +input('speed').value;
    time = 0;
    lost = times.find(t => abs(at(t) - walk(gait, t).push.x) > LOST) ?? END;
    $('speedv').textContent = v ? `${signed(v > 0 ? `+${v}` : v)} %` : 'as planned';
    $('aheadNow').textContent = !v ? 'The body stays with the feet.' : lost < END ? `Too ${v > 0 ? 'fast' : 'slow'}: after ${lost.toFixed(1)} s the body falls ${v > 0 ? 'forward' : 'backward'}.` : 'It drifts away slowly.';
  };
  input('speed').oninput = show;
  show();
  return (passed: number) => {
    time += passed * SLOW;
    if (time > lost + 0.25) time = 0;
    const t = min(time, lost), now = walk(gait, min(t, END - 1e-6)), x = at(t);
    const { g, X, Y, foot, ground } = side('aheadSide', 0.42, STEPS * gait.step * 0.5);
    now.feet.forEach(f => foot(f.x, f.down ? GREEN : '#555', f.z));
    g.strokeStyle = GREY; g.lineWidth = 4; segment(g, [X(now.push.x), ground - 12], [X(x), Y(HEIGHT)]);
    g.fillStyle = WHITE; disc(g, [X(x), Y(HEIGHT)], 12);
    label(g, 'body', [X(x), Y(HEIGHT) - 24], WHITE);

    const { g: c, w, h } = canvas('aheadFig'), box: Box = { l: 62, r: w - 12, t: 10, b: h - 44 }, TX = (s: number) => box.l + ((box.r - box.l) * s) / END, V = (v: number) => box.b - ((box.b - box.t) * (v + 0.1)) / 0.42;
    axes(c, box, [0, 0.2, 0.4, 0.6, 0.8, 1, 1.2].map(s => [TX(s), `${s} s`]), [0, 0.1, 0.2, 0.3].map(v => [V(v), `${v * 100} cm`]));
    c.textAlign = 'center'; c.fillText('time', (box.l + box.r) / 2, h - 16);
    c.save(); c.translate(8, (box.t + box.b) / 2); c.rotate(-PI / 2); c.textBaseline = 'middle'; c.fillText('forward', 0, 0); c.restore();
    c.save(); c.beginPath(); c.rect(box.l, box.t, box.r - box.l, box.b - box.t); c.clip();
    for (let i = 0; i < STEPS; i++) {
      const from = TX(i * T), y = V(i * gait.step + FOOT.length / 2), wide = TX(i * T + T) - from;
      c.fillStyle = 'rgba(118,185,0,.28)'; c.fillRect(from, y, wide, V(0) - V(FOOT.length));
    }
    path(c, { color: GREY, implicit: true }, times.map((s): Point => [TX(s), V(walk(gait, min(s, END - 1e-6)).body.x)]), 1.5);
    path(c, { color: WHITE }, times.filter(s => s <= lost).map((s): Point => [TX(s), V(at(min(s, END - 1e-6)))]), 2.5);
    c.fillStyle = WHITE; disc(c, [TX(t), V(x)], 6);
    c.restore();
  };
}

/** Section 6: the path of the free foot, and its speed. */
export function swingFigure() {
  const TRAVEL = 0.08, TIME = DEFAULT.single, GHOSTS = 10;
  let smooth = true, time = 0;
  const at = (u: number) => {
    const lift = +input('lift').value / 100;
    if (!smooth) return { along: u, up: 4 * lift * u * (1 - u) };
    return swing(u, lift);
  };
  const speed = (u: number) => ((smooth ? 6 * u * (1 - u) : 1) * TRAVEL) / TIME;
  const show = () => {
    $('liftv').textContent = `${input('lift').value} cm`;
    if (smooth) press('smooth', 'constant'); else press('constant', 'smooth');
    $('swingNow').textContent = smooth ? 'It lands with no speed.' : 'It lands at full speed: the foot hits the ground.';
  };
  input('lift').oninput = show;
  $('smooth').onclick = () => { smooth = true; time = 0; show(); };
  $('constant').onclick = () => { smooth = false; time = 0; show(); };
  show();
  return (passed: number) => {
    time += passed * SLOW * 0.5;
    if (time > TIME + 0.08) time = 0;
    const u = min(1, time / TIME);
    const { g, w, h } = canvas('swingPath'), k = min(w / 0.17, (h - 60) / 0.075), ground = h - 30, X = (x: number) => w / 2 + k * (x - TRAVEL / 2), Y = (z: number) => ground - k * z;
    const foot = (part: number, fill: boolean) => {
      const { along, up } = at(part);
      g.beginPath(); g.roundRect(X(along * TRAVEL - FOOT.length / 2), Y(up) - 16, k * FOOT.length, 16, 5);
      if (fill) { g.fillStyle = part > 0 && part < 1 ? WHITE : GREEN; g.fill(); } else { g.strokeStyle = '#555'; g.lineWidth = 1.5; g.stroke(); }
    };
    g.strokeStyle = '#444'; g.lineWidth = 1; segment(g, [0, ground], [w, ground]);
    for (let i = 0; i <= GHOSTS; i++) foot(i / GHOSTS, false);
    path(g, { color: BLUE }, Array.from({ length: 81 }, (_, i): Point => { const { along, up } = at(i / 80); return [X(along * TRAVEL), Y(up) - 8]; }));
    foot(u, true);
    label(g, 'lifts off', [X(0), ground + 16], GREY); label(g, 'lands', [X(TRAVEL), ground + 16], GREY);

    const { g: c, w: W, h: H } = canvas('swingSpeed'), box: Box = { l: 66, r: W - 12, t: 10, b: H - 42 }, TX = (part: number) => box.l + (box.r - box.l) * part, V = (v: number) => box.b - ((box.b - box.t) * v) / 0.8;
    axes(c, box, [0, 0.05, 0.1, 0.15].map(s => [TX(s / TIME), `${s} s`]), [0, 0.4, 0.8].map(v => [V(v), v ? `${v} m/s` : '0']));
    c.textAlign = 'center'; c.fillText('time in the air', (box.l + box.r) / 2, H - 16);
    path(c, { color: BLUE }, [...(smooth ? [] : [[TX(0), V(0)] as Point]), ...Array.from({ length: 61 }, (_, i): Point => [TX(i / 60), V(speed(i / 60))]), ...(smooth ? [] : [[TX(1), V(0)] as Point])], 2.5);
    c.fillStyle = WHITE; disc(c, [TX(u), V(speed(u))], 6);
  };
}
