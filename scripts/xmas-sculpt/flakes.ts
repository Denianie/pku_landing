import { ball, egg, limb, turned, type Dist, type Group, type Prim, type V3 } from './sdf.ts';
import { snow, solid } from './materials.ts';

/**
 * The flakes near enough to have a shape, with the figures' finish: 0–1 plump six-armed crystals seen
 * at a slant, 2–3 tufts of snow. About 40 px across.
 */
export function flake(kind: number): Group[] {
  // a little whiter than the figures' snow: they are small and fall over the mode's colour
  const white = { ...snow(), paint: solid('#fcfdff').paint };
  if (kind >= 2) {
    const puffs: [number, number, number, number][] =
      kind === 2
        ? [
            [0, 0, 0, 14],
            [5, 4, 2, 11],
            [-6, 1, 2, 11.5],
            [1, -6, 2, 11],
          ]
        : [
            [0, 0, 0, 13.5],
            [-5, -3, 2, 11],
            [5, 1, 2, 11.5],
            [-1, 6, 1, 11],
          ];
    return [
      {
        tag: 'body',
        c: [0, 0, 0],
        r: 26,
        prims: puffs.map(([x, y, z, r]): Prim => ({ f: ball([x, y, z], r), mat: white, k: 7 })),
      },
    ];
  }
  const tilt: V3 = kind === 0 ? [-0.35, 0.3, 0.1] : [0.3, -0.45, 0.35];
  const about = (f: Dist) => turned([0, 0, 0], tilt, f);
  const prims: Prim[] = [{ f: about(egg([0, 0, 0], [6.5, 6.5, 4.6])), mat: white, k: 0 }];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 2;
    const p = (r: number, side = 0): V3 => [
      Math.cos(a) * r - Math.sin(a) * side,
      Math.sin(a) * r + Math.cos(a) * side,
      0,
    ];
    prims.push({ f: about(limb(p(0), p(18), 3.4, 2.7)), mat: white, k: 2 });
    for (const s of [-1, 1])
      prims.push({ f: about(limb(p(10), p(14.5, s * 5.2), 2.5, 2.1)), mat: white, k: 1.6 });
  }
  return [{ tag: 'body', c: [0, 0, 0], r: 25, prims }];
}

/**
 * The rolling masses of the avalanche that brings the winter (src/components/hero/winterArrival.ts):
 * heaped lobes of snow, about 200 px across, each one lit from the same side wherever it rolls.
 */
export function puff(kind: number): Group[] {
  const white = { ...snow(), paint: solid('#f1f4fd').paint };
  // lobes over a core: [angle, distance, size, depth]
  const lobes: [number, number, number, number][] = [
    [
      [0.2, 46, 43, 16],
      [1.05, 50, 38, 4],
      [1.95, 46, 45, 14],
      [2.85, 50, 37, 2],
      [3.75, 47, 42, 16],
      [4.6, 50, 36, 6],
      [5.45, 48, 41, 10],
      [1.5, 12, 36, 46],
      [4.2, 22, 30, 48],
    ],
    [
      [0.7, 48, 45, 10],
      [1.6, 52, 35, 14],
      [2.4, 47, 42, 4],
      [3.3, 50, 43, 14],
      [4.25, 50, 37, 12],
      [5.1, 47, 43, 4],
      [6.0, 52, 35, 12],
      [0.1, 16, 33, 48],
      [2.7, 20, 35, 46],
    ],
    [
      [0.4, 50, 39, 12],
      [1.3, 46, 46, 8],
      [2.3, 51, 36, 14],
      [3.1, 46, 43, 6],
      [4.0, 51, 38, 14],
      [4.95, 46, 45, 10],
      [5.85, 51, 35, 4],
      [0.9, 20, 33, 47],
      [3.6, 15, 36, 46],
    ],
  ][kind]! as [number, number, number, number][];
  return [
    {
      tag: 'body',
      c: [0, 0, 8],
      r: 112,
      prims: [
        { f: ball([0, 0, 0], 60), mat: white, k: 0 },
        ...lobes.map(([a, d, r, z]): Prim => ({
          f: ball([Math.cos(a) * d, Math.sin(a) * d, z], r),
          mat: white,
          k: 9,
        })),
      ],
    },
  ];
}
