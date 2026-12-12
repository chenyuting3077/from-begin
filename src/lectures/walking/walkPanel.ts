/** Sections 1 and 7: the planned walk in 3D, and the same walk from above. */
import * as THREE from 'three';
import { $, input } from '../../lib/dom';
import { createScene } from '../../lib/robotScene';
import { loadDuck } from './duck';
import { DEFAULT, HEIGHT, stepTime, walk, type Gait } from './gait';
import { SHOWN, SLOW, drawTop } from './panels';

export function createWalkPanel() {
  const view = createScene($('view'), [0.62, -1.08, 0.46], [0, 0, 0.16]);
  let duck: Awaited<ReturnType<typeof loadDuck>> | undefined;
  loadDuck(view.scene).then(loaded => { duck = loaded; $('msg').remove(); }, e => {
    $('msg').textContent = 'The robot could not be loaded. Reload the page.';
    throw e;
  });
  // the light of the scene comes from the other side of the robot
  const fill = new THREE.DirectionalLight(0xffffff, 1.4);
  fill.position.set(0.6, -1.5, 1);
  view.scene.add(fill);
  const mark = (geometry: THREE.BufferGeometry, color: number) => {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ color, depthTest: false }));
    mesh.renderOrder = 1;
    view.scene.add(mesh);
    return mesh;
  };
  const body = mark(new THREE.SphereGeometry(0.009, 24, 16), 0xffffff), push = mark(new THREE.SphereGeometry(0.009, 24, 16), 0x4a8fe7);
  view.tag('centre of mass', body, 'body');
  view.tag('ground pushes here', push, 'push');

  let gait: Gait = SHOWN, test = false, time = 0;
  const choose = () => {
    const chosen: Gait = { ...DEFAULT, step: +input('allStep').value / 100, single: +input('allSingle').value / 100, lift: +input('allLift').value / 100 };
    $('allStepv').textContent = `${input('allStep').value} cm`;
    $('allSinglev').textContent = `${chosen.single.toFixed(2)} s`;
    $('allLiftv').textContent = `${input('allLift').value} cm`;
    const next = test ? chosen : SHOWN;
    // the same place in the step, so that the robot does not jump
    const part = time / stepTime(gait), sway = Math.max(...Array.from({ length: 60 }, (_, i) => Math.abs(walk(next, (i / 60) * stepTime(next)).body.y)));
    time = (part % 2) * stepTime(next);
    gait = next;
    $('allNow').textContent = `Speed ${((100 * gait.step) / stepTime(gait)).toFixed(0)} cm/s. The body sways ${(100 * sway).toFixed(1)} cm to each side.`;
  };
  for (const id of ['allStep', 'allSingle', 'allLift']) input(id).oninput = choose;
  choose();

  return {
    open(on: boolean) { test = on; choose(); },
    draw(passed: number) {
      time += passed * SLOW;
      const now = walk(gait, time);
      duck?.place(now);
      body.position.set(now.body.x, now.body.y, HEIGHT);
      push.position.set(now.push.x, now.push.y, 0.002);
      view.render([now.body.x, 0, 0.16]);
      if (test) drawTop('allTop', gait, time, true);
    },
  };
}
