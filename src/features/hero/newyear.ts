import type { ModeId } from '@/features/team-generator/modes';
import { stageColor } from './stage';

/**
 * New Year on the home page (2026-12-30, owner's request: «cambia el estilo, animaciones, etc. navideño
 * de la página por uno de Año Nuevo»; docs/design/NEW-YEAR.md). It is New Year's Eve in the city: the
 * mode's flat colour becomes a night sky over a skyline, the countdown plays, and at midnight the
 * fireworks go up and the four Pokémon of the sides rise holding golden balloons that read 2027.
 * Never the UNITE logo.
 *
 * Pure data: when it is on, the sky's colours and where everything stands. Used by the components
 * NewYear*.tsx, party.ts, partyCanvas.ts, countdown.ts (components/hero) and by partyPose.ts.
 */

export const YEAR = 2027;

/** Dec 26, 2026 – Jan 6, 2027 (local date). The balloons read 2027: it does not come back by itself. */
export function isNewYearSeason(d: Date): boolean {
  const day = (d.getMonth() + 1) * 100 + d.getDate();
  return (d.getFullYear() === YEAR - 1 && day >= 1226) || (d.getFullYear() === YEAR && day <= 106);
}

/** The season, unless `?newyear=0` / `?newyear=1` forces it (tests, previews). */
export function newYearOn(search: string, now: Date): boolean {
  const q = new URLSearchParams(search).get('newyear');
  if (q === '0') return false;
  if (q === '1') return true;
  return isNewYearSeason(now);
}

/** Milliseconds until the visitor's own midnight of December 31, if it is less than a day away. */
export function untilMidnight(now: Date): number | null {
  const left = new Date(YEAR, 0, 1).getTime() - now.getTime();
  return left > 0 && left < 86_400_000 ? left : null;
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

/** One mode's night: the sky from its top to the glow on the horizon, the city and the floor. */
export interface Night {
  sky: readonly [top: string, high: string, middle: string, low: string, glow: string];
  far: string;
  near: string;
  /** The floor where it meets the city, and its lit edge. */
  floor: string;
  edge: string;
}
/**
 * Every sky is the same deep midnight at the top and ends in its mode's own colour, so each mode is
 * still recognised by it and the text below stays dark ink on pastel.
 */
const NIGHTS: Partial<Record<ModeId, Night>> = {
  balanced: {
    sky: ['#130a33', '#2b1968', '#5b37ab', '#a274d6', '#f3c3d8'],
    far: '#8d63c6',
    near: '#51309a',
    floor: '#d9ccee',
    edge: '#fff3e0',
  },
  chaos: {
    sky: ['#1a0a35', '#481763', '#9b3286', '#e76c9c', '#ffd0b4'],
    far: '#cd5c97',
    near: '#7f2a78',
    floor: '#f9cdd7',
    edge: '#fff3e0',
  },
  meta: {
    sky: ['#140b36', '#3a1b69', '#8a3a80', '#e67e5f', '#ffdc8e'],
    far: '#d0705f',
    near: '#7b356f',
    floor: '#f9e9b6',
    edge: '#fffbe8',
  },
};
export function nightOf(modeId: ModeId): Night {
  const own = NIGHTS[modeId];
  if (own) return own;
  const c = stageColor(modeId);
  return {
    sky: [
      '#140a34',
      mixColor(c, '#25125c', 0.8),
      mixColor(c, '#4a2590', 0.6),
      mixColor(c, '#7a48b8', 0.25),
      '#ffd9b8',
    ],
    far: mixColor(c, '#5a3496', 0.45),
    near: mixColor(c, '#3a1c70', 0.7),
    floor: mixColor(c, '#ffffff', 0.4),
    edge: '#fff3e0',
  };
}

/**
 * The props on the floor: an alarm clock that strikes twelve, a cannon loaded with confetti, a volcano
 * (the paper cone that throws a fountain of sparks) and the yellow suitcase of the Latin American
 * custom. Foot of each in the 1440 × 900 design frame and its size; `narrow` is where it goes on
 * portrait phones (frame x 420–1020) or null when it does not fit there.
 */
export interface PropSpot {
  x: number;
  y: number;
  k: number;
  narrow: { x: number; y: number; k: number } | null;
}
export type PropName = 'clock' | 'cannon' | 'volcano' | 'suitcase';
export const PROPS = {
  clock: { x: 1232, y: 786, k: 1.2, narrow: { x: 926, y: 796, k: 0.88 } },
  cannon: { x: 296, y: 782, k: 1.18, narrow: { x: 486, y: 796, k: 0.84 } },
  volcano: { x: 156, y: 774, k: 1.02, narrow: null },
  suitcase: { x: 1370, y: 780, k: 0.86, narrow: null },
} as const satisfies Record<PropName, PropSpot>;

/** Rough hit circles of the props in their own units (origin at the foot): centre height, radius. */
export const PROP_HIT: Record<PropName, { cy: number; r: number }> = {
  clock: { cy: -78, r: 74 },
  cannon: { cy: -52, r: 58 },
  volcano: { cy: -26, r: 38 },
  suitcase: { cy: -34, r: 48 },
};

/**
 * Each prop's canvas around its foot (design px at scale 1, y down): room for its shadow to the
 * right, its hops, its raised arms and the volcano's sparks.
 */
export const PROP_BOX: Record<PropName, { x: number; y: number; w: number; h: number }> = {
  clock: { x: -104, y: -212, w: 286, h: 240 },
  cannon: { x: -74, y: -156, w: 268, h: 184 },
  volcano: { x: -96, y: -216, w: 226, h: 240 },
  suitcase: { x: -70, y: -118, w: 232, h: 144 },
};

/** Where the cannon's confetti leaves from, in its own units (y down), and its aim (radians). */
export const MUZZLE = { x: 36.9, y: -86, aim: -(56 * Math.PI) / 180 } as const;
/** The clock's dial: height of its centre and how far it is in front of the case's axis. */
export const DIAL = { y: 80, z: 17.5 } as const;
/** The pitch the props are seen from (scripts/sculpt/render.ts). */
export const PITCH = (11 * Math.PI) / 180;

/**
 * The arch: once it is midnight, the four Pokémon of the sides hang from golden foil balloons in an
 * arch over the subject, a digit each, so it reads 2027 from left to right. `slot` is the floating
 * piece (stage.ts FLOATERS) that goes there; its centre and size in design px; `narrow` on portrait
 * phones. As at Christmas, one in, one out: the fifth floating Pokémon, the blurred corner pieces and
 * the 3D decor's loose shapes rest meanwhile.
 */
export interface ArchSpot {
  slot: number;
  digit: 0 | 2 | 7;
  cx: number;
  cy: number;
  w: number;
  rot: number;
  narrow: { cx: number; cy: number; w: number };
}
export const ARCH: readonly ArchSpot[] = [
  { slot: 2, digit: 2, cx: 226, cy: 316, w: 124, rot: -6, narrow: { cx: 480, cy: 232, w: 88 } },
  { slot: 0, digit: 0, cx: 448, cy: 252, w: 118, rot: -3, narrow: { cx: 604, cy: 150, w: 86 } },
  { slot: 1, digit: 2, cx: 992, cy: 252, w: 118, rot: 3, narrow: { cx: 836, cy: 150, w: 86 } },
  { slot: 3, digit: 7, cx: 1214, cy: 316, w: 124, rot: 6, narrow: { cx: 960, cy: 232, w: 88 } },
];
/** The floating slots that stay in season. */
export const PARTY_FLOATERS: readonly number[] = ARCH.map((a) => a.slot).sort((a, b) => a - b);
export const archOf = (slot: number) => ARCH.find((a) => a.slot === slot);
/** Its place as a box (stage.ts PieceSpot). */
export const archSpot = (a: ArchSpot, narrow: boolean) => {
  const { cx, cy, w } = narrow ? a.narrow : a;
  return { x: cx - w / 2, y: cy - w / 2, w, rot: a.rot };
};
/**
 * How the arch adapts on portrait screens wider than a phone (tablets, square windows): the frame grows
 * with the height there, so the balloons would end up behind the header. It opens to the sides
 * (`spread`, times its distance to the middle) and comes down (`drop`, design px) until its highest
 * balloon is under the tabs; the two inner ones move further out (`push`, design px), clear of the
 * subject's face. styles/stage.css does the same sums for the page's own layout.
 */
export const HEADER_NARROW = 116;
export function archFit(
  width: number,
  height: number,
  u: number,
): { spread: number; drop: number; push: number } {
  const spread = Math.min(width / 600 / u, 1.5);
  // the frame's top on screen (stage.css: centred, 34 px up), and the inner balloons' in the frame
  const top = height / 2 - 450 * u - 34;
  const inner = ARCH[1]!.narrow;
  const balloon = inner.cy - inner.w / 2 + BALLOON.top * inner.w;
  const drop = Math.max(0, (HEADER_NARROW - top) / u - balloon);
  return { spread, drop, push: Math.min(48, 0.45 * drop) };
}

/** The balloon over its Pokémon, in shares of the piece's box: its size and where its top is. */
export const BALLOON = { w: 0.84, h: 0.84 * (120 / 92), top: -0.96 } as const;

/**
 * The floor: a wide plaza whose far edge curves (`line` in the middle of the frame, `line + sag` at
 * its ends), with paper and streamers on it (public/party/floor.webp, `npm run build:party`: one
 * strip that repeats every `period` design px, `tall`, from `top`).
 */
export const FLOOR = {
  line: 700,
  sag: 26,
  period: 1920,
  tall: 100,
  top: 706,
  x: -240,
  scale: 2,
} as const;
