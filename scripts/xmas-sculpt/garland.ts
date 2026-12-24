import {
  ball,
  band,
  egg,
  limb,
  lerp,
  rgb,
  ring,
  smooth,
  tube,
  tuft,
  turned,
  type Dist,
  type Group,
  type Prim,
  type V3,
} from './sdf.ts';
import { inside, painted, put, snow, solid } from './materials.ts';

/**
 * What dresses the Christmas card (2026-12-24, components/hero/XmasCard.tsx): two fir boughs that
 * lie on its top edge, tied in the middle with a big red bow, with holly and berries; and the two
 * baubles that hang from them, one in each team's colour. Same language as the other props
 * (materials.ts, render.ts). x right, y up, z towards the visitor; the card's edge is y = 0.
 */
const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

const RED = rgb('#e0263c');
const RED_DEEP = rgb('#a90f2c');
const RED_LIGHT = rgb('#f4505a');

/** Where the bough's stem runs, for x ≥ 0 (mirrored on the left). */
const stem = (x: number): V3 => [x, 6 - 0.00042 * x * x, 4];

function bough(side: 1 | -1): Group[] {
  const rnd = seeded(side > 0 ? 7 : 23);
  const deep = rgb('#14574a');
  const leaf = rgb('#2fa374');
  const tip = rgb('#6cc98f');
  const out: Group[] = [];
  const N = 8;
  for (let i = N - 1; i >= 0; i--) {
    const x = 16 + i * 23;
    const root = stem(x);
    const size = lerp(1.06, 0.78, i / (N - 1));
    const c: V3 = [side * root[0], root[1], root[2]];
    const green = painted(
      (px, py, pz, o) => {
        const d = Math.hypot(px - c[0], py - c[1], (pz - c[2]) * 0.6);
        put(o, deep);
        put(o, leaf, smooth(6, 24, d));
        put(o, tip, 0.7 * smooth(30, 46, d));
      },
      { gloss: 0.08, sharp: 12 },
    );
    const prims: Prim[] = [];
    // needles as fat pointed tufts, fanned from behind to the front, all sweeping outwards
    const fan: [angle: number, z: number, len: number][] = [
      [78, -6, 40],
      [-74, -6, 38],
      [44, 0, 45],
      [-42, 1, 44],
      [14, 5, 47],
      [-12, 9, 44],
      [60, 11, 33],
      [-58, 12, 31],
    ];
    for (const [angle, z, len] of fan) {
      const a = ((angle + (rnd() - 0.5) * 16) * Math.PI) / 180;
      const l = len * size * (0.92 + rnd() * 0.18);
      const bend = (rnd() - 0.3) * 0.32 * Math.sign(angle);
      const at = (k: number, turn: number): V3 => [
        c[0] + side * Math.cos(a + turn) * l * k,
        c[1] + Math.sin(a + turn) * l * k,
        c[2] + z + 7 * Math.sin(k * 2.6),
      ];
      prims.push({
        f: tuft([at(0.04, 0), at(0.4, 0), at(0.75, -bend * 0.5), at(1, -bend)], 7.6 * size, 4),
        mat: green,
        k: 1.6,
      });
    }
    out.push({ tag: 'bough', c, r: 62, prims });
  }
  // snow resting on it, in soft patches
  const white = snow();
  const patches: [x: number, w: number][] = [
    [66, 21],
    [118, 17],
    [164, 12],
  ];
  for (const [x, w] of patches) {
    const s = stem(x);
    const c: V3 = [side * (x + (side > 0 ? 0 : 7)), s[1] + 19, 19];
    out.push({
      tag: 'bough',
      c,
      r: w * 1.8,
      prims: [
        { f: turned(c, [0.3, 0, side * -0.1], egg([0, 0, 0], [w, 6.4, 12])), mat: white, k: 0 },
        {
          f: turned(
            [c[0] + side * w * 0.55, c[1] - 3.4, c[2] + 1],
            [0.3, 0, side * -0.35],
            egg([0, 0, 0], [w * 0.62, 5, 9]),
          ),
          mat: white,
          k: 5,
        },
      ],
    });
  }
  return out;
}

/** A holly leaf: a thick pointed blade whose edge is bitten into spikes, with its midrib drawn. */
function leaf(at: V3, spin: number, tilt: number, size: number): Group {
  const L = 27 * size;
  const W = 12.5 * size;
  const blade = egg([0, 0, 0], [L, W, 3.4 * size]);
  const bites: Dist[] = [];
  for (const s of [-1, 1])
    for (const [u, r] of [
      [-0.62, 6.6],
      [-0.08, 7.6],
      [0.5, 6.8],
    ] as const)
      bites.push(ball([u * L, s * (W * Math.sqrt(1 - u * u) + r * size * 0.42), 0], r * size));
  const f: Dist = (x, y, z) => {
    let d = blade(x, y, z);
    for (const b of bites) d = Math.max(d, -b(x, y, z * 0.4));
    return d - 0.9;
  };
  const mat = painted((x, y, z, o) => {
    void z;
    put(o, rgb('#137a4b'));
    put(o, rgb('#0d5b3b'), smooth(0.2, 1, Math.abs(y) / W) * 0.5);
    put(o, rgb('#63bd7f'), inside(Math.abs(y) - 0.75 * size) * (Math.abs(x) < L * 0.86 ? 1 : 0));
  });
  const m = turned(at, [0, tilt, spin], f);
  // paint in the leaf's own space
  const own = turnedPoint(at, [0, tilt, spin]);
  return {
    tag: 'bow',
    c: at,
    r: L + 6,
    prims: [
      {
        f: m,
        mat: {
          gloss: 0.4,
          sharp: 26,
          paint: (x, y, z, o) => {
            const p = own(x, y, z);
            mat.paint(p[0], p[1], p[2], o);
          },
        },
        k: 0,
      },
    ],
  };
}
/** The same change of space as `turned`, for a point. */
function turnedPoint(c: V3, r: V3) {
  const axis = (v: V3) => {
    // reads the rotated axes off `turned` itself, so both always agree
    const out: number[] = [];
    for (const k of [0, 1, 2]) {
      const f = turned([0, 0, 0], r, (x, y, z) => [x, y, z][k]!);
      out.push(f(v[0], v[1], v[2]));
    }
    return out as unknown as V3;
  };
  const [ex, ey, ez] = [axis([1, 0, 0]), axis([0, 1, 0]), axis([0, 0, 1])];
  return (x: number, y: number, z: number): V3 => {
    const [a, b, d] = [x - c[0], y - c[1], z - c[2]];
    return [
      ex[0] * a + ey[0] * b + ez[0] * d,
      ex[1] * a + ey[1] * b + ez[1] * d,
      ex[2] * a + ey[2] * b + ez[2] * d,
    ];
  };
}

function bow(): Group[] {
  const F = 30; // how far in front of the boughs it is tied
  const satin = painted(
    (x, y, z, o) => {
      const d = Math.hypot(x, (y - 4) * 1.2);
      put(o, RED);
      put(o, RED_LIGHT, 0.5 * smooth(-6, 26, y) * smooth(12, 40, d));
      put(o, RED_DEEP, 0.75 * (1 - smooth(8, 26, d))); // gathered in at the knot
      put(o, RED_DEEP, 0.7 * (1 - smooth(F - 16, F - 4, z)));
    },
    { gloss: 0.34, sharp: 20 },
  );
  const out: Group[] = [];
  for (const s of [-1, 1]) {
    const up = 0.34 * s;
    const side: V3 = [-Math.sin(up) * 0.9, Math.cos(up), 0];
    const n = Math.hypot(side[0], side[1]);
    const w: V3 = [side[0] / n, side[1] / n, 0];
    const at = (x: number, z: number): V3 => [
      s * x * Math.cos(up * s),
      4 + x * Math.sin(up * s),
      F + z,
    ];
    // a loop of ribbon: out along the front, round the end and back behind
    const loop = [at(4, 6), at(22, 17), at(46, 18), at(62, 5), at(52, -9), at(28, -9), at(6, -2)];
    out.push({
      tag: 'bow',
      c: [s * 34, 14, F],
      r: 62,
      prims: [
        {
          f: band(
            loop,
            w,
            // widest on the way out and back, gathered at the knot, a little rounder at the end
            (t) =>
              5.5 +
              19 * Math.pow(Math.sin(Math.PI * t), 0.7) -
              6.5 * Math.exp(-(((t - 0.52) / 0.1) ** 2)),
            2.4,
            2,
            6,
          ),
          mat: satin,
          k: 0,
        },
      ],
    });
    // its tail, falling and curling out, with a swallow end
    const tail: V3[] = [
      [s * 4, 0, F + 2],
      [s * 13, -19, F + 9],
      [s * 21, -38, F + 7],
      [s * 31, -56, F + 10],
      [s * 43, -73, F + 7],
    ];
    const dir = Math.atan2(-18, 10.5 * s);
    const across: V3 = [-Math.sin(dir), Math.cos(dir), 0];
    const flat: V3 = s > 0 ? [across[0], across[1], 0] : [-across[0], -across[1], 0];
    out.push({
      tag: 'bow',
      c: [s * 24, -36, F + 6],
      r: 56,
      prims: [
        { f: band(tail, flat, (t) => 7 + 6.5 * t, 2.2, 1.8, 6), mat: satin, k: 0 },
        {
          f: turned([s * 44, -75, F + 8], [0, 0, dir + Math.PI / 4], (x, y, z) => {
            const q = [Math.abs(x) - 7, Math.abs(y) - 7, Math.abs(z) - 20];
            return (
              Math.hypot(Math.max(q[0]!, 0), Math.max(q[1]!, 0), Math.max(q[2]!, 0)) +
              Math.min(Math.max(q[0]!, q[1]!, q[2]!), 0)
            );
          }),
          mat: satin,
          k: 0.6,
          cut: true,
        },
      ],
    });
  }
  out.push({
    tag: 'bow',
    c: [0, 4, F + 12],
    r: 20,
    prims: [
      {
        f: egg([0, 4, F + 12], [11.5, 13, 10]),
        mat: painted(
          (_x, y, _z, o) => {
            put(o, RED);
            put(o, RED_LIGHT, 0.5 * smooth(2, 16, y));
            put(o, RED_DEEP, 0.5 * (1 - smooth(-8, 0, y)));
          },
          { gloss: 0.4, sharp: 22 },
        ),
        k: 0,
      },
    ],
  });
  return out;
}

export function garland(): Group[] {
  const berry = solid('#e8283c', { gloss: 0.75, sharp: 44 });
  const berries: Group[] = [];
  for (const [x, y, z, r] of [
    [-82, -9, 34, 7.6],
    [-94, -1, 35, 7],
    [-81, 5, 36, 6.6],
    [84, -8, 34, 7.6],
    [96, 0, 35, 7],
    [83, 6, 36, 6.6],
  ] as const)
    berries.push({
      tag: 'bow',
      c: [x, y, z],
      r: r + 1,
      prims: [{ f: ball([x, y, z], r), mat: berry, k: 0 }],
    });
  return [
    ...bough(-1),
    ...bough(1),
    leaf([-108, -13, 27], 0.5, 0.25, 0.98),
    leaf([-70, -24, 27], -1.15, 0.1, 0.86),
    leaf([-104, 15, 26], -0.55, 0.2, 0.86),
    leaf([110, -12, 27], -0.5, -0.25, 0.98),
    leaf([72, -23, 27], 1.15, -0.1, 0.86),
    leaf([106, 16, 26], 0.55, -0.2, 0.86),
    ...berries,
    ...bow(),
  ];
}

/** A glass bauble in a team's colour, with a wavy band and a gold cap; it hangs from (0, 0). */
export function bauble(kind: 'purple' | 'orange'): Group[] {
  const [base, deep, trim] =
    kind === 'purple'
      ? [rgb('#7a49e8'), rgb('#4a22b4'), rgb('#cbb6ff')]
      : [rgb('#f78f1e'), rgb('#d95d0a'), rgb('#ffe0a3')];
  const R = 24;
  const Y = -44;
  const gold = solid('#f0b63c', { gloss: 0.6, sharp: 30 });
  const glass = painted(
    (x, y, z, o) => {
      const a = Math.atan2(x, z);
      const h = y - Y;
      put(o, deep);
      put(o, base, smooth(-20, 8, h));
      const wave = 2.6 * Math.sin(a * 7);
      put(o, trim, inside(Math.abs(h - wave) - 3.1));
      for (const s of [-1, 1]) put(o, trim, inside(Math.abs(h - s * 11) - 0.95));
    },
    { gloss: 0.85, sharp: 34 },
  );
  return [
    {
      tag: 'body',
      c: [0, Y, 0],
      r: R + 14,
      prims: [
        { f: ball([0, Y, 0], R), mat: glass, k: 0 },
        { f: limb([0, Y + R - 2, 0], [0, Y + R + 4.6, 0], 6.4, 5.8), mat: gold, k: 0 },
        { f: ring([0, Y + R + 0.6, 0], 6.6, 1.5, 1.5), mat: gold, k: 0.6 },
      ],
    },
    {
      tag: 'body',
      c: [0, -6, 0],
      r: 14,
      prims: [
        {
          f: tube(
            [
              [0, Y + R + 8, 0],
              [4.4, Y + R + 12, 0],
              [0, Y + R + 17, 0],
              [-4.4, Y + R + 12, 0],
              [0, Y + R + 8, 0],
            ],
            () => 1.25,
          ),
          mat: gold,
          k: 0,
        },
      ],
    },
  ];
}
