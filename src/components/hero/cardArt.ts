import { partyFile } from './propsAtlas';

/**
 * The New Year card's pictures (NewYearCard.tsx). Apart from the card's own chunk, so they are asked for
 * the moment the page wants the card.
 */
const BASE_URL = import.meta.env?.BASE_URL ?? '/';
/** (The 384 px picture: enough for every size it is shown at, and light.) */
export const art = (id: string) => `${BASE_URL}pokemon/${id}-thumb.webp`;

/**
 * The group picture: a team of five, close together, holding the year's balloons. Middle and foot in
 * the card's own units (440 across), back to front; `from` is the side each comes in from. Snorlax lies
 * on his back in his artwork: `turn` (degrees) sits him up, an arm round each side of the group.
 */
export const CAST = [
  { id: 'snorlax', x: 222, foot: 322, w: 328, from: 0, turn: -27 },
  { id: 'azumarill', x: 76, foot: 276, w: 144, from: -1, turn: 0 },
  { id: 'morpeko', x: 379, foot: 280, w: 118, from: 1, turn: 0 },
  { id: 'psyduck', x: 152, foot: 304, w: 122, from: -1, turn: 0 },
  { id: 'pikachu', x: 273, foot: 302, w: 160, from: 1, turn: 0 },
] as const;

/** The golden balloons over the card's top edge: middle, top and lean, in the card's units. */
export const YEAR_BALLOONS = [
  { digit: 2, x: 92, y: -56, turn: -9 },
  { digit: 0, x: 177, y: -72, turn: -3 },
  { digit: 2, x: 263, y: -72, turn: 3 },
  { digit: 7, x: 348, y: -56, turn: 9 },
] as const;

/** Everything the card shows, decoded, so it opens complete (or after 2.5 s without the slowest). */
export function cardReady(): Promise<unknown> {
  const load = (src: string) => {
    const img = new Image();
    img.fetchPriority = 'high';
    img.src = src;
    return img.decode().catch(() => undefined);
  };
  const all = [
    ...CAST.map((c) => load(art(c.id))),
    ...[0, 2, 7].map((n) => load(partyFile(`digit-${n}`))),
  ];
  return Promise.race([Promise.all(all), new Promise((done) => setTimeout(done, 2500))]);
}
