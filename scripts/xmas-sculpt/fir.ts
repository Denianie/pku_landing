import { egg, limb, rgb, smooth, tuft, turned, type Group, type Prim, type V3 } from './sdf.ts';
import { painted, put, snow, solid } from './materials.ts';

/** A young fir: pointed boughs in five whorls that sweep up at the tip, each with its own snow. */
export function fir(): Group[] {
  const deep = rgb('#17604f');
  const leaf = rgb('#2fa374');
  const green = painted(
    (x, y, z, o) => {
      put(o, deep);
      const reach = 46 * (1 - (y - 16) / 150);
      put(o, leaf, smooth(0.35, 0.85, Math.hypot(x, z) / Math.max(7, reach)));
    },
    { gloss: 0.08, sharp: 12 },
  );
  const white = snow();
  const prims: Prim[] = [
    { f: limb([0, 0, 0], [0, 40, 0], 6.5, 5), mat: solid('#84513a'), k: 0 },
    { f: limb([0, 40, 0], [0, 150, 0], 13, 2.4), mat: green, k: 3 },
  ];
  const caps: Prim[] = [];
  const whorls: [y: number, reach: number, n: number, turn: number][] = [
    [30, 47, 8, 0.2],
    [54, 40, 8, 0.7],
    [79, 32, 7, 0.3],
    [103, 23, 6, 0.8],
    [124, 14, 5, 0.2],
  ];
  for (const [y, reach, n, turn] of whorls)
    for (let i = 0; i < n; i++) {
      const a = ((i + turn) / n) * Math.PI * 2;
      const at = (r: number, h: number): V3 => [Math.sin(a) * r, y + h, Math.cos(a) * r];
      prims.push({
        f: tuft(
          [at(3, 20), at(reach * 0.5, 9), at(reach * 0.82, 0), at(reach * 1.06, 3)],
          reach * 0.3,
          4,
        ),
        mat: green,
        k: 2.4,
      });
      caps.push({
        f: turned(
          at(reach * 0.56, reach * 0.23 + 6),
          [0.62, a, 0],
          egg([0, 0, 0], [reach * 0.2 + 1.5, 3.6, reach * 0.3 + 1.5]),
        ),
        mat: white,
        k: 0.6,
      });
    }
  caps.push({ f: egg([0, 150, 0], [4.6, 6, 4.6]), mat: white, k: 2 });
  return [{ tag: 'body', c: [0, 78, 0], r: 90, prims: [...prims, ...caps] }];
}
