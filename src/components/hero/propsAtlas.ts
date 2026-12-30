import data from '@/data/party-props.json';
import type { PropName } from '@/features/hero/newyear';
import type { PropAtlas } from '@/features/hero/sprites';

/** The sculpted sprites of the New Year's props (public/party, `npm run build:party`). */
export const ATLAS = data as unknown as Record<PropName, PropAtlas>;
const BASE_URL = import.meta.env?.BASE_URL ?? '/';
export const partyFile = (name: string) => `${BASE_URL}party/${name}.webp`;

const images = new Map<PropName, Promise<ImageBitmap>>();
/** Decoded off the main thread, once per visit. */
export const imageOf = (name: PropName) => {
  let p = images.get(name);
  if (!p) {
    p = fetch(`${BASE_URL}party/${ATLAS[name].file}`)
      .then((r) => (r.ok ? r.blob() : Promise.reject(new Error(`party ${name}: ${r.status}`))))
      .then((b) => createImageBitmap(b));
    p.catch(() => images.delete(name)); // try again next time
    images.set(name, p);
  }
  return p;
};
