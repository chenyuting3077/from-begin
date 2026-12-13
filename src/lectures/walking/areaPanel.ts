/** Section 6: the area where the ground can push, from above, and how far the push is from its edge. */
import { canvas, disc, segment } from '../../lib/canvas';
import { BLUE, GREEN, GREY, ORANGE, WHITE } from '../../lib/colors';
import { $, input } from '../../lib/dom';
import { arrow, label, named } from '../../lib/figure';
import { signed } from '../../lib/format';
import type { Point } from '../../lib/svg';
import { FOOT, SPACING } from './gait';

const FEET: Point[] = [[0.02, SPACING / 2], [-0.02, -SPACING / 2]], CHOICES = { onLeft: [0], onBoth: [0, 1], onRight: [1] };
type Choice = keyof typeof CHOICES;

const corners = ([x, y]: Point): Point[] => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + (i * FOOT.length) / 2, y + (j * FOOT.width) / 2]);
const turns = (o: Point, a: Point, b: Point) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);

/** The smallest area without dents around all points, counterclockwise. */
function around(points: Point[]) {
  const sorted = [...points].sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const half = (all: Point[]) => all.reduce<Point[]>((line, p) => {
    while (line.length > 1 && turns(line.at(-2)!, line.at(-1)!, p) <= 0) line.pop();
    return [...line, p];
  }, []).slice(0, -1);
  return [...half(sorted), ...half(sorted.reverse())];
}

/** The distance to the nearest edge, negative outside, and the place on that edge. */
function marginOf(area: Point[], p: Point) {
  return area.map((a, i) => {
    const b = area[(i + 1) % area.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]), out: Point = [(b[1] - a[1]) / d, (a[0] - b[0]) / d];
    const margin = out[0] * (a[0] - p[0]) + out[1] * (a[1] - p[1]);
    return { margin, edge: [p[0] + margin * out[0], p[1] + margin * out[1]] as Point };
  }).reduce((least, next) => (next.margin < least.margin ? next : least));
}

export function areaFigure() {
  let choice: Choice = 'onBoth';
  const values = () => {
    const p: Point = [+input('along').value / 100, +input('across').value / 100], area = around(CHOICES[choice].flatMap(i => corners(FEET[i])));
    return { p, area, ...marginOf(area, p) };
  };
  const show = () => {
    const { margin } = values();
    for (const id in CHOICES) $(id).setAttribute('aria-pressed', `${id === choice}`);
    $('alongv').textContent = `${signed(input('along').value)} cm`;
    $('acrossv').textContent = `${signed(input('across').value)} cm`;
    $('areaNow').textContent = margin > 5e-4 ? `Inside, with a margin of ${(100 * margin).toFixed(1)} cm.` : margin > -5e-4 ? 'On the edge: no margin.' : 'Outside: the ground cannot push here.';
  };
  input('along').oninput = input('across').oninput = show;
  for (const id in CHOICES) $(id).onclick = () => { choice = id as Choice; show(); };
  show();
  return () => {
    const { p, area, margin, edge } = values(), { g, w, h } = canvas('areaFig'), k = Math.min(h / 0.27, w / 0.3), V = ([x, y]: Point): Point => [w / 2 + k * x, h / 2 - k * y];
    FEET.forEach((foot, i) => {
      const [x, y] = V(foot), down = CHOICES[choice].includes(i);
      g.beginPath(); g.roundRect(x - (k * FOOT.length) / 2, y - (k * FOOT.width) / 2, k * FOOT.length, k * FOOT.width, 4);
      g.fillStyle = down ? GREEN : '#2b2b2b'; g.fill();
      label(g, i ? 'right' : 'left', [x + (i ? -1 : 1) * ((k * FOOT.length) / 2 + 12), y], down ? WHITE : GREY, i ? 'right' : 'left');
    });
    g.beginPath(); area.map(V).forEach(at => g.lineTo(...at)); g.closePath();
    g.fillStyle = 'rgba(74,143,231,.22)'; g.fill(); g.strokeStyle = BLUE; g.lineWidth = 2; g.stroke();
    const inside = margin > -5e-4, at = V(p);
    if (margin > 5e-4) { g.strokeStyle = WHITE; g.lineWidth = 2.5; segment(g, at, V(edge)); }
    g.fillStyle = inside ? WHITE : ORANGE; disc(g, at, 8);
    named(g, 'push', 'p', [at[0], at[1] + (edge[1] < p[1] - 0.001 && inside ? -22 : 24)], inside ? WHITE : ORANGE);
    arrow(g, [w - 64, h - 16], [w - 8, h - 16], GREY); label(g, 'ahead', [w - 72, h - 16], GREY, 'right');
  };
}
