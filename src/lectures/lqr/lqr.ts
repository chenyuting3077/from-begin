/** LQR for a system with one input: x⁺ = A x + B u, cost Σ xᵀQx + R u². */
import { discrete } from './pendulum';

type Matrix = number[][];
const { A, B } = discrete, N = [0, 1, 2, 3];
const times = (P: Matrix, v: number[]) => P.map(row => row.reduce((sum, p, i) => sum + p * v[i], 0));
const product = (P: Matrix, S: Matrix) => P.map(row => N.map(j => row.reduce((sum, p, i) => sum + p * S[i][j], 0)));
const transpose = (P: Matrix) => N.map(i => N.map(j => P[j][i]));

/** The gain for every number of steps to go, from one step up to where it stops changing. `q` is the diagonal of Q. */
export function gains(q: number[], r: number, tol = 1e-9, most = 6000): number[][] {
  let P: Matrix = N.map(i => N.map(j => (i === j ? q[i] : 0)));
  const all: number[][] = [];
  for (let n = 0; n < most; n++) {
    const PB = times(P, B), PA = product(P, A), size = r + PB.reduce((sum, v, i) => sum + v * B[i], 0);
    const K = times(transpose(A), PB).map(v => v / size), next = product(transpose(A), PA);
    all.push(K);
    let change = 0;
    const APB = K.map(v => v * size);
    for (const i of N) for (const j of N) next[i][j] += (i === j ? q[i] : 0) - APB[i] * K[j];
    P = N.map(i => N.map(j => {
      const v = (next[i][j] + next[j][i]) / 2;
      change = Math.max(change, Math.abs(v - P[i][j]));
      return v;
    }));
    if (change < tol) break;
  }
  return all;
}

export const feedback = (K: number[], x: number[]) => -K.reduce((sum, k, i) => sum + k * x[i], 0);

type Complex = [re: number, im: number];
const mul = ([a, b]: Complex, [c, d]: Complex): Complex => [a * c - b * d, a * d + b * c];
/** Eigenvalues of A − B K: roots of the characteristic polynomial (Faddeev–LeVerrier), found together (Durand–Kerner). */
export function poles(K: number[]): Complex[] {
  const C = A.map((row, i) => row.map((v, j) => v - B[i] * K[j])), coefficients = [1];
  // around 1, where the poles crowd together, the polynomial loses fewer digits
  const D = C.map((row, i) => row.map((v, j) => v - (i === j ? 1 : 0)));
  let S: Matrix = N.map(i => N.map(j => (i === j ? 1 : 0)));
  for (let k = 1; k <= 4; k++) {
    const DS = product(D, S), p = -N.reduce((sum, i) => sum + DS[i][i], 0) / k;
    coefficients.push(p);
    S = DS.map((row, i) => row.map((v, j) => v + (i === j ? p : 0)));
  }
  let roots: Complex[] = N.map(i => [0.1 * Math.cos(1.6 * i + 0.4), 0.1 * Math.sin(1.6 * i + 0.4)]);
  for (let n = 0; n < 200; n++) roots = roots.map((z, i) => {
    const value = coefficients.reduce<Complex>((sum, p) => { const [re, im] = mul(sum, z); return [re + p, im]; }, [0, 0]);
    const apart = roots.reduce<Complex>((sum, w, j) => (i === j ? sum : mul(sum, [z[0] - w[0], z[1] - w[1]])), [1, 0]), size = apart[0] ** 2 + apart[1] ** 2;
    if (!size) return z;
    const [re, im] = mul(value, [apart[0] / size, -apart[1] / size]);
    return [z[0] - re, z[1] - im];
  });
  return roots.map(([re, im]) => [re + 1, im]);
}
