import { $ } from './dom';
import { signed } from './format';

export const MAX_TORQUE = 23.7;

/** Updates the bars of TorqueBars.astro. */
export function drawTorque(torque: ArrayLike<number>) {
  ['thigh', 'calf'].forEach((id, i) => {
    const t = torque[i], bar = $(id), fill = bar.querySelector('i')!, part = Math.min(1, Math.abs(t) / MAX_TORQUE) * 50;
    bar.classList.toggle('max', Math.abs(t) > MAX_TORQUE - 0.05);
    bar.querySelector('output')!.textContent = `${signed(t.toFixed(1))} Nm`;
    fill.style.left = `${t < 0 ? 50 - part : 50}%`;
    fill.style.width = `${part}%`;
  });
}
