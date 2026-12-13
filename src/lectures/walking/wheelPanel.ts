/** Section 8: a wheel without its rim rolls down a slope, and its speed after each step. */
import { axes, canvas, disc, path, segment, type Box } from '../../lib/canvas';
import { GREEN, GREY, WHITE } from '../../lib/colors';
import { $, input } from '../../lib/dom';
import { label } from '../../lib/figure';
import type { Point } from '../../lib/svg';
import { GRAVITY } from './gait';

const { PI, abs, cos, min, sin, sqrt } = Math;
/** Half the angle between two spokes, the slope (rad) and the length of a spoke (m), as in the course. */
const ALPHA = PI / 8, SLOPE = 0.15, LENGTH = 1, STEPS = 10, DT = 0.001;
const GAIN = 4 * (GRAVITY / LENGTH) * sin(ALPHA) * sin(SLOPE), KEPT = cos(2 * ALPHA), SAME = KEPT * sqrt(GAIN / (1 - KEPT ** 2));

export function wheelFigure() {
  let speeds: number[] = [], step = 0, angle = 0, speed = 0, rest = 0;
  const start = () => {
    speeds = [+input('spin').value];
    for (let n = 0; n < STEPS; n++) speeds.push(KEPT * sqrt(speeds[n] ** 2 + GAIN));
    step = 0; angle = SLOPE - ALPHA; speed = speeds[0]; rest = 0;
    $('spinv').textContent = `${speeds[0].toFixed(1)} rad/s`;
    say();
  };
  const say = () => {
    const lost = speeds[step] - speeds[min(STEPS, step + 1)];
    $('wheelNow').textContent = `${step ? `After step ${step}` : 'Start'}: ${speeds[step].toFixed(2)} rad/s. ${abs(speeds[step] - SAME) < 0.01 ? 'Now each step gains as much as it loses.' : lost > 0 ? 'Too fast: the next step loses speed.' : 'Too slow: the next step gains speed.'}`;
  };
  input('spin').oninput = start;
  start();

  const roll = (passed: number) => {
    for (let t = 0; t < passed && step < STEPS; t += DT) {
      speed += (GRAVITY / LENGTH) * sin(angle) * DT;
      angle += speed * DT;
      if (angle < SLOPE + ALPHA) continue;
      angle -= 2 * ALPHA; step += 1; speed = speeds[step];
      say();
    }
    if (step === STEPS && (rest += passed) > 0.6) start();
  };
  const drawWheel = () => {
    const { g, w, h } = canvas('wheelFig'), k = min(h / 2.5, w / 3.2), hub: Point = [w / 2, h / 2 - 0.05 * k];
    const tip = (a: number): Point => [hub[0] - k * LENGTH * sin(a), hub[1] + k * LENGTH * cos(a)], down = tip(angle);
    const ground = (s: number): Point => [down[0] + k * s * cos(SLOPE), down[1] + k * s * sin(SLOPE)], stride = 2 * LENGTH * sin(ALPHA);
    g.strokeStyle = '#555'; g.lineWidth = 2; segment(g, ground(-9), ground(9));
    for (let n = -4; n <= 4; n++) { const [x, y] = ground(n * stride); segment(g, [x, y], [x - 8, y + 12]); }
    g.lineCap = 'round';
    for (let n = 7; n >= 0; n--) { g.strokeStyle = n ? GREY : GREEN; g.lineWidth = n ? 5 : 9; segment(g, hub, tip(angle + n * 2 * ALPHA)); }
    g.lineCap = 'butt';
    g.fillStyle = WHITE; disc(g, hub, 12);
  };
  const drawSpeeds = () => {
    const { g, w, h } = canvas('stepFig'), box: Box = { l: 66, r: w - 16, t: 10, b: h - 44 };
    const X = (n: number) => box.l + ((box.r - box.l) * n) / STEPS, Y = (v: number) => box.b - ((box.b - box.t) * v) / 3.1, at = (n: number): Point => [X(n), Y(speeds[n])];
    axes(g, box, [0, 2, 4, 6, 8, 10].map(n => [X(n), `${n}`]), [0, 1, 2, 3].map(v => [Y(v), v ? `${v} rad/s` : '0']));
    g.textAlign = 'center'; g.fillText('steps', (box.l + box.r) / 2, h - 16);
    g.strokeStyle = GREEN; g.lineWidth = 1.5; g.setLineDash([6, 5]); segment(g, [box.l, Y(SAME)], [box.r, Y(SAME)]); g.setLineDash([]);
    label(g, 'the step repeats', [box.r - 4, Y(SAME) + 16], GREEN, 'right');
    const done = Array.from({ length: step + 1 }, (_, n) => at(n));
    path(g, { color: GREY }, done, 1.5);
    g.fillStyle = WHITE; done.forEach(p => disc(g, p, 5));
  };
  return (passed: number) => { roll(passed / 2); drawWheel(); drawSpeeds(); };
}
