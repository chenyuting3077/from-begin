const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';

/** A power of ten with superscript digits. */
export const pow = (n: number) => '10' + [...String(n)].map(c => (c === '-' ? '⁻' : SUP[+c])).join('');

/** Replaces the hyphen with a real minus sign. */
export const signed = (v: number | string) => String(v).replace('-', '−');

/** Three significant digits, or a power of ten for very small and very large values. */
export function num(v: number): string {
  if (!Number.isFinite(v)) return 'failed';
  if (v === 0) return '0';
  const a = Math.abs(v);
  if (a >= 0.01 && a < 1e4) return signed(+v.toPrecision(3));
  const [m, e] = v.toExponential(1).split('e');
  return `${signed(m)} × ${pow(+e)}`;
}
