/**
 * The puppet's channels. A Pokémon artwork is one flat image (no separate eyes, limbs or hair), so
 * the rig works like a Live2D "warp deformer": a coarse lattice over the image is bent by a few
 * named parameters, each weighted by height (feet planted, head free).
 *
 * Units are relative so one pose fits a 110 px reel card and a 600 px hero:
 * translations are fractions of the image height, angles are radians, the rest are −1…1 weights.
 */
export interface Pose {
  /** Root slide, fraction of height (+ right). */
  x: number;
  /** Root lift, fraction of height (− = up: hops). */
  y: number;
  /** Rigid tilt about the feet, radians (+ clockwise). */
  lean: number;
  /** + squash (shorter, wider) / − stretch (taller, thinner). Area-preserving. */
  squash: number;
  /** Lateral bend of the upper body: the top moves this fraction of height (+ right), quadratic. */
  bend: number;
  /** Follow-through of the top fifth (ears, hair, tails): extra lateral offset, cubic. */
  lag: number;
  /** Pseudo yaw −1…1: content slides inside the silhouette as if the body turned (+ right). */
  turn: number;
  /** Pseudo pitch −1…1: the head end dips (+ looks down) or lifts (− looks up). */
  nod: number;
  /** Chest expansion −1…1 (breathing). */
  breath: number;
  /** Vertical follow-through of flexible zones (tails, wings), fraction of height (+ down). */
  fy: number;
  /** Idle wag of flexible zones −1…1. Zones only exist where rig-flex.json found them. */
  wag: number;
}

export type Channel = keyof Pose;

export const CHANNELS: readonly Channel[] = [
  'x',
  'y',
  'lean',
  'squash',
  'bend',
  'lag',
  'turn',
  'nod',
  'breath',
  'fy',
  'wag',
];

export const restPose = (): Pose => ({
  x: 0,
  y: 0,
  lean: 0,
  squash: 0,
  bend: 0,
  lag: 0,
  turn: 0,
  nod: 0,
  breath: 0,
  fy: 0,
  wag: 0,
});

/** out += p · w (partial poses allowed). */
export function addPose(out: Pose, p: Partial<Pose>, w = 1): Pose {
  for (const k of CHANNELS) {
    const v = p[k];
    if (v !== undefined) out[k] += v * w;
  }
  return out;
}

export function copyPose(out: Pose, p: Pose): Pose {
  for (const k of CHANNELS) out[k] = p[k];
  return out;
}

/** Largest absolute channel difference (render skipping / "is it moving?"). */
export function poseDistance(a: Pose, b: Pose): number {
  let d = 0;
  for (const k of CHANNELS) d = Math.max(d, Math.abs(a[k] - b[k]));
  return d;
}

/** Hard limits so no combination of layers can turn a Pokémon inside out. */
export const LIMITS: Record<Channel, number> = {
  x: 0.12,
  y: 0.3,
  lean: 0.35,
  squash: 0.32,
  bend: 0.16,
  lag: 0.08,
  turn: 1,
  nod: 1,
  breath: 1,
  fy: 0.08,
  wag: 1,
};

export function clampPose(p: Pose): Pose {
  for (const k of CHANNELS) {
    const l = LIMITS[k];
    if (p[k] > l) p[k] = l;
    else if (p[k] < -l) p[k] = -l;
  }
  return p;
}
