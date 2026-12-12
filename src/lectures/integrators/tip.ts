import { $ } from '../../lib/dom';
import type { Method } from './integrators';

/** A pointer position: x inside the canvas, cx and cy in the window. */
export interface Pointer { x: number; cx: number; cy: number }

/** The line sample that identifies a method in legends and tables. */
export function key(m: Method) {
  const k = document.createElement('span');
  k.className = m.implicit ? 'key dash' : 'key';
  k.style.setProperty('--c', m.color);
  return k;
}

export const hideTip = () => { $('tip').hidden = true; };

export function showTip(p: Pointer, head: string, rows: [Method, string][]) {
  const tip = $('tip');
  tip.replaceChildren(head, ...rows.map(([m, value]) => {
    const row = document.createElement('div'), name = document.createElement('span'), b = document.createElement('b');
    name.textContent = m.name;
    b.textContent = value;
    row.append(key(m), name, b);
    return row;
  }));
  tip.hidden = false;
  const r = tip.getBoundingClientRect();
  tip.style.left = Math.min(innerWidth - r.width - 8, p.cx + 16) + 'px';
  tip.style.top = Math.min(innerHeight - r.height - 8, p.cy + 16) + 'px';
}
