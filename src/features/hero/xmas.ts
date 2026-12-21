/**
 * Christmas on the mode stage (2026-12-18, owner's request): the whole scene dresses for winter after
 * an audit of sites in the US, China, Japan and Europe and of open-source code
 * (docs/research/xmas-integration-audit.md, docs/design/XMAS-TREE.md). The big fir by the podium was
 * removed at the owner's request. Never the UNITE logo.
 *
 * Pure data: the season, the scene's colours and where its props stand. Used by XmasScene.tsx,
 * XmasProps.tsx, propsCanvas.ts and blizzard.ts (components/hero) and by propsPose.ts.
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
  snowman: { x: 1250, y: 788, k: 0.87, narrow: { x: 946, y: 792, k: 0.64 } },
  reindeer: { x: 316, y: 780, k: 0.87, narrow: null },
  firs: [
    { x: 1128, y: 762, k: 0.5, narrow: null },
    { x: 1372, y: 774, k: 0.64, narrow: null },
    { x: 176, y: 780, k: 0.6, narrow: null },
  ],
} as const satisfies { snowman: PropSpot; reindeer: PropSpot; firs: readonly PropSpot[] };

/**
 * The arch (owner, 2026-12-19): once the snow is here, the four Pokémon of the sides stand in an arch
 * over the subject, and the garland hangs from them (their Christmas caps were removed at the
 * owner's request, 2026-12-21). From left to right: which floating slot (stage.ts FLOATERS) goes there and where its middle
 * is; `narrow` on portrait phones. One in, one out (owner, 2026-12-19: the scene felt saturated «con
 * tantos elementos»): the fifth floating Pokémon, the blurred corner pieces and the decor's loose 3D
 * shapes rest in season, when the reindeer, the snowman and the arch are there.
 */
export interface ArchSpot {
  slot: number;
  /** Centre and size in design px, and its slant. */
  cx: number;
  cy: number;
  w: number;
  rot: number;
  narrow: { cx: number; cy: number; w: number };
}
export const ARCH: readonly ArchSpot[] = [
  { slot: 2, cx: 262, cy: 296, w: 146, rot: -9, narrow: { cx: 478, cy: 226, w: 104 } },
  { slot: 0, cx: 500, cy: 184, w: 138, rot: -4, narrow: { cx: 606, cy: 128, w: 100 } },
  { slot: 1, cx: 940, cy: 184, w: 138, rot: 4, narrow: { cx: 834, cy: 128, w: 100 } },
  { slot: 3, cx: 1178, cy: 296, w: 146, rot: 9, narrow: { cx: 962, cy: 226, w: 104 } },
];
/** The floating slots that stay in season. */
export const XMAS_FLOATERS: readonly number[] = ARCH.map((a) => a.slot).sort((a, b) => a - b);
export const archOf = (slot: number) => ARCH.find((a) => a.slot === slot);
/** Its place as a box (stage.ts PieceSpot). */
export const archSpot = (a: ArchSpot, narrow: boolean) => {
  const { cx, cy, w } = narrow ? a.narrow : a;
  return { x: cx - w / 2, y: cy - w / 2, w, rot: a.rot };
};

export type PropName = 'snowman' | 'reindeer' | 'fir';

/** Rough hit circles of the props in their own units (origin at the foot): centre height, radius. */
export const PROP_HIT = {
  snowman: { cy: -100, r: 88 },
  reindeer: { cy: -78, r: 82 },
  fir: { cy: -78, r: 62 },
};

/**
 * Each prop's canvas around its foot (design px at scale 1, y down): room for its shadow to the
 * right, its hops and its raised arms.
 */
export const PROP_BOX: Record<PropName, { x: number; y: number; w: number; h: number }> = {
  snowman: { x: -104, y: -272, w: 304, h: 300 },
  reindeer: { x: -78, y: -232, w: 284, h: 260 },
  fir: { x: -78, y: -180, w: 260, h: 206 },
};

/**
 * The snowy floor (public/xmas/ground.webp, `npm run build:xmas-props`): one strip of drifts that
 * repeats sideways every `period` design px, `above` and `below` the line the figures stand on
 * (`line`, in the design frame); under it, flat snow. `x`: where a repeat starts.
 */
export const GROUND = {
  period: 1920,
  above: 100,
  below: 44,
  line: 784,
  x: -290,
  scale: 2,
  flat: '#f0f2fc',
} as const;
