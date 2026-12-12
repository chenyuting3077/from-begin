/** The cost of the small problem as a landscape that can be seen from the side and from above. */
import * as THREE from 'three';
import { GREEN } from '../../lib/colors';
import type { Point } from '../../lib/svg';
import { LEVELS, contours, cost } from './circlePlot';
import { RADIUS } from './problems';

/** Size of the map drawing, and its pixels per unit. The camera uses the same scale, so both line up from above. */
export const MAP = 540, MAP_SCALE = 350;
/** The landscape is a disc, so that it is equally wide from every side. It holds the circle and the lowest point. */
export const CENTRE: Point = [-0.09, 0.1], REACH = 0.76;
const HEIGHT = 0.2, BASE = -0.16, SECONDS = 1.1;
// From above the view is almost parallel, so that heights do not shift the landscape against the map.
const SIDE = { azimuth: -3.3, polar: 1.02, zoom: 0.84, degrees: 30 }, ABOVE = { azimuth: -Math.PI / 2, polar: 1e-3, zoom: 1, degrees: 0.4 };

const onSurface = (x: number, y: number, lift = 0) => new THREE.Vector3(x, y, HEIGHT * cost(x, y) + lift);

function buildSurface() {
  const geometry = new THREE.RingGeometry(0, REACH, 96, 48).translate(...CENTRE, 0), at = geometry.attributes.position, colors: number[] = [];
  const low = new THREE.Color(0x1c2a12), high = new THREE.Color(0x4c5157), mixed = new THREE.Color();
  for (let i = 0; i < at.count; i++) {
    const c = cost(at.getX(i), at.getY(i));
    at.setZ(i, HEIGHT * c);
    mixed.lerpColors(low, high, Math.min(1, Math.max(0, c / 7)));
    colors.push(mixed.r, mixed.g, mixed.b);
  }
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.computeVertexNormals();
  return new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, side: THREE.DoubleSide }));
}

/** The side of the block that the landscape is cut from. */
function buildWall() {
  const positions: number[] = [], normals: number[] = [], n = 120;
  const rim = Array.from({ length: n + 1 }, (_, i) => (2 * Math.PI * i) / n).map(a => onSurface(CENTRE[0] + REACH * Math.cos(a), CENTRE[1] + REACH * Math.sin(a)));
  for (let i = 0; i < n; i++) {
    const a = rim[i], b = rim[i + 1], low = (p: THREE.Vector3) => [p.x, p.y, BASE];
    const out = (p: THREE.Vector3) => [(p.x - CENTRE[0]) / REACH, (p.y - CENTRE[1]) / REACH, 0];
    positions.push(...low(a), ...low(b), ...b, ...low(a), ...b, ...a);
    normals.push(...[a, b, b, a, b, a].flatMap(out));
  }
  const geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  const wall = new THREE.Mesh(geometry, new THREE.MeshStandardMaterial({ color: 0x6f7a68, roughness: 1 }));
  wall.castShadow = true;
  return wall;
}

/** A square grid that follows the surface. */
function buildGrid() {
  const points: THREE.Vector3[] = [], gap = 0.095, n = 48;
  for (let k = -7; k <= 7; k++) {
    const d = k * gap, half = Math.sqrt(REACH * REACH - d * d), at = (i: number) => -half + (2 * half * i) / n;
    for (let i = 0; i < n; i++) {
      points.push(onSurface(CENTRE[0] + d, CENTRE[1] + at(i), 0.002), onSurface(CENTRE[0] + d, CENTRE[1] + at(i + 1), 0.002));
      points.push(onSurface(CENTRE[0] + at(i), CENTRE[1] + d, 0.002), onSurface(CENTRE[0] + at(i + 1), CENTRE[1] + d, 0.002));
    }
  }
  return new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points), new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true }));
}

/** `map` is laid over the landscape, and fades in when the camera is above. */
export function createTerrain(box: HTMLElement, map: SVGSVGElement) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true;
  box.prepend(renderer.domElement);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  camera.up.set(0, 0, 1);
  const surface = buildSurface(), wall = buildWall(), grid = buildGrid(), lines = new THREE.LineBasicMaterial({ color: 0xffffff, transparent: true });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.6 }));
  floor.position.z = BASE;
  floor.receiveShadow = true;
  const light = new THREE.DirectionalLight(0xffffff, 2.2);
  light.position.set(-1.6, 1.3, 2);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  Object.assign(light.shadow.camera, { left: -1.4, right: 1.4, top: 1.4, bottom: -1.4 });
  scene.add(light, new THREE.HemisphereLight(0xffffff, 0x202020, 0.8), surface, wall, grid, floor);
  contours().forEach((segments, i) => {
    const points = segments.filter(([[x, y]]) => Math.hypot(x - CENTRE[0], y - CENTRE[1]) < REACH).flat().map(([x, y]) => new THREE.Vector3(x, y, HEIGHT * LEVELS[i] + 0.003));
    scene.add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(points), lines));
  });
  const ring = Array.from({ length: 120 }, (_, i) => (i / 60) * Math.PI).map(a => onSurface(RADIUS * Math.cos(a), RADIUS * Math.sin(a)));
  scene.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(ring, true), 240, 0.009, 10, true), new THREE.MeshBasicMaterial({ color: 0x4a8fe7 })));
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.035, 32, 20), new THREE.MeshStandardMaterial({ roughness: 0.4, emissiveIntensity: 0.45 }));
  scene.add(ball);

  let turn = 0, goal = 0, dirty = true;
  const side = { ...SIDE }, mix = (a: number, b: number, t: number) => a + (b - a) * t;
  box.onpointerdown = e => { if (!goal) box.setPointerCapture(e.pointerId); };
  box.onpointermove = e => {
    if (goal || !box.hasPointerCapture(e.pointerId)) return;
    side.azimuth -= e.movementX * 0.008;
    side.polar = Math.min(1.35, Math.max(0.2, side.polar - e.movementY * 0.008));
    dirty = true;
  };
  new ResizeObserver(() => { dirty = true; }).observe(box);

  return {
    place([x, y]: number[], solved: boolean) {
      ball.position.copy(onSurface(x, y, 0.03));
      ball.material.color.set(solved ? GREEN : '#fff');
      ball.material.emissive.copy(ball.material.color);
      dirty = true;
    },
    look(above: boolean) {
      goal = above ? 1 : 0;
      // the shorter way round, whichever way the reader turned the landscape
      side.azimuth = ABOVE.azimuth + Math.atan2(Math.sin(side.azimuth - ABOVE.azimuth), Math.cos(side.azimuth - ABOVE.azimuth));
      if (matchMedia('(prefers-reduced-motion: reduce)').matches) turn = goal;
      box.classList.toggle('above', above);
      dirty = true;
    },
    draw(passed: number) {
      if (!dirty && turn === goal) return;
      dirty = false;
      turn = goal ? Math.min(1, turn + passed / SECONDS) : Math.max(0, turn - passed / SECONDS);
      const t = turn * turn * (3 - 2 * turn), azimuth = mix(side.azimuth, ABOVE.azimuth, t), polar = mix(side.polar, ABOVE.polar, t);
      const w = box.clientWidth, h = box.clientHeight, half = (MAP * h) / (2 * MAP_SCALE * Math.min(w, h));
      renderer.setSize(w, h, false);
      const fov = mix(side.degrees, ABOVE.degrees, t), distance = half / Math.tan((fov * Math.PI) / 360) / mix(side.zoom, ABOVE.zoom, t);
      camera.fov = fov;
      camera.aspect = w / h;
      camera.near = distance - 2;
      camera.far = distance + 4;
      const centre = new THREE.Vector3(...CENTRE, mix(0.2, 0, t));
      camera.position.set(Math.sin(polar) * Math.cos(azimuth), Math.sin(polar) * Math.sin(azimuth), Math.cos(polar)).multiplyScalar(distance).add(centre);
      camera.lookAt(centre);
      camera.updateProjectionMatrix();
      const shown = Math.max(0, (turn - 0.85) / 0.15);
      map.style.opacity = String(shown);
      ball.visible = shown < 1;
      // bright enough to show the relief from the side, dark enough for the arrows from above
      surface.material.color.setScalar(mix(2.6, 1, t));
      grid.material.opacity = 0.3 * (1 - t);
      lines.opacity = 0.35 * t;
      wall.visible = floor.visible = turn < 1;
      renderer.render(scene, camera);
    },
  };
}
