/** The 3D view with the Open Duck Mini, and a message while it loads. */
import * as THREE from 'three';
import { $ } from '../../lib/dom';
import { createScene, type Vec3 } from '../../lib/robotScene';
import { loadDuck } from './duck';

export function createDuckScene(from: Vec3, to: Vec3) {
  const view = createScene($('view'), from, to);
  // the light of the scene comes from the other side of the robot
  const fill = new THREE.DirectionalLight(0xffffff, 1.4);
  fill.position.set(0.6, -1.5, 1);
  view.scene.add(fill);
  const loading = loadDuck(view.scene).then(duck => { $('msg').remove(); return duck; }, e => {
    $('msg').textContent = 'The robot could not be loaded. Reload the page.';
    throw e;
  });
  return { view, loading };
}
