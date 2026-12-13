/** Sections 1 and 9: the whole robot on a table in MuJoCo, to push. */
import loadMujoco from '@mujoco/mujoco';
import * as THREE from 'three';
import { $, input } from '../../lib/dom';
import { press } from '../../lib/figure';
import { TIMESTEP, robotXml } from '../../lib/pineapple';
import { buildRobot, createScene, placeBodies } from '../../lib/robotScene';
import { feedback } from '../lqr/lqr';
import { MAX_TORQUE } from '../lqr/pendulum';
import { createSim } from '../lqr/simulation';
import { poseOf, solveStanding } from '../optimization/standing';
import { DT, lqr, solve } from './mpc';

/** Half the length of the table, how high it is, and the push. */
const EDGE = 0.2, HEIGHT = 0.35, MIDDLE = -0.0762, DEPTH = 0.22, THICK = 0.015, PUSH = 20, FALLEN = 0.9;
/** The tilt weight that keeps the whole robot up in lecture 4. */
const q = [1, 1000, 1, 1], { K, P } = lqr(q, 1), FREE = Infinity;
const FLOOR = /<geom name="floor".*\/>/;

/** The robot starts with its wheels over the middle of the table. */
const tableXml = (x: number) => robotXml(true).replace(FLOOR, `<geom name="floor" type="plane" pos="0 0 ${-HEIGHT}" size="0 0 0.05" friction="1 0.005 0.0001" margin="0" condim="3"/>
<geom name="table" type="box" pos="${x} ${MIDDLE} ${-THICK}" size="${EDGE} ${DEPTH} ${THICK}" friction="1 0.005 0.0001" margin="0" condim="3"/>`);

export async function createRobotPanel() {
  const { contacts } = poseOf(solveStanding(0.3).path.at(-1)!.z), middle = (contacts[0][0] + contacts[1][0]) / 2;
  let sim: ReturnType<typeof createSim>;
  try {
    sim = createSim(await loadMujoco(), { xml: tableXml(middle), period: DT });
  } catch (e) {
    $('msg').textContent = 'The simulation could not start. Reload the page, or try another browser.';
    throw e;
  }
  $('msg').remove();
  const view = createScene($('view'), [-0.5, -1.9, 0.5], [0, MIDDLE, 0.05], -HEIGHT), robot = buildRobot(view.scene);
  const front = new THREE.DirectionalLight(0xffffff, 2);
  front.position.set(-0.6, -2, 1.6);
  view.scene.add(front);
  const add = (size: [number, number, number], at: [number, number, number], color: number) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
    mesh.position.set(...at);
    mesh.receiveShadow = mesh.castShadow = true;
    view.scene.add(mesh);
    return mesh;
  };
  add([2 * EDGE, 2 * DEPTH, 2 * THICK], [middle, MIDDLE, -THICK], 0x3a3f45);
  [-1, 1].forEach(a => [-1, 1].forEach(b => add([0.02, 0.02, HEIGHT - 2 * THICK], [middle + a * (EDGE - 0.02), MIDDLE + b * (DEPTH - 0.02), -HEIGHT / 2 - THICK], 0x2a2e33)));
  const lines = [-1, 1].map(side => ({ side, mesh: add([0.006, 2 * DEPTH, 0.002], [0, MIDDLE, 0.001], 0xe0662f) }));

  let last = false, predictive = false, over = false, owed = 0, furthest = 0;
  const limit = () => (last ? +input('line').value / 100 : 0.1);
  const restart = () => {
    sim.restart();
    over = false; furthest = 0;
    const most = limit();
    sim.control = last || predictive ? x => solve({ q, r: 1, P, K, N: 25, xMax: [most, FREE, FREE, FREE], uMax: MAX_TORQUE, soft: 1e4 }, x)?.u[0] ?? 0 : x => feedback(K, x);
    lines.forEach(({ side, mesh }) => { mesh.position.x = middle + side * most; mesh.visible = last || predictive; });
    $('linev').textContent = `${input('line').value} cm`;
    if (predictive) press('useMpc', 'useLqr'); else press('useLqr', 'useMpc');
    document.querySelectorAll('.push').forEach(b => { b.textContent = 'Push'; });
  };
  document.querySelectorAll<HTMLElement>('.push').forEach(b => {
    b.onclick = () => { if (over) restart(); else sim.push(PUSH); };
  });
  $('useLqr').onclick = () => { predictive = false; restart(); };
  $('useMpc').onclick = () => { predictive = true; restart(); };
  input('line').oninput = restart;
  restart();

  return {
    /** Shows the first experiment, or the one of the last section. */
    open(test: boolean) { last = test; restart(); },
    draw(passed: number) {
      for (owed = Math.min(0.1, owed + passed); owed >= TIMESTEP; owed -= TIMESTEP) sim.step();
      const [s, tilt] = sim.state;
      if (!over) furthest = Math.max(furthest, Math.abs(s));
      if (!over && (Math.abs(s) > EDGE || Math.abs(tilt) > FALLEN)) {
        over = true;
        sim.control = null;
        document.querySelectorAll('.push').forEach(b => { b.textContent = 'Start again'; });
      }
      placeBodies(robot, sim.pose);
      view.render([middle, MIDDLE, 0.05]);
      const text = over ? 'It rolls off the table.' : furthest < 0.01 ? 'It stands in the middle of the table.' : `Furthest from the middle: ${(100 * furthest).toFixed(1)} cm. The table ends at ${100 * EDGE} cm.`;
      $(last ? 'lastNow' : 'goalNow').textContent = text;
    },
  };
}
