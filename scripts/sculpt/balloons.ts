import { limb, rgb, smooth, type Dist, type Group, type Prim, type V3 } from './sdf.ts';
import { painted, put } from './materials.ts';

/**
 * Golden foil balloons in the shape of digits (New Year, 2026-12-30): the 2, 0, 2 and 7 that lift the
 * Pokémon of the arch, and the 3, 2, 1 of the countdown. Original designs. A digit is a fat tube along
 * its strokes with the flat seam real foil balloons have round them and the puckers at their bends.
 * Centred on (0, 0), about 108 tall; the string hangs from the valve at the bottom (`VALVES`).
 */
type P = readonly [number, number];
const R = 14.5;

/** How far a point is from a smooth line through `pts` (closed or not) and where along it (0–1). */
function trail(pts: readonly P[], closed: boolean) {
  const n = pts.length;
  const at = (i: number) =>
    closed ? pts[((i % n) + n) % n]! : pts[Math.max(0, Math.min(n - 1, i))]!;
  const line: P[] = [];
  const spans = closed ? n : n - 1;
  for (let i = 0; i < spans; i++)
    for (let j = 0; j < 18; j++) {
      const t = j / 18;
      const [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      const f = (k: 0 | 1) =>
        0.5 *
        (2 * b[k] +
          (c[k] - a[k]) * t +
          (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t +
          (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
      line.push([f(0), f(1)]);
    }
  line.push(closed ? line[0]! : pts[n - 1]!);
  const run = [0];
  for (let i = 1; i < line.length; i++)
    run.push(
      run[i - 1]! + Math.hypot(line[i]![0] - line[i - 1]![0], line[i]![1] - line[i - 1]![1]),
    );
  const long = run[run.length - 1]!;
  const out = { d: 0, s: 0 };
  return {
    long,
    at: (x: number, y: number) => {
      let best = Infinity;
      for (let i = 1; i < line.length; i++) {
        const a = line[i - 1]!;
        const b = line[i]!;
        const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
        const h = Math.min(
          1,
          Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy)),
        );
        const d = (x - a[0] - dx * h) ** 2 + (y - a[1] - dy * h) ** 2;
        if (d < best) {
          best = d;
          out.s = run[i - 1]! + h * (run[i]! - run[i - 1]!);
        }
      }
      out.d = Math.sqrt(best);
      return out;
    },
  };
}
const STROKES: Record<number, P[][]> = {
  0: [
    [
      [0, 38],
      [-17, 31],
      [-23, 10],
      [-23, -10],
      [-17, -31],
      [0, -38],
      [17, -31],
      [23, -10],
      [23, 10],
      [17, 31],
    ],
  ],
  1: [
    [
      [-15, 22],
      [-4, 31],
      [6, 39],
    ],
    [
      [6, 39],
      [6, 12],
      [6, -12],
      [6, -39],
    ],
  ],
  2: [
    [
      [-21, 20],
      [-16, 33],
      [0, 39],
      [17, 32],
      [19, 15],
      [7, -5],
      [-9, -21],
      [-21, -37],
    ],
    [
      [-21, -37],
      [0, -38],
      [23, -38],
    ],
  ],
  3: [
    [
      [-20, 26],
      [-9, 38],
      [9, 38],
      [19, 26],
      [14, 9],
      [-3, 3],
    ],
    [
      [-3, 3],
      [15, -2],
      [22, -19],
      [13, -36],
      [-7, -39],
      [-21, -27],
    ],
  ],
  7: [
    [
      [-22, 38],
      [0, 38],
      [22, 38],
    ],
    [
      [22, 38],
      [11, 14],
      [1, -10],
      [-7, -39],
    ],
  ],
};
/** Where the string is tied (design px of the sculpture, y up). */
export const VALVES: Record<number, P> = {
  0: [0, -54],
  1: [6, -55],
  2: [0, -54],
  3: [-1, -55],
  7: [-8, -55],
};

const GOLD = rgb('#ffbf1f');
const LIGHT = rgb('#ffe27a');
const DEEP = rgb('#e88a0c');

export function digit(n: number): Group[] {
  const strokes = STROKES[n]!;
  const foil = painted(
    (x, y, z, o) => {
      put(o, GOLD);
      put(o, LIGHT, 0.85 * smooth(-4, 44, y));
      put(o, DEEP, 0.75 * smooth(-6, -48, y) + 0.35 * smooth(6, -10, z));
      void x;
    },
    { gloss: 0.9, sharp: 20 },
  );
  const seam = painted((_x, y, _z, o) => {
    put(o, rgb('#f7a91a'));
    put(o, DEEP, 0.5 * smooth(0, -40, y));
  });
  const prims: Prim[] = [];
  const flats: Dist[] = [];
  strokes.forEach((pts, i) => {
    const line = trail(pts, n === 0);
    // it breathes in at its puckers, one every 15 px or so, along its edge more than on its belly
    const waves = Math.max(2, Math.round(line.long / 15));
    const f: Dist = (x, y, z) => {
      const q = line.at(x, y);
      const edge = Math.min(1, q.d / R);
      const r = R + 0.55 * edge * edge * Math.cos((q.s / line.long) * waves * 2 * Math.PI);
      return (Math.hypot(q.d, z * 1.06) - r) * 0.92;
    };
    prims.push({ f, mat: foil, k: i ? 5 : 0 });
    flats.push((x, y, z) => Math.max(line.at(x, y).d - R - 1.8, Math.abs(z) - 0.8));
  });
  const [vx, vy] = VALVES[n]!;
  return [
    { tag: 'body', c: [0, 0, 0], r: 66, prims },
    {
      tag: 'body',
      c: [0, 0, 0],
      r: 66,
      prims: flats.map((f) => ({ f, mat: seam, k: 0 })),
    },
    {
      tag: 'body',
      c: [vx, vy, 0],
      r: 9,
      prims: [{ f: limb([vx, vy + 5, 0], [vx, vy - 1.5, 0], 1.9, 3.4), mat: seam, k: 0 }],
    },
  ];
}

/** A five-pointed star with round tips (2D signed distance). */
const roundStar = (x: number, y: number, r: number) => {
  const step = (Math.PI * 2) / 5;
  const a = Math.atan2(x, y);
  const q = Math.abs(((((a + step / 2) % step) + step) % step) - step / 2);
  const d = Math.hypot(x, y);
  const [px, py] = [d * Math.sin(q), d * Math.cos(q)];
  const [ix, iy] = [r * 0.52 * Math.sin(step / 2), r * 0.52 * Math.cos(step / 2)];
  const [ex, ey] = [ix, iy - r];
  const h = Math.max(0, Math.min(1, (px * ex + (py - r) * ey) / (ex * ex + ey * ey)));
  const side = (py - r) * ex - px * ey;
  return Math.hypot(px - ex * h, py - r - ey * h) * (side > 0 ? 1 : -1);
};

/**
 * A bunch of three party balloons in a team's colours and a golden star, their strings gathered at
 * (0, 0): tied to a corner of the machine (NewYearMachine.tsx). They lean to the left; the page mirrors
 * the other one's place, not its light.
 */
export function bunch(kind: 'purple' | 'orange'): Group[] {
  const s = kind === 'purple' ? -1 : 1;
  const tones =
    kind === 'purple'
      ? [
          ['#7a49e8', '#4c22b8', '#a98bf5'],
          ['#b79bfa', '#7f5ad6', '#d9c9ff'],
          ['#5d33cf', '#3a1896', '#8d68ee'],
        ]
      : [
          ['#f78f1e', '#cf5607', '#ffb45c'],
          ['#ffb45a', '#e47a16', '#ffd79c'],
          ['#ee6c12', '#b84204', '#ff9a4a'],
        ];
  const string = painted((_x, _y, _z, o) => put(o, rgb('#fff3da')), { rim: 0.2 });
  const out: Group[] = [];
  const at: [number, number, number, number][] = [
    [s * 98, 146, -8, 0],
    [s * 50, 180, -2, 1],
    [s * 76, 106, 16, 2],
  ];
  for (const [x, y, z, tone] of at) {
    const [base, deep, light] = tones[tone]!.map(rgb) as [typeof GOLD, typeof GOLD, typeof GOLD];
    const skin = painted(
      (_x, py, _z, o) => {
        put(o, base);
        put(o, light, 0.6 * smooth(y - 4, y + 30, py));
        put(o, deep, 0.75 * smooth(y - 2, y - 34, py));
      },
      { gloss: 0.95, sharp: 40, soft: 0.2 },
    );
    const f: Dist = (px, py, pz) => {
      // rounder at the top, drawn out towards its knot
      const v = (py - y) / 32;
      const w = 27 * (1 + 0.1 * v);
      const [a, b, c] = [(px - x) / w, v, (pz - z) / w];
      const k = Math.hypot(a, b, c);
      return k < 1e-4 ? -26 : ((k * (k - 1)) / Math.hypot(a / w, b / 32, c / w)) * 0.9;
    };
    const knot: V3 = [x, y - 34, z];
    out.push({
      tag: 'body',
      c: [x, y, z],
      r: 42,
      prims: [
        { f, mat: skin, k: 0 },
        { f: limb([x, y - 28, z], knot, 5, 2.2), mat: skin, k: 5 },
        { f: limb(knot, [x, y - 38, z], 2, 4), mat: skin, k: 0.8 },
      ],
    });
    out.push({
      tag: 'body',
      c: [x / 2, (y - 36) / 2, z / 2],
      r: y * 0.62 + 20,
      prims: [{ f: limb([x, y - 37, z], [0, 0, 0], 0.75, 0.75), mat: string, k: 0 }],
    });
  }
  // the star
  const [sx, sy, sz]: V3 = [s * 29, 92, 24];
  const foil = painted(
    (_x, y, _z, o) => {
      put(o, GOLD);
      put(o, LIGHT, 0.8 * smooth(sy - 6, sy + 24, y));
      put(o, DEEP, 0.7 * smooth(sy, sy - 24, y));
    },
    { gloss: 0.9, sharp: 22 },
  );
  out.push({
    tag: 'body',
    c: [sx, sy, sz],
    r: 34,
    prims: [
      {
        f: (x, y, z) => {
          const d = roundStar(x - sx, y - sy, 25);
          // cushioned: thick in the middle, thin along its seam
          const inn = Math.min(1, Math.max(0, -d / 11));
          const half = 1 + 9.5 * Math.sqrt(1 - (1 - inn) ** 2);
          return Math.max(d - 1.6, Math.abs(z - sz) - half) * 0.55;
        },
        mat: foil,
        k: 0,
      },
    ],
  });
  out.push({
    tag: 'body',
    c: [sx / 2, sy / 2, sz / 2],
    r: 78,
    prims: [{ f: limb([sx, sy - 18, sz], [0, 0, 0], 0.75, 0.75), mat: string, k: 0 }],
  });
  return out;
}
