import type { Dynamics, Method, Vec } from './integrators';

export interface System {
  x0: Vec;
  f: Dynamics;
  energy: (x: Vec) => number;
}

export const G = 9.8;
const { sin, cos, abs, max, PI } = Math;

/** Two 1 kg point masses on massless 1 m rods. State: θ1, θ1', θ2, θ2'. */
export const pendulum: System = {
  x0: [PI / 1.6, 0, PI / 1.8, 0],
  f([a, u, b, v]) {
    const c = cos(a - b), s = sin(a - b), den = 1 + s * s;
    return [u, (G * sin(b) * c - s * (c * u * u + v * v) - 2 * G * sin(a)) / den, v, (2 * (u * u * s - G * sin(b) + G * sin(a) * c) + v * v * s * c) / den];
  },
  energy: ([a, u, b, v]) => u * u + 0.5 * v * v + u * v * cos(a - b) + 2 * G * (2 - cos(a)) - G * cos(b),
};

/** A 1 kg cart with a 0.1 kg point mass on a 1 m pole. State: position, speed, angle from upright, angular speed. */
export const cartpole: System = {
  x0: [0, 0, 0.1, 0],
  f([, v, a, w]) {
    const s = sin(a), c = cos(a), acc = (0.1 * s * (w * w - G * c)) / (1 + 0.1 * s * s);
    return [v, acc, w, G * s - c * acc];
  },
  energy: ([, v, a, w]) => 0.55 * v * v + 0.05 * w * w + 0.1 * v * w * cos(a) + 0.1 * G * cos(a),
};

export const STIFF_RATE = 1000;
export const stiff: Dynamics = ([x]) => [-STIFF_RATE * x];

/** Maximum energy error of the double pendulum over 2 s. */
export function energyError(m: Method, h: number) {
  let x = pendulum.x0, worst = 0;
  const e0 = pendulum.energy(x);
  for (let i = Math.floor(2 / h + 1e-10); i > 0; i--) {
    const next = m.step(pendulum.f, x, h);
    if (!next) return NaN;
    x = next;
    worst = max(worst, abs(pendulum.energy(x) - e0));
  }
  return worst;
}
