/** Address of a page or file of this site, which GitHub Pages serves below /from-begin. */
export const link = (path: string) => import.meta.env.BASE_URL.replace(/\/$/, '') + path;
