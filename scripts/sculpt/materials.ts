import { clamp, lerp, rgb, smooth, type Material, type V3 } from './sdf.ts';

/**
 * The props' materials, as the official artwork treats them: clean colour areas with crisp edges,
 * no grain or strands — the light does the rest. Eyes and mouth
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

const oval = (u: number, v: number, cu: number, cv: number, ru: number, rv: number) =>
  (Math.hypot((u - cu) / ru, (v - cv) / rv) - 1) * Math.min(ru, rv);

const LINE = rgb('#2a1a2e');
const WHITE: V3 = [1, 1, 1];

/** A round, friendly eye: a tall dark oval that clears towards the bottom, with one big highlight. */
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
