/** Runs the robot, and switches the figure panel as the text scrolls. */
import loadMujoco from '@mujoco/mujoco';
import { $, input } from '../../lib/dom';
import { TIMESTEP, robotXml } from '../../lib/pineapple';
import type { Point } from '../../lib/svg';
import { drawTorque } from '../../lib/torqueBars';
import { WINDOW, drawAngle } from './charts';
import { TARGET, script } from './robot';
import { createSim } from './simulation';
import { createView } from './view';

const MODEL = 1, CONTROL = 3;
const history: Point[] = [];
let step = MODEL, started = false;

function showGains() {
  const kp = +input('kp').value, kd = +input('kd').value, text: Record<string, string> = { kp: String(kp), kd: kd.toFixed(1) };
  $('kpv').textContent = text.kp;
  $('kdv').textContent = text.kd;
  document.querySelectorAll<HTMLElement>('[data-gain]').forEach(e => { e.textContent = text[e.dataset.gain!]; });
  $('script').textContent = script(kp.toFixed(1), text.kd);
  return { kp, kd };
}

function save(name: string, text: string) {
  const a = document.createElement('a'), url = URL.createObjectURL(new Blob([text]));
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$('getXml').onclick = () => save('pineapple_v0.xml', '<!-- Simplified pineapple_v0. Masses, dimensions and limits: github.com/morrisx28/mujoco_course -->\n' + robotXml(false));
$('getPy').onclick = () => save('hold_pose.py', $('script').textContent!);
showGains();

async function load() {
  try {
    const sim = createSim(await loadMujoco());
    return { sim, view: createView($('view'), sim.targetPose()) };
  } catch (e) {
    $('msg').textContent = 'The simulation could not start. Reload the page, or try another browser.';
    throw e;
  }
}
const { sim, view } = await load();
$('msg').remove();

function record() {
  history.push([sim.time, sim.calf]);
  while (history[0][0] < sim.time - WINDOW) history.shift();
}
function showRelease() { $('release').textContent = sim.free ? 'Weld it again' : 'Release the base'; }
function restart() {
  sim.restart();
  history.length = 0;
  record();
  showRelease();
}
function setGains() { Object.assign(sim, showGains()); }
function findStep() {
  step = MODEL;
  document.querySelectorAll<HTMLElement>('[data-step]').forEach(s => { if (s.getBoundingClientRect().top < innerHeight * 0.55) step = +s.dataset.step!; });
  $('charts').hidden = $('restart').hidden = step < CONTROL;
  if (step >= CONTROL) started = true;
}

$('kp').oninput = $('kd').oninput = setGains;
$('restart').onclick = restart;
$('release').onclick = () => { if (sim.free) return restart(); sim.release(); showRelease(); };
addEventListener('scroll', findStep, { passive: true });
addEventListener('resize', findStep);
setGains();
restart();
findStep();

let last = performance.now(), owed = 0;
requestAnimationFrame(function frame(now) {
  requestAnimationFrame(frame);
  owed = started ? Math.min(0.1, owed + Math.max(0, now - last) / 1000) : 0;
  last = now;
  for (; owed >= TIMESTEP; owed -= TIMESTEP) { sim.step(); record(); }
  view.draw(sim.pose, sim.com, { labels: step === MODEL, showTarget: step >= CONTROL && !sim.free, free: sim.free });
  if (step < CONTROL || !$('view').clientWidth) return;
  $('gap').textContent = Math.abs(sim.calf - TARGET[1]).toFixed(2) + ' rad';
  drawAngle(history, sim.time);
  drawTorque(sim.torque);
});
