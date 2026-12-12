/** The contour plot of the small problem: a cost, and a circle to stay on. */
import { contour } from '../../lib/contours';
import { pen, type Point } from '../../lib/svg';
import { RADIUS, circle } from './problems';

export const WHITE = '#fff', GREEN = '#76b900', ORANGE = '#e0662f', GREY = '#a3a3a3', BLUE = '#4a8fe7';
/** Where the cost is lowest without the circle, found by a grid search. */
const LOWEST = [-0.516, 0.575];
/** The costs that get a line. */
export const LEVELS = [-0.1, 0, 0.25, 0.75, 1.5, 2.5, 4, 6, 8.5];
export const cost = (x: number, y: number) => circle.cost([x, y])[0];
let cache: [Point, Point][][] | undefined;
/** Line segments of equal cost, one list per level. */
export const contours = () => (cache ??= LEVELS.map(level => contour(cost, level, 0.85)));

/** A window of `width` × `height` around `centre`, with `scale` pixels per unit. Lines end `reach` from the centre. */
export function plotWindow(width: number, height: number, centre: Point, scale: number, reach = Infinity) {
  const px = ([x, y]: number[]): Point => [width / 2 + scale * (x - centre[0]), height / 2 - scale * (y - centre[1])];
  const p = pen(), rounded = (q: Point) => px(q).map(v => v.toFixed(1));
  contours().forEach((segments, i) => {
    const d = segments.filter(([[x, y]]) => Math.hypot(x - centre[0], y - centre[1]) < reach).map(([a, b]) => `M${rounded(a)}L${rounded(b)}`).join('');
    p.add('path', { d, stroke: '#fff', 'stroke-opacity': 0.42 - 0.04 * i, fill: 'none' });
  });
  const [x, y] = px([0, 0]), low = px(LOWEST);
  p.add('circle', { cx: x, cy: y, r: RADIUS * scale, fill: 'none', stroke: BLUE, 'stroke-width': 3 });
  p.small(x, y + RADIUS * scale + 22, 'constraint c(y) = 0');
  p.dot(low, 3, { fill: GREY });
  p.small(low[0], low[1] - 9, 'lowest cost');
  const background = p.markup();
  return { px, plot: () => { const q = pen(); return { ...q, markup: () => background + q.markup() }; } };
}

/** An arrow with its own head, so that every arrow can have its own colour. */
export function arrow(p: ReturnType<typeof pen>, from: Point, to: Point, color: string, width = 3) {
  const dx = to[0] - from[0], dy = to[1] - from[1], d = Math.hypot(dx, dy);
  if (d < 4) return;
  const u = [dx / d, dy / d], head = Math.min(13, d), b: Point = [to[0] - u[0] * head, to[1] - u[1] * head], w = head * 0.42;
  p.line(from, b, { stroke: color, 'stroke-width': width });
  p.add('polygon', { points: `${to} ${b[0] - u[1] * w},${b[1] + u[0] * w} ${b[0] + u[1] * w},${b[1] - u[0] * w}`, fill: color });
}
