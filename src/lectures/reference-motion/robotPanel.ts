/** Sections 1, 8, 9 and 11: the robot in 3D with its joint angles or goals, the angles against time, and the saved frames. */
import type { Object3D } from 'three';
import { axes, canvas, disc, path, segment, type Box } from '../../lib/canvas';
import { BLUE, GREEN, GREY, ORANGE, WHITE } from '../../lib/colors';
import { $, input } from '../../lib/dom';
import { label } from '../../lib/figure';
import { signed } from '../../lib/format';
import type { Point } from '../../lib/svg';
import { createDuckScene } from '../walking/duckScene';
import { HEIGHT, stepTime, walk, type Gait } from '../walking/gait';
import { legPose } from '../walking/legs';
import { SHOWN, SLOW } from '../walking/panels';
import { degrees } from './panels';

type Mode = 'goal' | 'goals' | 'whole' | 'saved';
const NAMES = ['hip', 'knee', 'ankle'], COLORS = [WHITE, GREEN, BLUE], KNEE_LIMIT = 90, RATE = 50, FRAMES = 40, SAVED: Gait = { ...SHOWN, lift: 0.01 };

/** Roll, hip, knee and ankle of leg `i`, with the signs of the left leg in the URDF; the sole stays flat. */
function angles(gait: Gait, t: number, i: number) {
  const { roll, thigh, shank } = legPose(walk(gait, t), i);
  return [-roll, -thigh, thigh - shank, shank];
}

export function createRobotPanel() {
  const { view, loading } = createDuckScene([0.55, -1.15, 0.38], [0, 0, 0.17]);
  let duck: Awaited<typeof loading> | undefined, tags: HTMLElement[] = [], goals: HTMLElement[] = [];
  let mode: Mode = 'goal', time = 0, playing = false;
  loading.then(loaded => {
    duck = loaded;
    tags = duck.joints.map(joint => view.tag('', joint));
    goals = [['head', duck.head], ['centre of mass', duck.centre], ['feet', duck.foot]].map(([text, at]) => view.tag(text as string, at as Object3D));
    showTags();
  });
  const showTags = () => {
    tags.forEach(tag => { tag.hidden = mode !== 'goal' && mode !== 'whole'; });
    goals.forEach(tag => { tag.hidden = mode !== 'goals'; });
  };

  const gait = (): Gait => (mode === 'whole' ? { ...SHOWN, lift: +input('lift').value / 100 } : mode === 'saved' ? SAVED : SHOWN);
  const showLift = () => {
    const chosen: Gait = { ...SHOWN, lift: +input('lift').value / 100 }, most = Math.max(...Array.from({ length: 200 }, (_, n) => (angles(chosen, (n / 100) * stepTime(chosen), 1)[2] * 180) / Math.PI));
    $('liftv').textContent = `${input('lift').value} cm`;
    $('wholeNow').textContent = `The plan bends the knee by ${most.toFixed(1)}°. ${most > KNEE_LIMIT ? `But it cannot bend past ${KNEE_LIMIT}°, so the robot cannot do this.` : 'The robot can do this.'}`;
  };
  const showFrame = () => {
    const n = +input('frame').value, t = n / RATE, { body, feet } = walk(SAVED, t), dt = 1 / RATE;
    $('framev').textContent = `${n}`;
    $('savedBody').textContent = [body.x, body.y, HEIGHT].map(v => signed((100 * v).toFixed(1))).join(', ') + ' cm';
    const now = [0, 1].map(i => angles(SAVED, t, i)), before = [0, 1].map(i => angles(SAVED, t - dt, i)), after = [0, 1].map(i => angles(SAVED, t + dt, i));
    ['roll', ...NAMES].forEach((name, j) => [0, 1].forEach(i => {
      $(`${name}${i}`).textContent = degrees(now[i][j]);
      $(`${name}Speed${i}`).textContent = `${degrees((after[i][j] - before[i][j]) / (2 * dt))}/s`;
    }));
    [0, 1].forEach(i => { $(`down${i}`).textContent = feet[i].down ? 'yes' : 'no'; });
  };
  const play = (on: boolean) => { playing = on; $('play').textContent = on ? 'Stop' : 'Play'; };
  input('lift').oninput = showLift;
  input('frame').oninput = () => { play(false); showFrame(); };
  $('play').onclick = () => { play(!playing); time = +input('frame').value / RATE; };
  showLift(); showFrame();

  function drawAngles() {
    const { g, w, h } = canvas('anglesFig'), box: Box = { l: 46, r: w - 62, t: 10, b: h - 40 }, g0 = gait(), span = 2 * stepTime(g0), from = Math.floor(time / span) * span;
    const X = (t: number) => box.l + ((box.r - box.l) * t) / span, Y = (v: number) => box.b - ((box.b - box.t) * (v + 90)) / 230;
    axes(g, box, [0, 0.1, 0.2, 0.3, 0.4].map(t => [X(t), `${t} s`]), [-90, -45, 0, 45, 90].map(v => [Y(v), `${signed(v)}°`]));
    g.strokeStyle = ORANGE; g.lineWidth = 1.5; g.setLineDash([6, 5]); segment(g, [box.l, Y(KNEE_LIMIT)], [box.r, Y(KNEE_LIMIT)]); g.setLineDash([]);
    label(g, 'the knee stops here', [box.r - 8, Y(KNEE_LIMIT) - 13], ORANGE, 'right');
    NAMES.forEach((name, j) => {
      const points = Array.from({ length: 161 }, (_, n): Point => { const t = (n / 160) * span; return [X(t), Y((angles(g0, from + t, 1)[j + 1] * 180) / Math.PI)]; });
      path(g, { color: COLORS[j] }, points, 2.5);
      if (name === 'knee') {
        g.save(); g.beginPath(); g.rect(box.l, 0, box.r - box.l, Y(KNEE_LIMIT)); g.clip();
        path(g, { color: ORANGE }, points, 3.5); g.restore();
      }
      label(g, name, [box.r + 10, points.at(-1)![1] + [8, 0, -8][j]], COLORS[j], 'left');
      const t = time - from;
      g.fillStyle = COLORS[j]; disc(g, [X(t), Y((angles(g0, time, 1)[j + 1] * 180) / Math.PI)], 5);
    });
    g.strokeStyle = GREY; g.lineWidth = 1; segment(g, [X(time - from), box.t], [X(time - from), box.b]);
    g.fillStyle = GREY; g.textAlign = 'center'; g.fillText('time', (box.l + box.r) / 2, h - 7);
  }

  return {
    open(next: Mode) {
      mode = next;
      $('whole').hidden = mode !== 'whole'; $('saved').hidden = mode !== 'saved';
      $('viewTitle').textContent = mode === 'saved' ? 'The saved motion, one frame at a time' : mode === 'whole' ? 'Only the planned angles: no motors, no gravity' : 'The walk of lecture 5, at a quarter of the real speed';
      showTags();
      play(false);
      if (mode === 'saved') showFrame();
    },
    draw(passed: number) {
      if (mode !== 'saved') time += passed * SLOW;
      else if (playing) {
        time = (time + passed * SLOW) % ((FRAMES + 1) / RATE);
        const n = Math.floor(time * RATE);
        if (n !== +input('frame').value) { input('frame').value = `${n}`; showFrame(); }
      }
      const moment = walk(gait(), mode === 'saved' ? +input('frame').value / RATE : time);
      duck?.place(moment);
      const now = angles(gait(), time, 1);
      tags.forEach((tag, j) => {
        tag.textContent = `${NAMES[j]} ${degrees(now[j + 1])}`;
        tag.classList.toggle('over', mode === 'whole' && j === 1 && (now[2] * 180) / Math.PI > KNEE_LIMIT);
      });
      view.render([moment.body.x, 0, 0.17]);
      if (mode === 'whole') drawAngles();
    },
  };
}
