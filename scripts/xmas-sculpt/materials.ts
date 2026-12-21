import { clamp, lerp, rgb, smooth, type Material, type V3 } from './sdf.ts';

/**
 * The props' materials, as the official artwork treats them: clean colour areas with crisp edges,
 * no grain or strands — fur and snow are sculpted in tufts, the light does the rest. Eyes and mouth
 * are drawn on the surface, flat, like the Pokémon's.
 */

export const put = (o: Float64Array, c: V3, t = 1) => {
  o[0] = lerp(o[0]!, c[0], t);
  o[1] = lerp(o[1]!, c[1], t);
  o[2] = lerp(o[2]!, c[2], t);
};
/** 1 inside (d < 0), 0 outside: a crisp colour edge, half a design px wide. */
export const inside = (d: number, soft = 0.25) => 1 - smooth(-soft, soft, d);

export const solid = (hex: string, extra: Partial<Material> = {}): Material => {
  const c = rgb(hex);
  return { paint: (_x, _y, _z, o) => put(o, c), ...extra };
};
export const painted = (paint: Material['paint'], extra: Partial<Material> = {}): Material => ({
  paint,
  ...extra,
});

/** Draws a flat colour: what is drawn ignores the light as much as it covers. */
export const ink = (o: Float64Array, c: V3, t: number) => {
  put(o, c, t);
  o[3] = lerp(o[3]!, 1, t);
};

export const SNOW = rgb('#e1e7f5');
export const snow = (paint?: Material['paint']): Material => ({
  paint: (x, y, z, o) => {
    put(o, SNOW);
    paint?.(x, y, z, o);
  },
  soft: 1,
  gloss: 0.05,
  sharp: 14,
});

const oval = (u: number, v: number, cu: number, cv: number, ru: number, rv: number) =>
  (Math.hypot((u - cu) / ru, (v - cv) / rv) - 1) * Math.min(ru, rv);

const LINE = rgb('#2a1a2e');
const WHITE: V3 = [1, 1, 1];

/** The snowman's eye: a tall dark oval that clears towards the bottom, with one big highlight. */
export function buttonEye(o: Float64Array, u: number, v: number, shut: boolean) {
  if (shut) {
    const d = Math.abs(v - (3.4 - 0.15 * u * u)) - 1.25 * (1 - Math.pow(Math.abs(u) / 7.4, 3));
    if (Math.abs(u) < 7.2) ink(o, LINE, inside(d));
    return;
  }
  const t = inside(oval(u, v, 0, 0, 6, 9));
  if (t <= 0) return;
  const k = 0.9 * (1 - smooth(-8.5, 0.5, v));
  const top = rgb('#1c1426');
  const low = rgb('#8f86bd');
  ink(o, [lerp(top[0], low[0], k), lerp(top[1], low[1], k), lerp(top[2], low[2], k)], t);
  ink(o, WHITE, inside(oval(u, v, -1.5, 3.9, 2.1, 3)));
}

/**
 * The reindeer's eye: white, a tall iris with a light bottom, dark lid line with a flick of lash.
 * `u` grows towards the outer corner, `v` up.
 */
export function animalEye(o: Float64Array, u: number, v: number, shut: boolean) {
  if (shut) {
    const d = Math.abs(v - (-2.6 + 0.1 * u * u)) - 1.15 * (1 - Math.pow(Math.abs(u) / 8.4, 3));
    if (Math.abs(u) < 8.2) ink(o, LINE, inside(d));
    for (const [a, b] of [
      [6.2, 1.4],
      [7.6, 3.4],
    ] as const)
      ink(o, LINE, inside(Math.hypot(u - a - 1, (v - b + 0.6) * 1.8) - 1.1));
    return;
  }
  // the lid falls a little towards the nose: gentle, but alert
  const lid = 8 - 0.09 * (u - 1) * (u - 1) + 0.16 * u;
  const shape = Math.max(oval(u, v, 0, -0.4, 7, 9), v - lid);
  // lashes and lid line first (it sits outside the white)
  const line = Math.max(oval(u, v, 0.2, 0, 8.3, 10.3), -v + lid * 0.12);
  ink(o, LINE, inside(line) * inside(-(shape - 0.1) - 0.1));
  const flick =
    Math.hypot((u - 8.6) * 0.75 - (v - 7) * 0.5, (v - 7.2) * 0.95 - (u - 8.6) * 0.35) - 1.7;
  ink(o, LINE, inside(flick));
  ink(o, LINE, inside(Math.abs(shape) - 0.42) * 0.75);
  const t = inside(shape + 0.35);
  if (t <= 0) return;
  const k = smooth(3, 8, v);
  ink(o, [1 - 0.28 * k, 1 - 0.3 * k, 1 - 0.14 * k], t); // the lid's shade on the white
  const iris = oval(u, v, -0.9, -0.5, 4.9, 7.4);
  const deep = rgb('#4b2406');
  const amber = rgb('#f0a22e');
  const w = 1 - smooth(-7, 2.5, v);
  ink(
    o,
    [lerp(deep[0], amber[0], w), lerp(deep[1], amber[1], w), lerp(deep[2], amber[2], w)],
    t * inside(iris),
  );
  ink(o, deep, t * inside(Math.abs(iris + 0.35) - 0.4));
  ink(o, LINE, t * inside(oval(u, v, -0.9, 0.3, 2.3, 4)));
  ink(o, WHITE, t * inside(oval(u, v, -2.7, 3.3, 1.75, 2.4)));
  ink(o, WHITE, t * 0.85 * inside(oval(u, v, 1.2, -4.4, 1, 1.2)));
}

/** An open smile, `u` across, `v` up from the middle of its upper edge. */
export function smile(o: Float64Array, u: number, v: number, half: number, depth: number) {
  const top = 0.02 * u * u * (9 / half);
  const q = clamp(1 - (u / half) * (u / half));
  const bottom = top - depth * Math.pow(q, 0.62);
  const d = Math.max(v - top, bottom - v, Math.abs(u) - half);
  ink(o, LINE, inside(d - 0.75));
  const t = inside(d);
  if (t <= 0) return;
  ink(o, rgb('#8c2b3f'), t);
  ink(o, rgb('#f2808c'), t * inside(oval(u, v, 0.6, -depth, half * 0.62, depth * 0.5)));
}
/** A thin drawn line along a curve v = f(u), tapering at both ends. */
export function stroke(
  o: Float64Array,
  u: number,
  v: number,
  f: (u: number) => number,
  half: number,
  width: number,
) {
  if (Math.abs(u) >= half) return;
  ink(o, LINE, inside(Math.abs(v - f(u)) - width * (1 - Math.pow(Math.abs(u) / half, 4))));
}
