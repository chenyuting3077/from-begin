import { canvas, path, segment } from '../../lib/canvas';
import { $ } from '../../lib/dom';
import { signed } from '../../lib/format';
import type { Point } from '../../lib/svg';
import { CALF_LIMIT, MAX_TORQUE, TARGET } from './robot';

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

/** One bar per motor of the left leg. */
export function drawTorque(torque: ArrayLike<number>) {
  ['thigh', 'calf'].forEach((id, i) => {
    const t = torque[i], bar = $(id), fill = bar.querySelector('i')!, part = Math.min(1, Math.abs(t) / MAX_TORQUE) * 50;
    bar.classList.toggle('max', Math.abs(t) > MAX_TORQUE - 0.05);
    bar.querySelector('output')!.textContent = `${signed(t.toFixed(1))} Nm`;
    fill.style.left = `${t < 0 ? 50 - part : 50}%`;
    fill.style.width = `${part}%`;
  });
}
