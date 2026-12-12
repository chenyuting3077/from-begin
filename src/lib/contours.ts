import type { Point } from './svg';

/** Line segments where f equals `level`, found on an n × n grid over [-half, half]². */
export function contour(f: (x: number, y: number) => number, level: number, half: number, n = 60): [Point, Point][] {
  const at = (i: number) => -half + (2 * half * i) / n, values = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: n + 1 }, (_, j) => f(at(i), at(j)) - level));
  const segments: [Point, Point][] = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const corners = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], hits: Point[] = [];
    corners.forEach(([a, b], k) => {
      const [c, d] = corners[(k + 1) % 4], u = values[a][b], v = values[c][d];
      if (u < 0 === v < 0) return;
      const t = u / (u - v);
      hits.push([at(a) + t * (at(c) - at(a)), at(b) + t * (at(d) - at(b))]);
    });
    for (let k = 0; k + 1 < hits.length; k += 2) segments.push([hits[k], hits[k + 1]]);
  }
  return segments;
}
