/** Labels, arrows and measures for figures on a canvas. */
import { disc, font, segment } from './canvas';
import { GREY } from './colors';
import { $ } from './dom';
import type { Point } from './svg';

type Ctx = CanvasRenderingContext2D;

export const label = (g: Ctx, text: string, [x, y]: Point, color: string, align: CanvasTextAlign = 'center') => {
  g.font = font(14, '700'); g.textAlign = align; g.textBaseline = 'middle';
  g.lineWidth = 4; g.strokeStyle = '#111'; g.strokeText(text, x, y);
  g.fillStyle = color; g.fillText(text, x, y);
};
/** Words followed by symbols of the equations, such as `c`, `p^B` or `q_1 + q_2`; `dots` marks the second derivative. */
export function named(g: Ctx, words: string, symbols: string, [x, y]: Point, color: string, dots = false) {
  const math = (size: number) => `italic 700 ${size}px KaTeX_Math, serif`, runs: [font: string, text: string, down: number][] = words ? [[font(14, '700'), `${words} `, 0]] : [];
  for (const [whole, main, mark, script] of symbols.matchAll(/[ +]+|([^ +_^])(?:([_^])(\w+))?/g)) {
    if (!main) { runs.push([font(16, '700'), whole, 0]); continue; }
    runs.push([math(20), main, -1]);
    if (script) runs.push([/\d/.test(script) ? font(13, '700') : math(14), script, mark === '^' ? -9 : 6]);
  }
  const widths = runs.map(([f, t]) => { g.font = f; return g.measureText(t).width; });
  let at = x - widths.reduce((sum, w) => sum + w, 0) / 2;
  g.textAlign = 'left'; g.textBaseline = 'middle'; g.lineWidth = 4; g.strokeStyle = '#111'; g.fillStyle = color;
  runs.forEach(([f, t, down], i) => {
    g.font = f; g.strokeText(t, at, y + down); g.fillText(t, at, y + down);
    if (dots && i === runs.length - 1) [0.4, 0.95].forEach(part => disc(g, [at + widths[i] * part, y - 9], 1.6));
    at += widths[i];
  });
}
/** A thin line with end marks that measures a length. */
export function measure(g: Ctx, a: Point, b: Point) {
  const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n: Point = [(-5 * (b[1] - a[1])) / d, (5 * (b[0] - a[0])) / d];
  g.strokeStyle = GREY; g.lineWidth = 1.5; segment(g, a, b);
  [a, b].forEach(e => segment(g, [e[0] - n[0], e[1] - n[1]], [e[0] + n[0], e[1] + n[1]]));
}
export function arrow(g: Ctx, from: Point, to: Point, color: string) {
  const dx = to[0] - from[0], dy = to[1] - from[1], d = Math.hypot(dx, dy);
  if (d < 4) return;
  const u = [dx / d, dy / d], head = Math.min(13, d), b: Point = [to[0] - u[0] * head, to[1] - u[1] * head], w = head * 0.45;
  g.strokeStyle = g.fillStyle = color; g.lineWidth = 4; segment(g, from, b);
  g.beginPath(); g.moveTo(...to); g.lineTo(b[0] - u[1] * w, b[1] + u[0] * w); g.lineTo(b[0] + u[1] * w, b[1] - u[0] * w); g.fill();
}
/** Marks the first of two buttons as chosen. */
export const press = (on: string, off: string) => { $(on).setAttribute('aria-pressed', 'true'); $(off).setAttribute('aria-pressed', 'false'); };
