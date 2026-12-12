/** The figures of sections 2 to 6. */
import { axes, canvas, disc, font, path, segment, type Box } from '../../lib/canvas';
import { BLUE, GREEN, GREY, ORANGE, WHITE } from '../../lib/colors';
import { $, input } from '../../lib/dom';
import { signed } from '../../lib/format';
import { arrow, pen, spread, type Point } from '../../lib/svg';
import { poseOf, solveStanding } from '../optimization/standing';
import { feedback, gains, poles } from './lqr';
import { DT, LENGTH, MAX_TORQUE, RADIUS, continuous, f, step } from './pendulum';

const { sin, cos, abs, min, max, PI } = Math, DEGREE = PI / 180;
const fixed = (v: number, digits: number) => signed((abs(v) < 0.5 * 10 ** -digits ? 0 : v).toFixed(digits));

/** Tilt weights of the course, one per slider position. */
export const WEIGHTS = [0.1, 1, 10, 100, 1000];
const cache = new Map<number, number[][]>();
const gainsFor = (weight: number) => cache.get(weight) ?? cache.set(weight, gains([1, weight, 1, 1], 1)).get(weight)!;
export const gainFor = (weight: number) => gainsFor(weight).at(-1)!;

/** Section 2: the robot from the side and the cart-pole in it, with what gravity and the motors do at this moment. */
export function modelFigure() {
  const O: Point = [270, 330], SCALE = 820, { frames, contacts } = poseOf(solveStanding(0.3).path.at(-1)!.z), axle = [contacts[0][0], RADIUS];
  // trunk, thigh and calf as boxes in their own frame: centre and size along x and z
  const parts = ([[0, -0.036, 0.058, 0.217, 0.14, '#4a4f55'], [1, 0, -0.09, 0.06, 0.2, '#8b929a'], [2, 0, -0.09, 0.042, 0.19, '#6d747c']] as const).map(([body, x, z, w, h, fill]) => {
    const { R, p } = frames[body], corner = (a: number, b: number) => [O[0] + SCALE * (p[0] + R[0] * a + R[6] * b - axle[0]), O[1] - SCALE * (p[2] + R[2] * a + R[8] * b - axle[1])];
    return { fill, points: [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => corner(x + (i * w) / 2, z + (j * h) / 2).join()).join(' ') };
  });
  let robot = true;
  const show = () => {
    const degrees = +input('tilt').value, tilt = degrees * DEGREE, u = +input('torque').value, [, , forward, turning] = f([0, tilt, 0, 0], u);
    const p = pen(), top: Point = [O[0] + SCALE * LENGTH * sin(tilt), O[1] - SCALE * LENGTH * cos(tilt)], ground = O[1] + SCALE * RADIUS;
    p.line([20, ground], [520, ground], { stroke: '#444' });
    p.line([O[0], O[1] - 20], [O[0], O[1] - SCALE * LENGTH - 60], { stroke: '#444', 'stroke-dasharray': '3 5' });
    parts.forEach(({ fill, points }) => p.add('polygon', { points, fill, opacity: robot ? 1 : 0.16, 'stroke-linejoin': 'round', stroke: fill, 'stroke-width': 8, transform: `rotate(${degrees} ${O})` }));
    p.dot(O, SCALE * RADIUS, { fill: '#24272b', stroke: '#555', 'stroke-width': 2, opacity: robot ? 1 : 0.3 });
    if (!robot) {
      p.add('rect', { x: O[0] - 62, y: O[1] - 20, width: 124, height: 40, rx: 7 });
      p.line(O, top, { stroke: WHITE, 'stroke-width': 5 });
      p.small(O[0], ground + 22, 'cart');
      p.small(O[0] + (degrees < 0 ? -14 : 14) + (top[0] - O[0]) / 2, (O[1] + top[1]) / 2 + 22, 'pole', degrees < 0 ? 'end' : 'start');
    }
    p.dot(O, 5, { fill: WHITE });
    p.dot(top, 11, { fill: WHITE, stroke: '#000', 'stroke-width': 2 });
    // acceleration of the pole's tip around the axle, and of the cart
    const along = (d: number): Point => [top[0] + d * cos(tilt), top[1] + d * sin(tilt)], size = max(-150, min(150, turning * 3.2)), drive = max(-190, min(190, forward * 11));
    const name = (text: string, [x, y]: Point, color: string) => p.add('text', { x: max(60, min(480, x)), y, style: `fill:${color};stroke:#111;stroke-width:4px;paint-order:stroke` }, text);
    if (abs(size) > 4) {
      const falls = size * tilt > 0 || !degrees, color = falls ? ORANGE : GREEN, tip = along(size + (size > 0 ? 15 : -15));
      arrow(p, along(size > 0 ? 15 : -15), tip, color, 4);
      name(falls ? 'body falls' : 'body returns', [tip[0] + (size > 0 ? 20 : -20), min(tip[1], top[1]) - 18], color);
    }
    if (abs(drive) > 4) {
      const from = O[0] + (drive > 0 ? 70 : -70);
      arrow(p, [from, O[1]], [from + drive, O[1]], BLUE, 4);
      name('wheels', [from + (drive > 0 ? max(drive, 60) : min(drive, -60)) / 2, O[1] + 28], BLUE);
    }
    $('modelFig').innerHTML = p.markup();
    $('tiltv').textContent = `${signed(degrees)}°`;
    $('torquev').textContent = `${fixed(u, 1)} Nm`;
    $('modelNow').textContent = abs(turning) < 0.8 ? (degrees ? 'The torque just holds the tilt.' : 'Balanced, for now.')
      : !degrees ? 'The wheels roll one way, the body tips the other way.'
      : turning * tilt > 0 ? (u * tilt > 0 ? 'Still falling. More torque.' : u ? 'Wrong way: it falls even faster.' : 'Gravity tips the body further.')
      : 'The body comes back up.';
    $('asRobot').setAttribute('aria-pressed', String(robot));
    $('asCart').setAttribute('aria-pressed', String(!robot));
  };
  input('tilt').oninput = input('torque').oninput = show;
  $('asRobot').onclick = () => { robot = true; show(); };
  $('asCart').onclick = () => { robot = false; show(); };
  show();
}

/** Section 3: the tilt acceleration with the motors off, and its tangent at upright. */
export function linearFigure() {
  const L = 84, R = 520, T = 22, B = 330, most = 60, top = 110, X = (d: number) => L + ((R - L) * (d + most)) / (2 * most), Y = (a: number) => B - ((B - T) * (a + top)) / (2 * top);
  const real = (d: number) => f([0, d * DEGREE, 0, 0], 0)[3], line = (d: number) => continuous.A[3][1] * d * DEGREE;
  const show = () => {
    const d = +input('angle').value, p = pen(), error = d ? abs(line(d) / real(d) - 1) * 100 : 0;
    [-100, -50, 0, 50, 100].forEach(a => { p.line([L, Y(a)], [R, Y(a)], { stroke: a ? '#262626' : '#555' }); p.small(L - 8, Y(a) + 4, signed(a), 'end'); });
    [-60, -30, 0, 30, 60].forEach(v => p.small(X(v), B + 20, `${signed(v)}°`));
    p.small((L + R) / 2, B + 44, 'tilt θ');
    p.add('text', { x: 0, y: 0, class: 'small', transform: `translate(22 ${(T + B) / 2}) rotate(-90)` }, 'tilt acceleration (rad/s²)');
    p.line([X(0), T], [X(0), B], { stroke: '#555' });
    p.polyline(spread(-most, most, 60).map((v): Point => [X(v), Y(line(v))]), { stroke: BLUE, 'stroke-width': 2.5, 'stroke-dasharray': '7 5' });
    p.polyline(spread(-most, most, 120).map((v): Point => [X(v), Y(real(v))]), { stroke: WHITE, 'stroke-width': 3 });
    p.line([X(d), Y(real(d))], [X(d), Y(line(d))], { stroke: ORANGE, 'stroke-width': 3 });
    p.dot([X(d), Y(line(d))], 6, { fill: BLUE });
    p.dot([X(d), Y(real(d))], 7, { fill: WHITE, stroke: '#000', 'stroke-width': 2 });
    $('linearFig').innerHTML = p.markup();
    $('anglev').textContent = `${signed(d)}°`;
    $('linearNow').textContent = error < 1 ? 'The line and the curve agree.' : `The line is off by ${error.toFixed(0)}%.`;
  };
  input('angle').oninput = show;
  show();
}

/** A cart-pole let go from a tilt, played again and again at `speed` times real time. */
function replay(seconds: number, speed = 1) {
  let states: number[][] = [], torques: number[] = [], time = 0;
  const steps = Math.round(seconds / DT), PAUSE = 0.8 * speed;
  return {
    get states() { return states; },
    get torques() { return torques; },
    get now() { return min(steps, Math.floor(time / DT)); },
    use(K: number[], tilt: number) {
      states = [[0, tilt, 0, 0]];
      torques = [];
      for (let i = 0; i < steps; i++) {
        const x = states[i], u = max(-MAX_TORQUE, min(MAX_TORQUE, feedback(K, x)));
        torques.push(u);
        states.push(abs(x[1]) > PI / 2 ? x : step(x, u));
      }
    },
    again() { time = 0; },
    advance(passed: number) { time = time > seconds + PAUSE ? 0 : time + passed * speed; },
  };
}

/** `metres` is the width of the view. It follows a cart that drives away; marks every 0.1 m show the motion. */
function drawCart(id: string, state: number[], metres: number, ghost?: number[]) {
  const { g, w, h } = canvas(id), k = min(w / metres, (h - 50) / (LENGTH + RADIUS)), y = h - 18 - k * RADIUS, ground = y + k * RADIUS;
  const edge = (0.3 * w) / k, centre = state[0] - max(-edge, min(edge, state[0])), at = (m: number) => w / 2 + k * (m - centre);
  g.lineWidth = 1; g.strokeStyle = '#444'; segment(g, [0, ground], [w, ground]);
  for (let m = Math.ceil((centre - w / k / 2) * 10); m < (centre + w / k / 2) * 10; m++) segment(g, [at(m / 10), ground], [at(m / 10), ground + 6]);
  g.setLineDash([3, 5]); segment(g, [at(0), ground], [at(0), 12]); g.setLineDash([]);
  const cart = ([s, tilt]: number[], color: string) => {
    const x = at(s), top: Point = [x + k * LENGTH * sin(tilt), y - k * LENGTH * cos(tilt)], turn = s / RADIUS, spoke: Point = [k * RADIUS * 0.8 * sin(turn), -k * RADIUS * 0.8 * cos(turn)];
    g.fillStyle = '#24272b'; g.strokeStyle = '#666'; g.lineWidth = 2; disc(g, [x, y], k * RADIUS, true);
    segment(g, [x - spoke[0], y - spoke[1]], [x + spoke[0], y + spoke[1]]);
    g.strokeStyle = g.fillStyle = color; g.lineWidth = 5; segment(g, [x, y], top);
    disc(g, [x, y], 4); disc(g, top, 11);
  };
  if (ghost) { g.globalAlpha = 0.5; cart(ghost, GREY); g.globalAlpha = 1; }
  cart(state, WHITE);
}

interface Curve { values: number[]; color: string }
/** Lines over time up to `now`, with the rest of each line dimmed. */
function drawChart(id: string, curves: Curve[], { seconds, range: [lo, hi], ticks, unit, now }: { seconds: number; range: [number, number]; ticks: number[]; unit: string; now: number }) {
  const { g, w, h } = canvas(id), box: Box = { l: 52, r: w - 12, t: 10, b: h - 26 }, X = (i: number) => box.l + ((box.r - box.l) * i * DT) / seconds, Y = (v: number) => box.b - ((box.b - box.t) * (v - lo)) / (hi - lo);
  axes(g, box, [0, seconds / 2, seconds].map(t => [X(t / DT), `${t} s`]), ticks.map(t => [Y(t), signed(t) + unit]));
  g.save(); g.beginPath(); g.rect(box.l, box.t - 4, box.r - box.l, box.b - box.t + 8); g.clip();
  for (const { values, color } of curves) {
    const points = values.map((v, i): Point => [X(i), Y(v)]);
    g.globalAlpha = 0.35; path(g, { color }, points);
    g.globalAlpha = 1; path(g, { color }, points.slice(0, now + 1), 2.5);
  }
  g.restore();
}

const showGain = (id: string, K: number[]) => { $(id).textContent = `K = [ ${K.map(k => fixed(k, 2)).join(',  ')} ]`; };

/** Section 4: a cart-pole that recovers with the chosen tilt weight, next to one with a tilt weight of 1. */
export function weightFigure() {
  const SHOWN = 1, START = 12 * DEGREE, mine = replay(1.5, 0.25), other = replay(1.5, 0.25);
  const show = () => {
    const weight = WEIGHTS[+input('weight').value], K = gainFor(weight);
    mine.use(K, START); mine.again();
    other.use(gainFor(1), START); other.again();
    $('weightv').textContent = String(weight);
    showGain('weightK', K);
  };
  input('weight').oninput = show;
  show();
  return (passed: number) => {
    mine.advance(passed); other.advance(passed);
    const { now } = mine, curves = (of: (r: typeof mine) => number[], color: string) => [{ values: of(other), color: GREY }, { values: of(mine), color }];
    drawCart('weightCart', mine.states[now], 0.6, other.states[now]);
    drawChart('weightTilt', curves(r => r.states.map(x => x[1] / DEGREE), WHITE), { seconds: SHOWN, range: [-4, 13], ticks: [0, 5, 10], unit: '°', now });
    drawChart('weightTorque', curves(r => r.torques, GREEN), { seconds: SHOWN, range: [-1.5, 6.5], ticks: [0, 2, 4, 6], unit: '', now });
  };
}

/** Section 5: the gain for a given number of steps to go, and how the cart-pole behaves with it. */
export function horizonFigure() {
  const SECONDS = 4, SHOWN = 600, COLORS = [BLUE, WHITE, ORANGE, GREY], all = gainsFor(10), final = all.at(-1)!, player = replay(SECONDS);
  let n = 0;
  const show = () => {
    // finer near zero, where the gain changes most
    n = Math.round(SHOWN * (+input('ahead').value / 100) ** 2);
    player.use(all[max(0, n - 1)], 5 * DEGREE);
    const growth = max(...poles(all[max(0, n - 1)]).map(([re, im]) => Math.hypot(re, im)));
    $('aheadv').textContent = `${(max(1, n) * DT).toFixed(2)} s`;
    $('aheadNow').textContent = abs(player.states.at(-1)![1]) > 1 ? 'It falls.' : growth > 1 ? 'It stays up, but drives away.' : n < 400 ? 'It recovers, but K still changes.' : 'K has settled. This is the LQR gain.';
  };
  input('ahead').oninput = () => { show(); player.again(); };
  show();
  return (passed: number) => {
    player.advance(passed);
    drawCart('aheadCart', player.states[player.now], 0.9);
    const { g, w, h } = canvas('aheadFig'), box: Box = { l: 52, r: w - 12, t: 10, b: h - 44 }, X = (i: number) => box.l + ((box.r - box.l) * i) / SHOWN, Y = (v: number) => box.b - ((box.b - box.t) * (v + 0.1)) / 1.2;
    axes(g, box, [0, 1, 2, 3, 4, 5, 6].map(t => [X(t / DT), `${t} s`]), [0, 0.5, 1].map(v => [Y(v), `${v * 100}%`]));
    g.textAlign = 'center'; g.fillText('look ahead', (box.l + box.r) / 2, h - 14);
    final.forEach((end, i) => path(g, { color: COLORS[i] }, all.slice(0, SHOWN).map((K, k): Point => [X(k + 1), Y(K[i] / end)])));
    g.strokeStyle = GREEN; g.lineWidth = 2; segment(g, [X(max(1, n)), box.t], [X(max(1, n)), box.b]);
  };
}

/** Section 6: how each part of an error grows or shrinks, with the motors off and with feedback. */
export function poleFigure() {
  const K = gainFor(10), STEPS = 100, TOP = 2.5;
  let on = false, part = 0;
  const show = () => {
    $('polesOff').setAttribute('aria-pressed', String(!on));
    $('polesOn').setAttribute('aria-pressed', String(on));
    $('polesNow').textContent = on ? 'All four are smaller than 1: every error shrinks.' : 'One is larger than 1: the robot falls.';
  };
  $('polesOff').onclick = () => { on = false; show(); };
  $('polesOn').onclick = () => { on = true; show(); };
  show();
  return (passed: number) => {
    part = on ? min(1, part + passed / 1.2) : max(0, part - passed / 1.2);
    const all = poles(K.map(v => v * part * part * (3 - 2 * part))), color = (size: number) => (size > 1.0005 ? ORANGE : size < 0.9995 ? GREEN : WHITE);

    const { g, w, h } = canvas('errorFig'), box: Box = { l: 58, r: w - 14, t: 12, b: h - 46 }, X = (k: number) => box.l + ((box.r - box.l) * k) / STEPS, Y = (v: number) => box.b - ((box.b - box.t) * v) / TOP;
    axes(g, box, [0, 20, 40, 60, 80, 100].map(k => [X(k), k]), [0, 1, 2].map(v => [Y(v), v]));
    g.textAlign = 'center'; g.fillText('steps of 10 ms', (box.l + box.r) / 2, h - 16);
    g.save(); g.translate(8, (box.t + box.b) / 2); g.rotate(-PI / 2); g.fillText('size of the error', 0, 0); g.restore();
    const groups = new Map<string, number[]>();
    all.map(([re, im]) => Math.hypot(re, im)).forEach(size => { const name = size.toFixed(2); groups.set(name, [...(groups.get(name) ?? []), size]); });
    g.font = font(15, '700'); g.textAlign = 'left'; g.textBaseline = 'bottom';
    for (const [name, sizes] of groups) {
      const [size] = sizes, points: Point[] = [];
      for (let k = 0; k <= STEPS && size ** k <= TOP; k++) points.push([X(k), Y(size ** k)]);
      path(g, { color: color(size) }, points, 3);
      // where the curve has doubled or halved; lower on a steep one, so that its label stays clear of the next curve
      const k = min(70, abs(Math.log(size < 0.85 ? 4 : 2) / Math.log(size))), at: Point = [X(k), Y(size ** k)];
      g.fillStyle = color(size); disc(g, at, 4);
      g.fillText(`× ${name}${sizes.length > 1 ? ' (two)' : ''}`, at[0] + 9, at[1] - 5);
    }

    const { g: c, w: side, h: tall } = canvas('circleFig'), O: Point = [side / 2, tall / 2], r = min(side, tall) / 2 / 1.25;
    c.strokeStyle = '#444'; c.lineWidth = 1; segment(c, [0, O[1]], [side, O[1]]); segment(c, [O[0], 0], [O[0], tall]);
    c.strokeStyle = GREY; c.lineWidth = 1.5; c.beginPath(); c.arc(...O, r, 0, 7); c.stroke();
    all.forEach(([re, im]) => { c.fillStyle = color(Math.hypot(re, im)); disc(c, [O[0] + r * re, O[1] - r * im], 4); });
  };
}
