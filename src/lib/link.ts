/** Address of a page or file of this site, which GitHub Pages serves below the name of the repository. */
export const link = (path: string) => import.meta.env.BASE_URL.replace(/\/$/, '') + path;
