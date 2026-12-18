/**
 * Christmas on the mode stage (2026-12-18, owner's request): the whole scene dresses for winter after
 * an audit of sites in the US, China, Japan and Europe and of open-source code
 * (docs/research/xmas-integration-audit.md, docs/design/XMAS-TREE.md). The big fir by the podium was
 * removed at the owner's request. Never the UNITE logo.
 *
 * Pure data: the season, the scene's colours and where its props stand. Used by XmasScene.tsx,
 * XmasProps.tsx, propsMotion.ts and blizzard.ts (components/hero).
 */

/** Dec 1 – Jan 6 (local date). */
export function isChristmasSeason(d: Date): boolean {
  const month = d.getMonth();
  return month === 11 || (month === 0 && d.getDate() <= 6);
}

/** The season, unless `?xmas=0` / `?xmas=1` forces it (tests, previews). */
export function christmasOn(search: string, now: Date): boolean {
  const q = new URLSearchParams(search).get('xmas');
  if (q === '0') return false;
  if (q === '1') return true;
  return isChristmasSeason(now);
}

const INK = '#2A1B44';
const rgb = (hex: string) => {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
/** Mixes two #rrggbb colours (t = 0 → a, 1 → b). */
export function mixColor(a: string, b: string, t: number): string {
  const ca = rgb(a);
  const cb = rgb(b);
  return `#${ca
    .map((v, i) =>
      Math.round(v + (cb[i]! - v) * t)
        .toString(16)
        .padStart(2, '0'),
    )
    .join('')}`;
}

/**
 * The small firs' colours from the slide's pastel: a fir green pulled towards the stage colour so it
 * shares its value and temperature (tone on tone, as the audited sites do).
 */
export function firColors(slide: string): { mid: string; hem: string; trunk: string } {
  const green = mixColor('#3a9a6c', slide, 0.28);
  return {
    mid: mixColor(green, INK, 0.12),
    hem: mixColor(green, '#ffffff', 0.18),
    trunk: mixColor('#8a6a55', slide, 0.3),
  };
}

/**
 * The winter scene's props on the snowy floor (owner, 2026-12-18: «varios objetos navideños,
 * árboles, muñecos, renos… bien animado en JavaScript»): an original snowman, an original cartoon
 * reindeer and small snowy firs, placed in the free stretches of the floor (clear of the centre
 * Pokémon and podium, the floating Pokémon and the text and buttons under the stage). Foot of each in
 * the 1440 × 900 design frame and its size; `narrow` is where it goes on portrait phones (frame
 * x 420–1020) or null when it does not fit there.
 */
export interface PropSpot {
  x: number;
  y: number;
  k: number;
  narrow: { x: number; y: number; k: number } | null;
}
export const PROPS = {
  snowman: { x: 1252, y: 784, k: 1, narrow: { x: 950, y: 790, k: 0.66 } },
  reindeer: { x: 318, y: 776, k: 1, narrow: null },
  firs: [
    { x: 1128, y: 762, k: 0.5, narrow: null },
    { x: 1372, y: 774, k: 0.64, narrow: null },
    { x: 176, y: 780, k: 0.6, narrow: null },
  ],
} as const satisfies { snowman: PropSpot; reindeer: PropSpot; firs: readonly PropSpot[] };

/** Rough hit circles of the props in their own units (origin at the foot): centre height, radius. */
export const PROP_HIT = {
  snowman: { cy: -100, r: 70 },
  reindeer: { cy: -80, r: 70 },
  fir: { cy: -70, r: 60 },
};
