export type Point = [number, number];
type Attrs = Record<string, string | number>;

export interface Figure {
  viewBox: string;
  label: string;
  body: string;
}

const escape = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

/** Collects SVG markup as text, so the same drawing code runs at build time and in the browser. */
export function pen() {
  let body = '';
  const add = (tag: string, attrs: Attrs, text: string | number = '') => {
    const list = Object.entries(attrs).map(([k, v]) => ` ${k}="${v}"`).join('');
    body += `<${tag}${list}>${escape(String(text))}</${tag}>`;
  };
  return {
    add,
    line: ([x1, y1]: Point, [x2, y2]: Point, attrs: Attrs) => add('line', { x1, y1, x2, y2, ...attrs }),
    polyline: (points: Point[], attrs: Attrs) =>
      add('polyline', { points: points.map(p => p.join()).join(' '), fill: 'none', ...attrs }),
    dot: ([cx, cy]: Point, r: number, attrs: Attrs) => add('circle', { cx, cy, r, ...attrs }),
    small: (x: number, y: number, text: string | number, anchor = 'middle', extra = '') =>
      add('text', { x, y, class: `small ${extra}`.trim(), style: `text-anchor:${anchor}` }, text),
    markup: () => body,
  };
}
export type Pen = ReturnType<typeof pen>;

/** n + 1 evenly spaced values from a to b. */
export const spread = (a: number, b: number, n: number) => Array.from({ length: n + 1 }, (_, k) => a + ((b - a) * k) / n);

/** An arrow with its own head, so that every arrow can have its own colour. */
export function arrow(p: Pen, from: Point, to: Point, color: string, width = 3) {
  const dx = to[0] - from[0], dy = to[1] - from[1], d = Math.hypot(dx, dy);
  if (d < 4) return;
  const u = [dx / d, dy / d], head = Math.min(13, d), b: Point = [to[0] - u[0] * head, to[1] - u[1] * head], w = head * 0.42;
  p.line(from, b, { stroke: color, 'stroke-width': width });
  p.add('polygon', { points: `${to} ${b[0] - u[1] * w},${b[1] + u[0] * w} ${b[0] + u[1] * w},${b[1] - u[0] * w}`, fill: color });
}
