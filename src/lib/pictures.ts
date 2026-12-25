// The pictures, taken by `npm run capture`: src/pictures/<app>-<version>-<d|p>-<width>.webp. The build gives
// each a name with a hash, so browsers may keep them for good.
import dates from '../../shared/pictures.json';

export type Screen = 'd' | 'p';
const files = import.meta.glob<string>('../pictures/*.webp', { eager: true, query: '?url', import: 'default' });

const sets = new Map<string, { width: number; url: string }[]>();
for (const [path, url] of Object.entries(files)) {
  const [, key, width] = /([^/]+)-(\d+)\.webp$/.exec(path)!;
  sets.set(key, [...(sets.get(key) ?? []), { width: Number(width), url }].sort((a, b) => a.width - b.width));
}

export function picture(app: string, version: string, screen: Screen) {
  const set = sets.get(`${app}-${version}-${screen}`)!;
  return { src: set[0].url, srcset: set.map((f) => `${f.url} ${f.width}w`).join(', ') };
}
/** The app's own icon, as on its home screen. A file, not a data: address, which the page's policy refuses. */
const icons = import.meta.glob<string>('../icons/*.svg', { eager: true, query: '?url&no-inline', import: 'default' });
export const icon = (app: string): string => icons[`../icons/${app}.svg`];

export const dateOf = (app: string, version: string): string =>
  (dates as Record<string, { date: string }>)[`${app}/${version}`].date;
