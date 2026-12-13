import { buildCentreOfMass, buildRobot, createScene, GREEN, placeBodies, type Pose } from '../../lib/robotScene';

export function createView(box: HTMLElement, target: Pose) {
  const view = createScene(box, [0.75, 1.75, 0.85], [0, -0.076, 0.62]);
  const robot = buildRobot(view.scene, false, GREEN), ghost = buildRobot(view.scene, true), com = buildCentreOfMass(view.scene);
  placeBodies(ghost, target);
  view.tag('Thigh joint', robot[6]);
  view.tag('Calf joint', robot[7]);
  view.tag('Wheel joint', robot[8]);
  view.tag('Centre of mass', com, 'com');
  return {
    draw(now: Pose, centre: number[], { labels, showTarget, free }: { labels: boolean; showTarget: boolean; free: boolean }) {
      placeBodies(robot, now);
      com.position.fromArray(centre);
      com.visible = labels;
      view.showTags(labels);
      ghost.forEach(b => { b.visible = showTarget; });
      // follow the base once it is free
      view.render([free ? now.pos[3] : 0, -0.076, free ? 0.3 : 0.62]);
    },
  };
}
