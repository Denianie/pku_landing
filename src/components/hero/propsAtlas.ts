import data from '@/data/xmas-props.json';
import type { PropName } from '@/features/hero/xmas';
import type { PropAtlas } from '@/features/hero/xmasSprites';

/** The sculpted sprites of the Christmas scene (public/xmas, `npm run build:xmas-props`). */
export type AtlasName = PropName | 'snow' | 'puffs';

export const ATLAS = data as unknown as Record<AtlasName, PropAtlas>;
const BASE_URL = import.meta.env?.BASE_URL ?? '/';

const images = new Map<AtlasName, Promise<ImageBitmap>>();
/** Decoded off the main thread, once per visit. */
export const imageOf = (name: AtlasName) => {
  let p = images.get(name);
  if (!p) {
    p = fetch(`${BASE_URL}xmas/${ATLAS[name].file}`)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(`xmas ${name}: ${r.status}`))))
      .then((b) => createImageBitmap(b));
    p.catch(() => images.delete(name)); // try again next time
    images.set(name, p);
  }
  return p;
};
