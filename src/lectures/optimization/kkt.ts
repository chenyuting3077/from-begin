/** Newton's method on the KKT conditions of min f(y) subject to c(y) = 0. */
import { norm, solve } from '../../lib/linear';
import { add, compile, dot, gradient, jacobian, symbols, type Expr } from '../../lib/symbolic';

export interface Iterate { z: number[]; residual: number; /** Fraction of the step taken to get here. */ alpha: number }
export interface Result { path: Iterate[]; converged: boolean }
export interface Options { gaussNewton?: boolean; tol?: number; maxIterations?: number }

/** `parameters` are symbols that stay fixed during a solve, such as a commanded height. */
export function buildKkt(y: Expr[], cost: Expr, constraints: Expr[], rho: number, parameters: Expr[] = []) {
  const n = y.length, m = constraints.length, lambda = symbols(m), inputs = [...y, ...lambda, ...parameters];
  const stationarity = gradient(add(cost, dot(lambda, constraints)), y);
  const residual = compile(inputs, [...stationarity, ...constraints]);
  const A = compile(inputs, jacobian(constraints, y).flat());
  const hessians = { full: compile(inputs, jacobian(stationarity, y).flat()), gauss: compile(inputs, jacobian(gradient(cost, y), y).flat()) };

  return function newton(y0: number[], p: number[] = [], { gaussNewton = false, tol = 1e-8, maxIterations = 60 }: Options = {}): Result {
    const r = (z: number[]) => residual([...z, ...p]);
    let z = [...y0, ...Array<number>(m).fill(0)], now = r(z);
    const path: Iterate[] = [{ z, residual: norm(now), alpha: 1 }];
    while (norm(now) >= tol) {
      if (path.length > maxIterations) return { path, converged: false };
      const at = [...z, ...p], H = hessians[gaussNewton ? 'gauss' : 'full'](at), a = A(at);
      const K = Array.from({ length: n + m }, () => Array<number>(n + m).fill(0));
      for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) K[i][j] = H[i * n + j] + (i === j ? rho : 0);
      for (let i = 0; i < m; i++) {
        K[n + i][n + i] = -rho;
        for (let j = 0; j < n; j++) K[n + i][j] = K[j][n + i] = a[i * n + j];
      }
      const step = solve(K, now.map(v => -v));
      let alpha = 1, next = z, after = now;
      for (let k = 0; ; k++, alpha /= 2) {
        if (k === 10) return { path, converged: false };
        next = z.map((v, i) => v + alpha * step[i]);
        after = r(next);
        if (norm(after) < norm(now)) break;
      }
      z = next;
      now = after;
      path.push({ z, residual: norm(now), alpha });
    }
    return { path, converged: true };
  };
}
