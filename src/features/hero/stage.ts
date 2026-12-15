import { MODE_META, type ModeCategory, type ModeId } from '@/features/team-generator/modes';

/**
 * Mode stage (the full-screen hero): palette, scene layout and the measured panel-wipe curve.
 * Everything is drawn on one 1440 × 900 design frame scaled by `--u` (see styles/stage.css), so
 * positions here are design pixels. Pure data + math: no DOM, unit-tested.
 */

/** Flat pastel backdrops. Small text on them is always ink (≥ 4.5:1); white is only decorative. */
export const STAGE_COLORS = {
  lilac: '#C2B0DC',
  pink: '#F2AFC0',
  butter: '#F3DA8A',
  mint: '#B4D58A',
  sky: '#B3D2EC',
  peach: '#F5C4A1',
} as const;
export type StageColor = keyof typeof STAGE_COLORS;

const MODE_COLOR: Partial<Record<ModeId, StageColor>> = {
  balanced: 'lilac',
  chaos: 'pink',
  meta: 'butter',
};
const CATEGORY_COLOR: Record<ModeCategory, StageColor> = {
  core: 'lilac',
  competitive: 'butter',
};

export function stageColor(modeId: ModeId): string {
  const meta = MODE_META.find((m) => m.id === modeId);
  return STAGE_COLORS[MODE_COLOR[modeId] ?? (meta ? CATEGORY_COLOR[meta.category] : 'lilac')];
}

export const FRAME = { width: 1440, height: 900 } as const;

export interface PieceSpot {
  x: number;
  y: number;
  /** Square box; the artwork is contained and bottom-aligned inside it. */
  w: number;
  rot: number;
}

/** The hero subject, centred in front of the giant word. */
export const CENTER: PieceSpot = { x: 490, y: 212, w: 460, rot: 0 };

/** Five sharp mid-size pieces around the subject (the slots the idle shuffle refreshes). */
export const FLOATERS: readonly PieceSpot[] = [
  { x: 352, y: 146, w: 150, rot: -8 },
  { x: 985, y: 172, w: 162, rot: 9 },
  { x: 236, y: 440, w: 182, rot: -6 },
  { x: 1192, y: 420, w: 176, rot: 11 },
  { x: 992, y: 548, w: 150, rot: -9 },
];

/** Two large blurred pieces in the bottom-left and top-right corners (outside the phone crop). */
export const CORNERS: readonly PieceSpot[] = [
  { x: -52, y: 455, w: 280, rot: -6 },
  { x: 1262, y: 26, w: 220, rot: 14 },
];

/** Soft floor shadows: centre x, centre y, width, height. */
export const SHADOWS: readonly [number, number, number, number][] = [
  [720, 690, 360, 32],
  [327, 626, 150, 20],
  [1280, 600, 150, 20],
  [1067, 702, 130, 18],
];

/** Vertical centre of the giant word's cap height. */
export const WORD_CAP_Y = 410;
export const WORD_MAX = 445;
export const WORD_MAX_INK = 1330;

/**
 * Average ink width of a word per 1 px of font size, before the real font is measured.
 * Space Grotesk 700 averages ~0.6 em per glyph; the client replaces this with a canvas measure.
 */
export function estimateInkRatio(word: string): number {
  return Math.max(1, word.length * 0.6);
}

export type StageLayer = 'scene' | 'word' | 'shadow' | 'center' | 'fruit' | 'corner';

/** How far each layer travels on entry, as a share of the frame width (fruit travels farthest). */
export const LAYER_TRAVEL: Record<StageLayer, number> = {
  /** the 3D decor (stage3d): it also assembles itself as the slide arrives */
  scene: 0.2,
  word: 0.4,
  shadow: 0.3,
  center: 0.15,
  fruit: 0.55,
  corner: 0.75,
};

/** Pointer parallax depth in design px at full deflection. */
export const LAYER_DEPTH: Record<StageLayer, number> = {
  /** 0: the 3D camera does its own, true parallax */
  scene: 0,
  word: 8,
  shadow: 12,
  center: 16,
  fruit: 30,
  corner: 46,
};

export const WIPE_MS = 970;
/** Outgoing content drifts this share of the frame width while it is covered. */
export const WIPE_DRIFT = 0.14;

/** Measured coverage curve: slow start, rush through the middle, long soft settle. */
const COVER_T = [
  0, 0.031, 0.134, 0.206, 0.278, 0.34, 0.412, 0.485, 0.546, 0.583, 0.62, 0.69, 0.79, 0.85, 0.93, 1,
];
const COVER_C = [
  0, 0.006, 0.012, 0.023, 0.047, 0.07, 0.105, 0.158, 0.246, 0.55, 0.825, 0.9, 0.94, 0.956, 0.975, 1,
];

/** Share of the outgoing slide covered at time fraction t (smoothstep between measured points). */
export function cover(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  let i = 0;
  while (i < COVER_T.length - 2 && t > COVER_T[i + 1]!) i++;
  const t0 = COVER_T[i]!;
  const t1 = COVER_T[i + 1]!;
  const k = (t - t0) / (t1 - t0);
  const s = k * k * (3 - 2 * k);
  return COVER_C[i]! + (COVER_C[i + 1]! - COVER_C[i]!) * s;
}

/** Progress of the incoming content: starts halfway through the sweep, eases out (quad). */
export function arrive(t: number): number {
  const k = Math.min(1, Math.max(0, (t - 0.5) / 0.42));
  return 1 - (1 - k) * (1 - k);
}

/** Deterministic idle-bob timing per piece (server and client render the same markup). */
export function bobTiming(index: number): { duration: number; delay: number } {
  const a = (((index * 0.6180339887) % 1) + 1) % 1;
  const b = (((index * 0.7548776662 + 0.31) % 1) + 1) % 1;
  return { duration: 3.2 + a * 1.8, delay: -(b * 4) };
}
