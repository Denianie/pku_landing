import { flexAngles, type FlexField } from './flex';
import type { Pose } from './pose';

/**
 * Lattice deformation ("warp deformer"). The image box is split into cols × rows cells; each of the
 * (cols+1)·(rows+1) vertices is moved by the pose with weights that depend on its height above the
 * feet. The renderer then maps every cell of the image onto its deformed quad (homography.ts).
 *
 * Coordinates are pixels inside the image box, origin top-left; the pivot is the bottom centre
 * (where a standing Pokémon touches the floor). Pure math, no DOM.
 */
export interface LatticeSpec {
  cols: number;
  rows: number;
}

/** How strongly each channel bends the image (tuned by eye on 110 px cards and the 600 px hero). */
export const DEFORM = {
  /** Chest widening at full inhale (fraction of width at chest height). */
  breathWidth: 0.032,
  /** Body gets this much taller at full inhale. */
  breathRise: 0.016,
  /** Content slide at full turn (fraction of width, at the centre column). */
  turnShift: 0.075,
  /** Head-end dip at full nod (fraction of height). */
  nodShift: 0.05,
  /** How much of the squash widening goes to the belly versus the whole body. */
  bellyShare: 0.45,
} as const;

/** Height (fraction) over which the lean fades in from the soles. */
const ANKLE = 0.22;

const bell = (h: number, centre: number, width: number) => {
  const d = (h - centre) / width;
  return Math.exp(-d * d);
};

export function vertexCount({ cols, rows }: LatticeSpec): number {
  return (cols + 1) * (rows + 1);
}

/**
 * Writes the deformed vertex positions into `out` ([x0, y0, x1, y1, …], row-major from the top-left).
 * The rest pose returns the regular grid exactly.
 */
export function deformLattice(
  pose: Pose,
  spec: LatticeSpec,
  width: number,
  height: number,
  out: Float32Array,
  flex: FlexField | null = null,
): Float32Array {
  const { cols, rows } = spec;
  const W = width;
  const H = height;
  const angles = flex ? flexAngles(flex, pose, W, H) : null;
  const sy = Math.max(0.6, 1 - pose.squash);
  const widen = 1 / sy - 1;
  let i = 0;
  for (let r = 0; r <= rows; r++) {
    const v = r / rows;
    const h = 1 - v; // 0 at the feet, 1 at the top
    const h2 = h * h;
    // "ankle": the soles stay flat on the floor, everything above them leans rigidly
    const a = Math.min(1, h / ANKLE);
    const angle = pose.lean * a * a * (3 - 2 * a);
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    for (let c = 0; c <= cols; c++) {
      const u = c / cols;
      let px = (u - 0.5) * W;
      let py = -h * H;
      // flexible zones swing about their roots first; the body's deformation then carries them
      if (flex && angles) {
        const vi = r * (cols + 1) + c;
        for (let z = 0; z < angles.length; z++) {
          const wz = flex.weights[z]![vi]!;
          if (!wz) continue;
          const zone = flex.zones[z]!;
          const a = angles[z]! * wz;
          px += -a * (v - zone.rv) * H;
          py += a * (u - zone.ru) * W;
        }
      }
      // breathing: the chest widens, the shoulders rise
      px *= 1 + pose.breath * DEFORM.breathWidth * bell(h, 0.55, 0.28);
      py *= 1 + pose.breath * DEFORM.breathRise;
      // squash & stretch about the feet, area-preserving, the belly takes a bit more
      px *= 1 + widen * (1 - DEFORM.bellyShare + DEFORM.bellyShare * bell(h, 0.45, 0.35));
      py *= sy;
      // pseudo turn: the interior slides, the silhouette edges stay (more at the head end)
      px += pose.turn * DEFORM.turnShift * W * Math.sin(Math.PI * u) * (0.35 + 0.65 * h);
      // pseudo nod: the head end dips (foreshortened) or lifts
      py += pose.nod * DEFORM.nodShift * H * h2;
      // upper-body bend (quadratic) and follow-through of the top (cubic)
      px += pose.bend * H * h2 + pose.lag * H * h2 * h;
      // rigid lean about the feet
      const rx = px * cos - py * sin;
      const ry = px * sin + py * cos;
      out[i++] = W / 2 + rx + pose.x * H;
      out[i++] = H + ry + pose.y * H;
    }
  }
  return out;
}

/** Corner indices (into the vertex list) of cell (c, r): top-left, top-right, bottom-right, bottom-left. */
export function cellCorners(
  spec: LatticeSpec,
  c: number,
  r: number,
): [number, number, number, number] {
  const stride = spec.cols + 1;
  const tl = r * stride + c;
  return [tl, tl + 1, tl + stride + 1, tl + stride];
}
