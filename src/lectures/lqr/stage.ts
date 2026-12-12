/** Switches the figure panel as the text scrolls, and draws the one on screen. */
import { $ } from '../../lib/dom';
import { horizonFigure, linearFigure, modelFigure, poleFigure, weightFigure } from './panels';
import { createRobotPanel } from './robotPanel';

/** The panel of each section, in order. */
const PANELS = ['robotPanel', 'modelPanel', 'linearPanel', 'weightPanel', 'aheadPanel', 'polePanel', 'robotPanel'], TEST = 7;
const draw: Record<string, (passed: number) => void> = {};
let step = 0, robot: Awaited<ReturnType<typeof createRobotPanel>> | undefined;

modelFigure();
linearFigure();
draw.weightPanel = weightFigure();
draw.aheadPanel = horizonFigure();
draw.polePanel = poleFigure();

function findStep() {
  let n = 1;
  document.querySelectorAll<HTMLElement>('[data-step]').forEach(s => { if (s.getBoundingClientRect().top < innerHeight * 0.55) n = +s.dataset.step!; });
  if (n === step) return;
  step = n;
  new Set(PANELS).forEach(id => { $(id).hidden = id !== PANELS[n - 1]; });
  $('first').hidden = n === TEST;
  $('test').hidden = n !== TEST;
  if (PANELS[n - 1] === 'robotPanel') robot?.open(n === TEST);
}
addEventListener('scroll', findStep, { passive: true });
addEventListener('resize', findStep);
findStep();

let last = performance.now();
requestAnimationFrame(function frame(now) {
  requestAnimationFrame(frame);
  const passed = Math.min(0.1, Math.max(0, now - last) / 1000), panel = PANELS[step - 1];
  last = now;
  if ($(panel).clientWidth) draw[panel]?.(passed);
});

robot = await createRobotPanel();
robot.open(step === TEST);
draw.robotPanel = robot.draw;
