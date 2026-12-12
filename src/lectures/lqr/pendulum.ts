/** pineapple_v0 with stiff legs, as a cart-pole. State: position s, tilt θ from upright, and their speeds. Input: total wheel torque u. */
import { add, compile, constant, cos, inv, jacobian, mul, scale, sin, sub, symbols, type Expr } from '../../lib/symbolic';

/** Body mass and inertia, mass and spin inertia of both wheels. From the course model, standing at 0.30 m. */
const M = 5.836646,  I_BODY = 0.087455076, M_WHEELS = 0.6, I_WHEELS = 0.001868, G = 9.81;
/** Wheel radius, and height of the body's centre of mass above the axle. */
export const RADIUS = 0.07, LENGTH = 0.20985764;
const a = M + M_WHEELS + I_WHEELS / RADIUS ** 2, b = M * LENGTH, c = I_BODY + M * LENGTH ** 2;
/** Time between two commands of the controller, and the most torque that both wheel motors give. */
export const DT = 0.01, MAX_TORQUE = 7.38;

function derivative([, tilt, speed, rate]: Expr[], u: Expr): Expr[] {
  const coupling = scale(b, cos(tilt)), push = add(scale(b, mul(rate, rate, sin(tilt))), scale(1 / RADIUS, u)), topple = sub(scale(b * G, sin(tilt)), u);
  const det = inv(sub(constant(a * c), mul(coupling, coupling)));
  return [speed, rate, mul(det, sub(scale(c, push), mul(coupling, topple))), mul(det, sub(scale(a, topple), mul(coupling, push)))];
}

/** One RK4 step with the input held constant. */
function rk4(x: Expr[], u: Expr): Expr[] {
  const ahead = (k: Expr[], h: number) => x.map((v, i) => add(v, scale(h, k[i])));
  const k1 = derivative(x, u), k2 = derivative(ahead(k1, DT / 2), u), k3 = derivative(ahead(k2, DT / 2), u), k4 = derivative(ahead(k3, DT), u);
  return x.map((v, i) => add(v, scale(DT / 6, add(k1[i], scale(2, k2[i]), scale(2, k3[i]), k4[i]))));
}

const x = symbols(4), [u] = symbols(1), inputs = [...x, u];
const compiled = compile(inputs, derivative(x, u)), stepped = compile(inputs, rk4(x, u)), UPRIGHT = [0, 0, 0, 0, 0];
export const f = (state: number[], torque: number) => compiled([...state, torque]);
export const step = (state: number[], torque: number) => stepped([...state, torque]);

/** Splits the 4×5 derivative with respect to (x, u) into A and B. */
function linear(map: Expr[]) {
  const J = compile(inputs, jacobian(map, inputs).flat())(UPRIGHT);
  return { A: [0, 1, 2, 3].map(i => J.slice(5 * i, 5 * i + 4)), B: [0, 1, 2, 3].map(i => J[5 * i + 4]) };
}
export const continuous = linear(derivative(x, u)), discrete = linear(rk4(x, u));
