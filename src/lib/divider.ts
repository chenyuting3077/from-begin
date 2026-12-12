import { $ } from './dom';

const DEFAULT = 52, MIN = 32, MAX = 72, KEY = 'stageWidth';

/** Makes the figure panel resizable by mouse and keyboard, and remembers its width. */
export function setUpDivider() {
  const page = document.querySelector<HTMLElement>('.page')!, split = $('split');
  let size = DEFAULT;
  const resize = (v: number) => {
    size = v < 20 ? 0 : Math.min(MAX, Math.max(MIN, v));
    page.classList.toggle('closed', !size);
    page.style.setProperty('--stage', size + '%');
    split.setAttribute('aria-valuenow', String(Math.round(size)));
    try { localStorage.setItem(KEY, String(size)); } catch {}
    dispatchEvent(new Event('resize'));
  };
  split.onpointerdown = e => { split.setPointerCapture(e.pointerId); split.classList.add('drag'); e.preventDefault(); split.focus({ preventScroll: true }); };
  split.onpointermove = e => {
    if (!split.classList.contains('drag')) return;
    const r = page.getBoundingClientRect(), edge = parseFloat(getComputedStyle(page).paddingRight);
    resize(((r.right - edge - 26 - e.clientX) / (r.width - 2 * edge)) * 100);
  };
  split.onpointerup = split.onpointercancel = () => split.classList.remove('drag');
  split.ondblclick = () => resize(DEFAULT);
  split.onkeydown = e => {
    const d = { ArrowLeft: 4, ArrowRight: -4 }[e.key];
    if (!d) return;
    e.preventDefault();
    resize(size ? (size + d < MIN ? 0 : size + d) : d > 0 ? MIN : 0);
  };
  let saved: string | null = null;
  try { saved = localStorage.getItem(KEY); } catch {}
  resize(saved === null ? DEFAULT : +saved);
}
