/** A walk that repeats for ever: which foot is down, where the ground pushes, and how the body and the feet move. */
export interface Gait {
  /** How far each step moves the robot (m). */
  step: number;
  /** Time on one foot, and on both, in each step (s). */
  single: number;
  double: number;
  /** How high the free foot rises (m). */
  lift: number;
}
export type Axis = 'x' | 'y';

export const GRAVITY = 9.81, HEIGHT = 0.2, OMEGA = Math.sqrt(GRAVITY / HEIGHT);
/** Distance between the middle of the two feet, and the size of a foot. */
export const SPACING = 0.16, FOOT = { length: 0.06, width: 0.045 };
export const DEFAULT: Gait = { step: 0.02, single: 0.17, double: 0.034, lift: 0.04 };
const { cosh, sinh, exp, floor } = Math;

export const stepTime = (gait: Gait) => gait.single + gait.double;

/** Position and speed of the body after `t` seconds while the ground keeps pushing at `push`. */
export const pendulum = (position: number, speed: number, push: number, t: number): [position: number, speed: number] => {
  const e = position - push, C = cosh(OMEGA * t), D = sinh(OMEGA * t);
  return [push + C * e + (D * speed) / OMEGA, OMEGA * D * e + C * speed];
};

/** How far the free foot has come, from 0 to 1, and how high it is, at the part `u` of its flight. */
export const swing = (u: number, lift: number) => ({ along: u * u * (3 - 2 * u), up: 16 * lift * (u * (1 - u)) ** 2 });

/** One of the two parts of the motion, e^(wt) and e^(−wt), while the push rests at `a` and then moves evenly from `a` to `b`. */
function part(start: number, w: number, a: number, b: number, { single, double }: Gait, t: number) {
  if (t <= single) return a + (start - a) * exp(w * t);
  const z = a + (start - a) * exp(w * single), rate = (b - a) / double, lag = rate / w, s = t - single;
  return a + rate * s + lag + (z - a - lag) * exp(w * s);
}

/** The only start of a step for which the motion repeats in every step: shifted by `shift`, and mirrored if `sign` is −1. */
function repeat(w: number, a: number, b: number, gait: Gait, sign: number, shift: number) {
  const T = stepTime(gait);
  return (shift - part(0, w, a, b, gait, T)) / (exp(w * T) - sign);
}

/** Body position and speed along one axis in step `k`, `t` seconds after the step began. */
function body(gait: Gait, axis: Axis, k: number, t: number): [position: number, speed: number] {
  const [a, b, sign, shift] = axis === 'x' ? [0, gait.step, 1, gait.step] : [sideOf(k), -sideOf(k), -1, 0], at = axis === 'x' ? k * gait.step : 0;
  const [grows, fades] = [OMEGA, -OMEGA].map(w => part(repeat(w, a, b, gait, sign, shift), w, a, b, gait, t));
  return [at + (grows + fades) / 2, (OMEGA * (grows - fades)) / 2];
}

/** y of the foot that carries step `k`: left on even steps. */
const sideOf = (k: number) => (k % 2 ? -1 : 1) * (SPACING / 2);

/** Everything at time `t`. Feet: 0 is left, 1 is right. */
export function walk(gait: Gait, t: number) {
  const T = stepTime(gait), k = floor(t / T + 1e-9), s = Math.max(0, t - k * T), carrying = Math.abs(k % 2), both = s >= gait.single;
  const { along, up } = swing(Math.min(1, s / gait.single), gait.lift), moved = both ? (s - gait.single) / gait.double : 0;
  const feet = [0, 1].map(side => side === carrying
    ? { x: k * gait.step, y: sideOf(side), z: 0, down: true }
    : { x: (k - 1 + 2 * along) * gait.step, y: sideOf(side), z: both ? 0 : up, down: both });
  const [x, vx] = body(gait, 'x', k, s), [y, vy] = body(gait, 'y', k, s);
  return { k, both, feet, body: { x, y, vx, vy }, push: { x: (k + moved) * gait.step, y: sideOf(k) * (1 - 2 * moved) } };
}
