import { ROLE_COLORS } from '@/features/asset-manager/emblem';
import type { ModeId } from '@/features/team-generator/modes';

/**
 * 3D stage decor (2026-12-15, owner's request): an original, procedural diorama behind each mode's
 * Pokémon — a podium under the centre Pokémon and a few floating shapes that say something about
 * the mode. The Pokémon stay the flat, rigged 2D artwork in front ("2.5D"): no 3D Pokémon models.
 *
 * World units are the stage's design pixels (1440 × 900 frame, y down in design, y up in the world)
 * so the camera can map the z = 0 plane exactly onto the frame: the podium top lands where the
 * DOM shadow and the Pokémon's feet are, at every viewport size. Pure data + math, no three.js.
 */

export const FRAME_W = 1440;
export const FRAME_H = 900;

/** Camera distance from the z = 0 plane, in design px (sets how strong the perspective is). */
export const CAMERA_D = 1600;

/** Where a character stands: the podium's top centre (the centre Pokémon's floor shadow). */
export const STAND = { x: 720, y: 690 } as const;

export type ShapeKind =
  'sphere' | 'capsule' | 'tetra' | 'octa' | 'icosa' | 'dodeca' | 'torus' | 'cone' | 'cube' | 'hex';

/** white, the slide colour lifted, or the slide colour deepened; or a literal hex. */
export type Tint = 'white' | 'light' | 'deep' | `#${string}`;

export interface Shape {
  kind: ShapeKind;
  /** Design px (frame), z in design px (+ towards the viewer). */
  x: number;
  y: number;
  z: number;
  /** Bounding size in design px. For hex columns, the height (width is fixed). */
  size: number;
  tint: Tint;
  /** Rotation speed (rad/s) about x, y, z. */
  spin: [number, number, number];
  /** Vertical bob amplitude (design px) and phase (rad). Shapes sharing a phase bob together. */
  bob: number;
  phase: number;
}

/**
 * Balanced: matching pairs mirrored about the centre, bobbing in step.
 * Chaos: assorted solids tumbling at their own speeds.
 * Meta: five hex columns in the role colours, tallest to shortest (one per role, a ranking).
 */
const MOTIFS: Record<ModeId, Shape[]> = {
  // The giant word fills roughly y 250–570 across the frame and sits above the canvas: shapes live
  // in the bands above and below it, and at the edges, so the word never hides them.
  balanced: [
    ...pair('sphere', 190, 205, -520, 84, 'white', 0),
    ...pair('capsule', 345, 640, -240, 74, 'light', 1.3),
    ...pair('sphere', 560, 120, -760, 44, 'deep', 2.4),
    ...pair('cube', 95, 640, -620, 50, 'deep', 3.6),
  ],
  chaos: [
    shape('tetra', 165, 190, -420, 96, 'white', [0.9, 1.3, 0.4], 14, 0.3),
    shape('octa', 1300, 215, -320, 76, 'deep', [1.2, 0.5, 0.9], 18, 2.1),
    shape('icosa', 440, 96, -680, 60, 'light', [0.4, 1.1, 0.7], 10, 4.0),
    shape('torus', 1060, 100, -540, 62, 'white', [1.4, 0.3, 0.8], 12, 1.2),
    shape('cone', 170, 655, -230, 70, 'deep', [0.7, 0.9, 1.3], 16, 5.1),
    shape('dodeca', 1290, 650, -380, 78, 'light', [0.6, 1.0, 0.5], 15, 0.8),
    shape('tetra', 655, 70, -860, 44, 'deep', [1.5, 0.8, 1.1], 9, 3.3),
    shape('cube', 400, 690, -700, 46, 'white', [0.9, 1.4, 0.2], 11, 2.7),
  ],
  meta: [
    hexColumn(135, 165, -560, 140, ROLE_COLORS.Attacker, 0),
    hexColumn(290, 135, -700, 112, ROLE_COLORS.Defender, 0.9),
    hexColumn(1150, 135, -700, 96, ROLE_COLORS.Supporter, 1.8),
    hexColumn(1305, 165, -560, 82, ROLE_COLORS.Speedster, 2.7),
    hexColumn(1265, 665, -320, 66, ROLE_COLORS['All-Rounder'], 3.6),
    shape('cube', 190, 660, -280, 54, 'white', [0.3, 0.7, 0.2], 10, 1.1),
    shape('cube', 560, 92, -760, 36, 'deep', [0.4, 0.6, 0.3], 8, 2.2),
    shape('cube', 890, 78, -760, 32, 'light', [0.5, 0.4, 0.6], 8, 4.4),
  ],
};

function shape(
  kind: ShapeKind,
  x: number,
  y: number,
  z: number,
  size: number,
  tint: Tint,
  spin: [number, number, number],
  bob: number,
  phase: number,
): Shape {
  return { kind, x, y, z, size, tint, spin, bob, phase };
}

function pair(
  kind: ShapeKind,
  x: number,
  y: number,
  z: number,
  size: number,
  tint: Tint,
  phase: number,
): Shape[] {
  const spin: [number, number, number] = [0.15, 0.35, 0];
  return [
    shape(kind, x, y, z, size, tint, spin, 12, phase),
    shape(kind, FRAME_W - x, y, z, size, tint, [spin[0], -spin[1], 0], 12, phase),
  ];
}

function hexColumn(x: number, y: number, z: number, height: number, color: string, phase: number) {
  return shape('hex', x, y, z, height, color as Tint, [0, 0.45, 0], 10, phase);
}

export function motif(modeId: ModeId): readonly Shape[] {
  return MOTIFS[modeId] ?? MOTIFS.balanced;
}

/* ───────── camera ───────── */

export interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

export interface CameraFit {
  /** Camera position in world units (design px, y up). */
  x: number;
  y: number;
  z: number;
  /** Vertical field of view, degrees. */
  fov: number;
  aspect: number;
}

/**
 * A straight-on perspective camera whose z = 0 plane matches the design frame exactly inside a
 * canvas that may be larger than the frame (the decor bleeds to the stage edges). `shift` is the
 * pointer parallax of the z = 0 plane in design px (the centre layer's CSS parallax), so the podium
 * moves with the Pokémon standing on it while farther shapes move less.
 */
export function fitCamera(
  canvas: Rect,
  frame: Rect,
  shift: { x: number; y: number } = { x: 0, y: 0 },
): CameraFit {
  const s = frame.width / FRAME_W || 1;
  const cx = (canvas.left + canvas.width / 2 - frame.left) / s;
  const cy = (canvas.top + canvas.height / 2 - frame.top) / s;
  const visibleH = canvas.height / s;
  return {
    x: cx - shift.x,
    y: -cy + shift.y,
    z: CAMERA_D,
    fov: (2 * Math.atan(visibleH / 2 / CAMERA_D) * 180) / Math.PI,
    aspect: canvas.width / Math.max(1, canvas.height),
  };
}

/** Where a world point lands on the canvas (CSS px from its top-left): for tests and debugging. */
export function project(
  fit: CameraFit,
  canvas: Rect,
  p: { x: number; y: number; z: number },
): { x: number; y: number } {
  const halfH = Math.tan(((fit.fov / 2) * Math.PI) / 180);
  const depth = fit.z - p.z;
  const ndcX = (p.x - fit.x) / (depth * halfH * fit.aspect);
  const ndcY = (p.y - fit.y) / (depth * halfH);
  return {
    x: ((ndcX + 1) / 2) * canvas.width,
    y: ((1 - ndcY) / 2) * canvas.height,
  };
}

/* ───────── colour ───────── */

function channels(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? [...h].map((c) => c + c).join('') : h, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Mixes two #rrggbb colours (t = 0 → a, 1 → b). */
export function mix(a: string, b: string, t: number): string {
  const ca = channels(a);
  const cb = channels(b);
  const out = ca.map((v, i) => Math.round(v + (cb[i]! - v) * t));
  return `#${out.map((v) => v.toString(16).padStart(2, '0')).join('')}`;
}

const INK = '#2A1B44';

export interface Palette {
  white: string;
  light: string;
  deep: string;
  podiumTop: string;
  podiumSide: string;
  podiumBase: string;
  rim: string;
}

/** The diorama's colours from the slide's flat pastel. */
export function palette(slide: string): Palette {
  return {
    white: '#FFFFFF',
    light: mix(slide, '#FFFFFF', 0.45),
    deep: mix(slide, INK, 0.3),
    podiumTop: mix(slide, '#FFFFFF', 0.32),
    podiumSide: mix(slide, INK, 0.16),
    podiumBase: mix(slide, INK, 0.26),
    rim: '#FFFFFF',
  };
}

export function tintColor(tint: Tint, p: Palette): string {
  if (tint === 'white') return p.white;
  if (tint === 'light') return p.light;
  if (tint === 'deep') return p.deep;
  return mix(tint, '#FFFFFF', 0.18);
}

/* ───────── motion curves ───────── */

/** Overshooting ease-out (back): 0 → 1 with a ~10 % overshoot. */
export function backOut(t: number): number {
  if (t <= 0) return 0;
  if (t >= 1) return 1;
  const c = 1.70158;
  const k = t - 1;
  return 1 + (c + 1) * k * k * k + c * k * k;
}

/** Entrance progress of item `i` (staggered) at `t` seconds after the entrance started. */
export function entrance(t: number, i: number, stagger = 0.045, duration = 0.62): number {
  return backOut((t - i * stagger) / duration);
}
