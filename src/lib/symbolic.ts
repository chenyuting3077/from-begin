/** Expressions that can be differentiated exactly and compiled to a function, like a very small CasADi. */

/** An expression, as its index in the list of all expressions. */
export type Expr = number;
type Op = 'const' | 'var' | '+' | '*' | 'sin' | 'cos' | 'exp' | 'sqrt' | 'inv';
interface Node { op: Op; a: number; b: number }

// A node only refers to earlier nodes, so index order is a valid evaluation order.
const nodes: Node[] = [], index = new Map<string, Expr>();
let variables = 0;

function node(op: Op, a: number, b = 0): Expr {
  const key = `${op},${a},${b}`, known = index.get(key);
  if (known !== undefined) return known;
  index.set(key, nodes.push({ op, a, b }) - 1);
  return nodes.length - 1;
}
export const constant = (v: number): Expr => node('const', v);
const ZERO = constant(0), ONE = constant(1);
const value = (e: Expr) => (nodes[e].op === 'const' ? nodes[e].a : undefined);
const apply = (op: Op, a: Expr, f: (v: number) => number): Expr => { const v = value(a); return v === undefined ? node(op, a) : constant(f(v)); };

export const symbols = (n: number): Expr[] => Array.from({ length: n }, () => node('var', variables++));
export const sin = (a: Expr) => apply('sin', a, Math.sin);
export const cos = (a: Expr) => apply('cos', a, Math.cos);
export const exp = (a: Expr) => apply('exp', a, Math.exp);
export const sqrt = (a: Expr) => apply('sqrt', a, Math.sqrt);
export const inv = (a: Expr) => apply('inv', a, v => 1 / v);

function plus(a: Expr, b: Expr): Expr {
  const u = value(a), v = value(b);
  if (u !== undefined && v !== undefined) return constant(u + v);
  return u === 0 ? b : v === 0 ? a : a < b ? node('+', a, b) : node('+', b, a);
}
function times(a: Expr, b: Expr): Expr {
  const u = value(a), v = value(b);
  if (u !== undefined && v !== undefined) return constant(u * v);
  if (u === 0 || v === 0) return ZERO;
  return u === 1 ? b : v === 1 ? a : a < b ? node('*', a, b) : node('*', b, a);
}
export const add = (...terms: Expr[]) => terms.reduce(plus, ZERO);
export const mul = (...factors: Expr[]) => factors.reduce(times, ONE);
export const scale = (k: number, a: Expr) => mul(constant(k), a);
export const sub = (a: Expr, b: Expr) => plus(a, scale(-1, b));
export const dot = (a: Expr[], b: Expr[]) => add(...a.map((x, i) => mul(x, b[i])));

/** All expressions that `outputs` depend on, in evaluation order. */
function dependencies(outputs: Expr[]): Expr[] {
  const seen = new Set<Expr>(), stack = [...outputs];
  while (stack.length) {
    const e = stack.pop()!;
    if (seen.has(e)) continue;
    seen.add(e);
    const { op, a, b } = nodes[e];
    if (op === 'const' || op === 'var') continue;
    stack.push(a);
    if (op === '+' || op === '*') stack.push(b);
  }
  return [...seen].sort((x, y) => x - y);
}

/** The gradient of y with respect to xs, by reverse-mode differentiation. */
export function gradient(y: Expr, xs: Expr[]): Expr[] {
  const bar = new Map<Expr, Expr>([[y, ONE]]);
  const pass = (e: Expr, d: Expr) => bar.set(e, plus(bar.get(e) ?? ZERO, d));
  for (const e of dependencies([y]).reverse()) {
    const { op, a, b } = nodes[e], d = bar.get(e) ?? ZERO;
    if (d === ZERO) continue;
    if (op === '+') { pass(a, d); pass(b, d); }
    if (op === '*') { pass(a, mul(d, b)); pass(b, mul(d, a)); }
    if (op === 'sin') pass(a, mul(d, cos(a)));
    if (op === 'cos') pass(a, mul(d, scale(-1, sin(a))));
    if (op === 'exp') pass(a, mul(d, e));
    if (op === 'sqrt') pass(a, mul(d, scale(0.5, inv(e))));
    if (op === 'inv') pass(a, mul(d, scale(-1, mul(e, e))));
  }
  return xs.map(x => bar.get(x) ?? ZERO);
}
export const jacobian = (ys: Expr[], xs: Expr[]) => ys.map(y => gradient(y, xs));

/** Turns expressions into a function from the values of `inputs` to the values of `outputs`. */
export function compile(inputs: Expr[], outputs: Expr[]): (x: number[]) => number[] {
  const order = dependencies(outputs), slot = new Map(order.map((e, i) => [e, i])), v = new Float64Array(order.length);
  const program = order.map(e => {
    const { op, a, b } = nodes[e], binary = op === '+' || op === '*';
    if (op === 'const') return { op, a, b };
    if (op === 'var') return { op, a: inputs.indexOf(e), b };
    return { op, a: slot.get(a)!, b: binary ? slot.get(b)! : 0 };
  });
  const missing = program.find(p => p.op === 'var' && p.a < 0);
  if (missing) throw new Error('An expression depends on a symbol that is not an input');
  return x => {
    program.forEach(({ op, a, b }, i) => {
      switch (op) {
        case 'const': v[i] = a; break;
        case 'var': v[i] = x[a]; break;
        case '+': v[i] = v[a] + v[b]; break;
        case '*': v[i] = v[a] * v[b]; break;
        case 'sin': v[i] = Math.sin(v[a]); break;
        case 'cos': v[i] = Math.cos(v[a]); break;
        case 'exp': v[i] = Math.exp(v[a]); break;
        case 'sqrt': v[i] = Math.sqrt(v[a]); break;
        case 'inv': v[i] = 1 / v[a]; break;
      }
    });
    return outputs.map(e => v[slot.get(e)!]);
  };
}
