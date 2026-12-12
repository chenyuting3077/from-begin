/** The Open Duck Mini, with the joints of both legs set so that the feet and the body follow the plan. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { link } from '../../lib/link';
import { HEIGHT, type walk } from './gait';

type Moment = ReturnType<typeof walk>;
// positions in the zero pose of the robot's URDF, measured from its base (m)
const COM = { x: -0.0243, z: 0.036 }, ROLL_Y = 0.035, LEG_X = -0.0351, LIMB = 0.0787, ANKLE = 0.0362;
const FOOT = { x: -0.0346, y: [0.0894, -0.0918], z: -0.1936 };
const SIDES = ['left', 'right'], GREEN = new THREE.Color(0x76b900), YELLOW = '#f9b500';
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);

/** A turn around an axis that goes through the point (x, y, z). */
const turn = (axis: THREE.Vector3, angle: number, x: number, y: number, z: number) =>
  new THREE.Matrix4().makeTranslation(x, y, z).multiply(new THREE.Matrix4().makeRotationAxis(axis, angle)).multiply(new THREE.Matrix4().makeTranslation(-x, -y, -z));

export async function loadDuck(scene: THREE.Scene) {
  const base = new THREE.Group(), links: Record<string, THREE.Group> = {}, soles: THREE.MeshStandardMaterial[][] = [[], []];
  for (const name of ['body', ...SIDES.flatMap(s => ['hip_roll', 'hip_pitch', 'knee', 'ankle'].map(j => `${s}_${j}`))]) {
    links[name] = new THREE.Group();
    links[name].matrixAutoUpdate = false;
    base.add(links[name]);
  }
  const file = await new GLTFLoader().loadAsync(link('/open-duck-mini/duck.glb')), meshes: THREE.Mesh[] = [];
  file.scene.traverse(o => { if (o instanceof THREE.Mesh) meshes.push(o); });
  for (const mesh of meshes) {
    // nodes are named after their joint and colour
    const [, link, color] = mesh.name.match(/^(.*)_([0-9a-f]{6})$/)!;
    const material = new THREE.MeshStandardMaterial({ color: `#${color}`, roughness: 0.6, metalness: 0.1 });
    const part = new THREE.Mesh(toCreasedNormals(mesh.geometry, 0.6), material);
    part.castShadow = true;
    links[link].add(part);
    if (link.endsWith('ankle') && `#${color}` === YELLOW) soles[SIDES.indexOf(link.split('_')[0])].push(material);
  }
  scene.add(base);

  return {
    place({ body, feet }: Moment) {
      base.position.set(body.x - COM.x, body.y, HEIGHT - COM.z);
      feet.forEach((foot, i) => {
        const side = i ? -1 : 1, x = foot.x - base.position.x, y = foot.y - base.position.y, z = foot.z - base.position.z;
        // from the front: the roll joint turns the leg until it points at the ankle
        const rollY = side * ROLL_Y, across = FOOT.y[i] - rollY, dy = y - rollY, dz = z + ANKLE, down = Math.sqrt(dy ** 2 + dz ** 2 - across ** 2);
        const roll = Math.atan2(dz, dy) - Math.atan2(-down, across);
        // from the side: two equal limbs, with the knee behind
        const dx = x - LEG_X, far = Math.min(Math.hypot(dx, down), 2 * LIMB), bend = Math.sqrt(LIMB ** 2 - far ** 2 / 4);
        const kneeX = dx / 2 - (bend * down) / far, kneeZ = -down / 2 - (bend * dx) / far;
        const thigh = Math.atan2(-kneeX, -kneeZ), shank = Math.atan2(kneeX - dx, kneeZ + down);
        const M = (joint: string) => links[`${SIDES[i]}_${joint}`].matrix;
        M('hip_roll').copy(turn(X, roll, 0, rollY, 0));
        M('hip_pitch').copy(M('hip_roll')).multiply(turn(Y, thigh, LEG_X, 0, 0));
        M('knee').copy(M('hip_pitch')).multiply(turn(Y, shank - thigh, LEG_X, 0, -LIMB));
        // the leg has no joint that rolls the foot; it is drawn flat, as it is planned
        M('ankle').makeTranslation(x - FOOT.x, y - FOOT.y[i], z - FOOT.z);
        soles[i].forEach(m => { if (foot.down) m.color.copy(GREEN); else m.color.set(YELLOW); });
      });
    },
  };
}
