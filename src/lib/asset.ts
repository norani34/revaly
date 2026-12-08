/**
 * Prefix a public-folder path with the app's base URL, so images keep working when the
 * site is served from a sub-path (e.g. GitHub Pages: https://<user>.github.io/revaly/).
 * Locally BASE_URL is "/", so asset('/img/a.jpg') === '/img/a.jpg'.
 */
export const BASE = import.meta.env.BASE_URL;
export const asset = (p: string) => (p.startsWith('/') && !p.startsWith('//') ? BASE + p.slice(1) : p);
