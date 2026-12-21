import {
  ball,
  bone,
  chain,
  egg,
  limb,
  move,
  rgb,
  ring,
  smooth,
  tube,
  tuft,
  turned,
  type Bone,
  type Group,
  type Prim,
  type V3,
} from './sdf.ts';
import { animalEye, inside, painted, put, solid, stroke } from './materials.ts';

/**
 * The reindeer, our own design in the official artwork's language: sleek and young, a big head with
 * drawn eyes, a cream ruff and tail in sculpted tufts, fluffy boots over its hooves, antlers that
 * fade to gold, a purple blanket with an orange border and a gold bell; one foreleg lifted, ready to
 * trot. A dark nose (never red). Modelled facing +z (the visitor), then the whole animal turns to
 * look towards the centre of the stage.
 */
export interface ReindeerPose {
  /** Head turn on top of the body's (radians, positive: to the visitor's right). */
  yaw: number;
  /** 0 head up … 1 nose to the snow. */
  dip: number;
  blink?: boolean;
}

/** The body looks towards the centre of the stage, three-quarters to the visitor. */
const FACING = 0.86;
const BODY = bone([0, 0, 0], 0, FACING, 0);
const NECK: V3 = [0, 74, 18];
const ATLAS_JOINT: V3 = [0, 103, 30];

const neckTurn = (p: ReindeerPose): Bone => bone(NECK, p.dip * 1.12, p.yaw * 0.32, 0);
const neckBone = (p: ReindeerPose): Bone => chain(neckTurn(p), BODY);
/** The ruff hangs: it only follows the neck part of the way. */
const ruffBone = (p: ReindeerPose): Bone => chain(bone(NECK, p.dip * 0.4, p.yaw * 0.2, 0), BODY);
const headBone = (p: ReindeerPose): Bone =>
  chain(chain(bone(ATLAS_JOINT, p.dip * 0.2, p.yaw * 0.68, -0.14 * p.yaw), neckTurn(p)), BODY);

const TAIL: V3 = [0, 70, -35];
/** Where an ear joins the skull (the page flicks it) and where its tip is, for a pose. */
export const earAt = (p: ReindeerPose, side: -1 | 1): { base: V3; tip: V3 } => {
  const h = headBone(p);
  return { base: move(h, [side * 17, 120, 27]), tip: move(h, [side * 43, 130, 18]) };
};
export const tailAt = (): V3 => move(BODY, TAIL);
/** The tip of the nose: its breath comes out there. */
export const noseAt = (p: ReindeerPose): V3 => move(headBone(p), [0, 106, 65]);

const BROWN = rgb('#b5673a');
const BACK = rgb('#8a4526');
const CREAM = rgb('#fdeed6');
const PURPLE = rgb('#7a49e8');
const ORANGE = rgb('#f78f1e');
const PINK = rgb('#f3a59a');

const coat = painted(
  (x, y, z, o) => {
    put(o, BROWN);
    // a darker back with a waved edge, a cream belly
    put(o, BACK, inside(69 + 2.2 * Math.sin(z * 0.28) - y));
    put(o, CREAM, inside(y - 51.5 - 1.6 * Math.sin(z * 0.35 + 1)));
    // the blanket over its back
    const edge = Math.max(Math.abs(z + 7) - 15, 57 - y + 0.5 * Math.abs(x) * 0.2);
    put(o, ORANGE, inside(edge));
    put(o, PURPLE, inside(edge + 3.4));
  },
  { gloss: 0.1, sharp: 12 },
);
const cream = solid('#fdeed6', { soft: 0.5 });
const leg = painted(
  (_x, y, _z, o) => {
    put(o, BROWN);
    put(o, BACK, 0.7 * (1 - smooth(16, 40, y)));
  },
  { gloss: 0.08, sharp: 12 },
);
const hoof = solid('#43304f', { gloss: 0.5, sharp: 26 });
const noseMat = solid('#3a2740', { gloss: 0.85, sharp: 30, rim: 0.5 });
const earSkin = painted(
  (x, y, z, o) => {
    // the hollow, facing forwards
    const s = Math.sign(x);
    const u = (s * x - 17) * 0.93 + (y - 120) * 0.36;
    const v = -(s * x - 17) * 0.36 + (y - 120) * 0.93;
    put(o, BROWN);
    if (z - 27 + u * 0.33 > 0.4)
      put(o, PINK, inside((Math.hypot((u - 13) / 10, (v - 0.4) / 4.4) - 1) * 4.4));
  },
  { gloss: 0.06, sharp: 12 },
);

/** A leg: thigh, shank, a fluffy boot and a cloven hoof at `foot`, pointing along `down`. */
function legPrims(hip: V3, knee: V3, foot: V3, down: V3, r: number): Prim[] {
  const b = BODY;
  const at = (t: number, dx = 0, dz = 0): V3 => [
    foot[0] + down[0] * t + dx,
    foot[1] + down[1] * t,
    foot[2] + down[2] * t + dz,
  ];
  return [
    { f: limb(hip, knee, r, 5), mat: leg, k: 7, bone: b },
    { f: limb(knee, foot, 5, 4.2), mat: leg, k: 3.5, bone: b },
    { f: limb(at(-2), at(3.5), 5, 7), mat: cream, k: 0.8, bone: b },
    ...[0, 1, 2, 3].map((i): Prim => {
      const a = (i / 4) * Math.PI * 2 + 0.75;
      const [c, s] = [Math.cos(a), Math.sin(a)];
      return {
        f: tuft(
          [at(0, c * 3.4, s * 3.4), at(5, c * 6.4, s * 6.4), at(9.4, c * 8.6, s * 8.6)],
          4.8,
          3,
        ),
        mat: cream,
        k: 1.6,
        bone: b,
      };
    }),
    { f: limb(at(6, -2.6, 1), at(10.5, -2.9, 2.6), 3.6, 4), mat: hoof, k: 0, bone: b },
    { f: limb(at(6, 2.6, 1), at(10.5, 2.9, 2.6), 3.6, 4), mat: hoof, k: 0.4, bone: b },
  ];
}

const velvet = painted(
  (_x, y, _z, o) => {
    put(o, rgb('#a8663c'));
    put(o, rgb('#ffd98c'), smooth(134, 166, y));
  },
  { gloss: 0.2, sharp: 18 },
);
function antlerPrims(side: -1 | 1, h: Bone): Prim[] {
  const p = (x: number, y: number, z: number): V3 => [side * x, y, z];
  return [
    {
      f: tube(
        [p(8, 124, 25), p(14, 137, 18), p(24, 148, 15), p(28, 160, 20), p(23, 172, 27)],
        (t) => 5 - 2.4 * t,
      ),
      mat: velvet,
      k: 2,
      bone: h,
    },
    {
      f: tube([p(11.5, 133, 20), p(13.5, 139, 31), p(11, 147, 37)], (t) => 3.7 - 1.7 * t, 4),
      mat: velvet,
      k: 3,
      bone: h,
    },
    {
      f: tube([p(24, 149, 15), p(33, 154, 10), p(40, 163, 10)], (t) => 3.6 - 1.7 * t, 4),
      mat: velvet,
      k: 3,
      bone: h,
    },
  ];
}

export function reindeer(pose: ReindeerPose): Group[] {
  const h = headBone(pose);
  const nb = neckBone(pose);
  const rb = ruffBone(pose);

  const face = painted(
    (x, y, z, o) => {
      put(o, BROWN);
      // a dark blaze from the crown to between the eyes, a cream muzzle and cheeks
      put(o, BACK, inside(Math.abs(x) - 5.2 + Math.max(0, 118 - y) * 0.62) * inside(106 - y));
      const muzzle = Math.hypot(x / 13.5, (y - 103) / 8.6, (z - 58) / 17) - 1;
      const cheek = Math.hypot((Math.abs(x) - 13) / 10.5, (y - 101) / 7.6, (z - 38) / 15) - 1;
      put(o, CREAM, inside(Math.min(muzzle, cheek) * 9));
      // the eyes, drawn around the skull
      const s = Math.sign(x) || 1;
      const a = Math.atan2(s * x, z - 32);
      if (z > 26) animalEye(o, (a - 0.66) * 21, y - 116, !!pose.blink);
      // a small smile
      if (z > 55) stroke(o, x, y - 98.6, (u) => 0.045 * u * u, 5.6, 0.6);
    },
    { gloss: 0.1, sharp: 12 },
  );

  // the ruff: few big tufts that overlap like feathers, longest in the middle
  const ruff: readonly (readonly [V3, V3, V3, number])[] = [
    [[0, 80, 30], [0, 63, 41], [0, 46, 42], 13],
    [[-8, 82, 29], [-14, 66, 35], [-18, 52, 33], 12],
    [[8, 82, 29], [14, 66, 35], [18, 52, 33], 12],
    [[-11, 88, 24], [-21, 76, 24], [-29, 65, 18], 10.5],
    [[11, 88, 24], [21, 76, 24], [29, 65, 18], 10.5],
  ];

  const ear = (s: -1 | 1): Group => ({
    tag: s < 0 ? 'ear-l' : 'ear-r',
    c: move(h, [s * 30, 125, 23]),
    r: 24,
    prims: [
      {
        f: turned([s * 28, 124.5, 23.6], [0, s * 0.33, -s * 1.2], egg([0, 0, 0], [6.8, 13, 3.8])),
        mat: earSkin,
        k: 0,
        bone: h,
      },
      {
        f: tuft(
          [
            [s * 33, 126.5, 22],
            [s * 39, 129, 20],
            [s * 44.5, 131, 18],
          ],
          5,
        ),
        mat: earSkin,
        k: 3,
        bone: h,
      },
    ],
  });

  return [
    {
      tag: 'body',
      c: [0, 50, 0],
      r: 84,
      prims: [
        { f: egg([0, 64, 12], [17.5, 18.5, 18]), mat: coat, k: 0, bone: BODY },
        { f: egg([0, 62, -8], [17, 16, 22]), mat: coat, k: 9, bone: BODY },
        { f: egg([0, 63, -24], [17.5, 17, 14.5]), mat: coat, k: 8, bone: BODY },
        // the near foreleg lifted, the rest planted
        ...legPrims([-11, 57, 18], [-13, 51, 42], [-13.5, 36, 44], [0, -0.93, -0.37], 8),
        ...legPrims([11, 54, 11], [11.5, 32, 11], [11.5, 14, 9], [0, -1, 0.04], 8),
        ...legPrims([-12, 55, -24], [-13, 34, -19], [-13, 14, -30], [0, -0.99, -0.06], 10.5),
        ...legPrims([12, 55, -24], [13, 34, -22], [13, 14, -27], [0, -1, 0], 10.5),
      ],
    },
    {
      tag: 'body',
      c: move(nb, [0, 74, 26]),
      r: 52,
      prims: [
        {
          f: tube(
            [
              [0, 68, 14],
              [0, 84, 22],
              [0, 102, 30],
            ],
            (t) => 14.5 - 3.5 * t,
            4,
          ),
          mat: solid('#b5673a', { gloss: 0.08 }),
          k: 0,
          bone: nb,
        },
        { f: egg([0, 79, 27], [14.5, 14, 11]), mat: cream, k: 3, bone: rb },
        ...ruff.map(([a, b, c, r]): Prim => ({
          f: tuft([a, b, c], r, 4),
          mat: cream,
          k: 2,
          bone: rb,
        })),
      ],
    },
    {
      tag: 'body',
      c: move(nb, [0, 88, 27]),
      r: 34,
      prims: [
        {
          f: turned([0, 89.5, 25.5], [0.4, 0, 0], ring([0, 0, 0], 15.6, 4.6, 4.8)),
          mat: solid('#7a49e8', { gloss: 0.15, sharp: 16 }),
          k: 0,
          bone: nb,
        },
        {
          f: ball([0, 80, 45], 7),
          mat: painted(
            (x, y, z, o) => {
              put(o, rgb('#ffc53d'));
              put(o, rgb('#9a5a10'), inside(Math.abs(y - 79) - 0.6) * (z > 41 ? 1 : 0));
              put(o, rgb('#5a3210'), inside(Math.hypot(x, y - 76.4) - 1.6) * (z > 45 ? 1 : 0));
            },
            { gloss: 0.9, sharp: 26 },
          ),
          k: 0,
          bone: nb,
        },
      ],
    },
    {
      tag: 'body',
      c: move(h, [0, 132, 34]),
      r: 70,
      prims: [
        { f: egg([0, 115, 33], [20.5, 18, 19]), mat: face, k: 0, bone: h },
        { f: egg([0, 105, 38], [17, 11.5, 15]), mat: face, k: 7, bone: h },
        { f: limb([0, 105, 46], [0, 103.5, 57], 11, 7.4), mat: face, k: 7, bone: h },
        // a swept tuft between the antlers
        {
          f: tuft(
            [
              [0, 128, 34],
              [3, 136, 35],
              [11, 139, 39],
            ],
            6,
            4,
          ),
          mat: solid('#8a4526', { gloss: 0.08 }),
          k: 3,
          bone: h,
        },
        {
          f: tuft(
            [
              [-3, 128, 32],
              [-5, 135, 31],
              [-12, 138, 33],
            ],
            5,
            4,
          ),
          mat: solid('#8a4526', { gloss: 0.08 }),
          k: 3,
          bone: h,
        },
        // cheek tufts
        ...([-1, 1] as const).map((s): Prim => ({
          f: tuft(
            [
              [s * 13, 104, 33],
              [s * 20, 99, 29],
              [s * 25, 97, 23],
            ],
            6,
            4,
          ),
          mat: cream,
          k: 2.5,
          bone: h,
        })),
        {
          f: turned([0, 108.4, 63.5], [-0.2, 0, 0], egg([0, 0, 0], [6.2, 4.5, 4.2])),
          mat: noseMat,
          k: 0,
          bone: h,
        },
        ...antlerPrims(-1, h),
        ...antlerPrims(1, h),
      ],
    },
    ear(-1),
    ear(1),
    {
      tag: 'tail',
      c: move(BODY, [0, 78, -44]),
      r: 26,
      prims: [
        {
          f: tuft(
            [
              [0, 70, -34],
              [0, 76, -45],
              [0, 90, -50],
              [0, 99, -45],
            ],
            8,
          ),
          mat: cream,
          k: 0,
          bone: BODY,
        },
        {
          f: tuft(
            [
              [-3, 69, -35],
              [-6, 72, -48],
              [-7, 84, -56],
            ],
            6.5,
          ),
          mat: cream,
          k: 2.5,
          bone: BODY,
        },
        {
          f: tuft(
            [
              [3, 69, -35],
              [6, 72, -48],
              [7, 84, -56],
            ],
            6.5,
          ),
          mat: cream,
          k: 2.5,
          bone: BODY,
        },
      ],
    },
  ];
}
