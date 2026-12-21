/**
 * A tiny sculpting kit for the Christmas props (scripts/build-xmas-props.ts): shapes are signed
 * distance functions that melt into each other (smooth unions) while their colours keep a crisp
 * border, as in the official artwork. Pure TypeScript, no GPU; `render.ts` traces them.
 *
 * Units are the stage's design px (1440 × 900 frame) at prop scale 1; x right, y up, z towards the
 * visitor, origin at the prop's foot.
 */

export type V3 = readonly [number, number, number];
export type Dist = (x: number, y: number, z: number) => number;

/**
 * What a surface is made of. `paint` writes its linear RGB colour into `out`, and may raise `out[3]`
 * (flatness) where it draws something the light should not touch.
 */
export interface Material {
  paint(x: number, y: number, z: number, out: Float64Array): void;
  /** Light scattering inside: keeps the shade bright (snow 1). */
  soft?: number;
  gloss?: number;
  /** Gloss sharpness (Blinn exponent). */
  sharp?: number;
  /** How much of the rim light it takes (1 by default). */
  rim?: number;
  /** 1: keeps its painted colour whatever the light (eyes). */
  flat?: number;
}

/** A rigid move: rotate about `pivot` (rotation matrix rows), then shift. */
export interface Bone {
  m: readonly number[];
  pivot: V3;
  shift: V3;
}
export interface Prim {
  f: Dist;
  mat: Material;
  /** How far it melts into what came before it in its group. */
  k: number;
  bone?: Bone;
  /** Carve instead of add. */
  cut?: boolean;
}
export interface Group {
  tag: string;
  /** Bounding sphere (after the bones). */
  c: V3;
  r: number;
  prims: Prim[];
}

// ── maths
export const rgb = (hex: string): V3 => {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => {
    const c = v / 255;
    return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return [f((n >> 16) & 255), f((n >> 8) & 255), f(n & 255)];
};
export const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};
export const rotation = (rx: number, ry: number, rz: number): number[] => {
  const [cx, sx, cy, sy, cz, sz] = [
    Math.cos(rx),
    Math.sin(rx),
    Math.cos(ry),
    Math.sin(ry),
    Math.cos(rz),
    Math.sin(rz),
  ];
  // R = Ry · Rx · Rz
  return [
    cy * cz + sy * sx * sz,
    -cy * sz + sy * sx * cz,
    sy * cx,
    cx * sz,
    cx * cz,
    -sx,
    -sy * cz + cy * sx * sz,
    sy * sz + cy * sx * cz,
    cy * cx,
  ];
};
export const bone = (
  pivot: V3,
  rx: number,
  ry: number,
  rz: number,
  shift: V3 = [0, 0, 0],
): Bone => ({
  m: rotation(rx, ry, rz),
  pivot,
  shift,
});
/** Where a point of the rest pose goes. */
export const move = (b: Bone, p: V3): V3 => {
  const [x, y, z] = [p[0] - b.pivot[0], p[1] - b.pivot[1], p[2] - b.pivot[2]];
  const m = b.m;
  return [
    m[0]! * x + m[1]! * y + m[2]! * z + b.pivot[0] + b.shift[0],
    m[3]! * x + m[4]! * y + m[5]! * z + b.pivot[1] + b.shift[1],
    m[6]! * x + m[7]! * y + m[8]! * z + b.pivot[2] + b.shift[2],
  ];
};
/** `a` then `b`. */
export const chain = (a: Bone, b: Bone): Bone => {
  const o = move(b, move(a, [0, 0, 0]));
  const ex = move(b, move(a, [1, 0, 0]));
  const ey = move(b, move(a, [0, 1, 0]));
  const ez = move(b, move(a, [0, 0, 1]));
  return {
    m: [
      ex[0] - o[0],
      ey[0] - o[0],
      ez[0] - o[0],
      ex[1] - o[1],
      ey[1] - o[1],
      ez[1] - o[1],
      ex[2] - o[2],
      ey[2] - o[2],
      ez[2] - o[2],
    ],
    pivot: [0, 0, 0],
    shift: o,
  };
};

// ── shapes
export const ball =
  (c: V3, r: number): Dist =>
  (x, y, z) => {
    const a = x - c[0];
    const b = y - c[1];
    const d = z - c[2];
    return Math.sqrt(a * a + b * b + d * d) - r;
  };
export const egg =
  (c: V3, r: V3): Dist =>
  (x, y, z) => {
    const a = (x - c[0]) / r[0];
    const b = (y - c[1]) / r[1];
    const d = (z - c[2]) / r[2];
    const k0 = Math.sqrt(a * a + b * b + d * d);
    if (k0 < 1e-4) return -Math.min(r[0], r[1], r[2]);
    const a2 = a / r[0];
    const b2 = b / r[1];
    const d2 = d / r[2];
    return (k0 * (k0 - 1)) / Math.sqrt(a2 * a2 + b2 * b2 + d2 * d2);
  };
/** A shape in its own turned space around `c`. */
export const turned = (c: V3, r: V3, f: Dist): Dist => {
  const m = rotation(r[0], r[1], r[2]);
  return (x, y, z) => {
    const a = x - c[0];
    const b = y - c[1];
    const d = z - c[2];
    return f(
      m[0]! * a + m[3]! * b + m[6]! * d,
      m[1]! * a + m[4]! * b + m[7]! * d,
      m[2]! * a + m[5]! * b + m[8]! * d,
    );
  };
};
/** Tapering limb from a (radius ra) to b (radius rb). */
export const limb = (a: V3, b: V3, ra: number, rb: number): Dist => {
  const bx = b[0] - a[0];
  const by = b[1] - a[1];
  const bz = b[2] - a[2];
  const inv = 1 / (bx * bx + by * by + bz * bz);
  return (x, y, z) => {
    const px = x - a[0];
    const py = y - a[1];
    const pz = z - a[2];
    const h = clamp((px * bx + py * by + pz * bz) * inv);
    const dx = px - bx * h;
    const dy = py - by * h;
    const dz = pz - bz * h;
    return Math.sqrt(dx * dx + dy * dy + dz * dz) - (ra + (rb - ra) * h);
  };
};
/** Catmull-Rom through the points: `n` samples per stretch. */
export const curve = (pts: readonly V3[], n = 5): V3[] => {
  const out: V3[] = [];
  const at = (i: number) => pts[Math.max(0, Math.min(pts.length - 1, i))]!;
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const f = (k: 0 | 1 | 2) =>
        0.5 *
        (2 * p1[k] +
          (p2[k] - p0[k]) * t +
          (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t * t +
          (3 * p1[k] - p0[k] - 3 * p2[k] + p3[k]) * t * t * t);
      out.push([f(0), f(1), f(2)]);
    }
  }
  out.push(pts[pts.length - 1]!);
  return out;
};
/**
 * Skips a many-pieced shape while the point is far: its bounding sphere is close enough an answer
 * (beyond every blend radius in use).
 */
const far = (pts: readonly V3[], reach: number, f: Dist): Dist => {
  const c = [0, 1, 2].map((k) => {
    const v = pts.map((p) => p[k]!);
    return (Math.min(...v) + Math.max(...v)) / 2;
  }) as [number, number, number];
  const r = Math.max(...pts.map((p) => Math.hypot(p[0] - c[0], p[1] - c[1], p[2] - c[2]))) + reach;
  return (x, y, z) => {
    const a = x - c[0];
    const b = y - c[1];
    const d = z - c[2];
    const lb = Math.sqrt(a * a + b * b + d * d) - r;
    return lb > 30 ? lb : f(x, y, z);
  };
};
/**
 * The closest point of a smooth curve: found among `n` samples per stretch, then refined on the curve
 * itself, so a tube around it has no facets. Returns [distance², parameter 0–1, tangent].
 */
const nearest = (pts: readonly V3[], n: number) => {
  const last = pts.length - 1;
  const at = (i: number) => pts[Math.max(0, Math.min(last, i))]!;
  const coef = Array.from({ length: last }, (_, i) => {
    const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
    return [0, 1, 2].flatMap((k) => [
      p1[k]!,
      0.5 * (p2[k]! - p0[k]!),
      0.5 * (2 * p0[k]! - 5 * p1[k]! + 4 * p2[k]! - p3[k]!),
      0.5 * (3 * p1[k]! - p0[k]! - 3 * p2[k]! + p3[k]!),
    ]);
  });
  const samples = curve(pts, n);
  const out = { d2: 0, t: 0, cx: 0, cy: 0, cz: 0, tx: 0, ty: 0, tz: 0 };
  return (x: number, y: number, z: number) => {
    let best = Infinity;
    let u = 0;
    for (let i = 0; i < samples.length; i++) {
      const s = samples[i]!;
      const d = (x - s[0]) ** 2 + (y - s[1]) ** 2 + (z - s[2]) ** 2;
      if (d < best) {
        best = d;
        u = i / n;
      }
    }
    for (let it = 0; it < 4; it++) {
      const i = Math.min(last - 1, Math.floor(u));
      const f = u - i;
      const c = coef[i]!;
      const px = c[0]! + f * (c[1]! + f * (c[2]! + f * c[3]!)) - x;
      const py = c[4]! + f * (c[5]! + f * (c[6]! + f * c[7]!)) - y;
      const pz = c[8]! + f * (c[9]! + f * (c[10]! + f * c[11]!)) - z;
      const vx = c[1]! + f * (2 * c[2]! + f * 3 * c[3]!);
      const vy = c[5]! + f * (2 * c[6]! + f * 3 * c[7]!);
      const vz = c[9]! + f * (2 * c[10]! + f * 3 * c[11]!);
      const ax = 2 * c[2]! + 6 * f * c[3]!;
      const ay = 2 * c[6]! + 6 * f * c[7]!;
      const az = 2 * c[10]! + 6 * f * c[11]!;
      const vv = vx * vx + vy * vy + vz * vz;
      const g = px * vx + py * vy + pz * vz;
      if (it === 3) {
        const l = Math.sqrt(vv);
        out.d2 = px * px + py * py + pz * pz;
        out.t = u / last;
        out.cx = px + x;
        out.cy = py + y;
        out.cz = pz + z;
        out.tx = vx / l;
        out.ty = vy / l;
        out.tz = vz / l;
        return out;
      }
      const h = vv + px * ax + py * ay + pz * az;
      u = clamp(u - g / Math.max(h, vv * 0.35), 0, last);
    }
    return out;
  };
};
/** A bent tube along a curve; `radius(t)` from one end (0) to the other (1). */
export const tube = (pts: readonly V3[], radius: (t: number) => number, n = 5): Dist => {
  const near = nearest(pts, n);
  return far(curve(pts, n), Math.max(radius(0), radius(0.5), radius(1)), (x, y, z) => {
    const q = near(x, y, z);
    return Math.sqrt(q.d2) - radius(q.t);
  });
};
/** A tuft: a curved tip that tapers to a point (fur, snow swept by the wind). */
export const tuft = (pts: readonly V3[], r: number, n = 5): Dist =>
  tube(pts, (t) => r * Math.pow(1 - t, 0.75) + 0.25, n);
/** A flat band along a curve: half width along `side`, half thickness across it, rounded by r. */
export const band = (
  pts: readonly V3[],
  side: V3,
  half: (t: number) => number,
  thick: number,
  r: number,
  n = 5,
): Dist => {
  const near = nearest(pts, n);
  return far(curve(pts, n), Math.max(half(0), half(1)) + thick, (x, y, z) => {
    const q = near(x, y, z);
    const px = x - q.cx;
    const py = y - q.cy;
    const pz = z - q.cz;
    const l = px * q.tx + py * q.ty + pz * q.tz; // beyond an end
    const a = px * side[0] + py * side[1] + pz * side[2];
    const nx = px - l * q.tx - a * side[0];
    const ny = py - l * q.ty - a * side[1];
    const nz = pz - l * q.tz - a * side[2];
    const u = Math.abs(a) - half(q.t) + r;
    const v = Math.hypot(nx, ny, nz) - thick + r;
    const ou = Math.max(u, 0);
    const ov = Math.max(v, 0);
    return Math.sqrt(ou * ou + ov * ov + l * l) + Math.min(Math.max(u, v), 0) - r;
  });
};
/** A ring around the y axis at height y with an oval section. */
export const ring =
  (c: V3, R: number, w: number, h: number): Dist =>
  (x, y, z) => {
    const q = Math.hypot(x - c[0], z - c[2]) - R;
    const a = q / w;
    const b = (y - c[1]) / h;
    const k0 = Math.sqrt(a * a + b * b);
    if (k0 < 1e-4) return -Math.min(w, h);
    return (k0 * (k0 - 1)) / Math.hypot(a / w, b / h);
  };

// ── evaluating a sculpture
export interface Sculpture {
  groups: Group[];
}

/**
 * Distance to a group; with `mix`, also the surface there: colour and properties blended like the
 * shapes are.
 */
export interface Surface {
  color: Float64Array;
  soft: number;
  gloss: number;
  sharp: number;
  rim: number;
  flat: number;
}
export const surface = (): Surface => ({
  color: new Float64Array(3),
  soft: 0,
  gloss: 0,
  sharp: 20,
  rim: 1,
  flat: 0,
});
/** Colour, then how flat it is drawn (Material.flat unless the paint says otherwise). */
const paint = new Float64Array(4);

export function groupDist(g: Group, x: number, y: number, z: number, mix?: Surface): number {
  let d = Infinity;
  let last: Bone | undefined;
  let lx = x;
  let ly = y;
  let lz = z;
  for (const p of g.prims) {
    if (p.bone !== last) {
      last = p.bone;
      if (last) {
        const m = last.m;
        const a = x - last.pivot[0] - last.shift[0];
        const b = y - last.pivot[1] - last.shift[1];
        const c = z - last.pivot[2] - last.shift[2];
        lx = m[0]! * a + m[3]! * b + m[6]! * c + last.pivot[0];
        ly = m[1]! * a + m[4]! * b + m[7]! * c + last.pivot[1];
        lz = m[2]! * a + m[5]! * b + m[8]! * c + last.pivot[2];
      } else {
        lx = x;
        ly = y;
        lz = z;
      }
    }
    const v = p.f(lx, ly, lz);
    if (p.cut) {
      // smooth subtraction
      const h = p.k > 0 ? clamp(0.5 - (0.5 * (d + v)) / p.k) : d > -v ? 0 : 1;
      if (mix && h > 0.002) blend(mix, p.mat, h, lx, ly, lz);
      d = d + (-v - d) * h + p.k * h * (1 - h);
      continue;
    }
    if (d === Infinity) {
      d = v;
      if (mix) blend(mix, p.mat, 1, lx, ly, lz);
      continue;
    }
    const h = p.k > 0 ? clamp(0.5 + (0.5 * (d - v)) / p.k) : v < d ? 1 : 0;
    if (h <= 0) continue;
    if (mix && h > 0.002) blend(mix, p.mat, h, lx, ly, lz);
    d = d + (v - d) * h - p.k * h * (1 - h);
  }
  return d;
}

function blend(s: Surface, m: Material, melt: number, x: number, y: number, z: number) {
  // shapes melt into each other, colours do not: their border stays crisp
  const h = smooth(0.42, 0.58, melt);
  if (h <= 0) return;
  paint[3] = m.flat ?? 0;
  m.paint(x, y, z, paint);
  const c = s.color;
  c[0] = c[0]! + (paint[0]! - c[0]!) * h;
  c[1] = c[1]! + (paint[1]! - c[1]!) * h;
  c[2] = c[2]! + (paint[2]! - c[2]!) * h;
  s.soft += ((m.soft ?? 0) - s.soft) * h;
  s.gloss += ((m.gloss ?? 0) - s.gloss) * h;
  s.sharp += ((m.sharp ?? 20) - s.sharp) * h;
  s.rim += ((m.rim ?? 1) - s.rim) * h;
  s.flat += (paint[3]! - s.flat) * h;
}
