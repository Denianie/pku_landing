/**
 * The Christmas card's pictures (XmasCard.tsx). Apart from the card's own chunk, so they are asked for
 * the moment the page wants the card.
 */
const BASE_URL = import.meta.env?.BASE_URL ?? '/';
/** (The 384 px picture: enough for every size it is shown at, and light.) */
export const art = (id: string) => `${BASE_URL}pokemon/${id}-thumb.webp`;
export const piece = (name: string) => `${BASE_URL}xmas/card-${name}.webp`;

/**
 * The group picture: a team of five, close together, behind a snow drift. Middle and foot in the
 * card's own units (440 across), back to front; `from` is the side each comes in from. Snorlax lies on
 * his back in his artwork: `turn` (degrees) sits him up, an arm round each side of the group.
 */
export const CAST = [
  { id: 'snorlax', x: 222, foot: 322, w: 328, from: 0, turn: -27 },
  { id: 'azumarill', x: 76, foot: 276, w: 144, from: -1, turn: 0 },
  { id: 'morpeko', x: 379, foot: 280, w: 118, from: 1, turn: 0 },
  { id: 'psyduck', x: 152, foot: 304, w: 122, from: -1, turn: 0 },
  { id: 'pikachu', x: 273, foot: 302, w: 160, from: 1, turn: 0 },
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
    ...['garland', 'bauble-purple', 'bauble-orange'].map((n) => load(piece(n))),
  ];
  return Promise.race([Promise.all(all), new Promise((done) => setTimeout(done, 2500))]);
}
