/**
 * The New Year's confetti (2026-12-30): pure model, no DOM; components/hero/party.ts draws it over the
 * stage. A few scraps always drift down; the cannon, midnight and GENERAR throw many more, which slow
 * down in the air, flutter to the floor and are gone. The pointer brushes them along with it, a tap
 * blows them away.
 *
 * Units: CSS px of the stage box, y down, seconds.
 */
export interface Scrap {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Half its length in px. */
  size: number;
  /** A curled streamer instead of a scrap of paper. */
  curl: boolean;
  color: number;
  angle: number;
  spin: number;
  /** Tumbling about its long axis: its light side shows, then its shaded one. */
  flip: number;
  flips: number;
  phase: number;
  /** Speed it falls at. */
  fall: number;
  /** 1 in the air … 0 gone. */
  alpha: number;
  /** Not in the air: waits to be thrown (or for its turn to drift down). */
  idle: boolean;
}

export const COLORS: readonly (readonly [light: string, deep: string])[] = [
  ['#ffd24a', '#e39312'],
  ['#9a6bf5', '#5b2fc4'],
  ['#ff9b3d', '#d95d0a'],
  ['#ff8fbb', '#d64a84'],
  ['#6fd4f8', '#2c8fc9'],
  ['#fff8ea', '#d9c8ea'],
];

export interface Air {
  w: number;
  h: number;
  /** Where the floor is: scraps lie down there and fade. */
  floor: number;
  t: number;
  /** How many may drift down on their own. */
  drifting: number;
  brush: { x: number; y: number; vx: number; vy: number; radius: number } | null;
}

export function makeScraps(count: number, rnd: () => number): Scrap[] {
  return Array.from({ length: count }, (_, i) => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    size: 4.2 + rnd() * 3.4,
    curl: i % 8 === 3,
    color: Math.floor(rnd() * COLORS.length),
    angle: rnd() * Math.PI * 2,
    spin: (rnd() - 0.5) * 5,
    flip: rnd() * Math.PI * 2,
    flips: 4 + rnd() * 6,
    phase: rnd() * Math.PI * 2,
    fall: 62 + rnd() * 52,
    alpha: 0,
    idle: true,
  }));
}

/** Scatters `n` scraps over the stage as if they had been drifting for a while. */
export function scatter(
  scraps: Scrap[],
  n: number,
  air: Pick<Air, 'w' | 'floor'>,
  rnd: () => number,
) {
  for (const s of scraps.slice(0, n)) {
    Object.assign(s, { idle: false, alpha: 1, x: rnd() * air.w, y: rnd() * air.floor, vx: 0 });
    s.vy = s.fall;
  }
}

/** Throws `n` of the waiting scraps from a point: `aim` radians (0 right, −π/2 up), `spread` round it. */
export function blast(
  scraps: Scrap[],
  shot: { x: number; y: number; aim: number; spread: number; speed: number; n: number },
  rnd: () => number,
): number {
  let left = shot.n;
  for (const s of scraps) {
    if (!left) break;
    if (!s.idle) continue;
    const a = shot.aim + (rnd() + rnd() - 1) * shot.spread;
    const v = shot.speed * (0.35 + 0.65 * Math.sqrt(rnd()));
    s.idle = false;
    s.alpha = 1;
    s.x = shot.x;
    s.y = shot.y;
    s.vx = Math.cos(a) * v;
    s.vy = Math.sin(a) * v;
    left--;
  }
  return shot.n - left;
}

const falloff = (d: number, r: number) => {
  const k = Math.max(0, 1 - d / r);
  return k * k * (3 - 2 * k);
};

export function stepScraps(scraps: Scrap[], dt: number, air: Air, rnd: () => number): void {
  let flying = 0;
  for (const s of scraps) if (!s.idle) flying++;
  const b = air.brush;
  for (const s of scraps) {
    if (s.idle) {
      if (flying >= air.drifting || rnd() > dt * 1.5) continue;
      // its turn to drift down from above
      flying++;
      s.idle = false;
      s.alpha = 1;
      s.x = rnd() * air.w;
      s.y = -12 - rnd() * 30;
      s.vx = 0;
      s.vy = s.fall;
    }
    // paper: the air stops a throw quickly, then it flutters from side to side
    const relax = 1 - Math.exp(-dt * (Math.hypot(s.vx, s.vy) > 320 ? 2.1 : 1.5));
    const sway = Math.sin(air.t * (1.1 + s.fall * 0.012) + s.phase) * 46;
    s.vx += (sway - s.vx) * relax;
    s.vy += (s.fall * (0.75 + 0.25 * Math.cos(s.flip)) - s.vy) * relax;
    if (b) {
      const d = Math.hypot(s.x - b.x, s.y - b.y);
      if (d < b.radius) {
        const k = falloff(d, b.radius) * Math.min(1, dt * 7);
        s.vx += (b.vx - s.vx) * k;
        s.vy += (b.vy - s.vy) * k;
      }
    }
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    const speed = Math.min(2.4, Math.hypot(s.vx, s.vy) / 200);
    s.angle += s.spin * dt * (0.5 + speed);
    s.flip += s.flips * dt * (0.6 + speed);
    // it lies down where it lands (each at its own depth on the floor), and fades
    const ground = air.floor + (s.phase / (2 * Math.PI)) * 70;
    if (s.y > ground && s.vy > 0) {
      s.y = ground;
      s.vx *= 0.7;
      s.flips *= 0.9;
      s.alpha -= dt * 1.1;
    }
    if (s.y > air.h + 20 || s.x < -60 || s.x > air.w + 60) s.alpha = 0;
    if (s.alpha <= 0) {
      s.alpha = 0;
      s.idle = true;
      s.flips = 4 + rnd() * 6;
    }
  }
}

/** A tap: blows the scraps near it away, and a little up. */
export function puff(scraps: Scrap[], x: number, y: number, radius = 210, strength = 620): void {
  for (const s of scraps) {
    if (s.idle) continue;
    const dx = s.x - x;
    const dy = s.y - y;
    const d = Math.hypot(dx, dy);
    if (d >= radius || d < 0.001) continue;
    const k = (1 - d / radius) ** 1.5 * strength;
    s.vx += (dx / d) * k;
    s.vy += (dy / d) * k - k * 0.4;
  }
}
export const cleared = (scraps: readonly Scrap[]) => scraps.every((s) => s.idle);
