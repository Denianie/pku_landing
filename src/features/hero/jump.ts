/**
 * The stage's centre Pokémon jumps from its podium into the machine when the stage's GENERAR is
 * pressed (2026-12-17, owner's request). Pure math, no DOM (components/hero/stageJump.ts draws
 * it): the phases of a jump as poses over time, and the flight arc.
 *
 *   crouch  anticipation: it squashes down onto the podium
 *   flight  take-off stretch, a projectile arc on screen (rises, then gravity) while the page
 *           scrolls under it to the machine, shrinking towards the machine's size; it stretches
 *           with its speed and leans a little
 *   land    touchdown squash on the machine
 *   settle  a damped bounce back to its rest shape
 *
 * Whole-image transforms only (translate / scale / a small tilt) of the artwork already on the
 * page, around its feet (bottom centre).
 */

export type JumpSpeed = 'cinematic' | 'fast';
export type JumpPhase = 'crouch' | 'flight' | 'land' | 'settle' | 'done';

export interface JumpTiming {
  crouch: number;
  flight: number;
  land: number;
  settle: number;
}

/** Seconds. Fast keeps every phase, just quicker. */
export const JUMP_TIMING: Record<JumpSpeed, JumpTiming> = {
  cinematic: { crouch: 0.16, flight: 0.56, land: 0.09, settle: 0.19 },
  fast: { crouch: 0.08, flight: 0.34, land: 0.05, settle: 0.11 },
};

export function jumpDuration(t: JumpTiming): number {
  return t.crouch + t.flight + t.land + t.settle;
}

/** When the flight starts and when it touches down (seconds from the press). */
export function jumpMarks(t: JumpTiming): { takeoff: number; touchdown: number; end: number } {
  return { takeoff: t.crouch, touchdown: t.crouch + t.flight, end: jumpDuration(t) };
}

export interface JumpPose {
  phase: JumpPhase;
  /** Progress along the flight arc, 0 (podium) → 1 (machine). */
  u: number;
  /** Size, 0 = its size on the stage → 1 = its size in the machine. */
  size: number;
  /** Squash / stretch around the feet. */
  sx: number;
  sy: number;
  /** Tilt in degrees. */
  rot: number;
}

const CROUCH_SY = 0.84;
const LAND_SY = 0.8;
const STRETCH = 0.13;
const LEAN = 5;

const clamp01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const easeOut = (x: number) => 1 - (1 - x) ** 3;
const easeInOut = (x: number) => 0.5 - Math.cos(Math.PI * x) / 2;
/** Squash and stretch keep roughly the same volume. */
const widthFor = (sy: number) => sy ** -0.75;

/**
 * The flight arc: a projectile from y0 to y1 that first rises `rise` above y0 (y grows downwards,
 * so a target below has y1 > y0). Constant horizontal speed, so `u` is also time.
 * Returns the two coefficients of y(u) = y0 − a·u + b·u².
 */
export function arcCoefficients(y0: number, y1: number, rise: number): { a: number; b: number } {
  const drop = y1 - y0;
  // a target above the podium needs an apex at least that high
  const r = Math.max(rise, -drop * 1.25, 1e-6);
  const a = 2 * r + 2 * Math.sqrt(r * r + r * drop);
  return { a, b: a + drop };
}

export function arcY(y0: number, y1: number, rise: number, u: number): number {
  const { a, b } = arcCoefficients(y0, y1, rise);
  return y0 - a * u + b * u * u;
}

/** Vertical speed along the arc, normalised to its fastest moment (−1 rising … 1 falling). */
function arcSpeed(y0: number, y1: number, rise: number, u: number): number {
  const { a, b } = arcCoefficients(y0, y1, rise);
  const v = -a + 2 * b * u;
  const max = Math.max(Math.abs(a), Math.abs(-a + 2 * b));
  return max > 0 ? v / max : 0;
}

/**
 * The pose at time `t` (seconds from the press). `drop` / `rise` describe the arc (same units,
 * any) so the stretch follows the real vertical speed of this jump.
 */
export function jumpPose(t: number, timing: JumpTiming, drop = 1, rise = 0.3): JumpPose {
  const { takeoff, touchdown, end } = jumpMarks(timing);
  if (t <= 0) return { phase: 'crouch', u: 0, size: 0, sx: 1, sy: 1, rot: 0 };
  if (t < takeoff) {
    const k = easeOut(t / timing.crouch);
    const sy = 1 + (CROUCH_SY - 1) * k;
    return { phase: 'crouch', u: 0, size: 0, sx: widthFor(sy), sy, rot: -1.5 * k };
  }
  if (t < touchdown) {
    const u = (t - takeoff) / timing.flight;
    // stretch with the vertical speed; out of the crouch it springs into the stretch quickly
    const speed = Math.abs(arcSpeed(0, drop, rise, u));
    const flying = 1 + STRETCH * speed;
    const spring = easeOut(clamp01(u / 0.14));
    const sy = CROUCH_SY + (flying - CROUCH_SY) * spring;
    return {
      phase: 'flight',
      u,
      // it heads away into the machine: most of the shrinking comes early, so a tall artwork
      // never rises out of the top of the screen
      size: 1 - (1 - u) ** 2.4,
      sx: widthFor(sy),
      sy,
      rot: -1.5 * (1 - spring) + LEAN * Math.sin(Math.PI * u) * (u < 0.5 ? 1 : 0.6),
    };
  }
  const fall = 1 + STRETCH * Math.abs(arcSpeed(0, drop, rise, 1));
  if (t < touchdown + timing.land) {
    const k = easeOut((t - touchdown) / timing.land);
    const sy = fall + (LAND_SY - fall) * k;
    return { phase: 'land', u: 1, size: 1, sx: widthFor(sy), sy, rot: 0 };
  }
  if (t < end) {
    // damped bounce: from the squash, a small overshoot, then rest
    const k = (t - touchdown - timing.land) / timing.settle;
    const sy = 1 + (LAND_SY - 1) * Math.exp(-4.2 * k) * Math.cos(Math.PI * 1.7 * k);
    return { phase: 'settle', u: 1, size: 1, sx: widthFor(sy), sy, rot: 0 };
  }
  return { phase: 'done', u: 1, size: 1, sx: 1, sy: 1, rot: 0 };
}

/**
 * How high the arc rises above the take-off point (screen px). The machine usually ends higher on
 * screen than the podium (the page scrolls under the jump), so the apex clears that and it still
 * drops onto the machine from above.
 */
export function arcRise(startWidth: number, endWidth: number, drop: number): number {
  return Math.max(0.2 * startWidth, -drop + 0.12 * startWidth + 0.5 * endWidth);
}

/**
 * How far the page has scrolled towards the machine during the jump, 0 → 1: the camera starts just
 * after take-off and arrives as it lands.
 */
export function cameraProgress(t: number, timing: JumpTiming): number {
  const { takeoff, touchdown } = jumpMarks(timing);
  const start = takeoff + timing.flight * 0.12;
  return easeInOut(clamp01((t - start) / (touchdown - start)));
}
