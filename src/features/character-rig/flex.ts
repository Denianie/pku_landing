import type { LatticeSpec } from './lattice';
import type { Pose } from './pose';

/**
 * Flexible zones (tails, wings, long ears, a leek…) measured on each artwork's silhouette by
 * scripts/build-rig-flex.ts → src/data/rig-flex.json. Each zone swings about its root, lagging
 * behind the body (the pose's `lag` / `fy` follow-through) plus a slow idle wag, so a tail keeps
 * moving a moment after the body stops. Only lattice vertices near the zone's axis move, weighted
 * from 0 at the root to 1 along it; the bottom row (the feet) never moves. Pure math, no DOM.
 */

/** [rootU, rootV, tipU, tipV, thickness] in image fractions, v from the top. */
export type FlexZoneData = readonly [number, number, number, number, number];

interface FieldZone {
  ru: number;
  rv: number;
  tu: number;
  tv: number;
  /** Idle wag direction: neighbouring zones wag in opposite senses. */
  sign: number;
}

export interface FlexField {
  zones: FieldZone[];
  /** Per zone, one weight per lattice vertex (row-major from the top-left). */
  weights: Float32Array[];
  /** Scratch: this frame's swing angle per zone (radians, clockwise on screen). */
  angles: Float32Array;
}

/** How strongly the follow-through offset turns into a swing, and the idle wag amplitude. */
export const FLEX = {
  gain: 1.8,
  wag: 0.06,
  maxAngle: 0.28,
} as const;

const smooth = (x: number) => {
  const t = Math.min(1, Math.max(0, x));
  return t * t * (3 - 2 * t);
};

/**
 * Precomputes vertex weights for a lattice over an image of aspect `aspect` (width / height).
 * Returns null when there is nothing flexible (the lattice then deforms exactly as before).
 */
export function buildFlexField(
  data: readonly FlexZoneData[] | undefined,
  spec: LatticeSpec,
  aspect: number,
): FlexField | null {
  if (!data?.length || !(aspect > 0)) return null;
  const { cols, rows } = spec;
  const a = aspect;
  // a zone reaches at least most of one cell: coarse lattices still bend
  const minSigma = 0.75 * Math.max(a / cols, 1 / rows);
  const zones: FieldZone[] = [];
  const weights: Float32Array[] = [];
  data.forEach(([ru, rv, tu, tv, thick], z) => {
    const rx = ru * a;
    const tx = tu * a;
    const dx = tx - rx;
    const dy = tv - rv;
    const len2 = dx * dx + dy * dy;
    if (len2 < 1e-6) return;
    const sigma = Math.max(thick * a * 1.6, minSigma);
    const w = new Float32Array((cols + 1) * (rows + 1));
    let any = false;
    for (let r = 0, i = 0; r <= rows; r++) {
      const v = r / rows;
      const planted = smooth((1 - v) / 0.22);
      for (let c = 0; c <= cols; c++, i++) {
        const x = (c / cols) * a;
        const s = ((x - rx) * dx + (v - rv) * dy) / len2;
        if (s <= 0) continue;
        const k = Math.min(1, s);
        const ex = x - (rx + k * dx);
        const ey = v - (rv + k * dy);
        const dist2 = ex * ex + ey * ey;
        const weight = smooth(s / 0.35) * Math.exp(-dist2 / (sigma * sigma)) * planted;
        if (weight > 0.02) {
          w[i] = Math.min(1, weight);
          any = true;
        }
      }
    }
    if (!any) return;
    zones.push({ ru, rv, tu, tv, sign: z % 2 ? -1 : 1 });
    weights.push(w);
  });
  return zones.length ? { zones, weights, angles: new Float32Array(zones.length) } : null;
}

/**
 * This frame's swing per zone: the follow-through offset (`lag` sideways, `fy` vertical, both
 * fractions of the height) turned into a rotation about the zone's root — only its component
 * across the zone moves it — plus the idle wag.
 */
export function flexAngles(
  field: FlexField,
  pose: Pose,
  width: number,
  height: number,
): Float32Array {
  const lx = pose.lag * height * FLEX.gain;
  const ly = pose.fy * height * FLEX.gain;
  field.zones.forEach((z, i) => {
    const dx = (z.tu - z.ru) * width;
    const dy = (z.tv - z.rv) * height;
    const len2 = Math.max(1e-6, dx * dx + dy * dy);
    const swing = (dx * ly - dy * lx) / len2 + pose.wag * FLEX.wag * z.sign;
    field.angles[i] = Math.max(-FLEX.maxAngle, Math.min(FLEX.maxAngle, swing));
  });
  return field.angles;
}

/** The Pokémon id from an artwork URL (`/pokemon/mew-thumb.webp` → `mew`). */
export function artId(url: string): string | null {
  const m = /\/pokemon\/([a-z0-9-]+?)(?:-spin|-thumb)?\.webp(?:$|\?)/.exec(url);
  return m ? m[1]! : null;
}
