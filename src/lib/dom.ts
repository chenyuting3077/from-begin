/** Looks up an element by id, and fails loudly when the page and the script disagree. */
export function $<T extends Element = HTMLElement>(id: string): T {
  const e = document.getElementById(id);
  if (!e) throw new Error(`No element with id "${id}"`);
  return e as unknown as T;
}
export const input = (id: string) => $<HTMLInputElement>(id);
