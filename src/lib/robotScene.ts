import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export type Vec3 = [number, number, number];
/** World position and orientation of every MuJoCo body, as flat arrays. */
export interface Pose { pos: ArrayLike<number>; quat: ArrayLike<number> }
export const GREEN = 0x76b900, ORANGE = 0xe8a33d;
const JOINT = 0xb9c4d0, BODIES = 9;

const block = (x: number, y: number, z: number) => new RoundedBoxGeometry(x, y, z, 3, Math.min(x, y, z) * 0.25);
const disc = (r: number, h: number) => new THREE.CylinderGeometry(r, r, h, 40);

/** pineapple_v0 as one group per MuJoCo body: solid parts, or a transparent green ghost that marks a target pose. */
export function buildRobot(scene: THREE.Scene, ghost = false, leftJoint = JOINT) {
  const material = (color: number) => ghost
    ? new THREE.MeshBasicMaterial({ color: GREEN, transparent: true, opacity: 0.22, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
    : new THREE.MeshStandardMaterial({ color, roughness: 0.55, metalness: 0.15 });
  const bodies = Array.from({ length: BODIES }, () => { const g = new THREE.Group(); scene.add(g); return g; });
  const add = (body: number, geometry: THREE.BufferGeometry, color: number, at: Vec3) => {
    const mesh = new THREE.Mesh(geometry, material(color));
    mesh.position.set(...at);
    mesh.castShadow = !ghost;
    bodies[body].add(mesh);
  };
  for (const [thigh, y, color] of [[3, -1, JOINT], [6, 1, leftJoint]]) {
    const calf = thigh + 1, wheel = thigh + 2;
    add(thigh, block(0.06, 0.03, 0.2), 0x8b929a, [0, y * 0.0175, -0.09]);
    add(calf, block(0.042, 0.022, 0.19), 0x6d747c, [0, y * 0.0118, -0.09]);
    add(wheel, disc(0.07, 0.023), 0x24272b, [0, -y * 0.01, 0]);
    if (ghost) continue;
    add(thigh, disc(0.036, 0.04), color, [0, y * 0.0175, 0]);
    add(calf, disc(0.028, 0.034), color, [0, y * 0.0118, 0]);
    add(wheel, disc(0.02, 0.03), color, [0, -y * 0.01, 0]);
    add(wheel, block(0.012, 0.027, 0.1), 0x8b929a, [0, -y * 0.01, 0]);
  }
  if (!ghost) add(1, block(0.217, 0.164, 0.14), 0x4a4f55, [-0.036, 0, 0.058]);
  return bodies;
}

export const placeBodies = (bodies: THREE.Group[], { pos, quat }: Pose) => bodies.forEach((g, i) => {
  g.position.set(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]);
  // MuJoCo stores w first, three.js stores it last.
  g.quaternion.set(quat[4 * i + 1], quat[4 * i + 2], quat[4 * i + 3], quat[4 * i]);
});

export function buildCentreOfMass(scene: THREE.Scene) {
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.014, 24, 16), new THREE.MeshBasicMaterial({ color: ORANGE, depthTest: false }));
  ball.renderOrder = 1;
  scene.add(ball);
  return ball;
}

/** A lit floor with a grid at height `ground`, and a camera that the reader can turn. */
export function createScene(box: HTMLElement, from: Vec3, to: Vec3, ground = 0) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  box.prepend(renderer.domElement);

  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(33, 1, 0.05, 30);
  scene.fog = new THREE.Fog(0x0d100a, 2.4, 6);
  camera.up.set(0, 0, 1);
  camera.position.set(...from);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableZoom = controls.enablePan = false;
  controls.maxPolarAngle = 1.55;
  controls.target.set(...to);

  const light = new THREE.DirectionalLight(0xffffff, 2.6);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, { left: -1, right: 1, top: 1, bottom: -1 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.5 }));
  floor.receiveShadow = true;
  const grid = new THREE.GridHelper(40, 200, 0x2c3324, 0x1c2117);
  grid.rotation.x = Math.PI / 2;
  floor.position.z = grid.position.z = ground;
  scene.add(light, light.target, new THREE.HemisphereLight(0xffffff, 0x30382a, 1.5), floor, grid);

  const resize = () => {
    const w = box.clientWidth, h = box.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  new ResizeObserver(resize).observe(box);
  resize();

  const move = new THREE.Vector3(), at = new THREE.Vector3();
  const tags: { e: HTMLElement; object: THREE.Object3D }[] = [];
  return {
    scene,
    tag(text: string, object: THREE.Object3D, style = '') {
      const e = document.createElement('div');
      e.className = `tag ${style}`.trim();
      e.textContent = text;
      box.append(e);
      tags.push({ e, object });
      return e;
    },
    showTags(on: boolean) { tags.forEach(({ e }) => { e.hidden = !on; }); },
    /** Draws a frame, and moves the camera a little towards looking at `goal`. */
    render(goal: Vec3) {
      move.set(...goal).sub(controls.target).multiplyScalar(0.12);
      controls.target.add(move);
      camera.position.add(move);
      light.target.position.set(controls.target.x, -0.076, 0);
      light.position.set(controls.target.x + 1.2, 1.6, 2.6);
      controls.update();
      renderer.render(scene, camera);
      for (const { e, object } of tags) {
        at.copy(object.position).project(camera);
        e.style.transform = `translate(${((at.x + 1) / 2) * box.clientWidth + 22}px,${((1 - at.y) / 2) * box.clientHeight - 13}px)`;
      }
    },
  };
}
