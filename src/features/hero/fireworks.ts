/**
 * The New Year's fireworks (2026-12-30): pure model, no DOM. `components/hero/fireworksCanvas.ts`
 * draws it, on the stage's sky (party.ts) and on the card (NewYearCard.tsx).
 *
 * A shell climbs from the city to its point, bursts and dies; where each spark is depends only on the
 * shell's age (a closed formula for speed, drag and gravity), so any moment can be drawn: the page
 * draws them frozen in bloom with reduced motion. Four blooms: `peony` (a sphere), `ring` (a tilted hoop
 * round a small heart), `star` (five points) and `willow` (golden, slow, weeping).
 *
 * No strobing: a burst brightens the sky softly and only around itself (WCAG 2.3.1).
 * Units: design px of the 1440 × 900 stage frame, y down, seconds.
 */
export type Bloom = 'peony' | 'ring' | 'star' | 'willow';

export interface Spark {
  /** Direction and speed as they leave the centre. */
  dx: number;
  dy: number;
  life: number;
  /** In the shell's second colour. */
  second: boolean;
  /** Flickers before it dies. */
  flicker: number;
}
export interface Shell {
  /** Where it bursts and where it leaves from. */
  x: number;
  y: number;
  x0: number;
  y0: number;
  /** Seconds it climbs. */
  rise: number;
  /** Seconds since it left. */
  age: number;
  bloom: Bloom;
  /** Radius when open. */
  size: number;
  colors: readonly [string, string];
  sparks: Spark[];
}

export const GOLD = '#ffd457';
/** Main and second colour of a shell: the teams' purple and orange, gold, and party colours. */
export const PALETTES: readonly (readonly [string, string])[] = [
  ['#c9a4ff', '#fff3d6'],
  ['#ffab4a', '#fff3d6'],
  [GOLD, '#ffffff'],
  ['#ff8fc0', GOLD],
  ['#86e2ff', '#ffffff'],
  ['#ffab4a', '#c9a4ff'],
  ['#a8f0a4', GOLD],
];

const DRAG: Record<Bloom, number> = { peony: 2.6, ring: 2.8, star: 3, willow: 1.7 };
const FALL: Record<Bloom, number> = { peony: 58, ring: 44, star: 36, willow: 96 };
const LIFE: Record<Bloom, number> = { peony: 1.65, ring: 1.6, star: 1.7, willow: 2.7 };
/** How far back in time a spark's tail reaches (seconds). */
export const TAIL: Record<Bloom, number> = { peony: 0.17, ring: 0.13, star: 0.13, willow: 0.42 };

export interface ShellSpec {
  x: number;
  y: number;
  /** Where it leaves from (the city, below its point, by default). */
  from?: { x: number; y: number };
  rise?: number;
  bloom?: Bloom;
  size?: number;
  colors?: readonly [string, string];
  /** Share of the sparks (small machines draw fewer). */
  density?: number;
}

export function makeShell(spec: ShellSpec, rnd: () => number): Shell {
  const bloom =
    spec.bloom ?? (['peony', 'peony', 'ring', 'willow', 'star'] as const)[Math.floor(rnd() * 5)]!;
  const size = spec.size ?? 124 + rnd() * 70;
  const density = spec.density ?? 1;
  const drag = DRAG[bloom];
  // the speed that carries a spark `size` away before the air stops it
  const speed = size * drag;
  const sparks: Spark[] = [];
  const add = (dx: number, dy: number, second: boolean, life = 1) =>
    sparks.push({
      dx: dx * speed,
      dy: dy * speed,
      life: LIFE[bloom] * life * (0.82 + rnd() * 0.3),
      second,
      flicker: rnd(),
    });
  const n = (count: number) => Math.max(8, Math.round(count * density));
  if (bloom === 'peony' || bloom === 'willow') {
    // a sphere seen from afar: directions spread evenly over it
    const count = n(bloom === 'peony' ? 92 : 60);
    for (let i = 0; i < count; i++) {
      const z = 1 - (2 * (i + 0.5)) / count;
      const r = Math.sqrt(1 - z * z);
      const a = i * 2.399963 + rnd() * 0.25;
      const k = 0.94 + rnd() * 0.1;
      add(Math.cos(a) * r * k, Math.sin(a) * r * k, false);
    }
    if (bloom === 'peony')
      for (let i = 0; i < n(30); i++) {
        const a = rnd() * Math.PI * 2;
        const k = 0.42 * Math.sqrt(rnd());
        add(Math.cos(a) * k, Math.sin(a) * k, true, 0.8);
      }
  } else if (bloom === 'ring') {
    const tilt = (rnd() - 0.5) * 1.2;
    const flat = 0.34 + rnd() * 0.3;
    const count = n(54);
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const [u, v] = [Math.cos(a), Math.sin(a) * flat];
      add(u * Math.cos(tilt) - v * Math.sin(tilt), u * Math.sin(tilt) + v * Math.cos(tilt), false);
    }
    for (let i = 0; i < n(36); i++) {
      const a = i * 2.399963;
      const k = 0.46 * Math.sqrt((i + 0.5) / n(36));
      add(Math.cos(a) * k, Math.sin(a) * k, true, 0.85);
    }
  } else {
    const count = n(60);
    const turn = (rnd() - 0.5) * 0.4;
    for (let i = 0; i < count; i++) {
      // along the outline of a five-pointed star
      const q = (i / count) * 10;
      const k = Math.floor(q);
      const f = q - k;
      const at = (j: number): [number, number] => {
        const a = (j / 10) * Math.PI * 2 - Math.PI / 2 + turn;
        const r = j % 2 ? 0.46 : 1;
        return [Math.cos(a) * r, Math.sin(a) * r];
      };
      const [a, b] = [at(k), at(k + 1)];
      add(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, false);
    }
    for (let i = 0; i < n(10); i++) {
      const a = (i / 10) * Math.PI * 2;
      add(Math.cos(a) * 0.2, Math.sin(a) * 0.2, true, 0.8);
    }
  }
  return {
    x: spec.x,
    y: spec.y,
    x0: spec.from?.x ?? spec.x + (rnd() - 0.5) * 120,
    y0: spec.from?.y ?? 660,
    rise: spec.rise ?? 0.85 + rnd() * 0.3,
    age: 0,
    bloom,
    size,
    colors:
      spec.colors ??
      (bloom === 'willow' ? [GOLD, '#fff3d6'] : PALETTES[Math.floor(rnd() * PALETTES.length)]!),
    sparks,
  };
}

/** Where a shell is while it climbs: fast at first, almost still when it bursts. `k`: 0–1. */
export function climb(s: Shell, k: number): { x: number; y: number } {
  const e = 1 - (1 - k) ** 2;
  return { x: s.x0 + (s.x - s.x0) * k, y: s.y0 + (s.y - s.y0) * e };
}

/** A spark's place relative to the burst, `t` seconds after it. */
export function sparkAt(bloom: Bloom, p: Spark, t: number): { x: number; y: number } {
  const k = DRAG[bloom];
  const gone = (1 - Math.exp(-k * t)) / k;
  return { x: p.dx * gone, y: p.dy * gone + FALL[bloom] * (t - gone) };
}

/** How bright its sparks are `t` seconds after the burst: they fade over the last half. */
export function brightness(life: number, t: number): number {
  if (t < 0 || t >= life) return 0;
  const k = t / life;
  return k < 0.45 ? 1 : 1 - ((k - 0.45) / 0.55) ** 1.4;
}
/** The soft light a burst throws on the sky round it, 0–1. */
export function glow(s: Shell): number {
  const t = s.age - s.rise;
  if (t < 0) return 0;
  return Math.min(1, t / 0.12) * Math.exp(-t / 0.55);
}
export const lifeOf = (s: Shell) => s.rise + LIFE[s.bloom] * 1.12;
export const isOver = (s: Shell) => s.age >= lifeOf(s);

/** Somewhere in the open sky for the next shell, away from the last one (`narrow`: phones). */
export function skySpot(
  rnd: () => number,
  narrow: boolean,
  last?: number,
): { x: number; y: number } {
  const [a, b] = narrow ? [450, 990] : [70, 1370];
  let x = a + rnd() * (b - a);
  if (last !== undefined && Math.abs(x - last) < (b - a) * 0.22)
    x = a + ((x - a + (b - a) * 0.42) % (b - a));
  return { x, y: (narrow ? 60 : 130) + rnd() * 200 };
}
