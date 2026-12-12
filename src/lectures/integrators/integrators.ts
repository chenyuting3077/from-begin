/** A state, or its derivative, as a plain vector. */
export type Vec = number[];
export type Dynamics = (x: Vec) => Vec;
/** Takes one step of size h. Returns null when Newton's method does not converge. */
export type Step = (f: Dynamics, x: Vec, h: number) => Vec | null;
type Residual = (f: Dynamics, x1: Vec, x2: Vec, h: number) => Vec;

export interface Method {
  name: string;
  order: 1 | 2 | 4;
  cost: string;
  implicit: boolean;
  color: string;
  step: Step;
}

const { abs, max } = Math;
const COLORS = { 1: '#e0662f', 2: '#4a8fe7', 4: '#1aa37a' };

/** x plus a weighted sum of vectors. */
const add = (x: Vec, ...terms: [number, Vec][]): Vec => x.map((v, i) => terms.reduce((sum, [c, y]) => sum + c * y[i], v));

/** Solves A x = b by Gaussian elimination with partial pivoting. */
function solve(A: Vec[], b: Vec): Vec {
  const n = b.length, M = A.map((row, i) => [...row, b[i]]), x: Vec = Array(n);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let i = c + 1; i < n; i++) if (abs(M[i][c]) > abs(M[p][c])) p = i;
    [M[c], M[p]] = [M[p], M[c]];
    for (let i = c + 1; i < n; i++) {
      const k = M[i][c] / M[c][c];
      for (let j = c; j <= n; j++) M[i][j] -= k * M[c][j];
    }
  }
  for (let i = n - 1; i >= 0; i--) {
    x[i] = M[i][n];
    for (let j = i + 1; j < n; j++) x[i] -= M[i][j] * x[j];
    x[i] /= M[i][i];
  }
  return x;
}

/** The Jacobian of r at x, by central differences. */
function jacobian(r: (x: Vec) => Vec, x: Vec): Vec[] {
  const J = x.map((): Vec => Array(x.length));
  x.forEach((v, j) => {
    const h = 1e-6 * max(1, abs(v)), plus = [...x], minus = [...x];
    plus[j] += h; minus[j] -= h;
    const a = r(plus), b = r(minus);
    a.forEach((q, i) => (J[i][j] = (q - b[i]) / (2 * h)));
  });
  return J;
}

/** An implicit step: finds the next state where the residual is zero, with Newton's method. */
const newton = (residual: Residual): Step => (f, x1, h) => {
  const r = (x2: Vec) => residual(f, x1, x2, h);
  let x2 = [...x1], last = Infinity;
  for (let i = 0; i < 12; i++) {
    const now = r(x2), size = Math.hypot(...now);
    // Rounding can stall the residual just above the tolerance.
    if (size < 1e-13 || (size < 1e-9 && size >= last / 2)) return x2;
    last = size;
    const d = solve(jacobian(r, x2), now);
    x2 = x2.map((v, k) => v - d[k]);
  }
  return null;
};

const explicit = (name: string, order: Method['order'], cost: string, step: Step): Method => ({ name, order, cost, step, implicit: false, color: COLORS[order] });
const implicit = (name: string, order: Method['order'], residual: Residual): Method => ({ name, order, cost: 'Newton solve', step: newton(residual), implicit: true, color: COLORS[order] });

export const METHODS: Method[] = [
  explicit('Forward Euler', 1, '1 evaluation of f', (f, x, h) => add(x, [h, f(x)])),
  explicit('Explicit midpoint', 2, '2 evaluations of f', (f, x, h) => add(x, [h, f(add(x, [h / 2, f(x)]))])),
  explicit('RK4', 4, '4 evaluations of f', (f, x, h) => {
    const k1 = f(x), k2 = f(add(x, [h / 2, k1])), k3 = f(add(x, [h / 2, k2])), k4 = f(add(x, [h, k3]));
    return add(x, [h / 6, k1], [h / 3, k2], [h / 3, k3], [h / 6, k4]);
  }),
  implicit('Backward Euler', 1, (f, a, b, h) => add(a, [h, f(b)], [-1, b])),
  implicit('Implicit midpoint', 2, (f, a, b, h) => add(a, [h, f(add(a, [1, b]).map(v => v / 2))], [-1, b])),
  implicit('Hermite-Simpson', 4, (f, a, b, h) => {
    const fa = f(a), fb = f(b), mid = a.map((v, i) => (v + b[i]) / 2 + (h / 8) * (fa[i] - fb[i]));
    return add(a, [h / 6, fa], [(4 * h) / 6, f(mid)], [h / 6, fb], [-1, b]);
  }),
];
