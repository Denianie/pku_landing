/**
 * Midnight (New Year, 2026-12-30): the page opens as always; then night falls on it, the countdown runs
 * and at zero the fireworks go up and the four Pokémon of the sides rise into the arch, each lifted
 * by a golden balloon: 2, 0, 2, 7. Pure timeline, no DOM: components/hero/countdown.ts plays it.
 *
 *  dusk      the sky darkens, the city lights up, the clock and the other props pop up
 *  3, 2, 1   a big golden digit each; the clock's hand jumps and everyone bounces to the beat
 *  midnight  the fireworks burst, the cannon fires, the subject jumps
 *  lift      one after another, a balloon swells over each Pokémon and carries it to its place
 *
 * About seven seconds, never in the way: the page's controls stay above it, GENERAR and a mode change
 * jump to its end. Seconds; design px of the 1440 × 900 stage frame, y down; degrees.
 */
const FIRST = 1.45;
const BEAT = 0.9;
export const BEATS = {
  first: FIRST,
  beat: BEAT,
  midnight: FIRST + 3 * BEAT,
  lift: FIRST + 3 * BEAT + 0.35,
  /** From one Pokémon of the arch to the next. */
  step: 0.28,
} as const;
/** One Pokémon's part, from its own start. */
export const MOVE = { swell: 0.42, rise: 1.05 } as const;

/** When the k-th Pokémon of the arch (left to right) starts. */
export const startOf = (k: number) => BEATS.lift + k * BEATS.step;
export const liftsAt = (k: number) => startOf(k) + MOVE.swell;
/** When the four are up and it reads 2027, and when everything is over. */
export const COMPLETE = startOf(3) + MOVE.swell + MOVE.rise * 0.72;
export const END = startOf(3) + MOVE.swell + MOVE.rise + 0.35;

const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** How far the night has fallen, 0–1. */
export const nightAt = (t: number) => smooth(0, 1.3, t);

/** The digit on show and how far its beat has gone (0–1), or null. */
export function countAt(t: number): { digit: 1 | 2 | 3; k: number } | null {
  const q = (t - BEATS.first) / BEATS.beat;
  if (q < 0 || q >= 3) return null;
  const i = Math.floor(q);
  return { digit: (3 - i) as 1 | 2 | 3, k: q - i };
}
/** How a digit looks through its beat: it lands with a bounce, holds and flies off towards us. */
export function digitPose(k: number): { scale: number; rot: number; alpha: number } {
  const inn = clamp(k / 0.3);
  const b = inn - 1;
  const back = 1 + 2.9 * b * b * b + 1.9 * b * b; // easeOutBack
  const out = clamp((k - 0.76) / 0.24);
  return {
    scale: (0.2 + 0.8 * back) * (1 + 0.55 * out * out) * (1 + 0.03 * Math.min(1, k / 0.7)),
    rot: -14 * (1 - inn) ** 2 + 5 * out * out,
    alpha: clamp(k / 0.09) * (1 - out),
  };
}
/** The clock's minute hand (minutes before twelve): it jumps on each beat, to twelve at midnight. */
export function minutesLeft(t: number): number {
  let left = 3;
  for (let i = 0; i < 3; i++) {
    const s = t - (BEATS.first + (i + 1) * BEATS.beat);
    if (s <= 0) break;
    // (it shoots past its mark and settles)
    left -= 1 - Math.exp(-s / 0.05) * Math.cos(s * 38);
  }
  return left;
}

/** A pose on top of the piece's own place: turned and squashed about its middle or its feet. */
export interface Pose {
  /** Progress of its flight to the arch: sideways and up. */
  across: number;
  up: number;
  dy: number;
  rot: number;
  sx: number;
  sy: number;
  /** How far its balloon is blown up, 0–1 (and a little over, while it bounces). */
  balloon: number;
}
const rest = (): Pose => ({ across: 0, up: 0, dy: 0, rot: 0, sx: 1, sy: 1, balloon: 0 });

/** Everybody bounces to the beat, higher each time. `phase` keeps them from moving as one. */
function bounce(p: Pose, t: number, height: number, phase: number) {
  const q = (t - BEATS.first - phase * 0.05) / BEATS.beat;
  if (q < 0 || q >= 3) return;
  const k = q - Math.floor(q);
  const h = height * (0.7 + 0.3 * Math.floor(q));
  if (k < 0.5) {
    const a = k / 0.5;
    p.dy = -h * 4 * a * (1 - a);
    p.sy = 1 + 0.05 * Math.sin(Math.PI * a);
  } else {
    const s = (k - 0.5) * BEATS.beat;
    p.sy = 1 - 0.09 * Math.exp(-s / 0.07) * Math.cos(s * 30);
  }
  p.sx = 2 - p.sy;
}

/** The subject: bounces with the count and jumps for joy at midnight. */
export function subjectPose(t: number): Pose {
  const p = rest();
  if (t < BEATS.midnight) {
    bounce(p, t, 16, 0);
    return p;
  }
  const s = t - BEATS.midnight;
  for (const [at, h, long] of [
    [0, 62, 0.56],
    [0.66, 34, 0.44],
  ] as const) {
    const k = (s - at) / long;
    if (k < 0 || k >= 1) continue;
    p.dy = -h * 4 * k * (1 - k);
    p.sy = 1 + 0.07 * Math.sin(Math.PI * k);
    p.sx = 2 - p.sy;
    p.rot = 3 * Math.sin(2 * Math.PI * k);
    return p;
  }
  const since = s > 1.1 ? s - 1.1 : s - 0.56;
  if (since > 0) {
    p.sy = 1 - 0.1 * Math.exp(-since / 0.08) * Math.cos(since * 28);
    p.sx = 2 - p.sy;
  }
  return p;
}

/** The k-th Pokémon of the arch; `side`: −1 flies to the left, 1 to the right. */
export function archPose(t: number, k: number, side: number): Pose {
  const p = rest();
  const s = t - startOf(k);
  if (s < 0) {
    bounce(p, t, 12, 1 + k);
    return p;
  }
  // the balloon swells in gulps and pulls it up on tiptoe
  const swell = clamp(s / MOVE.swell);
  const b = swell - 1;
  p.balloon = clamp(1 + 2.6 * b * b * b + 1.6 * b * b, 0, 1.2);
  if (s < MOVE.swell) {
    const tug = swell * swell;
    p.dy = -7 * tug;
    p.sy = 1 + 0.09 * tug;
    p.sx = 1 - 0.05 * tug;
    p.rot = 2.4 * Math.sin(s * 34) * (1 - swell);
    return p;
  }
  const q = clamp((s - MOVE.swell) / MOVE.rise);
  p.balloon = 1;
  p.across = 1 - (1 - q) ** 2.2;
  // up past its place and back: a balloon has no brakes
  const c = q - 1;
  p.up = 1 + 1.75 * c * c * c + 0.75 * c * c;
  const free = 1 - q;
  p.dy = -7 * free ** 3;
  p.sy = 1 + 0.09 * free ** 2;
  p.sx = 1 - 0.05 * free ** 2;
  // it swings under its balloon
  p.rot = side * 13 * Math.sin(q * Math.PI * 1.9) * free ** 0.8;
  return p;
}

/** Whether the visitor has just come to the site (or reloaded): coming back from another of its pages
 *  finds the party already going. */
export function freshVisit(type: string | undefined, referrer: string, origin: string): boolean {
  if (type === 'reload') return true;
  if (type === 'back_forward') return false;
  return !(referrer && referrer.startsWith(`${origin}/`));
}
