import {
  ball,
  bone,
  egg,
  limb,
  move,
  rgb,
  smooth,
  tube,
  turned,
  type Bone,
  type Dist,
  type Group,
  type Prim,
  type V3,
} from './sdf.ts';
import { buttonEye, inside, painted, put, smile, solid } from './materials.ts';

/**
 * The alarm clock that strikes twelve (New Year, 2026-12-30), our own design with the finish of the
 * official artwork: a round golden case on two short legs, a cream dial that is its face, a bell in each
 * team's colour. Its hands are drawn by the page (partyCanvas.ts), which knows the time; its case
 * turns to look at the pointer, its arms are parts of their own.
 */
export interface ClockPose {
  /** Turn in radians (positive: towards the visitor's right). */
  yaw: number;
  blink?: boolean;
}

/** The dial's centre and how far in front of the axis it is (the page draws the hands there). */
export const DIAL = { y: 80, z: 17.5, r: 36 } as const;
const R = 46;
const HALF = 14;

export const CLOCK_PIVOTS = {
  'arm-l': [-43, 72, 0] as V3,
  'arm-r': [43, 74, 0] as V3,
};

const PURPLE = rgb('#7a49e8');
const PURPLE_DEEP = rgb('#5a2fc4');
const ORANGE = rgb('#f78f1e');
const ORANGE_DEEP = rgb('#dd620c');
const CREAM = rgb('#fff6df');
const TICK = rgb('#5b3a86');
const BLUSH = rgb('#ffae9c');

const turn = (yaw: number): Bone => bone([0, DIAL.y, 0], 0, yaw, 0);

const goldPaint = painted(
  (_x, y, _z, o) => {
    put(o, rgb('#ffc42e'));
    put(o, rgb('#ffe07a'), 0.6 * smooth(78, 126, y));
    put(o, rgb('#ea9212'), 0.7 * (1 - smooth(34, 76, y)));
  },
  { gloss: 0.6, sharp: 26 },
);
const brass = solid('#ffcb45', { gloss: 0.7, sharp: 30 });
const sleeve = solid('#4a2f7a', { gloss: 0.1, sharp: 16 });
const glove = solid('#fff3e2', { soft: 0.5, gloss: 0.08, sharp: 14 });
const shoe = solid('#6a3be0', { gloss: 0.4, sharp: 24 });

/** A thick round-edged disc facing the visitor. */
const disc =
  (cy: number, r: number, half: number, edge: number): Dist =>
  (x, y, z) => {
    const a = Math.hypot(x, y - cy) - r + edge;
    const b = Math.abs(z) - half + edge;
    return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - edge;
  };
/** A ring facing the visitor. */
const hoop =
  (cy: number, z0: number, r: number, thick: number): Dist =>
  (x, y, z) =>
    Math.hypot(Math.hypot(x, y - cy) - r, z - z0) - thick;

function arm(path: readonly V3[], aim: V3, thumb: V3, spin: number): Prim[] {
  const wrist = path[path.length - 1]!;
  const palm: V3 = [wrist[0] + aim[0] * 11, wrist[1] + aim[1] * 11, wrist[2] + aim[2] * 11];
  return [
    { f: tube(path, () => 4.4), mat: sleeve, k: 0 },
    { f: turned(palm, [0, 0, spin], egg([0, 0, 0], [9.4, 11.6, 7.8])), mat: glove, k: 0 },
    {
      f: limb(
        [palm[0] - aim[0] * 3, palm[1] - aim[1] * 3, palm[2] + 2],
        [palm[0] + thumb[0], palm[1] + thumb[1], palm[2] + thumb[2]],
        4.4,
        3.7,
      ),
      mat: glove,
      k: 3.5,
    },
    {
      f: ball([wrist[0] + aim[0] * 1.5, wrist[1] + aim[1] * 1.5, wrist[2]], 6.4),
      mat: solid('#ffcb45', { gloss: 0.5, sharp: 24 }),
      k: 0,
    },
  ];
}

export function clock(pose: ClockPose): Group[] {
  const b = turn(pose.yaw);
  const face = painted(
    (x, y, z, o) => {
      const v = y - DIAL.y;
      const r = Math.hypot(x, v);
      if (z < 8) return goldPaint.paint(x, y, z, o);
      put(o, CREAM);
      put(o, rgb('#f3dfc0'), 0.7 * smooth(28, 37, r));
      // the hours: twelve marks, the four quarters longer
      const a = Math.atan2(x, v);
      const hour = Math.round((a / (2 * Math.PI)) * 12);
      const at = (hour / 12) * 2 * Math.PI;
      const long = ((hour % 3) + 3) % 3 === 0;
      const across = Math.abs(r * Math.sin(a - at));
      const along = r * Math.cos(a - at);
      const mark = Math.max(
        across - (long ? 1.5 : 0.95),
        Math.abs(along - 31.4) - (long ? 3.1 : 2.1),
      );
      put(o, TICK, inside(mark));
      for (const s of [-1, 1]) {
        put(o, BLUSH, 0.7 * (1 - smooth(0.4, 1.1, Math.hypot((x - s * 22.5) / 6, (v + 6) / 4))));
        buttonEye(o, (x - s * 13.5) * 1.02, (v - 4.6) * 1.02, !!pose.blink);
      }
      smile(o, x, v + 9.5, 8.6, 8);
    },
    { soft: 0.4, gloss: 0.12, sharp: 18 },
  );
  const bell = (s: 1 | -1): Prim[] => {
    const tilt = -0.5 * s;
    const c: V3 = [s * 24, DIAL.y + 48.5, 0];
    const [base, deep] = s < 0 ? [PURPLE, PURPLE_DEEP] : [ORANGE, ORANGE_DEEP];
    const dome = turned(c, [0, 0, tilt], (x, y, z) =>
      Math.max(Math.hypot(x, y * 1.04, z) - 17, -y - 1.5),
    );
    const paint = painted(
      (_x, y, _z, o) => {
        put(o, base);
        put(o, deep, 0.7 * (1 - smooth(DIAL.y + 46, DIAL.y + 58, y)));
      },
      { gloss: 0.85, sharp: 32 },
    );
    const up: V3 = [Math.sin(-tilt), Math.cos(tilt), 0];
    return [
      {
        f: limb(
          [c[0] - up[0] * 9, c[1] - up[1] * 9, 0],
          [c[0] + up[0] * 2, c[1] + up[1] * 2, 0],
          3.4,
          3.4,
        ),
        mat: brass,
        k: 0,
        bone: b,
      },
      { f: dome, mat: paint, k: 0, bone: b },
      { f: ball([c[0] + up[0] * 18.4, c[1] + up[1] * 18.4, 0], 3.8), mat: brass, k: 0, bone: b },
    ];
  };
  return [
    {
      tag: 'legs',
      c: [0, 18, 4],
      r: 42,
      prims: [-1, 1].flatMap((s): Prim[] => [
        { f: limb([s * 19, 40, 0], [s * 22, 12, 0], 5, 4.4), mat: sleeve, k: 0 },
        { f: egg([s * 24, 8.6, 6], [12.5, 8.6, 16]), mat: shoe, k: 0 },
        { f: egg([s * 24, 3, 6], [13.2, 3, 16.8]), mat: glove, k: 0 },
      ]),
    },
    {
      tag: 'body',
      c: [0, DIAL.y, 0],
      r: 56,
      prims: [
        { f: disc(DIAL.y, R, HALF, 7), mat: face, k: 0, bone: b },
        { f: hoop(DIAL.y, HALF - 2, R - 5.6, 5.4), mat: goldPaint, k: 0.6, bone: b },
      ],
    },
    {
      tag: 'body',
      c: move(b, [0, DIAL.y + 58, 0]),
      r: 46,
      prims: [
        ...bell(-1),
        ...bell(1),
        // the hammer between them
        { f: limb([0, DIAL.y + 44, 0], [0, DIAL.y + 60, 0], 2.6, 2.2), mat: brass, k: 0, bone: b },
        {
          f: limb([-4.6, DIAL.y + 62, 0], [4.6, DIAL.y + 62, 0], 4.4, 4.4),
          mat: brass,
          k: 0.8,
          bone: b,
        },
      ],
    },
    {
      tag: 'arm-l',
      c: [-60, 62, 8],
      r: 38,
      prims: arm(
        [
          [-40, 74, 0],
          [-54, 71, 5],
          [-63, 61, 10],
          [-64, 52, 12],
        ],
        [0.1, -0.98, 0.1],
        [8, -4, 6],
        0.06,
      ),
    },
    {
      tag: 'arm-r',
      c: [62, 96, 8],
      r: 40,
      prims: arm(
        [
          [40, 76, 0],
          [54, 78, 5],
          [63, 89, 9],
          [66, 102, 11],
        ],
        [0.26, 0.96, 0.06],
        [-9.5, 4, 3],
        -0.26,
      ),
    },
  ];
}
