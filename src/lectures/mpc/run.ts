/** Runs the cart-pole on a small table, with a controller that may have no answer. */
import { DT, lqr, solve, step, type Plan, type Problem } from './mpc';

const G = 9.81, FLAT = Math.PI / 2;
export const DEGREE = Math.PI / 180;
/** The table ends this far from the middle, in metres. */
export const EDGE = 0.08;
export const START = [0, 8 * DEGREE, 0, 0];

const q = [1, 10, 1, 1], { K, P } = lqr(q, 1), FREE = Infinity;
/** The weights and limits of this page. The cost-to-go of LQR counts what comes after the window. */
export const PROBLEM: Problem = { q, r: 1, P, K, N: 25, xMax: [EDGE, FREE, FREE, FREE], uMax: 2 };
/** The cost of the last step alone, without what comes after it. */
export const LAST_STEP = q.map((v, i) => q.map((_, j) => (i === j ? v : 0)));

export interface Run {
  states: number[][];
  /** How far the wheel is below the table. */
  drop: number[];
  plans: Plan[];
  /** Step at which no plan was left, and step at which the wheel left the table; Infinity if never. */
  stuck: number; off: number;
}

/** `control` returns a plan, of which only the first torque is used, or null. */
export function run(seconds: number, control: (x: number[], k: number) => Plan | null, { edge = Infinity, push = 0 } = {}): Run {
  const r: Run = { states: [START], drop: [0], plans: [], stuck: Infinity, off: Infinity };
  for (let k = 0; k < Math.round(seconds / DT); k++) {
    const x = r.states[k];
    let next = x;
    if (k >= r.off) {
      next = [x[0] + DT * x[2], x[1] + DT * (x[3] + 1.5), x[2], x[3]];
    } else if (Math.abs(x[1]) < FLAT) {
      const plan = k < r.stuck ? control(x, k) : null;
      if (plan) r.plans.push(plan); else r.stuck = Math.min(r.stuck, k);
      next = step(x, plan ? plan.u[0] : 0);
      if (push && k === 10) next = next.map((v, i) => (i === 1 ? v + push : v));
    }
    r.states.push(next);
    if (r.off === Infinity && Math.abs(next[0]) > edge + 1e-3) r.off = k + 1;
    r.drop.push(k + 1 > r.off ? 0.5 * G * ((k + 1 - r.off) * DT) ** 2 : 0);
  }
  return r;
}

/** A new plan at every step. */
export const replan = (problem: Problem) => (x: number[]) => solve(problem, x);
