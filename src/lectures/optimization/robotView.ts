/** The standing robot in 3D, with its weight and the forces from the ground. */
import * as THREE from 'three';
import { ORANGE, buildCentreOfMass, buildRobot, createScene } from '../../lib/robotScene';
import { poseOf } from './standing';

/** Where the frames of standing.ts are in the list of MuJoCo bodies: trunk, left leg, right leg. */
const BODY = [1, 6, 7, 8, 3, 4, 5], METRES_PER_NEWTON = 0.0026, HEAD = 0.03, UP = new THREE.Vector3(0, 0, 1);

export function createRobotView(box: HTMLElement) {
  const view = createScene(box, [0.25, 1.42, 0.36], [0, -0.076, 0.2]);
  const robot = buildRobot(view.scene), com = buildCentreOfMass(view.scene);
  /** An arrow along z from its origin. WebGL draws lines one pixel wide, so the shaft is a cylinder. */
  const arrow = (color: number) => {
    const material = new THREE.MeshBasicMaterial({ color, depthTest: false }), group = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1, 16), material), head = new THREE.Mesh(new THREE.ConeGeometry(0.012, HEAD, 20), material);
    shaft.rotation.x = head.rotation.x = Math.PI / 2;
    shaft.renderOrder = head.renderOrder = 2;
    group.add(shaft, head);
    view.scene.add(group);
    return (from: number[], force: THREE.Vector3) => {
      const length = force.length() * METRES_PER_NEWTON;
      group.position.fromArray(from);
      group.quaternion.setFromUnitVectors(UP, force.clone().normalize());
      shaft.scale.y = length - HEAD;
      shaft.position.z = (length - HEAD) / 2;
      head.position.z = length - HEAD / 2;
    };
  };
  const ground = [arrow(0xffffff), arrow(0xffffff)], weight = arrow(ORANGE), ends = [new THREE.Object3D(), new THREE.Object3D()];
  view.tag('Weight', ends[0], 'com');
  view.tag('Ground force', ends[1], 'force');
  const matrix = new THREE.Matrix4();
  return {
    set(z: number[]) {
      const pose = poseOf(z);
      pose.frames.forEach(({ R, p }, i) => {
        matrix.set(R[0], R[3], R[6], p[0], R[1], R[4], R[7], p[1], R[2], R[5], R[8], p[2], 0, 0, 0, 1);
        matrix.decompose(robot[BODY[i]].position, robot[BODY[i]].quaternion, robot[BODY[i]].scale);
      });
      com.position.fromArray(pose.com);
      const forces = [18, 21].map(i => new THREE.Vector3().fromArray(z, i));
      forces.forEach((f, i) => ground[i](pose.contacts[i], f));
      weight(pose.com, forces[0].clone().add(forces[1]).negate());
      ends[0].position.copy(com.position);
      ends[1].position.fromArray(pose.contacts[0]).z += 0.02;
    },
    draw: () => view.render([0, -0.076, 0.2]),
  };
}
