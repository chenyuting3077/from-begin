/** Switches the figure panel as the text scrolls, and draws the one on screen. */
import { $ } from '../../lib/dom';
import { aheadFigure, fallFigure, pushFigure, swingFigure, timingFigure } from './panels';
import { createWalkPanel } from './walkPanel';

/** The panel of each section, in order. */
const PANELS = ['walkPanel', 'timingPanel', 'fallPanel', 'pushPanel', 'aheadPanel', 'swingPanel', 'walkPanel'], TEST = 7;
const walking = createWalkPanel();
const draw: Record<string, (passed: number) => void> = {
  walkPanel: walking.draw, timingPanel: timingFigure(), fallPanel: fallFigure(), pushPanel: pushFigure(), aheadPanel: aheadFigure(), swingPanel: swingFigure(),
};
let step = 0;

function findStep() {
  let n = 1;
  document.querySelectorAll<HTMLElement>('[data-step]').forEach(s => { if (s.getBoundingClientRect().top < innerHeight * 0.55) n = +s.dataset.step!; });
  if (n === step) return;
  step = n;
  new Set(PANELS).forEach(id => { $(id).hidden = id !== PANELS[n - 1]; });
  $('test').hidden = n !== TEST;
  if (PANELS[n - 1] === 'walkPanel') walking.open(n === TEST);
}
addEventListener('scroll', findStep, { passive: true });
addEventListener('resize', findStep);
findStep();

let last = performance.now();
requestAnimationFrame(function frame(now) {
  requestAnimationFrame(frame);
  const passed = Math.min(0.1, Math.max(0, now - last) / 1000), panel = PANELS[step - 1];
  last = now;
  if ($(panel).clientWidth) draw[panel](passed);
});
