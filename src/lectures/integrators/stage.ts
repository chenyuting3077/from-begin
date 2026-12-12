/** Switches the figure panel as the text scrolls, and connects its controls. */
import { $, input } from '../../lib/dom';
import { num, signed } from '../../lib/format';
import { METHODS } from './integrators';
import { BALL_DTS, BALL_END, TEST_DTS, behaviour, drawBall, drawEnergy, drawMotion, drawOrder, drawStiff, drawTest, hover } from './scenes';
import { DTS, sim } from './simulation';
import { cartpole, pendulum, stiff, type System } from './systems';
import { hideTip, key } from './tip';

type Scene = 'ball' | 'test' | 'motion' | 'order' | 'stiff' | 'springPanel' | 'tangentPanel';
interface StepInfo { scene: Scene; methods?: number[]; system?: System; title?: string; label?: string }

const TEST = { scene: 'test', label: 'Each integrator on a decay to zero, one panel per method, next to the exact solution' } as const;
const MOTION = { scene: 'motion', label: 'Animation of the simulated system, one copy per integrator' } as const;

/** What the panel shows for each `step` in the text. */
const STEPS: StepInfo[] = [
  { scene: 'ball', title: 'Falling ball, slow motion', label: 'A falling ball, exact and stepped, next to its speed plot. Rectangles under the speed line show the distance the steps cover' },
  TEST,
  { ...TEST, methods: [0, 1, 2] },
  { ...TEST, methods: [3, 4, 5] },
  { ...MOTION, title: 'Double pendulum' },
  { scene: 'order', title: 'Maximum energy error over 2 s (J)', label: 'Energy error against timestep on log axes, for six integrators' },
  { scene: 'stiff', title: 'Stiff decay: state x', label: 'Response of each integrator to a stiff decay' },
  { ...MOTION, title: 'Cart-pole', system: cartpole },
  { scene: 'springPanel' },
  { scene: 'tangentPanel' },
];
let step = -1, ballTime = 0;

const buttons = METHODS.map(m => {
  const b = document.createElement('button'), name = document.createElement('span'), output = document.createElement('output');
  name.textContent = m.name;
  b.append(key(m), name, output);
  b.onclick = () => { if (!sim.shown.delete(m)) sim.shown.add(m); legend(); };
  $('methods').append(b);
  return { b, output };
});
const legend = () => buttons.forEach(({ b }, i) => b.setAttribute('aria-pressed', String(sim.shown.has(METHODS[i]))));

function showStiff() {
  const h = +input('sdt').value / 1000;
  $('sdtv').textContent = (h * 1000).toFixed(1) + ' ms';
  if (STEPS[step]?.scene !== 'stiff') return;
  METHODS.forEach((m, i) => {
    const k = m.step(stiff, [1], h)![0], word = document.createElement('span');
    word.textContent = behaviour(k);
    buttons[i].output.replaceChildren(signed(k.toFixed(3)), ' ', word);
  });
}

function setStep(n: number) {
  if (n === step) return;
  step = n;
  const { scene, methods = [0, 1, 2, 3, 4, 5], system = pendulum, title = '', label = '' } = STEPS[n];
  const panel = scene === 'springPanel' || scene === 'tangentPanel', isStiff = scene === 'stiff';
  sim.shown = new Set(methods.map(i => METHODS[i]));
  sim.system = system;
  sim.restart();
  ballTime = 0;
  legend();
  hideTip();
  $('view').hidden = panel;
  $('springPanel').hidden = scene !== 'springPanel';
  $('tangentPanel').hidden = scene !== 'tangentPanel';
  $('title').textContent = title;
  $('testTitle').hidden = scene !== 'test';
  $('main').setAttribute('aria-label', label);
  $('restart').hidden = scene !== 'motion' && scene !== 'ball';
  $('oneRow').hidden = scene !== 'test';
  $('charts').hidden = panel || scene === 'ball' || scene === 'test';
  $('charts').classList.toggle('one', isStiff);
  $('energyBox').hidden = $('dtRow').hidden = isStiff;
  $('sdtRow').hidden = !isStiff;
  $('methodsTitle').textContent = isStiff ? 'Each step multiplies x by' : 'Methods, largest error (J)';
  showStiff();
}

function findStep() {
  let n = 0;
  document.querySelectorAll<HTMLElement>('[data-step]').forEach(s => { if (s.getBoundingClientRect().top < innerHeight * 0.55) n = +s.dataset.step!; });
  setStep(n);
}
function setBall() { $('bdtv').textContent = BALL_DTS[+input('bdt').value].toFixed(2) + ' s'; ballTime = BALL_END; }
function setTest() { $('odtv').textContent = TEST_DTS[+input('odt').value].toFixed(1) + ' s'; }
function setDt() { sim.dt = DTS[+input('dt').value]; $('dtv').textContent = `${sim.dt * 1000} ms`; sim.restart(); }

$('dt').oninput = setDt;
$('sdt').oninput = showStiff;
$('odt').oninput = setTest;
$('bdt').oninput = setBall;
$('restart').onclick = () => { sim.restart(); ballTime = 0; };
for (const id of ['main', 'energy'] as const) {
  $(id).addEventListener('pointermove', e => { hover[id] = { x: e.clientX - $(id).getBoundingClientRect().left, cx: e.clientX, cy: e.clientY }; });
  $(id).addEventListener('pointerleave', () => { hover[id] = null; hideTip(); });
}
addEventListener('scroll', () => { hover.main = hover.energy = null; hideTip(); findStep(); }, { passive: true });
addEventListener('resize', findStep);
setDt();
setTest();
setBall();
findStep();

let last = performance.now();
requestAnimationFrame(function frame(now) {
  requestAnimationFrame(frame);
  const passed = Math.min(0.1, Math.max(0, now - last) / 1000), { scene } = STEPS[step];
  last = now;
  sim.owed = Math.min(0.1, sim.owed + passed);
  if (!$('view').clientWidth) { sim.owed = 0; return; }
  if (scene === 'test') return drawTest();
  if (scene === 'stiff') return drawStiff();
  if (scene === 'ball') { ballTime = Math.min(BALL_END, ballTime + passed / 6); return drawBall(ballTime); }
  sim.catchUp();
  buttons.forEach(({ output }, i) => (output.textContent = sim.runs[i].dead ? 'failed' : num(sim.runs[i].worst)));
  drawEnergy();
  if (scene === 'order') drawOrder(); else drawMotion();
});
