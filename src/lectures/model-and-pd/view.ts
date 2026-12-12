import { buildCentreOfMass, buildRobot, createScene } from '../../lib/robotScene';
import type { Pose } from './simulation';

const pose = (bodies: ReturnType<typeof buildRobot>, { pos, quat }: Pose) => bodies.forEach((g, i) => {
  g.position.set(pos[3 * i], pos[3 * i + 1], pos[3 * i + 2]);
  // MuJoCo stores w first, three.js stores it last.
  g.quaternion.set(quat[4 * i + 1], quat[4 * i + 2], quat[4 * i + 3], quat[4 * i]);
});

export function createView(box: HTMLElement, target: Pose) {
  const view = createScene(box, [0.75, 1.75, 0.85], [0, -0.076, 0.62]);
  const robot = buildRobot(view.scene), ghost = buildRobot(view.scene, true), com = buildCentreOfMass(view.scene);
  pose(ghost, target);
  view.tag('Thigh joint', robot[6]);
  view.tag('Calf joint', robot[7]);
  view.tag('Wheel joint', robot[8]);
  view.tag('Centre of mass', com, 'com');
  return {
    draw(now: Pose, centre: number[], { labels, showTarget, free }: { labels: boolean; showTarget: boolean; free: boolean }) {
      pose(robot, now);
      com.position.fromArray(centre);
      com.visible = labels;
      view.showTags(labels);
      ghost.forEach(b => { b.visible = showTarget; });
      // follow the base once it is free
      view.render([free ? now.pos[3] : 0, -0.076, free ? 0.3 : 0.62]);
    },
  };
}
