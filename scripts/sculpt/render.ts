import { groupDist, surface, type Group } from './sdf.ts';

/**
 * Traces a sculpture (sdf.ts) as the stage sees it, from slightly above, with the finish of the
 * official Pokémon UNITE artwork the page shows next to it (studied side by side, 2026-12-19): clean
 * smooth surfaces, broad soft gradients from a key light at the upper left into cool, coloured
 * shade, soft contact shadows, crisp colour areas and a wide cream rim light inside the silhouette.
 * The thin coloured outline around the whole figure is drawn by the page (propsCanvas.ts), so it
 * stays even when parts move.
 */
export interface Shot {
  /** Screen box in design px: x right, y up from the prop's foot. */
  x: number;
  y: number;
  w: number;
  h: number;
  scale: number;
  /** Samples per pixel side. */
  aa: number;
  /** Drawn parts, and the parts that also cast shadow and occlusion on them. */
  show: string[];
  cast?: string[];
  /** Only the shadow on the floor (alpha). */
  floor?: boolean;
  /** In the air: nothing under it stops the light. */
  adrift?: boolean;
}

export const PITCH = (11 * Math.PI) / 180;
const CP = Math.cos(PITCH);
const SP = Math.sin(PITCH);
const norm = (v: number[]) => {
  const l = Math.hypot(...v);
  return v.map((a) => a / l) as [number, number, number];
};
const SUN = norm([-0.6, 0.95, 0.85]);
/** Where the rim light comes from: high, behind, to the right. */
const BACK = norm([0.62, 0.66, -0.3]);

const SHADE = [0.36, 0.36, 0.56];
const LIGHT = [0.98, 0.94, 0.9];
const BOUNCE = [0.16, 0.14, 0.22];
const RIM_PALE = [1, 0.94, 0.82];
const RIM_DEEP = [0.98, 0.66, 0.36];
const step = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Where a point of the sculpture lands on screen (design px from the foot, y up). */
export const onScreen = (p: readonly [number, number, number]) => ({
  x: p[0],
  y: p[1] * CP - p[2] * SP,
});

export function renderRows(groups: Group[], shot: Shot, from: number, to: number): Float32Array {
  const show = groups.filter((g) => shot.show.includes(g.tag));
  const cast = groups.filter((g) => (shot.cast ?? shot.show).includes(g.tag));
  const W = Math.round(shot.w * shot.scale);
  const out = new Float32Array(W * (to - from) * 4);

  const map = (list: Group[], x: number, y: number, z: number, exact: boolean) => {
    let d = 1e9;
    for (const g of list) {
      const a = x - g.c[0];
      const b = y - g.c[1];
      const c = z - g.c[2];
      const lb = Math.sqrt(a * a + b * b + c * c) - g.r;
      if (lb >= d) continue;
      if (!exact && lb > 6) {
        d = lb;
        continue;
      }
      const v = groupDist(g, x, y, z);
      if (v < d) d = v;
    }
    return d;
  };
  const shadow = (x: number, y: number, z: number) => {
    let res = 1;
    let t = 0.8;
    for (let i = 0; i < 64 && t < 190; i++) {
      const h = map(cast, x + SUN[0] * t, y + SUN[1] * t, z + SUN[2] * t, true);
      const k = (4 * h) / t;
      if (k < res) res = k;
      if (res < 0.01) return 0;
      t += h < 1 ? 0.7 : h > 12 ? 8 : h * 0.7;
    }
    return res * res * (3 - 2 * res);
  };
  const occlusion = (x: number, y: number, z: number, n: number[]) => {
    let o = 0;
    let w = 0.5;
    for (const h of [2, 5.5, 12, 22]) {
      const q = map(cast, x + n[0]! * h, y + n[1]! * h, z + n[2]! * h, true);
      const f = shot.adrift ? 1e9 : y + n[1]! * h; // the floor occludes too
      o += (w * Math.max(0, h - Math.min(q, f + 2))) / h;
      w *= 0.62;
    }
    return Math.max(0, 1 - o * 0.95);
  };

  const s = surface();
  const n = [0, 0, 0];
  const E = 0.16;
  const trace = (px: number, py: number): [number, number, number, number] | null => {
    // a ray from far away towards the scene, looking down by PITCH
    const x = px;
    let y = py * CP + 260 * SP;
    let z = -py * SP + 260 * CP;
    const dy = -SP;
    const dz = -CP;
    let t = 0;
    let hit: Group | null = null;
    for (let i = 0; i < 150 && t < 560; i++) {
      const d = map(show, x, y, z, false);
      if (d < 0.035) {
        hit = show[0]!;
        break;
      }
      const st = d * 0.8;
      t += st;
      y += dy * st;
      z += dz * st;
    }
    if (!hit) return null;
    // which group, its normal and its surface
    let best = 1e9;
    for (const g of show) {
      const v = groupDist(g, x, y, z);
      if (v < best) {
        best = v;
        hit = g;
      }
    }
    if (!shot.adrift && y < -0.5) return null;
    const g = hit;
    const a = groupDist(g, x + E, y - E, z - E);
    const b = groupDist(g, x - E, y - E, z + E);
    const c = groupDist(g, x - E, y + E, z - E);
    const e = groupDist(g, x + E, y + E, z + E);
    n[0] = a - b - c + e;
    n[1] = -a - b + c + e;
    n[2] = -a + b - c + e;
    const l = Math.hypot(n[0]!, n[1]!, n[2]!) || 1;
    n[0]! /= l;
    n[1]! /= l;
    n[2]! /= l;
    s.color.fill(0);
    s.soft = s.gloss = s.flat = 0;
    s.rim = 1;
    s.sharp = 20;
    groupDist(g, x, y, z, s);

    const ndl = n[0]! * SUN[0] + n[1]! * SUN[1] + n[2]! * SUN[2];
    const ao = occlusion(x, y, z, n);
    const wrapped = Math.max(0, (ndl + 0.38) / 1.38);
    const sh = wrapped > 0.002 ? shadow(x + n[0]! * 1.2, y + n[1]! * 1.2, z + n[2]! * 1.2) : 0;
    const ndv = Math.max(0, n[1]! * SP + n[2]! * CP);
    const up = 0.5 + 0.5 * n[1]!;
    // how lit this point is, 0…1: one broad gradient, a touch of contrast at its middle
    const lit = step(0.06, 0.86, wrapped * (0.3 + 0.7 * sh) * (0.4 + 0.6 * ao));
    const col = s.color;
    const lum = 0.3 * col[0]! + 0.59 * col[1]! + 0.11 * col[2]!;
    const out3: [number, number, number, number] = [0, 0, 0, 1];
    // the rim: a band inside the silhouette, strongest up and to the right
    const side = n[0]! * BACK[0] + n[1]! * BACK[1] + n[2]! * BACK[2];
    const rim =
      step(0.42, 0.9, 1 - ndv) *
      (0.2 + 0.8 * step(-0.1, 0.62, side)) *
      (0.15 + 0.85 * ao * ao) *
      (0.25 + 0.75 * step(0.1, 0.5, up)) *
      s.rim;
    const hx = SUN[0];
    const hy = SUN[1] + SP;
    const hz = SUN[2] + CP;
    const ndh = Math.max(0, n[0]! * hx + n[1]! * hy + n[2]! * hz) / Math.hypot(hx, hy, hz);
    const spec = s.gloss * step(0, 1, Math.pow(ndh, s.sharp)) * (0.3 + 0.7 * sh);
    for (let i = 0; i < 3; i++) {
      const base = col[i]!;
      // shade: deeper and richer in its own hue, cooled; pale things go to a soft periwinkle
      const dark = Math.pow(base, 1.22) * SHADE[i]! * (1 + 0.28 * s.soft);
      const light = base * LIGHT[i]!;
      let v = dark + (light - dark) * lit;
      v *= 0.72 + 0.28 * ao;
      v += base * (1 - up) * BOUNCE[i]! * ao; // the floor lights it from below
      const glow = RIM_DEEP[i]! + (RIM_PALE[i]! - RIM_DEEP[i]!) * Math.min(1, lum * 1.5);
      v += (glow - v) * Math.min(0.95, rim);
      out3[i] = v + spec;
    }
    if (s.flat > 0)
      // painted things (eyes, mouth) keep their own colour
      for (let i = 0; i < 3; i++) out3[i] = out3[i]! + (col[i]! - out3[i]!) * s.flat;
    return out3;
  };
  const floorAt = (px: number, py: number) => {
    const z = -py / SP; // y = 0 plane
    const sh = shadow(px, 0.3, z);
    let o = 0;
    let w = 0.6;
    for (const h of [3, 9, 20]) {
      o += (w * Math.max(0, h - map(cast, px, h, z, true))) / h;
      w *= 0.6;
    }
    return Math.min(1, (1 - sh) * 0.5 + o * 0.62);
  };

  for (let j = from; j < to; j++)
    for (let i = 0; i < W; i++) {
      let r = 0;
      let gg = 0;
      let b = 0;
      let al = 0;
      for (let v = 0; v < shot.aa; v++)
        for (let u = 0; u < shot.aa; u++) {
          const px = shot.x + (i + (u + 0.5) / shot.aa) / shot.scale;
          const py = shot.y + shot.h - (j + (v + 0.5) / shot.aa) / shot.scale;
          if (shot.floor) {
            al += floorAt(px, py);
            continue;
          }
          const c = trace(px, py);
          if (!c) continue;
          r += Math.min(1, c[0]);
          gg += Math.min(1, c[1]);
          b += Math.min(1, c[2]);
          al++;
        }
      const k = (j - from) * W * 4 + i * 4;
      const t = shot.aa * shot.aa;
      if (al > 0 && !shot.floor) {
        out[k] = r / al;
        out[k + 1] = gg / al;
        out[k + 2] = b / al;
      }
      out[k + 3] = al / t;
    }
  return out;
}
