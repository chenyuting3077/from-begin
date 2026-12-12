/** The two interactive figures that explain Newton's method. */
import { $ } from '../../lib/dom';
import { num, signed } from '../../lib/format';
import { pen, spread, type Point } from '../../lib/svg';
import { METHODS, type Vec } from './integrators';

const ORANGE = METHODS[3].color, GREEN = '#76b900', GREY = '#a3a3a3';

function springFigure() {
  const h = 0.5, start: Vec = [1, 0], f = ([x, v]: Vec): Vec => [v, -x];
  const X = (x: number) => 84 + 270 * x, Y = (v: number) => 164 - 270 * v, at = ([x, v]: Vec): Point => [X(x), Y(v)];
  const value = (c: number) => signed((Math.abs(c) < 0.005 ? 0 : c).toFixed(2)), pair = (p: Vec) => `(${p.map(value).join(', ')})`;
  const landing = (q: Vec) => start.map((c, i) => c + h * f(q)[i]), residual = (q: Vec) => landing(q).map((c, i) => c - q[i]);
  // -J⁻¹ r, with J = h ∂f/∂x - I = [[-1, h], [-h, -1]]
  const r = residual(start), move = [r[0] + h * r[1], r[1] - h * r[0]].map(c => c / (1 + h * h)), solved = start.map((c, i) => c + move[i]);
  const items = [...document.querySelectorAll('#newtonSteps li')];
  const values = [
    `guess = ${pair(start)}`,
    `derivative = ${pair(f(start))}, lands at ${pair(landing(start))}, r = ${pair(r)}`,
    `move = ${pair(move)}, new guess = ${pair(solved)}`,
    `derivative = ${pair(f(solved))}, lands at ${pair(landing(solved))}, r = ${pair(residual(solved))}`,
  ];
  let stage = 0;

  const show = () => {
    const p = pen(), done = stage === 3, guess = stage < 2 ? start : solved, ring = done ? GREEN : '#fff';
    const g = at(guess), s = at(start), l = at(landing(guess));
    // shared axes, and a guide from each block to its point
    p.line([X(0), 14], [X(0), 312], { stroke: '#555' });
    p.line([X(0), Y(0)], [X(1.1), Y(0)], { stroke: '#555' });
    p.small(X(0), 328, 'x = 0, at rest');
    p.small(X(1), 328, 'x = 1');
    p.small(X(1.1) + 8, Y(0) + 4, 'position x', 'start');
    p.small(X(0) - 8, Y(0) + 4, '0', 'end');
    p.small(X(0) - 8, Y(-0.5) + 4, '−0.5', 'end');
    p.add('text', { x: 26, y: Y(-0.25), class: 'small', transform: `rotate(-90 26 ${Y(-0.25)})` }, 'velocity v');
    p.line([X(1), 36], [X(1), 312], { stroke: '#777', 'stroke-dasharray': '2 5' });
    p.line([g[0], 98], g, { stroke: ring, 'stroke-dasharray': '2 5' });

    const block = (name: string, [x, v]: Vec, y: number, fill: string, stroke: string) => {
      const left = X(x) - 22, coil = (k: number): Point => [22 + ((left - 32) * (k - 1)) / 19, y + (k < 2 || k > 19 ? 0 : k % 2 ? 7 : -7)];
      p.line([12, y - 22], [12, y + 18], { stroke: GREY, 'stroke-width': 3 });
      p.polyline([[12, y], ...spread(1, 20, 19).map(coil), [left, y]], { stroke: GREY, 'stroke-width': 1.5 });
      p.add('rect', { x: left, y: y - 16, width: 44, height: 32, rx: 6 });
      p.dot([X(x), y], 6, { fill, stroke, 'stroke-width': 2 });
      if (Math.abs(v) > 0.005) {
        p.line([X(x), y - 25], [X(x) + v * 130, y - 25], { class: 'int', 'marker-end': 'url(#ag)' });
        p.small(X(x) + 10, y - 21, 'v', 'middle', 'g');
      }
      p.add('text', { x: 400, y: y - 2, style: 'text-anchor:start' }, name);
      p.small(400, y + 16, `x = ${value(x)}, v = ${value(v)}`, 'start');
    };
    block('Start', start, 36, '#fff', '#fff');
    block(done ? 'End point' : stage === 2 ? 'New guess' : 'Guess', guess, 98, '#111', ring);

    if (stage === 1 || done) {
      p.line(s, l, { stroke: ORANGE, 'stroke-width': 2.5 });
      p.dot(l, 5, { fill: ORANGE });
    }
    if (stage === 1) {
      const x = s[0] - 18;
      p.small(l[0] + 12, l[1] + 5, 'lands', 'start');
      p.polyline([[x + 6, s[1]], [x, s[1]], [x, l[1]], [x + 6, l[1]]], { stroke: '#fff', 'stroke-width': 1.5 });
      p.small(x - 8, (s[1] + l[1]) / 2 + 4, 'residual', 'end');
    }
    if (stage === 2) {
      const len = Math.hypot(g[0] - s[0], g[1] - s[1]), tip: Point = [g[0] - ((g[0] - s[0]) / len) * 11, g[1] - ((g[1] - s[1]) / len) * 11];
      p.line(s, tip, { class: 'int', 'marker-end': 'url(#ag)' });
      p.small((s[0] + g[0]) / 2 - 14, (s[1] + g[1]) / 2, 'move', 'end', 'g');
    }
    p.dot(s, 6, { fill: '#fff' });
    p.small(s[0] + 10, s[1] - 8, 'start', 'start');
    p.dot(g, 9, { fill: 'none', stroke: ring, 'stroke-width': 2 });
    p.small(g[0] - 15, g[1] + (stage < 2 ? -8 : 5), done ? 'end point' : stage === 2 ? 'new guess' : 'guess', 'end', done ? 'g' : '');

    $('guessFig').innerHTML = p.markup();
    items.forEach((li, i) => li.classList.toggle('on', i === stage));
    const name = document.createElement('strong');
    name.textContent = `${stage + 1}. ${items[stage].querySelector('strong')!.textContent}: `;
    $('guessNow').replaceChildren(name, values[stage]);
    $('guessNext').textContent = done ? 'Start again' : 'Next step';
  };
  $('guessNext').onclick = () => { stage = (stage + 1) % 4; show(); };
  show();
}

/** The Backward Euler residual of x' = -3x³ with x = 1 and h = 1. */
function tangentFigure() {
  const res = (x: number) => 1 - 3 * x ** 3 - x, slope = (x: number) => -1 - 9 * x * x;
  const X = (x: number) => 60 + 420 * x, Y = (r: number) => 102 - 85 * r, guesses = [1];
  for (let x = 1; Math.abs(res(x)) > 1e-4; ) { x -= res(x) / slope(x); guesses.push(x); }
  let n = 0;

  const show = () => {
    const p = pen(), x = guesses[n], next: number | undefined = guesses[n + 1], last = next === undefined;
    p.line([X(0), 10], [X(0), 370], { stroke: '#555' });
    p.line([X(0), Y(0)], [X(1.08), Y(0)], { stroke: '#777' });
    [1, 0, -1, -2, -3].forEach(r => p.small(X(0) - 8, Y(r) + 4, signed(r), 'end'));
    [0, 0.5, 1].forEach(v => p.small(X(v), 390, v));
    p.small(X(0.5), 412, 'guess');
    p.small(X(0) + 10, 360, 'residual r', 'start');
    p.polyline(spread(0, 40 / 39, 40).map((v): Point => [X(v), Y(res(v))]), { stroke: '#8a8a8a', 'stroke-width': 5, opacity: 0.6 });
    if (last) {
      p.small(X(x) + 4, Y(0) - 12, 'r = 0', 'start', 'g');
      p.dot([X(x), Y(0)], 7, { fill: 'none', stroke: GREEN, 'stroke-width': 2.5 });
    } else {
      p.line([X(x), Y(0)], [X(x), Y(res(x))], { stroke: '#fff', 'stroke-dasharray': '3 4' });
      p.line([X(x), Y(res(x))], [X(next), Y(0)], { stroke: ORANGE, 'stroke-width': 2.5 });
      p.dot([X(x), Y(res(x))], 5, { fill: '#fff' });
      p.dot([X(next), Y(0)], 5, { fill: ORANGE });
      p.small(X(next) + 2, Y(0) - 12, 'next guess', 'start');
    }
    $('newtonFig').innerHTML = p.markup();
    $('newtonRows').innerHTML = guesses
      .map((v, k) => `<tr><th>${k + 1}</th><td class="num">${k > n ? '&nbsp;' : v.toFixed(4)}</td><td class="num">${k > n ? '' : num(res(v))}</td></tr>`)
      .join('');
    $('newtonNext').textContent = last ? 'Start again' : 'Next guess';
  };
  $('newtonNext').onclick = () => { n = (n + 1) % guesses.length; show(); };
  show();
}

springFigure();
tangentFigure();
