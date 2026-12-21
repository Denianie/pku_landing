import {
  ball,
  band,
  bone,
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
  type Dist,
  type Group,
  type Prim,
  type V3,
} from './sdf.ts';
import { buttonEye, inside, painted, put, smile, snow, solid } from './materials.ts';

/**
 * The snowman, our own design in the official artwork's language: clean swelling snow that sinks
 * into a low drift at its foot, a big head, a long cap that flops to a side, a thick scarf and
 * mittens in the two team colours, one arm thrown up and the other out.
 */
export interface SnowmanPose {
  /** Head turn in radians (positive: towards the visitor's right). */
  yaw: number;
  blink?: boolean;
}

const PURPLE = rgb('#7a49e8');
const PURPLE_DEEP = rgb('#5a2fc4');
const ORANGE = rgb('#f78f1e');
const ORANGE_DEEP = rgb('#e06a10');
const BLUSH = rgb('#f9a8b4');

const NECK: V3 = [0, 112, 0];
const HEAD: V3 = [1, 143, 3];
const BOBBLE: V3 = [63, 163, 4];
/** Where each separate part turns (the shoulders, the scarf's knot). */
export const SNOWMAN_PIVOTS = {
  'arm-l': [-30, 94, 4] as V3,
  'arm-r': [30, 94, 4] as V3,
  scarf: [14, 108, 32] as V3,
};

const headBone = (yaw: number): Bone => bone(NECK, 0.03, yaw, -0.1 * yaw - 0.05);
/** Where the cap's bobble sits for a head turn. */
export const bobbleAt = (yaw: number): V3 => move(headBone(yaw), BOBBLE);

const bark = solid('#84513a', { gloss: 0.08, sharp: 16 });
const mitten = solid('#f78f1e', { gloss: 0.14, sharp: 18 });
const fleece = solid('#fff1d8', { soft: 0.5 });
const polished = solid('#33253f', { gloss: 0.75, sharp: 42, rim: 0.7 });

/** An arm through these points, ending in a mitten that points along `aim`. */
function arm(path: readonly V3[], aim: V3, thumb: V3, spin: number): Prim[] {
  const wrist = path[path.length - 1]!;
  const palm: V3 = [wrist[0] + aim[0] * 12, wrist[1] + aim[1] * 12, wrist[2] + aim[2] * 12];
  const cuff: V3 = [wrist[0] + aim[0] * 2, wrist[1] + aim[1] * 2, wrist[2] + aim[2] * 2];
  const twig = path[path.length - 2]!;
  return [
    { f: tube(path, (t) => 4.6 - 1.2 * t), mat: bark, k: 0 },
    {
      f: tuft(
        [
          twig,
          [twig[0] + aim[0] * 5, twig[1] - 4, twig[2] + 3],
          [twig[0] + aim[0] * 9, twig[1] - 11, twig[2] + 4],
        ],
        2.9,
        3,
      ),
      mat: bark,
      k: 2,
    },
    { f: turned(palm, [0, 0, spin], egg([0, 0, 0], [9.6, 12.6, 8])), mat: mitten, k: 0 },
    {
      f: limb(
        [palm[0] - aim[0] * 3, palm[1] - aim[1] * 3, palm[2] + 2],
        [palm[0] + thumb[0], palm[1] + thumb[1], palm[2] + thumb[2]],
        4.6,
        3.9,
      ),
      mat: mitten,
      k: 3.5,
    },
    { f: turned(cuff, [0, 0, spin], ring([0, 0, 0], 4.6, 4.4, 4.6)), mat: fleece, k: 0 },
  ];
}

const tail: readonly V3[] = [
  [14, 110, 33],
  [18, 100, 39],
  [20, 86, 40],
  [21, 72, 43],
  [23, 60, 47],
];

export function snowman(pose: SnowmanPose): Group[] {
  const h = headBone(pose.yaw);
  const body = snow();

  const face = snow((x, y, z, o) => {
    if (z < 6) return;
    for (const s of [-1, 1]) {
      const b = Math.hypot((x - s * 25) / 8, (y - 137.5) / 5);
      put(o, BLUSH, 0.75 * (1 - smooth(0.35, 1.15, b)));
      buttonEye(o, x - s * 14.5, y - 147, !!pose.blink);
    }
    smile(o, x - 1.5, y - 131, 9.5, 8.2);
  });

  const knitCap = painted(
    (_x, y, _z, o) => {
      put(o, ORANGE);
      put(o, ORANGE_DEEP, 0.55 * (1 - smooth(168, 182, y)));
    },
    { gloss: 0.1, sharp: 14 },
  );
  const dome: Dist = egg([1, 166, 1], [33.5, 27, 32.5]);
  const scarfPaint = painted(
    (x, y, z, o) => {
      put(o, PURPLE);
      const a = Math.atan2(x, z);
      for (const at of [-0.85, 1.55]) put(o, ORANGE, inside((Math.abs(a - at) - 0.15) * 30));
      put(o, PURPLE_DEEP, 0.4 * (1 - smooth(100, 107, y)));
    },
    { gloss: 0.1, sharp: 14 },
  );
  const tailPaint = painted(
    (_x, y, _z, o) => {
      put(o, PURPLE);
      put(o, ORANGE, inside(Math.abs(y - 74) - 3.6));
    },
    { gloss: 0.1, sharp: 14 },
  );
  const nose: V3[] = [
    [0, 141, 32],
    [3, 141.4, 43],
    [9, 142, 54],
    [17, 145, 63],
  ];
  const carrot = painted(
    (_x, _y, z, o) => {
      put(o, rgb('#ff8a2b'));
      put(o, rgb('#e2600c'), 0.6 * (1 - smooth(36, 46, z)));
    },
    { gloss: 0.25, sharp: 22, soft: 0.3 },
  );

  const lowerBall = egg([0, 42, 0], [57, 43, 51]);
  return [
    {
      // its foot sinks into a low drift of the floor's snow, with no tips (owner, 2026-12-21: «que se
      // vea que se junta con la nieve en el suelo»). A part of its own, so it casts no shadow (it is
      // the floor) and the page lets its edge fade into the floor (propsSheet.ts `sinks`); the bottom
      // of the ball again, so the two flow into each other.
      tag: 'drift',
      c: [0, 14, 2],
      r: 84,
      prims: [
        { f: (x, y, z) => Math.max(lowerBall(x, y, z), y - 44), mat: body, k: 0 },
        { f: egg([0, 1, 2], [74, 10, 62]), mat: body, k: 18 },
      ],
    },
    {
      tag: 'body',
      c: [0, 58, 4],
      r: 108,
      prims: [
        { f: egg([0, 42, 0], [57, 43, 51]), mat: body, k: 0 },
        { f: egg([-1, 86, 1], [39, 30, 36]), mat: body, k: 7 },
        {
          f: turned([-4, 88, 36], [-0.05, -0.08, 0.2], egg([0, 0, 0], [5, 5, 3])),
          mat: polished,
          k: 0,
        },
        {
          f: turned([-2, 60, 47.5], [0.05, -0.04, -0.3], egg([0, 0, 0], [5.6, 5.4, 3.2])),
          mat: polished,
          k: 0,
        },
      ],
    },
    {
      tag: 'body',
      c: [0, 110, 2],
      r: 50,
      prims: [
        {
          f: turned([0, 107, 1], [0.08, 0, 0.07], ring([0, 0, 0], 29, 10.5, 8.4)),
          mat: scarfPaint,
          k: 0,
        },
        {
          f: turned([0, 115.5, 2], [0.1, 0, -0.09], ring([0, 0, 0], 26, 9.5, 7.2)),
          mat: scarfPaint,
          k: 1,
        },
        {
          f: turned([14, 109, 33], [0.15, 0.35, -0.25], egg([0, 0, 0], [9, 11.5, 7.5])),
          mat: scarfPaint,
          k: 3,
        },
      ],
    },
    {
      tag: 'body',
      c: move(h, [10, 158, 8]),
      r: 78,
      prims: [
        { f: egg(HEAD, [41, 33.5, 36.5]), mat: face, k: 0, bone: h },
        { f: egg([-19, 134, 14], [17, 13, 16]), mat: face, k: 9, bone: h },
        { f: egg([21, 134, 14], [17, 13, 16]), mat: face, k: 9, bone: h },
        {
          f: tube(nose, (t) => 7.4 * Math.pow(1 - t, 0.8) + 0.7, 5),
          mat: carrot,
          k: 0,
          bone: h,
        },
        // the cap: a dome whose long tip flops over to a side
        { f: dome, mat: knitCap, k: 0, bone: h },
        {
          f: tube(
            [
              [0, 170, 0],
              [19, 187, -4],
              [41, 188, -4],
              [56, 177, 0],
              [62, 166, 3],
            ],
            (t) => 20 - 13.5 * t,
            5,
          ),
          mat: knitCap,
          k: 7,
          bone: h,
        },
        {
          f: turned([1, 165.5, 2], [0.07, 0, -0.03], ring([0, 0, 0], 32.5, 7.4, 8)),
          mat: fleece,
          k: 0,
          bone: h,
        },
      ],
    },
    {
      tag: 'arm-l',
      c: [-58, 80, 14],
      r: 44,
      prims: arm(
        [
          [-26, 95, 2],
          [-43, 94, 9],
          [-56, 86, 15],
          [-64, 76, 19],
        ],
        [-0.62, -0.76, 0.12],
        [7.5, -7.5, 7],
        -0.68,
      ),
    },
    {
      tag: 'arm-r',
      c: [56, 118, 12],
      r: 46,
      prims: arm(
        [
          [26, 94, 2],
          [44, 98, 8],
          [57, 109, 13],
          [64, 123, 16],
        ],
        [0.42, 0.9, 0.08],
        [-10, 6, 3],
        -0.44,
      ),
    },
    {
      tag: 'scarf',
      c: [20, 82, 42],
      r: 40,
      prims: [
        { f: band(tail, [0.99, -0.12, 0], (t) => 8.5 + 4.5 * t, 3.4, 3), mat: tailPaint, k: 0 },
        // a swallow-tailed end
        {
          f: turned([23.5, 55, 48], [0, 0, 0.8], egg([0, 0, 0], [7.5, 7.5, 12])),
          mat: tailPaint,
          k: 1.2,
          cut: true,
        },
      ],
    },
    {
      tag: 'bobble',
      c: bobbleAt(pose.yaw),
      r: 18,
      prims: [
        { f: ball(BOBBLE, 10.5), mat: fleece, k: 0, bone: h },
        ...[0, 1, 2, 3, 4].map((i): Prim => {
          const a = (i / 5) * Math.PI * 2 + 0.3;
          return {
            f: ball([BOBBLE[0] + Math.cos(a) * 6, BOBBLE[1] + Math.sin(a) * 6, BOBBLE[2] + 4], 6.6),
            mat: fleece,
            k: 2.4,
            bone: h,
          };
        }),
      ],
    },
  ];
}
