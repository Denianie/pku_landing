import type { Pose } from './pose';

/**
 * Behaviour states (the "animation state machine"). Each state is a parameter set for the
 * procedural layers, not a clip: switching states cross-fades the parameters (rig.ts), so there is
 * never a pose jump. Reactions (moves.ts) play on top of whichever state is active.
 *
 *  idle   machine at rest — slow breathing, drifting posture, glances, blink-dips
 *  watch  the machine is running — faster breathing, eyes on the reel that matters
 *  hold   the last reels are slowing down — breath held, slight crouch, tremble (anticipation)
 *  ready  the pointer is on GENERATE — crouched, looking at the button
 *  rest   everything off (lab comparison, before hand-over to the static image)
 */
export type RigState = 'idle' | 'watch' | 'hold' | 'ready' | 'rest';

export interface StateSpec {
  base: Partial<Pose>;
  /** Seconds per breath. */
  breathPeriod: number;
  /** 0…1 of the full chest expansion. */
  breathAmp: number;
  /** Posture drift: lean amplitude (rad) and period (s). */
  swayAmp: number;
  swayPeriod: number;
  /** Micro-movement (noise) amplitude multiplier and speed (Hz). */
  micro: number;
  microSpeed: number;
  /** How much the gaze target drives head and body (0…1). */
  gaze: number;
  /** Random glances around when nothing else holds the eyes. */
  glances: boolean;
  /** Fast small shiver (fraction of height). */
  tremble: number;
  /** Blink-dips at variable intervals. */
  blinks: boolean;
}

export const STATES: Record<RigState, StateSpec> = {
  idle: {
    base: {},
    breathPeriod: 3.6,
    breathAmp: 0.55,
    swayAmp: 0.014,
    swayPeriod: 7.2,
    micro: 1,
    microSpeed: 0.3,
    gaze: 0.7,
    glances: true,
    tremble: 0,
    blinks: true,
  },
  watch: {
    base: {},
    breathPeriod: 2.3,
    breathAmp: 0.7,
    swayAmp: 0.006,
    swayPeriod: 5,
    micro: 0.55,
    microSpeed: 0.5,
    gaze: 1,
    glances: false,
    tremble: 0,
    blinks: true,
  },
  hold: {
    base: { squash: 0.035, nod: 0.2 },
    breathPeriod: 5.5,
    breathAmp: 0.12,
    swayAmp: 0,
    swayPeriod: 5,
    micro: 0.3,
    microSpeed: 1.4,
    gaze: 1,
    glances: false,
    tremble: 0.0035,
    blinks: false,
  },
  ready: {
    base: { squash: 0.06, nod: 0.35 },
    breathPeriod: 1.8,
    breathAmp: 0.5,
    swayAmp: 0.004,
    swayPeriod: 4,
    micro: 0.4,
    microSpeed: 0.6,
    gaze: 0.6,
    glances: false,
    tremble: 0.0015,
    blinks: false,
  },
  rest: {
    base: {},
    breathPeriod: 4,
    breathAmp: 0,
    swayAmp: 0,
    swayPeriod: 6,
    micro: 0,
    microSpeed: 0.3,
    gaze: 0,
    glances: false,
    tremble: 0,
    blinks: false,
  },
};

const NUMERIC: (keyof StateSpec)[] = [
  'breathPeriod',
  'breathAmp',
  'swayAmp',
  'swayPeriod',
  'micro',
  'microSpeed',
  'gaze',
  'tremble',
];

/** Blends two states' numbers (booleans and base pose switch / blend at the midpoint / linearly). */
export function blendSpec(a: StateSpec, b: StateSpec, s: number, out: StateSpec): StateSpec {
  for (const k of NUMERIC)
    (out[k] as number) = (a[k] as number) + ((b[k] as number) - (a[k] as number)) * s;
  out.glances = s < 0.5 ? a.glances : b.glances;
  out.blinks = s < 0.5 ? a.blinks : b.blinks;
  const base: Partial<Pose> = {};
  for (const k of new Set([...Object.keys(a.base), ...Object.keys(b.base)]) as Set<keyof Pose>)
    base[k] = (a.base[k] ?? 0) + ((b.base[k] ?? 0) - (a.base[k] ?? 0)) * s;
  out.base = base;
  return out;
}
