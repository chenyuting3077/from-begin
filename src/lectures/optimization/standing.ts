/** The pose, motor torques and ground forces that hold pineapple_v0 still at a commanded height. */
import { add, compile, constant, cos, dot, gradient, inv, mul, scale, sin, sqrt, sub, symbols, type Expr } from '../../lib/symbolic';
import { buildKkt, type Options } from './kkt';

type V3 = [Expr, Expr, Expr];
type Num3 = [number, number, number];
const ZERO = constant(0), ONE = constant(1), G = 9.81, WHEEL_RADIUS = 0.07;
export const THIGH = 1.27, CALF = -2.127;
const BASE: Num3 = [0, -0.0762001, 0.8];

interface Link { at: Num3; mass: number; com: Num3 }
/** Thigh, calf and wheel of the left leg, then of the right leg. Values from the course model. */
const LEGS: Link[][] = [
  [
    { at: [-0.0341458, 0.0850001, 0.0485], mass: 0.79, com: [-0.00111964, 0.0168014, -0.141576] },
    { at: [6.23304e-5, 0.0383, -0.18], mass: 0.624823, com: [-9.65115e-5, 0.0152581, -0.111914] },
    { at: [0, 0.04255, -0.18], mass: 0.3, com: [-8.11407e-10, -0.00898741, 2.81785e-10] },
  ],
  [
    { at: [-0.0341458, -0.0849999, 0.0485], mass: 0.79, com: [-0.00116866, -0.0168014, -0.141575] },
    { at: [6.23304e-5, -0.0383, -0.18], mass: 0.624823, com: [-0.0001318, -0.0152534, -0.11185] },
    { at: [0, -0.04255, -0.18], mass: 0.3, com: [-6.2331e-5, 0.00898741, -1.05886e-8] },
  ],
];
const WHEEL_CENTRE: Num3[] = [[0, -0.01, 0], [0, 0.01, 0]];
const TRUNK = [{ mass: 2.327, com: [-0.03497, 7.1375e-5, 0.055169] as Num3 }, { mass: 0.68, com: [-0.0775, -1.96e-5, 0.055503] as Num3 }];
export const MASS = [...TRUNK, ...LEGS.flat()].reduce((sum, b) => sum + b.mass, 0);

const plus = (a: V3, b: V3) => a.map((v, i) => add(v, b[i])) as V3;
const times = (k: Expr, a: V3) => a.map(v => mul(k, v)) as V3;
const cross = (a: V3, b: V3): V3 => [sub(mul(a[1], b[2]), mul(a[2], b[1])), sub(mul(a[2], b[0]), mul(a[0], b[2])), sub(mul(a[0], b[1]), mul(a[1], b[0]))];
/** Rotations by columns, so that column i is where axis i points. */
type M3 = [V3, V3, V3];
const rotate = (R: M3, v: Num3): V3 => [0, 1, 2].map(i => add(...v.map((c, j) => scale(c, R[j][i])))) as V3;
const turnY = (R: M3, a: Expr): M3 => [plus(times(cos(a), R[0]), times(scale(-1, sin(a)), R[2])), R[1], plus(times(sin(a), R[0]), times(cos(a), R[2]))];

const y = symbols(24), q = y.slice(0, 12), tau = y.slice(12, 18), forces = [y.slice(18, 21), y.slice(21, 24)] as V3[], [height] = symbols(1);

const [sr, cr, sp, cp, sy, cy] = [q[3], q[4], q[5]].flatMap(a => [sin(a), cos(a)]);
const base: M3 = [
  [mul(cy, cp), mul(sy, cp), scale(-1, sp)],
  [sub(mul(cy, sp, sr), mul(sy, cr)), add(mul(sy, sp, sr), mul(cy, cr)), mul(cp, sr)],
  [add(mul(cy, sp, cr), mul(sy, sr)), sub(mul(sy, sp, cr), mul(cy, sr)), mul(cp, cr)],
];
const origin = q.slice(0, 3) as V3;
const frames: { R: M3; p: V3 }[] = [{ R: base, p: origin }];
const centres = TRUNK.map(b => ({ mass: b.mass, at: plus(origin, rotate(base, b.com)) }));

const contacts = LEGS.map((links, side) => {
  let R = base, p = origin;
  links.forEach((link, i) => {
    p = plus(p, rotate(R, link.at));
    R = turnY(R, q[6 + 3 * side + i]);
    frames.push({ R, p });
    centres.push({ mass: link.mass, at: plus(p, rotate(R, link.com)) });
  });
  const axle = base[1], centre = plus(p, rotate(R, WHEEL_CENTRE[side]));
  const up = plus([ZERO, ZERO, ONE], times(scale(-1, axle[2]), axle)), arm = times(scale(-WHEEL_RADIUS, inv(sqrt(dot(up, up)))), up);
  return { centre, arm, at: plus(centre, arm) };
});

const potential = add(...centres.map(b => scale(b.mass * G, b.at[2])));
/** How a small change of each coordinate turns the wheel of a leg: the axis of that rotation. */
const axes = (side: number): V3[] => {
  const none: V3 = [ZERO, ZERO, ZERO], own = (leg: number) => Array<V3>(3).fill(leg === side ? base[1] : none);
  return [none, none, none, base[0], [scale(-1, sy), cy, ZERO], [ZERO, ZERO, ONE], ...own(0), ...own(1)];
};
// The ground pushes on a point of the tyre, so the force also has a moment about the wheel centre.
const push = forces.map((f, side) => {
  const moment = cross(contacts[side].arm, f), linear = gradient(dot(f, contacts[side].centre), q);
  return axes(side).map((axis, i) => add(linear[i], dot(moment, axis)));
});
const statics = gradient(potential, q).map((g, i) => sub(g, add(i < 6 ? ZERO : tau[i - 6], push[0][i], push[1][i])));

/** Standing height of the reference pose: both legs at the angles of lecture 1. */
const reference = [0, 1].flatMap(() => [THIGH, CALF, 0]);
const middle = [0, 1].map(i => scale(0.5, add(contacts[0].at[i], contacts[1].at[i])));
const start = [...BASE, 0, 0, 0, ...reference], midpoint = compile(q, middle)(start);
const square = (a: Expr) => mul(a, a);
const tracked = [constant(BASE[0]), constant(BASE[1]), height, ZERO, ZERO, ZERO];
const cost = add(
  ...tracked.map((r, i) => scale(i < 3 ? 50 : 500, square(sub(q[i], r)))),
  ...reference.map((r, i) => scale(5, square(sub(q[6 + i], constant(r))))),
  ...y.slice(12).map(v => scale(0.5e-3, square(v))),
);
const constraints = [...statics, contacts[0].at[2], contacts[1].at[2], ...middle.map((m, i) => sub(m, constant(midpoint[i]))), q[5], sub(q[2], height), q[8], q[11]];
const newton = buildKkt(y, cost, constraints, 1e-6, [height]);

export function solveStanding(h: number, options?: Options) {
  const half = (MASS * G) / 2;
  return newton([BASE[0], BASE[1], h, 0, 0, 0, ...reference, 0, 0, 0, 0, 0, 0, 0, 0, half, 0, 0, half], [h], options);
}

const com = [0, 1, 2].map(i => scale(1 / MASS, add(...centres.map(b => scale(b.mass, b.at[i])))));
const geometry = compile(q, [...com, ...contacts.flatMap(c => c.at), ...frames.flatMap(({ R, p }) => [...R.flat(), ...p])]);
/** Centre of mass, the two ground contacts, and rotation columns and position of every body. */
export function poseOf(z: number[]) {
  const v = geometry(z.slice(0, 12));
  return { com: v.slice(0, 3), contacts: [v.slice(3, 6), v.slice(6, 9)], frames: frames.map((_, i) => ({ R: v.slice(9 + 12 * i, 18 + 12 * i), p: v.slice(18 + 12 * i, 21 + 12 * i) })) };
}
