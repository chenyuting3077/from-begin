/** Section 4: which unknowns each row of G uses. */
import { BLUE, GREEN, ORANGE } from '../../lib/colors';
import { $, input } from '../../lib/dom';
import { pen, type Point } from '../../lib/svg';

const PARTS = {
  startRow: 'The first state is the one that the robot measures now.',
  motionRows: 'The next state, minus what the model predicts, is zero.',
  limitRows: 'One row for each unknown: it stays between − and + its limit.',
};
type Part = keyof typeof PARTS;

export function matrixFigure() {
  let chosen: Part = 'motionRows';
  const show = () => {
    const N = +input('count').value, columns = 2 * N + 1, rows = 1 + N + columns, p = pen(), W = 540, H = 470, TOP = 34, RIGHT = 96;
    const cell = Math.min((W - RIGHT - 20) / columns, (H - TOP) / rows), l = (W - RIGHT - cell * columns) / 2, wide = Math.min(cell * 1.7, (W - RIGHT - 20) / columns), L = (W - RIGHT - wide * columns) / 2 || l;
    const at = (row: number, column: number): Point => [L + column * wide, TOP + row * cell], part = (row: number): Part => (row === 0 ? 'startRow' : row <= N ? 'motionRows' : 'limitRows');
    const name = (x: number, y: number, main: string, sub: number | string, color: string, size = 15, opacity = 1) =>
      p.add('text', { x, y, style: `fill:${color};font-size:${size}px;opacity:${opacity}` }, main + String(sub).replace(/\d/g, d => '₀₁₂₃₄₅₆₇₈₉'[+d]));
    for (let c = 0; c < columns; c++) name(at(0, c)[0] + wide / 2, TOP - 12, c <= N ? 'x' : 'u', c <= N ? c : c - N - 1, c <= N ? '#fff' : GREEN);
    const size = Math.min(15, cell * 0.62);
    const block = (row: number, column: number, text: string, color: string) => {
      const [x, y] = at(row, column), on = part(row) === chosen;
      p.add('rect', { x: x + 1, y: y + 1, width: wide - 2, height: cell - 2, rx: 3, style: `fill:${color};stroke:none;opacity:${on ? 1 : 0.22}` });
      if (cell > 15) name(x + wide / 2, y + cell / 2 + size * 0.36, text, '', '#000', size, on ? 1 : 0.5);
    };
    for (let r = 0; r < rows; r++) for (let c = 0; c < columns; c++) p.add('rect', { x: at(r, c)[0] + 1, y: at(r, c)[1] + 1, width: wide - 2, height: cell - 2, rx: 3, style: 'fill:#181818;stroke:none' });
    block(0, 0, 'I', '#d9d9d9');
    for (let i = 0; i < N; i++) {
      block(i + 1, i, '−A', BLUE);
      block(i + 1, i + 1, 'I', '#d9d9d9');
      block(i + 1, N + 1 + i, '−B', GREEN);
    }
    for (let c = 0; c < columns; c++) block(N + 1 + c, c, 'I', c <= N ? '#d9d9d9' : GREEN);
    const side = (from: number, count: number, text: string, of: Part) => {
      const x = L + columns * wide + 12, a = TOP + from * cell + 3, b = TOP + (from + count) * cell - 3, on = of === chosen;
      p.line([x, a], [x, b], { stroke: on ? ORANGE : '#555', 'stroke-width': 3 });
      p.add('text', { x: x + 10, y: (a + b) / 2 + 5, style: `text-anchor:start;fill:${on ? '#fff' : '#777'};font-size:14px` }, text);
    };
    side(0, 1, '= now', 'startRow');
    side(1, N, '= 0', 'motionRows');
    side(N + 1, columns, '± limit', 'limitRows');
    $('matrixFig').innerHTML = p.markup();
    $('countv').textContent = String(N);
    $('matrixNow').textContent = PARTS[chosen];
    Object.keys(PARTS).forEach(id => $(id).setAttribute('aria-pressed', String(id === chosen)));
  };
  (Object.keys(PARTS) as Part[]).forEach(id => { $(id).onclick = () => { chosen = id; show(); }; });
  input('count').oninput = show;
  show();
  return () => {};
}
