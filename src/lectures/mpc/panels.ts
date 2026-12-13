/** The figures of sections 2, 3 and 5 to 8. */
import { axes, canvas, disc, font, path, segment, type Box } from '../../lib/canvas';
import { BLUE, GREEN, GREY, ORANGE, WHITE } from '../../lib/colors';
import { contour } from '../../lib/contours';
import { $, input } from '../../lib/dom';
import { label, press } from '../../lib/figure';
import { signed } from '../../lib/format';
import type { Point } from '../../lib/svg';
import { drawCartPole } from '../lqr/cart';
import { LENGTH, RADIUS } from '../lqr/pendulum';
import { DT, predict, solve } from './mpc';
import { DEGREE, EDGE, LAST_STEP, PROBLEM, START, replan, run, type Run } from './run';

const { abs, max, min, sin, cos, round } = Math, FREE = [Infinity, Infinity, Infinity, Infinity];
const cm = (m: number) => (100 * m).toFixed(1), seconds = (steps: number) => `${(steps * DT).toFixed(2)} s`;

interface View { g: CanvasRenderingContext2D; k: number; at: (s: number) => number; y: number }
/** The table, and the scale to draw on it. Without a table the view follows the cart over the floor. */
function drawTable(id: string, s: number, table = true, limit = EDGE): View {
  const { g, w, h } = canvas(id), k = min(w / 0.62, (h - (table ? 70 : 34)) / (LENGTH + 2 * RADIUS)), ground = table ? h - 48 : h - 18, y = ground - k * RADIUS;
  const room = (0.3 * w) / k, centre = table ? 0 : s - max(-room, min(room, s)), at = (m: number) => w / 2 + k * (m - centre);
  if (table) {
    g.fillStyle = '#2b2f33'; g.fillRect(at(-EDGE), ground, 2 * k * EDGE, 12);
    g.fillStyle = '#1d2023'; [-1, 1].forEach(side => g.fillRect(at(side * (EDGE - 0.018)) - 6, ground + 12, 12, 40));
    g.strokeStyle = ORANGE; g.lineWidth = 3;
    [-1, 1].forEach(side => segment(g, [at(side * limit), ground - 7], [at(side * limit), ground + 12]));
  } else {
    g.lineWidth = 1; g.strokeStyle = '#444'; segment(g, [0, ground], [w, ground]);
    for (let m = Math.ceil((centre - w / k / 2) * 10); m < (centre + w / k / 2) * 10; m++) segment(g, [at(m / 10), ground], [at(m / 10), ground + 6]);
    g.setLineDash([3, 5]); segment(g, [at(0), ground], [at(0), 12]); g.setLineDash([]);
  }
  return { g, k, at, y };
}

interface Curve { points: Point[]; color: string; dashed?: boolean; width?: number }
interface Chart { span: number; range: [number, number]; ticks: number[]; unit: string; limit?: number; curves: (X: (t: number) => number, g: CanvasRenderingContext2D, box: Box) => Curve[] }
/** Curves of [seconds, value], with the limits in orange. */
function drawChart(id: string, { span, range: [lo, hi], ticks, unit, limit, curves }: Chart) {
  const { g, w, h } = canvas(id), box: Box = { l: 56, r: w - 14, t: 10, b: h - 26 }, X = (t: number) => box.l + ((box.r - box.l) * t) / span, Y = (v: number) => box.b - ((box.b - box.t) * (v - lo)) / (hi - lo);
  const clip = () => { g.beginPath(); g.rect(box.l, box.t - 4, box.r - box.l, box.b - box.t + 8); g.clip(); };
  g.save(); clip();
  const lines = curves(X, g, box);
  g.restore();
  axes(g, box, [0, span / 2, span].map(t => [X(t), `${t} s`]), ticks.map(t => [Y(t), signed(t) + unit]));
  if (limit) { g.strokeStyle = ORANGE; g.lineWidth = 1.5; [-limit, limit].forEach(v => segment(g, [box.l, Y(v)], [box.r, Y(v)])); }
  g.save(); clip();
  lines.forEach(({ points, color, dashed, width }) => path(g, { color, implicit: dashed }, points.map(([t, v]): Point => [X(t), Y(v)]), width));
  g.restore();
}

/** Plays a run again and again, slower than real time. */
function player(length: number, speed: number) {
  let time = 0;
  const last = round(length / DT);
  return {
    get now() { return min(last, Math.floor(time / DT)); },
    again() { time = 0; },
    advance(passed: number) { time = time > length + 0.9 * speed ? 0 : time + passed * speed; },
  };
}
function drawRun(id: string, r: Run, now: number, table = true, limit = EDGE) {
  const state = r.states[now], view = drawTable(id, state[0], table, limit);
  drawCartPole(view.g, [view.at(state[0]), view.y + view.k * r.drop[now]], view.k, state, now >= r.stuck || now >= r.off ? ORANGE : WHITE);
}
/** The position of the wheels, in cm, up to this moment. */
const travelled = (r: Run, now: number): Curve[] => {
  const points = r.states.slice(0, min(r.off, r.states.length) + 1).map((x, i): Point => [i * DT, 100 * x[0]]);
  return [{ points, color: '#555' }, { points: points.slice(0, now + 1), color: now >= r.stuck ? ORANGE : WHITE, width: 2.5 }];
};

/** Section 2: a plan made by hand, or by the solver. */
export function planFigure() {
  const N = 20, FIRST = 5, best = solve({ ...PROBLEM, N }, START)!;
  let own = true;
  const show = () => {
    const [first, then] = ['first', 'then'].map(id => +input(id).value);
    $('firstv').textContent = `${signed(first.toFixed(2))} Nm`;
    $('thenv').textContent = `${signed(then.toFixed(2))} Nm`;
    if (own) press('planOwn', 'planBest'); else press('planBest', 'planOwn');
  };
  input('first').oninput = input('then').oninput = () => { own = true; show(); };
  $('planOwn').onclick = () => { own = true; show(); };
  $('planBest').onclick = () => { own = false; show(); };
  show();
  return () => {
    let u = best.u, x = best.x;
    if (own) {
      u = Array.from({ length: N }, (_, i) => +input(i < FIRST ? 'first' : 'then').value);
      x = [START];
      u.forEach((v, i) => { x.push(predict(x[i], v)); });
    }
    const end = x[N], off = x.findIndex(y => abs(y[0]) > EDGE + 1e-4), upright = abs(end[1]) < START[1], good = off < 0 && upright;
    const { g, k, at, y } = drawTable('planFig', 0), tip = ([s, tilt]: number[]): Point => [at(s) + k * LENGTH * sin(tilt), y - k * LENGTH * cos(tilt)];
    drawCartPole(g, [at(0), y], k, START, '#666');
    const falls = x.findIndex(v => abs(v[1]) > Math.PI / 2), shown = falls < 0 ? N : falls;
    for (let i = 5; i <= shown; i += 5) {
      const color = i === N ? (good ? GREEN : ORANGE) : BLUE;
      g.globalAlpha = 0.35 + (0.65 * i) / N;
      g.strokeStyle = g.fillStyle = color; g.lineWidth = 4;
      segment(g, [at(x[i][0]), y], tip(x[i])); disc(g, tip(x[i]), i === N ? 9 : 6); disc(g, [at(x[i][0]), y], 4);
      g.globalAlpha = 1;
    }
    path(g, { color: GREY, implicit: true }, x.slice(0, shown + 1).map(tip), 1.5);
    label(g, 'now', [tip(START)[0], tip(START)[1] - 22], GREY);
    if (falls < 0) label(g, seconds(N), [tip(end)[0], tip(end)[1] - (abs(tip(end)[0] - tip(START)[0]) < 60 ? 44 : 22)], good ? GREEN : ORANGE);
    drawChart('planTorque', {
      span: 0.4, range: [-1, 2], ticks: [-1, 0, 1, 2], unit: '',
      curves: (X, g2, box) => {
        const Y = (v: number) => box.b - ((box.b - box.t) * (v + 1)) / 3;
        g2.fillStyle = GREEN;
        u.forEach((v, i) => g2.fillRect(X(i * DT) + 1, min(Y(v), Y(0)), X(DT) - X(0) - 2, max(2, abs(Y(v) - Y(0)))));
        return [];
      },
    });
    $('planNow').textContent = off >= 0 && falls < 0 ? `It rolls ${cm(max(...x.map(v => abs(v[0]))))} cm: off the table.`
      : !upright ? `It falls ${end[1] > 0 ? 'forward' : 'backward'}.`
      : own ? 'It stays on the table, and is closer to upright.' : 'A new torque every 0.02 s. It stays on the table.';
  };
}

/** Section 3: a plan of two torques is a point. The square holds the plans that the motors can do. */
export function squareFigure() {
  const N = 2, problem = { ...PROBLEM, N, xMax: FREE }, lowest = solve({ ...problem, uMax: Infinity }, START)!.u, TOP = 1.6;
  const cost = (a: number, b: number) => {
    const x1 = predict(START, a), x2 = predict(x1, b);
    return a * a + b * b + x1.reduce((sum, v, i) => sum + PROBLEM.q[i] * v * v, 0) + x2.reduce((sum, v, i) => sum + v * x2.reduce((s, w, j) => s + PROBLEM.P[i][j] * w, 0), 0);
  };
  const least = cost(lowest[0], lowest[1]), above = ([a, b]: number[]) => cost(a, b) - least;
  // the square shows torques from 0 to TOP
  const ring = (level: number) => contour((a, b) => above([a + TOP / 2, b + TOP / 2]), level, TOP / 2, 80), rings = [0.01, 0.04, 0.1, 0.2, 0.4, 0.8, 1.6, 3.2].map(ring);
  return () => {
    const most = +input('most').value, best = solve({ ...problem, uMax: most }, START)!.u, cut = lowest.map(v => min(v, most));
    const { g, w, h } = canvas('squareFig'), side = min(w - 90, h - 60), l = (w - side) / 2 + 18, t = 8, X = (a: number) => l + (side * a) / TOP, Y = (b: number) => t + side - (side * b) / TOP;
    g.fillStyle = 'rgba(118,185,0,.13)'; g.fillRect(l, Y(min(most, TOP)), X(min(most, TOP)) - l, t + side - Y(min(most, TOP)));
    const drawRing = (lines: [Point, Point][], color: string, width: number) => {
      g.strokeStyle = color; g.lineWidth = width; g.beginPath();
      lines.forEach(([a, b]) => { g.moveTo(X(a[0] + TOP / 2), Y(a[1] + TOP / 2)); g.lineTo(X(b[0] + TOP / 2), Y(b[1] + TOP / 2)); });
      g.stroke();
    };
    const same = Math.hypot(best[0] - cut[0], best[1] - cut[1]) < 0.02, free = most > lowest[0], apart = !free && !same;
    rings.forEach(lines => drawRing(lines, apart ? '#383838' : '#555', 1.5));
    if (apart) { drawRing(ring(above(cut)), ORANGE, 2); drawRing(ring(above(best)), GREEN, 2); }
    g.strokeStyle = GREEN; g.lineWidth = 2; segment(g, [X(most), t + side], [X(most), Y(most)]); segment(g, [l, Y(most)], [X(most), Y(most)]);
    axes(g, { l, r: l, t, b: t + side }, [0, 0.5, 1, 1.5].map(v => [X(v), v]), [0, 0.5, 1, 1.5].map(v => [Y(v), v]));
    g.font = font(14); g.fillStyle = GREY; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText('first torque (Nm)', l + side / 2, t + side + 38);
    g.save(); g.translate(l - 46, t + side / 2); g.rotate(-Math.PI / 2); g.fillText('second torque (Nm)', 0, 0); g.restore();
    const spot = (u: number[], r: number, color: string, text: string, dx: number, dy: number) => {
      g.fillStyle = color; g.strokeStyle = '#000'; g.lineWidth = 2; disc(g, [X(u[0]), Y(u[1])], r, true);
      label(g, text, [X(u[0]) + dx, Y(u[1]) + dy], color, dx > 0 ? 'left' : 'right');
    };
    if (!free) { g.strokeStyle = WHITE; g.lineWidth = 1.5; g.setLineDash([4, 4]); segment(g, [X(lowest[0]), Y(lowest[1])], [X(cut[0]), Y(cut[1])]); g.setLineDash([]); }
    spot(lowest, 7, WHITE, 'lowest cost', 14, 0);
    if (!free) { if (!same) spot(cut, 7, ORANGE, 'clipped', -14, 8); spot(best, 8, GREEN, same ? 'best plan, and clipped' : 'best plan', -14, -8); }
    $('mostv').textContent = `${most.toFixed(2)} Nm`;
    $('squareNow').textContent = free ? 'The lowest point is inside the limits. Nothing to do.'
      : same ? 'Both torques are at the limit. There is nothing left to choose.'
      : `Second torque: ${cut[1].toFixed(2)} Nm when clipped, ${best[1].toFixed(2)} Nm in the best plan.`;
  };
}

/** Section 5: the same plan followed to the end, or replaced at every step. */
export function replanFigure() {
  const N = 50, LONG = 1.2, problem = { ...PROBLEM, N }, first = solve(problem, START)!, play = player(LONG, 0.16);
  const once = run(LONG, (_, k) => (k < N ? { ...first, u: first.u.slice(k) } : null), { edge: EDGE }), again = run(LONG, replan(problem), { edge: EDGE });
  let replans = false;
  const show = () => {
    if (replans) press('every', 'once'); else press('once', 'every');
    play.again();
  };
  $('once').onclick = () => { replans = false; show(); };
  $('every').onclick = () => { replans = true; show(); };
  show();
  const tilts = (x: number[][], from = 0) => x.map((v, i): Point => [(from + i) * DT, v[1] / DEGREE]);
  return (passed: number) => {
    play.advance(passed);
    const { now } = play, r = replans ? again : once, tilt = r.states[now][1];
    drawRun('replanFig', r, now);
    drawChart('replanTilt', {
      span: LONG, range: [-6, 14], ticks: [-5, 0, 5, 10], unit: '°',
      curves: (X, g, box) => {
        if (replans) { g.fillStyle = 'rgba(74,143,231,.16)'; g.fillRect(X(now * DT), box.t, X(N * DT) - X(0), box.b - box.t); }
        const plan = replans ? tilts(again.plans[min(now, again.plans.length - 1)].x, now) : tilts(first.x);
        return [{ points: plan, color: BLUE, dashed: true, width: 2.5 }, { points: tilts(r.states.slice(0, now + 1)), color: abs(tilt) > 1.2 ? ORANGE : WHITE, width: 3 }];
      },
    });
    const apart = abs(tilt - first.x[min(now, N)][1]) / DEGREE;
    $('replanNow').textContent = replans ? 'Each new plan starts from the robot as it is now.'
      : apart < 1 ? 'The robot follows the plan.' : abs(tilt) < 1.2 ? 'The robot has left the plan. The torques do not react.' : 'It falls.';
  };
}

/** Section 6: the same controller with a shorter or longer window. */
export function aheadFigure() {
  const LONG = 2, play = player(LONG, 0.35), cache = new Map<number, Run>();
  let r: Run;
  const show = () => {
    const N = +input('steps').value;
    r = cache.get(N) ?? run(LONG, replan({ ...PROBLEM, N }), { edge: EDGE });
    cache.set(N, r);
    $('stepsv').textContent = seconds(N);
    play.again();
  };
  input('steps').oninput = show;
  show();
  return (passed: number) => {
    play.advance(passed);
    const N = +input('steps').value, { now } = play;
    drawRun('aheadFig', r, now);
    drawChart('aheadMove', {
      span: LONG, range: [-2, 13], ticks: [0, 5, 10], unit: ' cm', limit: 100 * EDGE,
      curves: (X, g, box) => {
        if (now < r.stuck) { g.fillStyle = 'rgba(74,143,231,.16)'; g.fillRect(X(now * DT), box.t, X(N * DT) - X(0), box.b - box.t); }
        return travelled(r, now);
      },
    });
    $('aheadNow').textContent = now < r.stuck ? (now === r.states.length - 1 ? 'It stopped in time.' : 'There is a plan that stays on the table.') : `At ${seconds(r.stuck)}, no plan is left that stays on the table. The motors stop.`;
  };
}

/** Section 7: on the open floor, with and without a price for what comes after the window. */
export function afterFigure() {
  const LONG = 3, play = player(LONG, 0.6), cache = new Map<string, Run>();
  let priced = false, r: Run;
  const show = () => {
    const N = +input('window').value, key = `${N} ${priced}`;
    r = cache.get(key) ?? run(LONG, replan({ ...PROBLEM, N, xMax: FREE, uMax: Infinity, P: priced ? PROBLEM.P : LAST_STEP }));
    cache.set(key, r);
    $('windowv').textContent = seconds(N);
    if (priced) press('priced', 'ignored'); else press('ignored', 'priced');
    play.again();
  };
  input('window').oninput = show;
  $('ignored').onclick = () => { priced = false; show(); };
  $('priced').onclick = () => { priced = true; show(); };
  show();
  return (passed: number) => {
    play.advance(passed);
    const { now } = play, end = r.states.at(-1)![0], far = max(...r.states.map(x => x[0]));
    drawRun('afterFig', r, now, false);
    drawChart('afterMove', { span: LONG, range: [-10, 100], ticks: [0, 50, 100], unit: ' cm', curves: (X, g, box) => {
      const plan = r.plans[now]?.x ?? [];
      if (plan.length) { g.fillStyle = 'rgba(74,143,231,.16)'; g.fillRect(X(now * DT), box.t, X((plan.length - 1) * DT) - X(0), box.b - box.t); }
      return [...travelled(r, now), { points: plan.map((x, i): Point => [(now + i) * DT, 100 * x[0]]), color: BLUE, dashed: true, width: 2.5 }];
    } });
    $('afterNow').textContent = r.states.some(x => abs(x[1]) > 1.2) ? 'It falls.' : end > 0.95 * far ? 'It stays up, but does not come back.' : end > 0.5 * far ? 'It comes back, but slowly.' : 'It comes back.';
  };
}

/** Section 8: a push leaves no plan inside a hard limit. */
export function softFigure() {
  const LONG = 1.6, LINE = 0.07, play = player(LONG, 0.3), problem = { ...PROBLEM, xMax: [LINE, Infinity, Infinity, Infinity] };
  const runs = [Infinity, 1e4].map(soft => run(LONG, replan({ ...problem, soft }), { edge: EDGE, push: 1 * DEGREE }));
  let soft = false;
  const show = () => { if (soft) press('soft', 'hard'); else press('hard', 'soft'); play.again(); };
  $('hard').onclick = () => { soft = false; show(); };
  $('soft').onclick = () => { soft = true; show(); };
  show();
  return (passed: number) => {
    play.advance(passed);
    const r = runs[+soft], { now } = play, over = max(...r.states.slice(0, now + 1).map(x => x[0])) - LINE;
    drawRun('softFig', r, now, true, LINE);
    drawChart('softMove', {
      span: LONG, range: [-1, 11], ticks: [0, 5, 10], unit: ' cm', limit: 100 * LINE,
      curves: (X, g, box) => {
        g.strokeStyle = '#777'; g.setLineDash([3, 4]); g.lineWidth = 1.5; segment(g, [X(0.22), box.t], [X(0.22), box.b]); g.setLineDash([]);
        g.font = font(13); g.fillStyle = GREY; g.textAlign = 'left'; g.textBaseline = 'top'; g.fillText('push', X(0.22) + 6, box.t);
        return travelled(r, now);
      },
    });
    $('softNow').textContent = now >= r.stuck ? `At ${seconds(r.stuck)}, no plan stays inside the line. The motors stop.`
      : over > 5e-4 ? `${cm(over)} cm over the line, and still on the table.` : 'Inside the line.';
  };
}
