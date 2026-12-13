/** A leg with two joints, seen from the side. Angles are positive forward, places are [forward, up] from the hip. */
import type { Point } from '../../lib/svg';

export type Angles = [hip: number, knee: number];
export const L1 = 0.0787, L2 = 0.0787;
const { acos, atan2, cos, hypot, sin, sqrt } = Math;

export const kneeAt = ([q1]: Angles): Point => [L1 * sin(q1), -L1 * cos(q1)];
export const footAt = ([q1, q2]: Angles): Point => [L1 * sin(q1) + L2 * sin(q1 + q2), -L1 * cos(q1) - L2 * cos(q1 + q2)];

/** The angles that put the foot at `place`, with the knee behind the leg or in front of it. Null when the leg is too short. */
export function anglesFor([x, z]: Point, behind: boolean): Angles | null {
  const far = hypot(x, z);
  if (far > L1 + L2) return null;
  const knee = (behind ? 1 : -1) * 2 * acos(far / (L1 + L2));
  return [atan2(x, -z) - knee / 2, knee];
}

export function columns([q1, q2]: Angles): [hip: Point, knee: Point] {
  const shank: Point = [L2 * cos(q1 + q2), L2 * sin(q1 + q2)];
  return [[L1 * cos(q1) + shank[0], L1 * sin(q1) + shank[1]], shank];
}

/** The turn that brings the foot closer to `target`, where `damping` (m) makes large turns expensive. */
export function turnToward(q: Angles, target: Point, damping: number): Angles {
  const [a, b] = columns(q), foot = footAt(q), e = [target[0] - foot[0], target[1] - foot[1]];
  const A = a[0] ** 2 + a[1] ** 2 + damping ** 2, B = a[0] * b[0] + a[1] * b[1], C = b[0] ** 2 + b[1] ** 2 + damping ** 2;
  const r = a[0] * e[0] + a[1] * e[1], s = b[0] * e[0] + b[1] * e[1], d = A * C - B * B;
  return [(C * r - B * s) / d, (A * s - B * r) / d];
}

export function limited([a, b]: Angles, most: number): Angles {
  const size = sqrt(a * a + b * b), k = size > most ? most / size : 1;
  return [a * k, b * k];
}
