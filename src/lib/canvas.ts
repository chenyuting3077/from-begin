import { $ } from './dom';
import type { Point } from './svg';

export interface Box { l: number; r: number; t: number; b: number }
export interface LineStyle { color: string; implicit?: boolean }
type Ctx = CanvasRenderingContext2D;

export const font = (px: number, weight = '') => `${weight} ${px}px Archivo, system-ui`.trim();

/** Clears a canvas and matches its resolution to its size on screen. */
export function canvas(id: string) {
  const c = $<HTMLCanvasElement>(id), w = c.clientWidth, h = c.clientHeight, r = devicePixelRatio || 1, g = c.getContext('2d')!;
  const W = Math.round(w * r), H = Math.round(h * r);
  if (c.width !== W || c.height !== H) { c.width = W; c.height = H; }
  g.setTransform(r, 0, 0, r, 0, 0);
  g.clearRect(0, 0, w, h);
  g.font = font(12);
  g.lineJoin = 'round';
  return { g, w, h };
}

export function segment(g: Ctx, a: Point, b: Point) {
  g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke();
}

export function disc(g: Ctx, [x, y]: Point, r: number, stroke = false) {
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  if (stroke) g.stroke();
}

export function path(g: Ctx, style: LineStyle, points: Point[], width = 2) {
  g.strokeStyle = style.color; g.lineWidth = width; g.setLineDash(style.implicit ? [7, 5] : []);
  g.beginPath();
  points.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
  g.stroke();
  g.setLineDash([]);
}

export function dots(g: Ctx, style: LineStyle, points: Point[]) {
  g.fillStyle = style.implicit ? '#111' : style.color; g.strokeStyle = style.color; g.lineWidth = 2;
  points.forEach(p => disc(g, p, 4, true));
}

type Tick = [position: number, label: string | number];
export function axes(g: Ctx, box: Box, xs: Tick[], ys: Tick[]) {
  g.lineWidth = 1; g.strokeStyle = '#262626'; g.fillStyle = '#a3a3a3'; g.textBaseline = 'middle'; g.textAlign = 'right';
  ys.forEach(([y, label]) => { segment(g, [box.l, y], [box.r, y]); g.fillText(String(label), box.l - 8, y); });
  g.textAlign = 'center'; g.textBaseline = 'top';
  xs.forEach(([x, label]) => g.fillText(String(label), x, box.b + 7));
}

export function niceTicks(lo: number, hi: number) {
  const raw = (hi - lo) / 5, p = 10 ** Math.floor(Math.log10(raw)), s = [1, 2, 5, 10].find(k => k * p >= raw)! * p, out: number[] = [];
  for (let k = Math.ceil(lo / s - 1e-9); k * s <= hi + s * 1e-9; k++) out.push(k * s);
  return out;
}
