/** Switches the figure panel as the text scrolls, and connects the robot to its height slider. */
import { $, input } from '../../lib/dom';
import { drawTorque } from '../../lib/torqueBars';
import { cartpoleFigure, conditionFigure, convergence, hessianFigure, lineSearchFigure, newtonFigure, steps } from './panels';
import { createRobotView } from './robotView';
import { solveStanding } from './standing';

/** The panel of each section, in order. */
const PANELS = ['robotPanel', 'conditionPanel', 'newtonPanel', 'searchPanel', 'hessianPanel', 'cartpolePanel', 'robotPanel'];
const ROBOT_RESULTS = 7;
let step = 0;

const drawTerrain = conditionFigure();
newtonFigure();
lineSearchFigure();
hessianFigure();
cartpoleFigure();

const view = createRobotView($('view'));
function stand() {
  const h = +input('height').value, full = solveStanding(h), gauss = solveStanding(h, { gaussNewton: true }), { z } = full.path[full.path.length - 1];
  $('heightv').textContent = `${h.toFixed(2)} m`;
  view.set(z);
  drawTorque(z.slice(12, 14));
  convergence('robotFig', full, gauss, 1e-8, 400, 190);
  $('robotFull').textContent = steps(full);
  $('robotGauss').textContent = steps(gauss);
}
input('height').oninput = stand;
stand();

function findStep() {
  let n = 1;
  document.querySelectorAll<HTMLElement>('[data-step]').forEach(s => { if (s.getBoundingClientRect().top < innerHeight * 0.55) n = +s.dataset.step!; });
  if (n === step) return;
  step = n;
  new Set(PANELS).forEach(id => { $(id).hidden = id !== PANELS[n - 1]; });
  $('charts').hidden = n !== ROBOT_RESULTS;
}
addEventListener('scroll', findStep, { passive: true });
addEventListener('resize', findStep);
findStep();

let last = performance.now();
requestAnimationFrame(function frame(now) {
  requestAnimationFrame(frame);
  const passed = Math.min(0.1, Math.max(0, now - last) / 1000), panel = PANELS[step - 1];
  last = now;
  if (!$(panel).clientWidth) return;
  if (panel === 'robotPanel') view.draw();
  if (panel === 'conditionPanel') drawTerrain(passed);
});
