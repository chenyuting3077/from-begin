/** The Open Duck Mini, with the joints of both legs set so that the feet and the body follow the plan. */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { link } from '../../lib/link';
import type { walk } from './gait';
import { COM, FOOT, HIP, LEG_X, LIMB, ROLL_Y, legPose } from './legs';

type Moment = ReturnType<typeof walk>;
const SIDES = ['left', 'right'], GREEN = new THREE.Color(0x76b900), YELLOW = '#f9b500', OUTSIDE = -0.12;
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);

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
    const [, link, color] = mesh.name.match(/^(.*)_([0-9a-f]{6})$/)!;
    const material = new THREE.MeshStandardMaterial({ color: `#${color}`, roughness: 0.6, metalness: 0.1 });
    const part = new THREE.Mesh(toCreasedNormals(mesh.geometry, 0.6), material);
    part.castShadow = true;
    links[link].add(part);
    if (link.endsWith('ankle') && `#${color}` === YELLOW) soles[SIDES.indexOf(link.split('_')[0])].push(material);
  }
  scene.add(base);
  const joints = [0, 1, 2].map(() => new THREE.Object3D()), [head, centre, foot] = [0, 1, 2].map(() => new THREE.Object3D()), top = new THREE.Box3().setFromObject(links.body).max;

  return {
    /** The hip, knee and ankle of the right leg, for labels. */
    joints,
    head, centre, foot,
    place(moment: Moment) {
      base.position.set(moment.body.x - COM.x, moment.body.y, HIP);
      moment.feet.forEach((foot, i) => {
        const { x, y, z, roll, thigh, shank } = legPose(moment, i);
        const M = (joint: string) => links[`${SIDES[i]}_${joint}`].matrix;
        M('hip_roll').copy(turn(X, roll, 0, i ? -ROLL_Y : ROLL_Y, 0));
        M('hip_pitch').copy(M('hip_roll')).multiply(turn(Y, thigh, LEG_X, 0, 0));
        M('knee').copy(M('hip_pitch')).multiply(turn(Y, shank - thigh, LEG_X, 0, -LIMB));
        // the leg has no joint that rolls the foot; it is drawn flat, as it is planned
        M('ankle').makeTranslation(x - FOOT.x, y - FOOT.y[i], z - FOOT.z);
        soles[i].forEach(m => { if (foot.down) m.color.copy(GREEN); else m.color.set(YELLOW); });
      });
      head.position.set(top.x - 0.02, 0, top.z - 0.12).add(base.position);
      centre.position.set(COM.x, 0, COM.z).add(base.position);
      foot.position.set(moment.feet[1].x, moment.feet[1].y, moment.feet[1].z);
      joints.forEach((joint, n) => joint.position.set(LEG_X, OUTSIDE, -n * LIMB).applyMatrix4(links[n === 2 ? 'right_knee' : 'right_hip_pitch'].matrix).add(base.position));
    },
  };
}
