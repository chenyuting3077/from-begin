/** Draws the cart-pole on a canvas. */
import { disc, segment } from '../../lib/canvas';
import type { Point } from '../../lib/svg';
import { LENGTH, RADIUS } from './pendulum';

const { sin, cos } = Math;

/** `axle` is the wheel centre on the canvas, `k` the pixels per metre. */
export function drawCartPole(g: CanvasRenderingContext2D, [x, y]: Point, k: number, [s, tilt]: number[], color: string) {
  const top: Point = [x + k * LENGTH * sin(tilt), y - k * LENGTH * cos(tilt)], turn = s / RADIUS, spoke: Point = [k * RADIUS * 0.8 * sin(turn), -k * RADIUS * 0.8 * cos(turn)];
  g.fillStyle = '#24272b'; g.strokeStyle = '#666'; g.lineWidth = 2; disc(g, [x, y], k * RADIUS, true);
  segment(g, [x - spoke[0], y - spoke[1]], [x + spoke[0], y + spoke[1]]);
  g.strokeStyle = g.fillStyle = color; g.lineWidth = 5; segment(g, [x, y], top);
  disc(g, [x, y], 4); disc(g, top, 11);
}
