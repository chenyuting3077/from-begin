/** The two small problems of the lecture. */
import { add, compile, constant, cos, dot, exp, inv, mul, scale, sin, sqrt, sub, symbols, type Expr } from '../../lib/symbolic';
import { buildKkt } from './kkt';

const square = (a: Expr) => mul(a, a);

export const RADIUS = 0.5;
function toy() {
  const y = symbols(2), [a, b] = y;
  const cost = add(scale(1.65539 / 2, square(a)), scale(2.89376, mul(a, b)), scale(6.51521 / 2, square(b)), scale(2, a), scale(-3, b), exp(add(scale(-1.3, a), scale(0.3, square(b)))));
  return { cost: compile(y, [cost]), newton: buildKkt(y, cost, [sub(sqrt(dot(y, y)), constant(RADIUS))], 1e-3) };
}

/** Balance points of the cart-pole of lecture 2: y = position, speed, angle, angular speed, force. */
function cartpole() {
  const y = symbols(5), guess = symbols(4), [, v, a, w, u] = y, M = 1, m = 0.1, g = 9.8;
  const acceleration = mul(add(u, scale(m, mul(sin(a), sub(square(w), scale(g, cos(a)))))), inv(add(constant(M), scale(m, square(sin(a))))));
  const cost = add(...guess.map((q, i) => scale(0.5, square(sub(y[i], q)))), scale(0.5e-3, square(u)));
  return buildKkt(y, cost, [v, acceleration, w, sub(scale(g, sin(a)), mul(cos(a), acceleration))], 1e-6, guess);
}

export const circle = toy();
export const balance = cartpole();
