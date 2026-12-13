/** Sections 1 and 7: the whole robot in MuJoCo, to push. */
import loadMujoco from '@mujoco/mujoco';
import { axes, canvas, path, type Box } from '../../lib/canvas';
import { GREEN, WHITE } from '../../lib/colors';
import { $, input } from '../../lib/dom';
import { signed } from '../../lib/format';
import { TIMESTEP } from '../../lib/pineapple';
import { buildRobot, createScene, placeBodies } from '../../lib/robotScene';
import type { Point } from '../../lib/svg';
import { feedback } from './lqr';
import { WEIGHTS, gainFor } from './panels';
import { MAX_TORQUE } from './pendulum';
import { createSim } from './simulation';

const FALLEN = 0.9, WINDOW = 6, FIRST_PUSH = 20, RELIABLE = 1000;

function drawHistory(id: string, history: Point[], time: number, most: number, ticks: number[], unit: string, color: string) {
  const { g, w, h } = canvas(id), box: Box = { l: 48, r: w - 8, t: 8, b: h - 8 }, X = (t: number) => box.r + ((box.r - box.l) * (t - time)) / WINDOW, Y = (v: number) => (box.t + box.b) / 2 - ((box.b - box.t) * Math.max(-most, Math.min(most, v))) / (2 * most);
  axes(g, box, [], ticks.map(t => [Y(t), signed(t) + unit]));
  path(g, { color }, history.map(([t, v]) => [X(t), Y(v)]));
}

export async function createRobotPanel() {
  let sim: ReturnType<typeof createSim>;
  try {
    sim = createSim(await loadMujoco());
  } catch (e) {
    $('msg').textContent = 'The simulation could not start. Reload the page, or try another browser.';
    throw e;
  }
  $('msg').remove();
  const view = createScene($('view'), [0.35, 1.5, 0.5], [0, -0.076, 0.2]), robot = buildRobot(view.scene), tilts: Point[] = [], torques: Point[] = [];
  let testing = false, on = false, down = false, owed = 0;

  const label = () => { document.querySelectorAll('.push').forEach(b => { b.textContent = down ? 'Stand up' : 'Push'; }); };
  const restart = () => { sim.restart(); tilts.length = torques.length = 0; down = false; label(); };
  const choose = () => {
    const weight = WEIGHTS[+input('robotWeight').value];
    const K = testing ? gainFor(weight) : on ? gainFor(RELIABLE) : null;
    sim.control = K && (x => feedback(K, x));
    $('robotWeightv').textContent = String(weight);
    $('forcev').textContent = `${input('force').value} N`;
    $('off').setAttribute('aria-pressed', String(!on));
    $('on').setAttribute('aria-pressed', String(on));
  };
  document.querySelectorAll<HTMLElement>('.push').forEach(b => {
    b.onclick = () => { if (down) restart(); else sim.push(testing ? +input('force').value : FIRST_PUSH); };
  });
  input('robotWeight').oninput = () => { choose(); restart(); };
  input('force').oninput = choose;
  $('off').onclick = () => { on = false; choose(); restart(); };
  $('on').onclick = () => { on = true; choose(); restart(); };
  choose();
  label();

  return {
    /** Shows the first experiment, or the test of section 7. */
    open(test: boolean) { testing = test; choose(); restart(); },
    draw(passed: number) {
      for (owed = Math.min(0.1, owed + passed); owed >= TIMESTEP; owed -= TIMESTEP) {
        sim.step();
        if (down) continue;
        tilts.push([sim.time, (sim.state[1] * 180) / Math.PI]);
        torques.push([sim.time, sim.torque]);
      }
      const time = tilts.at(-1)?.[0] ?? 0;
      while (tilts.length && tilts[0][0] < time - WINDOW) { tilts.shift(); torques.shift(); }
      if (!down && Math.abs(sim.state[1]) > FALLEN) { down = true; sim.control = null; label(); }
      placeBodies(robot, sim.pose);
      view.render([sim.pose.pos[3], -0.076, 0.2]);
      if (!testing) return;
      drawHistory('robotTilt', tilts, time, 20, [-20, 0, 20], '°', WHITE);
      drawHistory('robotTorque', torques, time, MAX_TORQUE, [-7, 0, 7], '', GREEN);
    },
  };
}
