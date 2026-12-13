/** Section 4: the matrix G for a plan of three steps, and the condition that each of its rows stands for. */
import { GREEN, ORANGE, WHITE } from '../../lib/colors';
import { $, input } from '../../lib/dom';
import { pen, type Point } from '../../lib/svg';

const N = 3, COLUMNS = 2 * N + 1, WIDE = 62, TALL = 38, LEFT = 10, TOP = 34, EMPTY = '#181818';
interface Row { part: string; blocks: [column: number, text: string][]; meaning: string }

const name = (column: number) => (column <= N ? ['x', column] : ['u', column - N - 1]);
const html = (column: number) => { const [letter, i] = name(column); return `<b class="${letter}">${letter}<sub>${i}</sub></b>`; };
const matrix = (letter: string) => `<i class="matrix">${letter}</i>`;
const most = (letter: string) => `${letter}<sub>max</sub>`;

const ROWS: Row[] = [
  { part: 'Start', blocks: [[0, 'I']], meaning: 'The plan starts from the state that the robot measures now.' },
  ...Array.from({ length: N }, (_, i): Row => ({
    part: 'Motion',
    blocks: [[i, '−A'], [i + 1, 'I'], [N + 1 + i, '−B']],
    meaning: `So ${html(i + 1)} = ${matrix('A')} ${html(i)} + ${matrix('B')} ${html(N + 1 + i)}: the next state follows from the model.`,
  })),
  ...Array.from({ length: COLUMNS }, (_, c): Row => ({
    part: 'Limits',
    blocks: [[c, 'I']],
    meaning: c <= N ? `So ${html(c)} stays inside the limits of the state.` : `So ${html(c)} is a torque that the motors can give.`,
  })),
];

function equation({ part, blocks }: Row) {
  const sum = blocks.map(([c, text], k) => `${k ? (text[0] === '−' ? ' − ' : ' + ') : text[0] === '−' ? '−' : ''}${matrix(text.replace('−', ''))} ${html(c)}`).join('');
  if (part === 'Start') return `${sum} = measured state`;
  if (part === 'Motion') return `${sum} = 0`;
  const [letter] = name(blocks[0][0]) as [string, number];
  return `−${most(letter)} ≤ ${sum} ≤ ${most(letter)}`;
}

export function matrixFigure() {
  const show = () => {
    const chosen = +input('row').value - 1, row = ROWS[chosen], used = new Set(row.blocks.map(([c]) => c)), p = pen();
    const at = (r: number, c: number): Point => [LEFT + c * WIDE, TOP + r * TALL];
    const cell = (r: number, c: number, fill: string, opacity = 1) => {
      const [x, y] = at(r, c);
      p.add('rect', { x: x + 1, y: y + 1, width: WIDE - 2, height: TALL - 2, rx: 3, style: `fill:${fill};stroke:none;opacity:${opacity}` });
    };
    for (let c = 0; c < COLUMNS; c++) {
      const [letter, i] = name(c);
      p.add('text', { x: at(0, c)[0] + WIDE / 2, y: TOP - 12, style: `fill:${letter === 'x' ? WHITE : GREEN};opacity:${used.has(c) ? 1 : 0.35}` }, letter + '₀₁₂₃'[+i]);
    }
    ROWS.forEach(({ blocks }, r) => {
      for (let c = 0; c < COLUMNS; c++) cell(r, c, r === chosen ? '#2b2b2b' : EMPTY);
      for (const [c, text] of blocks) {
        cell(r, c, c <= N ? '#d9d9d9' : GREEN, r === chosen ? 1 : 0.2);
        p.add('text', { x: at(r, c)[0] + WIDE / 2, y: at(r, c)[1] + TALL / 2 + 5, class: 'matrix', style: `fill:#000;opacity:${r === chosen ? 1 : 0.5}` }, text);
      }
    });
    for (const part of ['Start', 'Motion', 'Limits']) {
      const from = ROWS.findIndex(r => r.part === part), count = ROWS.filter(r => r.part === part).length, on = part === row.part;
      const x = LEFT + COLUMNS * WIDE + 12, a = TOP + from * TALL + 3, b = TOP + (from + count) * TALL - 3;
      p.line([x, a], [x, b], { stroke: on ? ORANGE : '#555', 'stroke-width': 3 });
      p.add('text', { x: x + 10, y: (a + b) / 2 + 5, style: `text-anchor:start;fill:${on ? WHITE : '#777'}` }, part);
    }
    $('matrixFig').innerHTML = p.markup();
    $('rowv').textContent = `${chosen + 1} of ${ROWS.length}`;
    $('rowEquation').innerHTML = equation(row);
    $('matrixNow').innerHTML = row.meaning;
  };
  input('row').oninput = show;
  show();
  return () => {};
}
