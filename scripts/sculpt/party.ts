import {
  ball,
  egg,
  limb,
  rgb,
  smooth,
  tube,
  turned,
  type Dist,
  type Group,
  type Material,
  type Prim,
  type V3,
} from './sdf.ts';
import { inside, painted, put, solid } from './materials.ts';

/**
 * The New Year's other props (2026-12-30), our own designs with the finish of the official artwork:
 *  - the confetti cannon, a little circus cannon in the team colours that points at the sky;
 *  - the volcano, the paper cone that throws a fountain of sparks on the ground;
 *  - the yellow suitcase of the Latin American custom: walking it round the block at midnight brings a
 *    year of travel, and yellow is the lucky colour of the night in Peru.
 */
const PURPLE = rgb('#7a49e8');
const PURPLE_DEEP = rgb('#5327bd');
const ORANGE = rgb('#f78f1e');
const ORANGE_DEEP = rgb('#dd620c');
const GOLD = rgb('#ffc93a');
const CREAM = rgb('#fff1d2');
const brass = solid('#ffc93a', { gloss: 0.7, sharp: 28 });

/** The barrel turns about the axle; it points up and to the right. */
export const AXLE: V3 = [0, 33, 0];
export const AIM = (56 * Math.PI) / 180;
const UX = Math.cos(AIM);
const UY = Math.sin(AIM);
/** A point of the barrel: `along` its axis from the axle, `out` across it. */
const on = (along: number, out = 0, z = 0): V3 => [
  AXLE[0] + UX * along - UY * out,
  AXLE[1] + UY * along + UX * out,
  z,
];
export const MUZZLE = on(66);

/** A five-pointed star's signed distance (2D). */
const star = (x: number, y: number, r: number, inner = 0.46) => {
  const a = Math.atan2(x, y);
  const s = (Math.PI * 2) / 5;
  const q = Math.abs(((((a + s / 2) % s) + s) % s) - s / 2);
  const d = Math.hypot(x, y);
  const [px, py] = [d * Math.sin(q), d * Math.cos(q)];
  // the edge from the tip (0, r) to the notch
  const [ix, iy] = [r * inner * Math.sin(s / 2), r * inner * Math.cos(s / 2)];
  const [ex, ey] = [ix, iy - r];
  const n = Math.hypot(ex, ey);
  return ((py - r) * ex - px * ey) / n;
};

export function cannon(): Group[] {
  /** Radius along the barrel: a round breech, a waist, a flared mouth. */
  const radius = (a: number) => {
    const t = Math.min(1, Math.max(0, (a + 24) / 90));
    return 17.5 - 2.4 * Math.sin(t * Math.PI) + 5.5 * t * t;
  };
  const local = (x: number, y: number): [number, number] => [
    (x - AXLE[0]) * UX + (y - AXLE[1]) * UY,
    -(x - AXLE[0]) * UY + (y - AXLE[1]) * UX,
  ];
  const hull: Dist = (x, y, z) => {
    const [a, o] = local(x, y);
    const across = Math.hypot(o, z);
    const d = across - radius(a);
    const end = Math.max(a - 64, -a - 22);
    return (Math.min(Math.max(d, end), 0) + Math.hypot(Math.max(d, 0), Math.max(end, 0))) * 0.94;
  };
  const skin = painted(
    (x, y, z, o) => {
      const [a, ov] = local(x, y);
      put(o, PURPLE);
      put(o, PURPLE_DEEP, 0.55 * smooth(4, -20, ov));
      // stars round it, between the bands
      const round = Math.atan2(ov, z);
      const cell = Math.round((round - 0.1) / 0.92);
      const u = (round - 0.1 - cell * 0.92) * 18;
      put(o, CREAM, inside(star(u, a - 27, 8.4)));
      put(o, ORANGE, inside(Math.abs(a - 45) - 4));
      put(o, ORANGE, inside(Math.abs(a - 8) - 4));
      // inside the mouth
      if (a > 55 && Math.hypot(ov, z) < radius(a) - 3.2) put(o, rgb('#2c1553'));
    },
    { gloss: 0.4, sharp: 24 },
  );
  const wheel = (z0: number, tag: string): Group => {
    const R = 20;
    const rim: Dist = (x, y, z) =>
      Math.hypot(
        Math.max(0, Math.abs(Math.hypot(x, y - 24.5) - R) - 1.6),
        Math.max(0, Math.abs(z - z0) - 2),
      ) - 2.8;
    const paint: Material = painted(
      (x, y, _z, o) => {
        put(o, ORANGE);
        put(o, ORANGE_DEEP, 0.6 * smooth(26, 4, y));
        void x;
      },
      { gloss: 0.35, sharp: 22 },
    );
    const prims: Prim[] = [{ f: rim, mat: paint, k: 0 }];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.26;
      prims.push({
        f: limb([0, 24.5, z0], [Math.cos(a) * R, 24.5 + Math.sin(a) * R, z0], 2.4, 2),
        mat: paint,
        k: 1.4,
      });
    }
    prims.push({ f: egg([0, 24.5, z0], [6.4, 6.4, 5.5]), mat: brass, k: 0 });
    return { tag, c: [0, 24.5, z0], r: 30, prims };
  };
  const paper = ['#ffd84a', '#ff7a59', '#5cc8f2', '#ff9ac2', '#fff3da', '#8fdc7a'];
  return [
    wheel(-25, 'back'),
    {
      tag: 'back',
      c: [0, 26, 0],
      r: 32,
      prims: [{ f: limb([0, 25, -26], [0, 25, 26], 3.6, 3.6), mat: brass, k: 0 }],
    },
    {
      tag: 'barrel',
      c: on(20),
      r: 62,
      prims: [
        { f: hull, mat: skin, k: 0 },
        { f: ball(on(-22), 14), mat: skin, k: 6 },
        {
          f: (x, y, z) => {
            const [a, o] = local(x, y);
            return Math.max(Math.hypot(o, z) - radius(a) + 3.6, 44 - a);
          },
          mat: solid('#2c1553'),
          k: 0.8,
          cut: true,
        },
        // the mouth's lip and the knob behind
        {
          f: (x, y, z) => {
            const [a, o] = local(x, y);
            return Math.hypot(Math.hypot(o, z) - radius(64) + 0.6, a - 63) - 4.4;
          },
          mat: brass,
          k: 0,
        },
        { f: ball(on(-37), 5.4), mat: brass, k: 1.6 },
      ],
    },
    {
      // the paper it is loaded with
      tag: 'barrel',
      c: on(58),
      r: 24,
      prims: paper.map((hex, i): Prim => {
        const a = i * 2.4;
        const c = on(56 + (i % 3) * 3.4, Math.cos(a) * 9.5, Math.sin(a) * 9.5);
        return {
          f: turned(c, [i, i * 1.3, i * 0.7], (x, y, z) => {
            const q = [Math.abs(x) - 5.4, Math.abs(y) - 3.8, Math.abs(z) - 0.5];
            return (
              Math.hypot(Math.max(q[0]!, 0), Math.max(q[1]!, 0), Math.max(q[2]!, 0)) +
              Math.min(Math.max(q[0]!, q[1]!, q[2]!), 0) -
              0.5
            );
          }),
          mat: solid(hex, { soft: 0.4 }),
          k: 0,
        };
      }),
    },
    wheel(25, 'wheel'),
  ];
}

/** The volcano: a paper cone, its spiral stripes and its burnt mouth. Sparks leave from `VENT`. */
export const VENT: V3 = [0, 52, 0];
export function volcano(): Group[] {
  const H = 58;
  const cone: Dist = (x, y, z) => {
    const r = 23 * (1 - y / H);
    const d = (Math.hypot(x, z) - r) * 0.92;
    return Math.max(d, -y, y - 50) - 0.8;
  };
  const wrap = painted(
    (x, y, z, o) => {
      const a = Math.atan2(x, z) / (2 * Math.PI);
      const s = (((y / 15 + a) % 1) + 1) % 1;
      const band = Math.min(s, 1 - s);
      put(o, ORANGE);
      put(o, GOLD, inside((band - 0.25) * 15));
      put(o, PURPLE, inside((Math.abs(s - 0.5) - 0.1) * 15));
      put(o, rgb('#3a2356'), smooth(46, 49, y));
    },
    { gloss: 0.3, sharp: 22 },
  );
  return [
    {
      tag: 'body',
      c: [0, 26, 0],
      r: 40,
      prims: [
        { f: cone, mat: wrap, k: 0 },
        {
          f: egg([0, 1.5, 0], [27, 3.4, 27]),
          mat: solid('#5327bd', { gloss: 0.3, sharp: 20 }),
          k: 0,
        },
      ],
    },
  ];
}

export function suitcase(): Group[] {
  const spin: V3 = [0, -0.42, 0];
  const c: V3 = [0, 33, 0];
  const box =
    (w: number, h: number, d: number, r: number): Dist =>
    (x, y, z) => {
      const q = [Math.abs(x) - w + r, Math.abs(y) - h + r, Math.abs(z) - d + r];
      return (
        Math.hypot(Math.max(q[0]!, 0), Math.max(q[1]!, 0), Math.max(q[2]!, 0)) +
        Math.min(Math.max(q[0]!, q[1]!, q[2]!), 0) -
        r
      );
    };
  /** Paint in the case's own space. */
  const own = (x: number, y: number, z: number): V3 => {
    const [cs, sn] = [Math.cos(spin[1]), Math.sin(spin[1])];
    const [a, d] = [x - c[0], z - c[2]];
    return [cs * a - sn * d, y - c[1], sn * a + cs * d];
  };
  const skin = painted(
    (x, y, z, o) => {
      const [u, v, w] = own(x, y, z);
      put(o, rgb('#ffcb2e'));
      put(o, rgb('#f09a14'), 0.6 * smooth(4, -28, v));
      // the seam round it, and the stickers of its trips on the front
      put(o, rgb('#d9780c'), inside(Math.abs(w) - 0.8));
      if (w > 8) {
        const s = star((u + 14) * 0.98, (v - 6) * 0.98, 9.5);
        put(o, CREAM, inside(s - 1.8));
        put(o, PURPLE, inside(s));
        const r = Math.hypot(u - 12, v + 8);
        put(o, CREAM, inside(r - 9));
        put(o, ORANGE, inside(r - 7.4));
        put(o, CREAM, inside(Math.abs(r - 4) - 0.9));
      }
    },
    { gloss: 0.4, sharp: 24 },
  );
  const leather = solid('#8a4a22', { gloss: 0.3, sharp: 20 });
  const prims: Prim[] = [{ f: turned(c, spin, box(37, 26, 14, 7)), mat: skin, k: 0 }];
  for (const sx of [-1, 1])
    for (const sy of [-1, 1])
      prims.push({
        f: turned(c, spin, (x, y, z) =>
          Math.max(
            box(38, 27, 15, 7.5)(x, y, z),
            13 - (Math.abs(x - sx * 38) < 60 ? sx * x - 38 + 13 + (sy * y - 27 + 13) : 0),
          ),
        ),
        mat: leather,
        k: 0,
      });
  prims.push({
    f: turned(
      c,
      spin,
      tube(
        [
          [-11, 24, 0],
          [-11, 32, 0],
          [-7, 37, 0],
          [7, 37, 0],
          [11, 32, 0],
          [11, 24, 0],
        ],
        () => 2.9,
        5,
      ),
    ),
    mat: leather,
    k: 0,
  });
  for (const s of [-1, 1])
    prims.push({
      f: turned(c, spin, (x, y, z) => ball([s * 22, 20, 14], 3.6)(x, y, z)),
      mat: brass,
      k: 0,
    });
  const feet: Prim[] = [-1, 1].map((s) => ({
    f: turned(c, spin, (x, y, z) => ball([s * 24, -28.5, 0], 4.6)(x, y, z)),
    mat: solid('#4a2f7a'),
    k: 0,
  }));
  return [{ tag: 'body', c: [0, 34, 0], r: 54, prims: [...feet, ...prims] }];
}
