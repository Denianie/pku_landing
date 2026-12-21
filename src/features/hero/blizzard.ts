/**
 * The Christmas blizzard of the mode stage (2026-12-18, owner: «que la nieve se vea bien con un
 * poco de realismo, ventisca pero caricaturesco y sea interactivo»). Pure model, no DOM: the stage's
 * driver (components/hero/blizzard.ts) draws it on two canvases (behind the giant word and in front
 * of the Pokémon).
 *
 * Realism where it reads: three depths (far flakes small, slow and soft; near ones big and fast),
 * wind that builds into gusts and carries the snow sideways, inertia (a push lasts a moment and
 * relaxes back), sway and tumbling, flakes that settle on the snowy floor and fade. Cartoon in the
 * look: tufts of snow and a few plump six-armed crystals, sculpted like the figures (the driver's
 * sprites). Few of them in front: they must not cover the Pokémon.
 *
 * Interactive: the pointer brushes the snow along with it, a tap throws a puff of it outwards, and
 * GENERAR stirs up a short blizzard (`swirl`).
 *
 * Units: CSS px of the stage box, y down, seconds.
 */

export interface Flake {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** 0 far … 1 near: size, speed and layer follow it. */
  depth: number;
  /** Radius in px. */
  size: number;
  angle: number;
  spin: number;
  /** A plump six-armed crystal (else a tuft of snow). */
  crystal: boolean;
  phase: number;
  /** 1 falling … 0 settled into the floor (it fades, then falls again from the top). */
  alpha: number;
  /** Landed while the snow was stopping: out of the air until it snows again. */
  parked?: boolean;
}

/** Flakes nearer than this are drawn in front of the Pokémon; the rest behind the giant word. */
export const FRONT_DEPTH = 0.7;

/** A small seeded random generator (the same snowfall on every load). */
export function seeded(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

export function makeFlakes(count: number, w: number, h: number, seed = 20261218): Flake[] {
  const rnd = seeded(seed);
  return Array.from({ length: count }, () => {
    // most flakes are far away and small; a few are near and big
    const depth = Math.pow(rnd(), 1.7);
    return {
      x: rnd() * w,
      y: rnd() * h,
      vx: 0,
      vy: 0,
      depth,
      size: 1.4 + Math.pow(depth, 1.5) * 8,
      angle: rnd() * Math.PI * 2,
      spin: (rnd() - 0.5) * 2.4,
      crystal: depth > 0.6 && rnd() < 0.3,
      phase: rnd() * Math.PI * 2,
      alpha: 1,
    };
  });
}

/**
 * The wind (px/s, + to the right) at time t: a steady breeze that builds into gusts every 7–9 s,
 * plus the short blizzard of GENERAR (`swirlAt`: when it started, -Infinity when none).
 */
export function windAt(t: number, swirlAt = -Infinity): number {
  const gust = Math.pow(Math.max(0, Math.sin((t * 2 * Math.PI) / 8.3)), 3);
  const swell = 0.65 + 0.35 * Math.sin((t * 2 * Math.PI) / 23 + 1.3);
  const flutter = 8 * Math.sin(t * 1.7) + 5 * Math.sin(t * 3.1 + 0.4);
  const since = t - swirlAt;
  const swirl =
    since >= 0 && since < 3 ? 420 * Math.exp(-since / 0.55) * Math.min(1, since / 0.08) : 0;
  return 34 + 150 * gust * swell + flutter + swirl;
}

/** How strongly the GENERAR blizzard lifts the snow at time t (0..1). */
export function swirlLift(t: number, swirlAt = -Infinity): number {
  const since = t - swirlAt;
  return since >= 0 && since < 2.5 ? Math.exp(-since / 0.5) * Math.min(1, since / 0.08) : 0;
}

/** The pointer moving through the snow: where, how fast, and how wide it brushes. */
export interface Brush {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
}

export interface Weather {
  w: number;
  h: number;
  /** Where the snowy floor is (flakes settle there and fade). */
  floor: number;
  t: number;
  swirlAt: number;
  brush: Brush | null;
  /** Extra wind (px/s): the arrival of the winter. */
  gale?: number;
  /**
   * It stops snowing (the visitor has been away a while): flakes that land stay down, so the air
   * clears the way a real snowfall ends. When it is false again, they fall from the top once more.
   */
  stopping?: boolean;
}

const smoothFalloff = (d: number, r: number) => {
  const k = Math.max(0, 1 - d / r);
  return k * k * (3 - 2 * k);
};

/** Advances every flake by dt seconds. */
export function step(flakes: Flake[], dt: number, weather: Weather, rnd: () => number): void {
  const wind = windAt(weather.t, weather.swirlAt) + (weather.gale ?? 0);
  const lift = swirlLift(weather.t, weather.swirlAt);
  const b = weather.brush;
  for (const f of flakes) {
    if (f.parked) {
      if (weather.stopping) continue;
      // it snows again: back in from above the top, a few at a time (they enter as they fall)
      f.parked = false;
      respawn(f, weather, rnd);
      f.y -= rnd() * weather.h * 0.4; // (above -h/2, where a burst's flakes drop back in)
    }
    // near flakes move faster across the screen (parallax) and fall faster
    const s = 0.35 + 0.65 * f.depth;
    const sway = Math.sin(weather.t * (0.7 + f.depth) + f.phase) * (10 + 16 * f.depth);
    const targetX = wind * s + sway;
    const targetY = (26 + 64 * f.depth) * (1 - 1.4 * lift);
    // inertia: velocities relax towards the air's, so a push lasts a moment
    const relax = Math.min(1, dt * 1.6);
    f.vx += (targetX - f.vx) * relax;
    f.vy += (targetY - f.vy) * relax;
    if (b) {
      const d = Math.hypot(f.x - b.x, f.y - b.y);
      if (d < b.radius) {
        const k = smoothFalloff(d, b.radius) * Math.min(1, dt * 7) * (0.5 + 0.5 * f.depth);
        f.vx += (b.vx - f.vx) * k;
        f.vy += (b.vy - f.vy) * k;
      }
    }
    f.x += f.vx * dt;
    f.y += f.vy * dt;
    f.angle += f.spin * dt * (1 + Math.abs(f.vx) / 160);
    // settle on the floor (nearer flakes land nearer the visitor, lower on screen), fade, fall again
    const ground = weather.floor + f.depth * 60;
    if (f.alpha < 1 || f.y > ground) {
      f.alpha -= dt * 2.2;
      f.vx *= 0.8;
      f.vy *= 0.6;
      if (f.alpha <= 0) settle(f, weather, rnd);
    } else if (f.y > weather.h + f.size * 2) {
      settle(f, weather, rnd);
    }
    const margin = 30;
    if (f.x > weather.w + margin) f.x -= weather.w + 2 * margin;
    else if (f.x < -margin) f.x += weather.w + 2 * margin;
    if (f.y < -weather.h * 0.5) f.y = -f.size * 2; // lifted too high by a burst: drop back in
  }
}

/** True once every flake is down: nothing left to draw until it snows again. */
export function cleared(flakes: Flake[]): boolean {
  return flakes.every((f) => f.parked);
}

function settle(f: Flake, weather: Weather, rnd: () => number) {
  if (!weather.stopping) return respawn(f, weather, rnd);
  f.parked = true;
  f.alpha = 0;
  f.vx = 0;
  f.vy = 0;
}

function respawn(f: Flake, weather: Weather, rnd: () => number) {
  f.alpha = 1;
  f.y = -f.size * 2 - rnd() * 40;
  // the wind blows to the right: new flakes enter across the top and a little from the left
  f.x = rnd() * (weather.w + 200) - 200;
  f.vx = 0;
  f.vy = 0;
}

/** A tap: a puff that throws the nearby snow outwards (and a little up). */
export function burst(flakes: Flake[], x: number, y: number, radius = 230, strength = 460): void {
  for (const f of flakes) {
    const dx = f.x - x;
    const dy = f.y - y;
    const d = Math.hypot(dx, dy);
    if (d >= radius || d < 0.001) continue;
    const k = Math.pow(1 - d / radius, 1.5) * strength * (0.45 + 0.55 * f.depth);
    f.vx += (dx / d) * k;
    f.vy += (dy / d) * k - k * 0.35;
  }
}

/** The motion streak of a flake: how much it stretches along its velocity (1 = none). */
export function streak(f: Flake): number {
  const speed = Math.hypot(f.vx, f.vy);
  return 1 + Math.min(1.1, (speed / 520) * f.depth);
}
