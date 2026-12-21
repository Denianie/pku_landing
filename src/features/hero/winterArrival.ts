/**
 * The winter arrives (owner, 2026-12-19: the page opens with the Pokémon in their usual places and
 * no trace of snow; then the snow comes, covers everything, and the four Pokémon at the sides rise
 * into an arch, shaking the snow off). Pure timeline, no DOM:
 * components/hero/winterArrival.ts plays it.
 *
 *  gust    the light falls, the first flakes fly past, everybody leans and the ground trembles
 *  front   an avalanche rolls in from the left until the whole stage is white; behind it the scene
 *          changes to winter
 *  sink    the snow settles down to the floor and uncovers everyone under a thick cap of snow
 *  shake   a beat of silence; the subject shakes it off, then the four, one after another, each
 *          leaping to its place in the arch
 *  lights  the garland that hangs from the four lights up
 *
 * About seven seconds, never in the way: the page's controls stay above it, GENERAR and a mode change
 * jump to its end. Seconds; design px of the 1440 × 900 stage frame, y down; degrees.
 */

export const BEATS = {
  front: 0.95,
  covered: 1.62,
  sink: 1.86,
  floor: 2.62,
  clear: 2.95,
  shake: 3.05,
  /** From one Pokémon of the arch to the next. */
  step: 0.3,
} as const;

/** One Pokémon's part, from its own start. */
export const MOVE = { tremble: 0.16, shake: 0.6, crouch: 0.14, leap: 0.62 } as const;
const SHAKEN = MOVE.tremble + MOVE.shake;
const TAKEOFF = SHAKEN + MOVE.crouch;
const THERE = TAKEOFF + MOVE.leap;
/** Landed and settled in its place (the Christmas caps that dropped here were removed, 2026-12-21). */
const SETTLED = THERE + 0.2;

/** When the k-th Pokémon of the arch (left to right) starts; the subject starts at BEATS.shake. */
export const startOf = (k: number) => BEATS.shake + 0.34 + k * BEATS.step;
/** When the garland lights up, and when everything is over. */
export const LIGHTS = startOf(3) + SETTLED - 0.1;
export const END = LIGHTS + 1.15;
export const leapsAt = (k: number) => startOf(k) + TAKEOFF;

const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/**
 * Where the avalanche's edge is, as a share of the stage's width: the snow covers everything to its
 * left. It comes in slow and heavy and rushes the rest.
 */
export function frontX(t: number): number {
  const p = clamp((t - BEATS.front) / (BEATS.covered - BEATS.front));
  return -0.3 + 1.6 * (0.45 * p + 0.55 * p * p);
}
/** The height of the settling snow, as a share of the stage's height from the top: < 0 covers it all. */
export function snowLevel(t: number): number {
  const p = clamp((t - BEATS.sink) / (BEATS.clear - BEATS.sink));
  return -0.22 + 1.5 * (p * p * (3 - 2 * p));
}

/** How far the winter has come in, 0–1: flakes and evening light. */
export const presence = (t: number) => smooth(0.1, BEATS.covered, t);
/** Extra wind (px/s) on top of the blizzard's own. */
export function gale(t: number): number {
  if (t < BEATS.covered) return 620 * smooth(0, BEATS.front + 0.2, t);
  return 620 * (1 - smooth(BEATS.covered, BEATS.floor, t));
}
/** How hard the ground trembles (design px): it builds up, and the snow's weight lands at the end. */
export function tremor(t: number): { x: number; y: number } {
  const rumble = t < BEATS.covered ? 6 * smooth(0.25, BEATS.front + 0.35, t) ** 2 : 0;
  const since = t - BEATS.floor;
  const thump = since > 0 && since < 0.6 ? 9 * Math.exp(-since / 0.11) * Math.cos(since * 34) : 0;
  return {
    x: rumble * Math.sin(t * 71) * 0.8,
    y: rumble * Math.sin(t * 93 + 1) + thump,
  };
}

/** A pose on top of the piece's own place: turned and squashed about its middle or its feet. */
export interface Pose {
  /** Progress of its flight to the arch: sideways and up (the second passes 1 and comes back). */
  across: number;
  up: number;
  dy: number;
  rot: number;
  sx: number;
  sy: number;
  /** How much of its snow has come off, 0–1. */
  bare: number;
}
const rest = (): Pose => ({ across: 0, up: 0, dy: 0, rot: 0, sx: 1, sy: 1, bare: 0 });

/** Before the avalanche: leaning with the wind, holding on. `phase` makes each one its own. */
export function bracePose(t: number, phase: number): Pose {
  const p = rest();
  const k = smooth(0.2, BEATS.front + 0.3, t);
  p.rot = 9 * k + 2.2 * k * Math.sin(t * 31 + phase);
  p.dy = 1.6 * k * Math.sin(t * 43 + phase * 2);
  return p;
}

/** Shaking like a wet dog: `s` seconds into it, for `total`. */
function shaking(p: Pose, s: number, total: number, swing: number) {
  const k = clamp(s / total);
  const env = Math.sin(Math.PI * Math.min(1, k * 1.15) ** 0.6);
  const w = Math.sin(s * 2 * Math.PI * 8.5);
  p.rot = swing * env * w;
  // a body that turns about its axis looks narrower at each end of the swing
  p.sx = 1 - 0.1 * env * Math.abs(w);
  p.sy = 1 + 0.05 * env * Math.abs(w);
  p.bare = smooth(0.05, 0.85, k);
}

/** The subject shakes its snow off and stays. `s`: since BEATS.shake. */
export function subjectPose(s: number): Pose {
  const p = rest();
  if (s < 0) return p;
  if (s < MOVE.tremble) p.rot = 1.2 * Math.sin(s * 110);
  else if (s < SHAKEN + 0.1) shaking(p, s - MOVE.tremble, MOVE.shake + 0.1, 6);
  else {
    p.bare = 1;
    const q = s - SHAKEN - 0.1;
    p.sy = 1 + 0.06 * Math.exp(-q / 0.12) * Math.cos(q * 24);
    p.sx = 2 - p.sy;
  }
  return p;
}

/** A Pokémon of the arch, `s` seconds after its start; `side`: −1 flies to the left, 1 to the right. */
export function archPose(s: number, side: number): Pose {
  const p = rest();
  if (s < 0) return p;
  if (s < MOVE.tremble) {
    p.rot = 2 * Math.sin(s * 110);
    return p;
  }
  if (s < SHAKEN) {
    shaking(p, s - MOVE.tremble, MOVE.shake, 17);
    return p;
  }
  p.bare = 1;
  if (s < TAKEOFF) {
    // gathers itself
    const k = Math.sin((Math.PI / 2) * ((s - SHAKEN) / MOVE.crouch));
    p.sy = 1 - 0.2 * k;
    p.sx = 1 + 0.14 * k;
    p.dy = 8 * k;
    return p;
  }
  const k = clamp((s - TAKEOFF) / MOVE.leap);
  p.across = 1 - (1 - k) ** 2.4;
  // up past its place and back (an easeOutBack)
  const b = k - 1;
  p.up = 1 + 2.5 * b * b * b + 1.5 * b * b;
  // stretched along the jump, then round again
  const stretch = Math.sin(Math.PI * Math.min(1, k * 1.5)) * (k < 0.667 ? 1 : 0);
  p.sy = 1 + 0.17 * stretch - 0.2 * Math.max(0, 1 - k / 0.12);
  p.sx = 1 - 0.1 * stretch + 0.14 * Math.max(0, 1 - k / 0.12);
  p.rot = side * 15 * Math.sin(Math.PI * k) * (1 - k * 0.4);
  return p;
}

/** Whether the visitor has just come to the site (or reloaded): coming back from another of its pages
 *  finds the winter already there. */
export function freshVisit(type: string | undefined, referrer: string, origin: string): boolean {
  if (type === 'reload') return true;
  if (type === 'back_forward') return false;
  return !(referrer && referrer.startsWith(`${origin}/`));
}
