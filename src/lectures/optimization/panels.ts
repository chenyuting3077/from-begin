/** The interactive figures that are drawn as SVG. */
import { BLUE, GREEN, GREY, ORANGE, WHITE } from '../../lib/colors';
import { $, input } from '../../lib/dom';
import { num, pow, signed } from '../../lib/format';
import { arrow, pen, spread, type Point } from '../../lib/svg';
import { plotWindow } from './circlePlot';
import type { Result } from './kkt';
import { RADIUS, balance, circle } from './problems';
import { CENTRE, MAP, MAP_SCALE, REACH, createTerrain } from './terrain';

const { sin, cos, atan, hypot, PI, abs, min, max } = Math;
const fixed = (v: number, digits: number) => signed((abs(v) < 0.5 * 10 ** -digits ? 0 : v).toFixed(digits));
const row = (cells: string[], head: string | number) => `<tr><th>${head}</th>${cells.map(c => `<td class="num">${c || '&nbsp;'}</td>`).join('')}</tr>`;

/** Section 2: a point on the circle, on the landscape and on the map with the parts of "downhill". */
export function conditionFigure() {
  const { px, plot } = plotWindow(MAP, MAP, CENTRE, MAP_SCALE, REACH), terrain = createTerrain($('terrain'), $<SVGSVGElement>('conditionFig'));
  let above = false;
  const show = () => {
    const t = (+input('spot').value * PI) / 180, out = [cos(t), sin(t)], along = [-sin(t), cos(t)], at = out.map(c => RADIUS * c), height = circle.cost(at)[0];
    const h = 1e-5, slope = [0, 1].map(i => (circle.cost(at.map((c, j) => c + (i === j ? h : 0)))[0] - circle.cost(at.map((c, j) => c - (i === j ? h : 0)))[0]) / (2 * h));
    const off = -(slope[0] * out[0] + slope[1] * out[1]), slide = -(slope[0] * along[0] + slope[1] * along[1]), steep = hypot(...slope);
    // long arrows are compressed, so that the gentle slopes near the solution stay visible
    const k = (0.12 + 0.2 * (1 - Math.exp(-steep / 4))) / steep, tip = (a: number, b: number) => px(at.map((c, i) => c + k * (a * out[i] + b * along[i])));
    const flat = abs(slide) < 0.06 * steep, low = flat && off > 0 && height < 1, here = px(at), p = plot();
    const down = tip(off, slide), ease = tip(0, slide), wall = tip(off, 0);
    if (!flat) {
      p.line(down, ease, { stroke: GREY, 'stroke-dasharray': '3 4' });
      p.line(down, wall, { stroke: GREY, 'stroke-dasharray': '3 4' });
      arrow(p, here, wall, GREY, 2);
      arrow(p, here, ease, GREEN, 4);
    }
    arrow(p, here, down, WHITE);
    p.dot(here, 8, { fill: low ? GREEN : WHITE, stroke: '#000', 'stroke-width': 2 });
    const side = down[0] < here[0] ? 'end' : 'start';
    p.small(down[0] + (side === 'end' ? -8 : 8), down[1] + 16, 'downhill', side);
    $('conditionFig').innerHTML = p.markup();
    terrain.place(at, low);
    $('spotv').textContent = `cost ${fixed(height, 2)}`;
    $('conditionNow').textContent = above
      ? !flat ? 'Part of downhill points along the circle (green). Slide that way.'
        : low ? `Solution: downhill points straight off the circle. λ = ${fixed(off, 2)}.`
        : 'Nothing points along the circle here either, but this is the highest point.'
      : low ? 'The lowest point on the circle. Now look from above.'
      : flat ? 'The highest point on the circle.'
      : 'Find the lowest point on the circle.';
    $('viewSide').setAttribute('aria-pressed', String(!above));
    $('viewAbove').setAttribute('aria-pressed', String(above));
  };
  const look = (fromAbove: boolean) => { above = fromAbove; terrain.look(above); show(); };
  input('spot').oninput = show;
  $('viewSide').onclick = () => look(false);
  $('viewAbove').onclick = () => look(true);
  show();
  return terrain.draw;
}

/** Section 3: Newton's method on the KKT conditions, one step per click. */
export function newtonFigure() {
  const { path } = circle.newton([-0.1, 0.5], [], { tol: 1e-4 }), { px, plot } = plotWindow(540, 400, [-0.25, 0.4], 700);
  let n = 0;
  const show = () => {
    const p = plot(), last = n === path.length - 1;
    p.polyline(path.slice(0, n + 1).map(s => px(s.z)), { stroke: ORANGE, 'stroke-width': 2.5 });
    path.slice(0, n).forEach(s => p.dot(px(s.z), 4, { fill: ORANGE }));
    const at = px(path[n].z);
    p.dot(at, 7, { fill: last ? GREEN : WHITE, stroke: '#000', 'stroke-width': 2 });
    p.small(at[0] + (n === 1 ? -14 : 14), at[1] + (n > 1 ? 20 : 5), last ? 'solution' : n ? 'new guess' : 'first guess', n === 1 ? 'end' : 'start', last ? 'g' : '');
    $('newtonFig').innerHTML = p.markup();
    $('newtonRows').innerHTML = path.map((s, i) => row(i > n ? ['', '', ''] : [`(${fixed(s.z[0], 3)}, ${fixed(s.z[1], 3)})`, fixed(s.z[2], 3), num(s.residual)], i)).join('');
    $('newtonNext').textContent = last ? 'Start again' : 'Next step';
  };
  $('newtonNext').onclick = () => { n = (n + 1) % path.length; show(); };
  show();
}

/** Section 4: root of r(z) = atan z, with and without a line search. */
export function lineSearchFigure() {
  const ROWS = 5, LIMIT = 6, X = (z: number) => 270 + 40 * z, Y = (r: number) => 150 - 72 * r;
  const run = (search: boolean) => {
    const steps = [{ z: 1.5, alpha: 1, full: 0 }];
    while (steps.length < ROWS && abs(atan(steps[steps.length - 1].z)) > 1e-9) {
      const { z } = steps[steps.length - 1], d = -atan(z) * (1 + z * z);
      let alpha = 1;
      while (search && abs(atan(z + alpha * d)) >= abs(atan(z))) alpha /= 2;
      steps.push({ z: z + alpha * d, alpha, full: z + d });
    }
    return steps;
  };
  let search = false, n = 0;
  const show = () => {
    const steps = run(search), p = pen(), { z } = steps[n], next = steps[n + 1], last = n === steps.length - 1, out = abs(z) > LIMIT, inside = (v: number) => max(-LIMIT, min(LIMIT, v));
    p.line([X(-LIMIT), Y(0)], [X(LIMIT), Y(0)], { stroke: '#777' });
    p.line([X(0), Y(1.9)], [X(0), Y(-1.9)], { stroke: '#555' });
    [-4, -2, 2, 4].forEach(v => p.small(X(v), Y(0) + 20, signed(v)));
    p.small(X(LIMIT), Y(0) - 10, 'guess z', 'end');
    p.small(X(0) + 10, Y(1.9) + 6, 'residual r', 'start');
    p.polyline(spread(-LIMIT, LIMIT, 80).map((v): Point => [X(v), Y(atan(v))]), { stroke: '#8a8a8a', 'stroke-width': 5, opacity: 0.6 });
    if (next && !out) {
      const r = atan(z), end = inside(next.full);
      p.line([X(z), Y(r)], [X(end), Y(r * (1 - (end - z) / (next.full - z)))], { stroke: ORANGE, 'stroke-width': 2.5 });
      p.line([X(z), Y(0)], [X(z), Y(r)], { stroke: WHITE, 'stroke-dasharray': '3 4' });
      if (next.alpha < 1) {
        p.dot([X(next.full), Y(0)], 5, { fill: '#111', stroke: GREY, 'stroke-width': 2 });
        p.line([X(next.full), Y(0)], [X(next.full), Y(atan(next.full))], { stroke: GREY, 'stroke-dasharray': '3 4' });
        p.small(X(next.full) - 10, Y(0) - 12, 'full step, rejected', 'end');
      }
      if (abs(next.z) <= LIMIT) {
        p.dot([X(next.z), Y(0)], 6, { fill: ORANGE });
        if (abs(next.z - z) > 0.5) p.small(X(next.z) + (search ? 8 : 0), Y(0) + (next.z < 0 && !search ? -12 : 38), 'next guess', search ? 'start' : 'middle');
      } else p.small(X(LIMIT), Y(1.9) + 6, `next guess: ${fixed(next.z, 0)}, off the plot`, 'end');
    }
    if (!out) p.dot([X(z), Y(atan(z))], 6, { fill: last || abs(z) < 1e-3 ? GREEN : WHITE });
    else p.small(X(LIMIT), Y(1.9) + 6, `z = ${fixed(z, 0)}, off the plot`, 'end');
    $('searchFig').innerHTML = p.markup();
    $('searchRows').innerHTML = Array.from({ length: ROWS }, (_, i) => row(i > n || !steps[i] ? ['', '', ''] : [i ? String(steps[i].alpha) : '', abs(steps[i].z) < 1e-3 ? num(steps[i].z) : fixed(steps[i].z, 3), num(abs(atan(steps[i].z)))], i)).join('');
    $('searchNext').textContent = last ? 'Start again' : 'Next step';
    $('searchOff').setAttribute('aria-pressed', String(!search));
    $('searchOn').setAttribute('aria-pressed', String(search));
    $('searchNext').dataset.count = String(steps.length);
  };
  $('searchNext').onclick = () => { n = (n + 1) % +$('searchNext').dataset.count!; show(); };
  $('searchOff').onclick = () => { search = false; n = 0; show(); };
  $('searchOn').onclick = () => { search = true; n = 0; show(); };
  show();
}

/** Residual at every iteration for both Hessians, on a log axis. */
export function convergence(id: string, full: Result, gauss: Result, tol: number, width: number, height: number) {
  const p = pen(), steps = (r: Result) => r.path.length - 1, longest = max(steps(full), steps(gauss), 6), every = [1, 2, 5, 10, 20].find(k => longest / k <= 8)!;
  const all = [...full.path, ...gauss.path].map(s => Math.log10(max(s.residual, 1e-12))), top = Math.ceil(max(...all)), bottom = Math.floor(min(...all, Math.log10(tol)));
  const X = (k: number) => 52 + (k / longest) * (width - 72), Y = (e: number) => 14 + ((top - e) / (top - bottom)) * (height - 58);
  const gap = Math.ceil((top - bottom) / 6);
  for (let e = top; e >= bottom; e -= gap) { p.line([52, Y(e)], [width - 20, Y(e)], { stroke: '#262626' }); p.small(44, Y(e) + 4, pow(e), 'end'); }
  for (let k = 0; k <= longest; k += every) p.small(X(k), height - 24, k);
  p.small((52 + width - 20) / 2, height - 5, 'iteration');
  p.line([52, Y(Math.log10(tol))], [width - 20, Y(Math.log10(tol))], { stroke: GREEN, 'stroke-dasharray': '5 5' });
  p.small(58, Y(Math.log10(tol)) - 6, 'solved', 'start', 'g');
  for (const [r, color] of [[gauss, BLUE], [full, ORANGE]] as const) {
    const points = r.path.map((s, k): Point => [X(k), Y(Math.log10(max(s.residual, 1e-12)))]);
    p.polyline(points, { stroke: color, 'stroke-width': 2.5 });
    points.forEach(q => p.dot(q, longest > 25 ? 2.5 : 4, { fill: color }));
  }
  $(id).innerHTML = p.markup();
}
export const steps = (r: Result) => (r.converged ? `${r.path.length - 1} steps` : 'fails');

export function hessianFigure() {
  const solve = (gaussNewton: boolean) => circle.newton([-0.1, 0.5], [], { tol: 1e-4, gaussNewton }), full = solve(false), gauss = solve(true);
  convergence('hessianFig', full, gauss, 1e-4, 540, 420);
  $('hessianFull').textContent = steps(full);
  $('hessianGauss').textContent = steps(gauss);
}

/** Section 6: the balance point that Newton's method finds from a tilted pole. */
export function cartpoleFigure() {
  const O: Point = [270, 215], LENGTH = 150, tip = (a: number): Point => [O[0] + LENGTH * sin(a), O[1] - LENGTH * cos(a)];
  const show = () => {
    const degrees = +input('tilt').value, guess = (degrees * PI) / 180, { path, converged } = balance([0, 0, guess, 0, 0], [0, 0, guess, 0], { tol: 1e-10 });
    const p = pen(), end = path[path.length - 1].z[2];
    p.line([30, O[1] + 16], [510, O[1] + 16], { stroke: '#333' });
    path.slice(1, -1).forEach(s => p.line(O, tip(s.z[2]), { stroke: GREY, 'stroke-width': 1.5, opacity: 0.45 }));
    const pole = (a: number, color: string, name: string, extra: string) => {
      const t = tip(a), left = sin(a) < -0.02;
      p.line(O, t, { stroke: color, 'stroke-width': 4 });
      p.dot(t, 9, { fill: color });
      p.small(t[0] + (left ? -16 : 16), t[1] + 5, name, left ? 'end' : 'start', extra);
    };
    pole(guess, WHITE, converged && path.length === 1 ? '' : 'guess', '');
    if (converged) {
      pole(end, GREEN, '', 'g');
      p.small(tip(end)[0] - 16, tip(end)[1] + 5, 'balance point', 'end', 'g');
    }
    p.add('rect', { x: O[0] - 38, y: O[1] - 16, width: 76, height: 32, rx: 6 });
    $('cartpoleFig').innerHTML = p.markup();
    $('tiltv').textContent = `${degrees}°`;
    $('cartpoleNow').textContent = !converged ? 'No solution: level with the ground, the line search finds no better point.'
      : path.length === 1 ? 'The guess is already a balance point.'
      : `${cos(end) > 0 ? 'Upright' : 'Hanging'}, found in ${path.length - 1} steps. The thin lines are the guesses in between.`;
  };
  input('tilt').oninput = show;
  show();
}
