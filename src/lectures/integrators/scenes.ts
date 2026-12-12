/** Everything drawn on the two canvases. */
import { axes, canvas, disc, dots, font, niceTicks, path, segment, type Box } from '../../lib/canvas';
import { input } from '../../lib/dom';
import { num, pow, signed } from '../../lib/format';
import { spread, type Point } from '../../lib/svg';
import { METHODS, type Method } from './integrators';
import { DTS, END, orderData, sim } from './simulation';
import { G, STIFF_RATE, pendulum, stiff } from './systems';
import { hideTip, showTip, type Pointer } from './tip';

const { sin, cos, abs, min, max } = Math;
const GREY = '#a3a3a3';

/** Where the pointer is over each canvas, or null. */
export const hover: { main: Pointer | null; energy: Pointer | null } = { main: null, energy: null };

/** What happens to x' = -x when each step multiplies x by k. */
export const behaviour = (k: number) => (abs(k) > 1 + 1e-9 ? 'diverges' : k < 0 ? 'rings' : 'decays');

/** The double pendulum or the cart-pole. */
export function drawMotion() {
  const { g, w, h } = canvas('main');
  if (sim.system === pendulum) {
    const k = min(w, h) * 0.23, o: Point = [w / 2, h * 0.5];
    for (const { m, run } of sim.visible) {
      const [a, , b] = run.x, p: Point = [o[0] + k * sin(a), o[1] + k * cos(a)], q: Point = [p[0] + k * sin(b), p[1] + k * cos(b)];
      g.globalAlpha = run.dead ? 0.25 : 1;
      path(g, m, [o, p, q], 3);
      for (const c of [p, q]) { g.fillStyle = m.color; g.strokeStyle = '#111'; g.lineWidth = 2; disc(g, c, 8, true); }
      g.globalAlpha = 1;
    }
    g.fillStyle = '#888';
    disc(g, o, 4);
  } else {
    const k = min(w, h) * 0.33, y = h * 0.52;
    g.strokeStyle = '#333'; g.lineWidth = 1;
    segment(g, [0, y], [w, y]);
    for (const { m, run } of sim.visible) {
      const x = w / 2 + k * run.x[0], p: Point = [x + k * sin(run.x[2]), y - k * cos(run.x[2])];
      g.strokeStyle = m.color; g.lineWidth = 2; g.fillStyle = '#111';
      g.beginPath(); g.roundRect(x - 34, y - 15, 68, 30, 5); g.fill(); g.stroke();
      path(g, m, [[x, y], p], 3);
      g.fillStyle = m.color;
      disc(g, p, 8);
    }
  }
  g.fillStyle = GREY; g.font = font(14); g.textAlign = 'left'; g.textBaseline = 'alphabetic';
  g.fillText(`t = ${sim.time.toFixed(2)} s`, 18, h - 18);
}

export const TEST_DTS = [0.2, 0.5, 1, 1.5, 2.4, 3];
const TEST_END = 12;
/** x' = -x, one panel per method. */
export function drawTest() {
  const { g, w, h } = canvas('main'), list = METHODS.filter(m => sim.shown.has(m)), dt = TEST_DTS[+input('odt').value];
  const cols = list.length === 3 ? 1 : w < 520 ? 2 : 3, rows = list.length / cols, top = 58, cw = (w - 24) / cols, ch = (h - top - 14) / rows;
  list.forEach((m, i) => {
    const [c, r] = cols === 2 ? [Math.floor(i / 3), i % 3] : [i % cols, Math.floor(i / cols)];
    const box: Box = { l: 42 + c * cw, r: 2 + (c + 1) * cw, t: top + r * ch + 52, b: top + (r + 1) * ch - 26 };
    const X = (t: number) => box.l + (t / TEST_END) * (box.r - box.l), Y = (x: number) => box.b - ((x + 1.2) / 2.4) * (box.b - box.t), k = m.step(([x]) => [-x], [1], dt)![0];
    g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#fff'; g.font = font(w < 400 ? 13 : 15, '600');
    g.fillText(m.name, w < 400 ? box.l - 8 : box.l, box.t - 28);
    g.fillStyle = GREY; g.font = font(13);
    g.fillText(`${m.implicit ? 'implicit' : 'explicit'}, ${behaviour(k)}`, box.l, box.t - 10);
    g.font = font(12);
    axes(g, box, [0, 6, 12].map(t => [X(t), t === 12 ? '12 s' : t]), [-1, 0, 1].map(v => [Y(v), signed(v)]));
    g.save();
    g.beginPath(); g.rect(box.l - 5, box.t - 5, box.r - box.l + 10, box.b - box.t + 10); g.clip();
    g.globalAlpha = 0.5;
    path(g, { color: '#8a8a8a' }, spread(0, TEST_END, 120).map(t => [X(t), Y(Math.exp(-t))]), 6);
    g.globalAlpha = 1;
    const points = spread(0, Math.floor(TEST_END / dt + 1e-9), Math.floor(TEST_END / dt + 1e-9)).map((n): Point => [X(n * dt), Y(k ** n)]);
    path(g, m, points);
    if (dt > 0.4) dots(g, m, points);
    g.restore();
  });
}

export const BALL_DTS = [0.05, 0.1, 0.2, 0.4], BALL_END = 0.8;
/** A falling ball at time T, exact and stepped, next to its speed plot. */
export function drawBall(T: number) {
  const { g, w, h } = canvas('main'), dt = BALL_DTS[+input('bdt').value], orange = METHODS[0].color, pad = 24, top = 116, bottom = h - 124;
  const exact = (t: number) => (G * t * t) / 2;
  const stepped = (t: number) => { const k = Math.floor(t / dt + 1e-9); return (G * dt * dt * k * (k - 1)) / 2 + G * k * dt * (t - k * dt); };
  // fall
  const D = (d: number) => top + (d / exact(BALL_END)) * (bottom - top), gap = min(84, max(64, w * 0.15)), xs = [pad + 24, pad + 24 + gap];
  g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.font = font(14);
  const balls: [(t: number) => number, string, string][] = [[exact, GREY, 'exact'], [stepped, orange, 'stepped']];
  balls.forEach(([d, color, name], i) => {
    g.strokeStyle = '#2c2c2c'; g.lineWidth = 1;
    segment(g, [xs[i], top], [xs[i], bottom]);
    g.strokeStyle = color; g.globalAlpha = 0.45;
    for (let t = 0; t < T - 1e-9; t += dt) { g.beginPath(); g.arc(xs[i], D(d(t)), 11, 0, 7); g.stroke(); }
    g.globalAlpha = 1; g.fillStyle = color;
    disc(g, [xs[i], D(d(T))], 12);
    g.fillStyle = '#d9d9d9';
    g.fillText(name, xs[i], top - 26);
  });
  // speed plot
  const box: Box = { l: xs[1] + gap + 12, r: w - pad, t: top, b: bottom };
  const X = (t: number) => box.l + (t / BALL_END) * (box.r - box.l), Y = (v: number) => box.b - (v / (G * BALL_END)) * (box.b - box.t);
  g.font = font(12);
  axes(g, box, [0, 0.2, 0.4, 0.6, 0.8].map(t => [X(t), t.toFixed(1)]), [0, 2, 4, 6].map(v => [Y(v), v]));
  g.fillText('time (s)', (box.l + box.r) / 2, box.b + 26);
  g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.font = font(14);
  g.fillText('speed (m/s)', box.l, top - 26);
  g.fillStyle = '#5a5a5a';
  g.beginPath(); g.moveTo(X(0), Y(0)); g.lineTo(X(T), Y(G * T)); g.lineTo(X(T), Y(0)); g.fill();
  g.strokeStyle = '#111'; g.lineWidth = 2;
  for (let k = 0; k * dt < T - 1e-9; k++) {
    const a = X(k * dt), b = X(min(T, (k + 1) * dt)), y = Y(G * k * dt);
    g.fillStyle = orange;
    g.fillRect(a, y, b - a, box.b - y);
    g.strokeRect(a, y, b - a, box.b - y);
  }
  g.strokeStyle = '#fff';
  segment(g, [X(0), Y(0)], [X(T), Y(G * T)]);
  // totals
  const totals: [string, string, number][] = [[GREY, 'Exact', exact(T)], [orange, 'Stepped', stepped(T)], ['#5a5a5a', 'Error', exact(T) - stepped(T)]];
  totals.forEach(([color, name, v], i) => {
    const x = pad + (i * (w - 2 * pad)) / 3, y = h - 48;
    g.fillStyle = color; g.fillRect(x, y - 11, 12, 12);
    g.font = font(14); g.fillStyle = GREY; g.fillText(name, x + 20, y);
    g.font = font(18, '700'); g.fillStyle = '#fff'; g.fillText(v.toFixed(2) + ' m', x + 20, y + 25);
  });
}

export function drawEnergy() {
  const { g, w, h } = canvas('energy'), box: Box = { l: 66, r: w - 16, t: 8, b: h - 24 }, list = sim.visible, errors = list.flatMap(({ run }) => run.log.map(([, e]) => e));
  let lo = errors.reduce((a, b) => min(a, b), 0), hi = errors.reduce((a, b) => max(a, b), 0);
  if (hi - lo < 1e-13) { lo = -1e-6; hi = 1e-6; }
  const pad = (hi - lo) * 0.08;
  lo -= pad; hi += pad;
  const X = (t: number) => box.l + (t / END) * (box.r - box.l), Y = (e: number) => box.b - ((e - lo) / (hi - lo)) * (box.b - box.t);
  axes(g, box, [0, 2, 4, 6, 8, 10].map(t => [X(t), t + (t === 10 ? ' s' : '')]), niceTicks(lo, hi).map(v => [Y(v), num(abs(v) < (hi - lo) * 1e-9 ? 0 : v)]));
  list.forEach(({ m, run }) => path(g, m, run.log.map(([t, e]) => [X(t), Y(e)])));
  const p = hover.energy, every = max(0.01, sim.dt);
  if (!p) return;
  const k = Math.round((max(0, min(END, ((p.x - box.l) / (box.r - box.l)) * END))) / every), t = k * every;
  if (t > sim.time + 1e-9) return hideTip();
  g.strokeStyle = '#666'; g.lineWidth = 1;
  segment(g, [X(t), box.t], [X(t), box.b]);
  showTip(p, `t = ${t.toFixed(2)} s`, list.map(({ m, run }) => [m, run.log[k] ? num(run.log[k][1]) + ' J' : 'failed']));
}

const rowsFor = (text: (i: number) => string) => METHODS.map((m, i): [Method, string] => [m, text(i)]).filter(([m]) => sim.shown.has(m));

export function drawOrder() {
  const { g, w, h } = canvas('main'), box: Box = { l: 70, r: w - 30, t: 66, b: h - 58 }, data = orderData();
  const X = (v: number) => box.l + ((Math.log10(v) + 3.1) / 2.2) * (box.r - box.l), Y = (v: number) => box.b - ((Math.log10(v) + 11) / 13.4) * (box.b - box.t);
  axes(g, box, DTS.map(v => [X(v), signed(v * 1000)]), [-10, -8, -6, -4, -2, 0, 2].map(e => [Y(10 ** e), pow(e)]));
  g.fillText('Δt (ms)', (box.l + box.r) / 2, box.b + 28);
  g.strokeStyle = '#555'; g.setLineDash([3, 4]);
  segment(g, [X(sim.dt), box.t], [X(sim.dt), box.b]);
  g.setLineDash([]);
  g.fillText('selected Δt', X(sim.dt), box.t - 18);
  METHODS.forEach((m, i) => {
    if (!sim.shown.has(m)) return;
    const points = DTS.map((v, j): Point => [X(v), Y(data[i][j])]).filter(p => Number.isFinite(p[1]));
    path(g, m, points);
    dots(g, m, points);
  });
  const p = hover.main;
  if (!p) return;
  const j = DTS.reduce((best, v, i) => (abs(X(v) - p.x) < abs(X(DTS[best]) - p.x) ? i : best), 0);
  g.strokeStyle = '#888'; g.lineWidth = 1;
  segment(g, [X(DTS[j]), box.t], [X(DTS[j]), box.b]);
  showTip(p, `Δt = ${DTS[j] * 1000} ms`, rowsFor(i => num(data[i][j]) + ' J'));
}

export function drawStiff() {
  const { g, w, h } = canvas('main'), box: Box = { l: 56, r: w - 24, t: 66, b: h - 58 }, hs = +input('sdt').value / 1000, span = max(0.01, hs * 10);
  const X = (t: number) => box.l + (t / span) * (box.r - box.l), Y = (v: number) => box.t + ((2 - v) / 4) * (box.b - box.t);
  axes(g, box, niceTicks(0, span * 1000).map(v => [X(v / 1000), +v.toFixed(3)]), [-2, -1, 0, 1, 2].map(v => [Y(v), signed(v)]));
  g.fillText('time (ms)', (box.l + box.r) / 2, box.b + 28);
  g.save();
  g.beginPath(); g.rect(box.l, box.t, box.r - box.l, box.b - box.t); g.clip();
  g.globalAlpha = 0.45;
  path(g, { color: '#8a8a8a' }, spread(0, span, 300).map(t => [X(t), Y(Math.exp(-STIFF_RATE * t))]), 6);
  g.globalAlpha = 1;
  const tracks = METHODS.map(m => {
    const track = [1];
    for (let t = hs; t <= span + 1e-12; t += hs) track.push(m.step(stiff, [track[track.length - 1]], hs)?.[0] ?? NaN);
    return track;
  });
  METHODS.forEach((m, i) => {
    if (!sim.shown.has(m)) return;
    const points = tracks[i].map((v, k): Point => [X(k * hs), Y(max(-1e4, min(1e4, v)))]);
    path(g, m, points);
    dots(g, m, points);
  });
  g.restore();
  g.fillStyle = GREY; g.textAlign = 'right';
  g.fillText('wide grey line: exact solution', box.r, box.t - 20);
  const p = hover.main;
  if (!p) return;
  const k = max(0, min(tracks[0].length - 1, Math.round((((p.x - box.l) / (box.r - box.l)) * span) / hs)));
  g.strokeStyle = '#888'; g.lineWidth = 1;
  segment(g, [X(k * hs), box.t], [X(k * hs), box.b]);
  showTip(p, `step ${k}`, rowsFor(i => num(tracks[i][k])));
}
