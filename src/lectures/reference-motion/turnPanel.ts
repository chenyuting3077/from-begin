/** Section 10: the body walks along a curve, with its speed along the axes of the room and of the body. */
import { axes, canvas, disc, path, segment, type Box } from '../../lib/canvas';
import { BLUE, GREEN, GREY, ORANGE, WHITE } from '../../lib/colors';
import { $, input } from '../../lib/dom';
import { arrow, label, named } from '../../lib/figure';
import { signed } from '../../lib/format';
import type { Point } from '../../lib/svg';
import { SPACING, stepTime } from '../walking/gait';
import { SHOWN } from '../walking/panels';

const { PI, cos, max, min, sin } = Math;
const SPEED = SHOWN.step / stepTime(SHOWN), LENGTH = 6, ARROW = 1.3;

export function turnFigure() {
  let time = 0;
  /** Turning speed (rad/s). */
  const rate = () => (+input('turn').value * PI) / 180 / stepTime(SHOWN);
  const place = (t: number): Point => { const w = rate(); return w ? [(SPEED * sin(w * t)) / w, (SPEED * (1 - cos(w * t))) / w] : [SPEED * t, 0]; };
  const show = () => {
    $('turnv').textContent = `${input('turn').value}°`;
    $('turnNow').textContent = `The body turns ${((rate() * 180) / PI).toFixed(0)}° per second.`;
  };
  input('turn').oninput = show;
  show();

  const drawRoom = () => {
    const { g, w, h } = canvas('turnFig'), k = min(w / 1.75, h / 1.1), V = ([x, y]: Point): Point => [w / 2 + k * (x - 0.6), h / 2 - k * (y - 0.4)];
    path(g, { color: '#555' }, Array.from({ length: 121 }, (_, i) => place((i / 120) * LENGTH)).map(V));
    const at = place(time), angle = rate() * time, [x, y] = V(at), vx = SPEED * cos(angle) * ARROW, vy = SPEED * sin(angle) * ARROW;
    g.save(); g.translate(x, y); g.rotate(-angle); g.fillStyle = '#4d4d4d';
    g.beginPath(); g.roundRect(-0.05 * k, (-SPACING / 2) * k, 0.1 * k, SPACING * k, 8); g.fill(); g.restore();
    arrow(g, [x, y], V([at[0] + vx, at[1]]), BLUE);
    arrow(g, [x, y], V([at[0], at[1] + vy]), ORANGE);
    arrow(g, [x, y], V([at[0] + vx, at[1] + vy]), WHITE);
    g.fillStyle = GREEN; disc(g, [x, y], 5);
    const corner: Point = [18, h - 14];
    arrow(g, corner, [corner[0] + 54, corner[1]], GREY); arrow(g, corner, [corner[0], corner[1] - 54], GREY);
    named(g, 'room', 'x', [corner[0] + 86, corner[1]], GREY); named(g, 'room', 'y', [corner[0] + 12, corner[1] - 68], GREY);
  };
  const drawSpeeds = () => {
    const { g, w, h } = canvas('speedFig'), box: Box = { l: 62, r: w - 104, t: 12, b: h - 40 };
    const X = (t: number) => box.l + ((box.r - box.l) * t) / LENGTH, Y = (v: number) => box.b - ((box.b - box.t) * (v + 0.22)) / 0.44;
    axes(g, box, [0, 1, 2, 3, 4, 5, 6].map(t => [X(t), `${t} s`]), [-0.2, -0.1, 0, 0.1, 0.2].map(v => [Y(v), signed(`${(100 * v).toFixed(0)} cm/s`)]));
    const lines: [string, string, (t: number) => number][] = [['body, ahead', WHITE, () => SPEED], ['room x', BLUE, t => SPEED * cos(rate() * t)], ['room y', ORANGE, t => SPEED * sin(rate() * t)]];
    g.strokeStyle = GREY; g.lineWidth = 1; segment(g, [X(time), box.t], [X(time), box.b]);
    for (const [, color, f] of lines) {
      path(g, { color }, Array.from({ length: 121 }, (_, i): Point => [X((i / 120) * LENGTH), Y(f((i / 120) * LENGTH))]), 2.5);
      g.fillStyle = color; disc(g, [X(time), Y(f(time))], 4.5);
    }
    let above = -Infinity;
    lines.map(([name, color, f]) => ({ name, color, y: Y(f(LENGTH)) })).sort((a, b) => a.y - b.y).forEach(({ name, color, y }) => {
      above = max(y, above + 17);
      label(g, name, [box.r + 10, above], color, 'left');
    });
    g.fillStyle = GREY; g.textAlign = 'center'; g.fillText('time', (box.l + box.r) / 2, h - 7);
  };
  return (passed: number) => {
    time = (time + passed) % LENGTH;
    drawRoom(); drawSpeeds();
  };
}
