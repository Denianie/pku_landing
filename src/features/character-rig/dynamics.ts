/**
 * Second-order dynamics: the spring every rig channel is filtered through.
 *
 *   y + k1·y' + k2·y'' = x + k3·x'
 *
 * Parameterised by what an animator tunes instead of raw stiffness/damping:
 *  - f  natural frequency in Hz (how fast it responds),
 *  - z  damping ratio (0 = wobbles forever, < 1 overshoots, 1 = critical, > 1 sluggish),
 *  - r  initial response (0 = eases in, 1 = immediate, > 1 overshoots the start, < 0 anticipates:
 *       it first moves the opposite way — the "anticipation" principle for free).
 *
 * Integrated with semi-implicit Euler in fixed sub-steps of at most 1/120 s, with k2 clamped for
 * stability, so the result does not depend on the frame rate (60, 120 or a 20 fps hitch).
 * Pure TS, no DOM: unit-tested in tests/unit/character-rig.test.ts.
 */
export interface SpringParams {
  f: number;
  z: number;
  r: number;
}

const MAX_STEP = 1 / 120;

export class SecondOrder {
  private k1 = 0;
  private k2 = 0;
  private k3 = 0;
  private xp: number;
  /** Current value. */
  y: number;
  /** Current velocity (units / s). */
  v = 0;

  constructor(params: SpringParams, x0 = 0) {
    this.set(params);
    this.xp = x0;
    this.y = x0;
  }

  set({ f, z, r }: SpringParams): void {
    const w = 2 * Math.PI * Math.max(0.01, f);
    this.k1 = z / (Math.PI * Math.max(0.01, f));
    this.k2 = 1 / (w * w);
    this.k3 = (r * z) / w;
  }

  /** Advances by dt seconds towards target x. Returns the new value. */
  update(dt: number, x: number): number {
    if (!(dt > 0)) return this.y;
    const steps = Math.max(1, Math.ceil(dt / MAX_STEP));
    const h = dt / steps;
    // Target velocity, spread over the sub-steps (x is linearly interpolated inside the frame).
    const xd = (x - this.xp) / dt;
    for (let i = 0; i < steps; i++) {
      const xi = this.xp + xd * h * (i + 1);
      const k2 = Math.max(this.k2, (h * h) / 2 + (h * this.k1) / 2, h * this.k1);
      this.y += h * this.v;
      this.v += (h * (xi + this.k3 * xd - this.y - this.k1 * this.v)) / k2;
    }
    this.xp = x;
    return this.y;
  }

  /** Adds velocity (an impulse): a landing, a hit, a flinch. */
  kick(velocity: number): void {
    this.v += velocity;
  }

  /** Jumps to x at rest. */
  reset(x = 0): void {
    this.xp = x;
    this.y = x;
    this.v = 0;
  }

  /** True when value and velocity are within eps of the last target. */
  settled(eps = 1e-4): boolean {
    return Math.abs(this.y - this.xp) < eps && Math.abs(this.v) < eps * 10;
  }
}

/** Critically damped by default; f in Hz. */
export const spring = (f: number, z = 1, r = 0): SpringParams => ({ f, z, r });
