/** Model predictive control of the cart-pole: the plan with the lowest cost that stays inside the limits. */
import { discrete, step as short } from '../lqr/pendulum';

type Matrix = number[][];
const S = [0, 1, 2, 3], { A: a, B: b } = discrete, { abs, max, min } = Math;

/** Time between two commands. The plant of lecture 4 moves in steps of half that. */
export const DT = 0.02;
export const A: Matrix = S.map(i => S.map(j => S.reduce((sum, k) => sum + a[i][k] * a[k][j], 0)));
export const B = S.map(i => b[i] + S.reduce((sum, k) => sum + a[i][k] * b[k], 0));
export const step = (x: number[], u: number) => short(short(x, u), u);
export const predict = (x: number[], u: number) => S.map(i => B[i] * u + S.reduce((sum, j) => sum + A[i][j] * x[j], 0));

export interface Problem {
  /** Diagonal of Q, the price R of torque, and the cost-to-go P after the last step. */
  q: number[]; r: number; P: Matrix;
  /** Gain of LQR, for the first guess of the solver. */
  K: number[];
  N: number;
  /** Largest size of each state and of the torque; Infinity for no limit. */
  xMax: number[]; uMax: number;
  /** Price of breaking a state limit. Infinity keeps it hard. */
  soft?: number;
}
export interface Plan { x: number[][]; u: number[]; iterations: number }

/** Feedback and value of one step of the Riccati recursion, for a cost with linear terms. */
function backward(Q: Matrix, g: number[], R: number, h: number, V: Matrix, v: number[]) {
  const VB = S.map(i => S.reduce((sum, j) => sum + V[i][j] * B[j], 0)), size = R + S.reduce((sum, i) => sum + B[i] * VB[i], 0);
  const VA = S.map(i => S.map(j => S.reduce((sum, k) => sum + V[i][k] * A[k][j], 0)));
  const K = S.map(j => S.reduce((sum, i) => sum + VB[i] * A[i][j], 0) / size), k = (h + S.reduce((sum, i) => sum + B[i] * v[i], 0)) / size;
  const next = S.map(i => S.map(j => Q[i][j] + S.reduce((sum, l) => sum + A[l][i] * VA[l][j], 0) - size * K[i] * K[j]));
  return { K, k, V: S.map(i => S.map(j => (next[i][j] + next[j][i]) / 2)), v: S.map(i => g[i] + S.reduce((sum, l) => sum + A[l][i] * v[l], 0) - size * K[i] * k) };
}

const diagonal = (d: number[]) => S.map(i => S.map(j => (i === j ? d[i] : 0)));

export function lqr(q: number[], r: number) {
  let V = diagonal(q), K = [0, 0, 0, 0];
  for (let n = 0; n < 5000; n++) {
    const next = backward(diagonal(q), [0, 0, 0, 0], r, 0, V, [0, 0, 0, 0]), change = max(...next.V.flatMap((row, i) => row.map((v, j) => abs(v - V[i][j]))));
    ({ V, K } = next);
    if (change < 1e-10) break;
  }
  return { K, P: V };
}

interface Bound { at: number; i: number; sign: number; most: number; give: number; t: number; l: number; dt: number; dl: number }

/** Interior-point method on the QP. Returns null when no plan stays inside the limits. */
export function solve({ q, r, P, K, N, xMax, uMax, soft = Infinity }: Problem, start: number[]): Plan | null {
  const give = 1 / (2 * soft), bounds: Bound[] = [];
  if (!give && S.some(i => abs(start[i]) > xMax[i])) return null;
  const bound = (at: number, i: number, most: number, room: number) => {
    if (most < Infinity) for (const sign of [1, -1]) bounds.push({ at, i, sign, most, give: room, t: 1, l: 1, dt: 0, dl: 0 });
  };
  for (let n = 1; n <= N; n++) S.forEach(i => bound(n, i, xMax[i], give));
  for (let n = 0; n < N; n++) bound(n, -1, uMax, 0);

  const x = [start], u: number[] = [];
  for (let n = 0; n < N; n++) {
    u.push(max(-0.9 * uMax, min(0.9 * uMax, -K.reduce((sum, k, i) => sum + k * x[n][i], 0))));
    x.push(predict(x[n], u[n]));
  }
  const value = ({ at, i, sign }: Bound) => sign * (i < 0 ? u[at] : x[at][i]);
  bounds.forEach(c => { c.t = max(c.most - value(c), 0.1 * c.most); c.l = 0.1 / c.t; });

  let open = 1;
  for (let iterations = 0; iterations < 80; iterations++) {
    const gap = bounds.length ? bounds.reduce((sum, c) => sum + c.t * c.l, 0) / bounds.length : 0;
    const off = max(0, ...bounds.map(c => abs(c.most - value(c) + c.give * c.l - c.t)));
    if (gap < 1e-9 && off < 1e-8 && open < 1e-7) return { x, u, iterations };
    const H = x.map((_, n) => (n === N ? P : diagonal(q)).map(row => row.map(v => 2 * v))), g = x.map((y, n) => H[n].map(row => row.reduce((sum, v, j) => sum + v * y[j], 0)));
    const R = u.map(() => 2 * r), h = u.map(v => 2 * r * v), target = 0.12 * gap;
    for (const c of bounds) {
      const off = c.most - value(c) + c.give * c.l - c.t, size = c.t + c.give * c.l, push = c.sign * (c.l + (target - c.t * c.l - c.l * off) / size);
      if (c.i < 0) { R[c.at] += c.l / size; h[c.at] += push; } else { H[c.at][c.i][c.i] += c.l / size; g[c.at][c.i] += push; }
    }
    const steps: ReturnType<typeof backward>[] = Array(N);
    for (let n = N - 1, V = H[N], v = g[N]; n >= 0; n--) ({ V, v } = steps[n] = backward(H[n], g[n], R[n], h[n], V, v));
    const dx = [[0, 0, 0, 0]], du: number[] = [];
    for (let n = 0; n < N; n++) {
      du.push(-steps[n].k - steps[n].K.reduce((sum, k, i) => sum + k * dx[n][i], 0));
      dx.push(predict(dx[n], du[n]));
    }
    let alpha = 1;
    for (const c of bounds) {
      const dv = c.sign * (c.i < 0 ? du[c.at] : dx[c.at][c.i]), off = c.most - value(c) + c.give * c.l - c.t;
      c.dl = (target - c.t * c.l - c.l * off + c.l * dv) / (c.t + c.give * c.l);
      c.dt = -dv + c.give * c.dl + off;
      if (c.dt < 0) alpha = min(alpha, (-0.99 * c.t) / c.dt);
      if (c.dl < 0) alpha = min(alpha, (-0.99 * c.l) / c.dl);
    }
    if (!(alpha > 1e-9)) return null;
    for (let n = 0; n < N; n++) { u[n] += alpha * du[n]; x[n + 1] = x[n + 1].map((v, i) => v + alpha * dx[n + 1][i]); }
    bounds.forEach(c => { c.t += alpha * c.dt; c.l += alpha * c.dl; });
    open *= 1 - alpha;
  }
  return null;
}
