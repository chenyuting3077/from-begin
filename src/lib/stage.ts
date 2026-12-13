/** Shows the figure panel of the section on screen, and draws it in every frame. */
import { $ } from './dom';

type Draw = (passed: number) => void;

/** `panels` has the id of the panel of each section, in order. `open` runs when the reader comes to a section. */
export function runStage(panels: string[], draw: Record<string, Draw>, open: (section: number) => void) {
  let section = 0;
  const find = () => {
    let n = 1;
    document.querySelectorAll<HTMLElement>('[data-step]').forEach(s => { if (s.getBoundingClientRect().top < innerHeight * 0.55) n = +s.dataset.step!; });
    if (n === section) return;
    section = n;
    new Set(panels).forEach(id => { $(id).hidden = id !== panels[n - 1]; });
    open(n);
  };
  addEventListener('scroll', find, { passive: true });
  addEventListener('resize', find);
  find();

  let last = performance.now();
  requestAnimationFrame(function frame(now) {
    requestAnimationFrame(frame);
    const passed = Math.min(0.1, Math.max(0, now - last) / 1000), panel = panels[section - 1];
    last = now;
    if ($(panel).clientWidth) draw[panel](passed);
  });
}
