import { canvas, path, segment } from '../../lib/canvas';
import type { Point } from '../../lib/svg';
import { CALF_LIMIT, TARGET } from './robot';

export const WINDOW = 5;

/** The calf angle over the last seconds. `history` holds time and angle. */
export function drawAngle(history: Point[], time: number) {
  const { g, w, h } = canvas('plot'), from = Math.max(0, time - WINDOW);
  const X = (t: number) => ((t - from) / WINDOW) * w, Y = (q: number) => 6 + (-q / 3.6) * (h - 12);
  g.textAlign = 'right';
  g.lineWidth = 1;
  g.setLineDash([5, 5]);
  for (const [q, name, color] of [[TARGET[1], 'target', '#76b900'], [CALF_LIMIT, 'joint limit', '#8a8a8a']] as const) {
    g.strokeStyle = g.fillStyle = color;
    segment(g, [0, Y(q)], [w, Y(q)]);
    g.fillText(name, w, Y(q) - 5);
  }
  path(g, { color: '#fff' }, history.map(([t, q]) => [X(t), Y(q)]));
}
