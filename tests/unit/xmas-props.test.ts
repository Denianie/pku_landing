/**
 * The winter props' motion (features/hero/propsPose.ts), their sprite data (src/data/xmas-props.json,
 * npm run build:xmas-props) and the podium's snow (features/stage3d/snow-rim.ts).
 */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import data from '@/data/xmas-props.json';
import {
  createPropsActor,
  HOP_TIME,
  hopPose,
  LOOK,
  LOOK_STEP,
  type PropsPose,
} from '@/features/hero/propsPose';
import sharp from 'sharp';
import { FLOATERS } from '@/features/hero/stage';
import { ARCH, GROUND, PROP_BOX, PROPS, XMAS_FLOATERS, type PropName } from '@/features/hero/xmas';
import type { PropAtlas } from '@/features/hero/xmasSprites';
import { rimSection, rimShape } from '@/features/stage3d/snow-rim';

const atlas = data as unknown as Record<PropName, PropAtlas>;

/** Runs the actor for `seconds` at 60 fps and returns every pose. */
const run = (
  actor: ReturnType<typeof createPropsActor>,
  from: number,
  seconds: number,
  pointer: { x: number; y: number } | null = null,
  wind = 60,
) => {
  const out: PropsPose[] = [];
  for (let t = from; t < from + seconds; t += 1 / 60)
    out.push(actor.update(t, 1 / 60, wind, pointer, false));
  return out;
};

describe('hop', () => {
  it('crouches, rises to its height and lands back at rest', () => {
    expect(hopPose(-1, 30)).toEqual({ hop: 0, sx: 1, sy: 1 });
    expect(hopPose(0.1 - 1e-6, 30).sy).toBeLessThan(0.92);
    expect(hopPose(0.1 + HOP_TIME / 2, 30).hop).toBeCloseTo(30);
    expect(hopPose(0.1 + HOP_TIME + 0.01, 30).sy).toBeLessThan(0.95);
    expect(hopPose(2, 30)).toEqual({ hop: 0, sx: 1, sy: 1 });
  });
});

describe('props on their own', () => {
  const poses = run(createPropsActor(), 0, 60);
  it('keep every pose inside what the sprites cover', () => {
    for (const { snowman: s, reindeer: r } of poses) {
      expect(s.look).toBeGreaterThanOrEqual(LOOK.snowman[0]);
      expect(s.look).toBeLessThanOrEqual(LOOK.snowman[1]);
      expect(r.look).toBeGreaterThanOrEqual(LOOK.reindeer[0]);
      expect(r.look).toBeLessThanOrEqual(LOOK.reindeer[1]);
      expect(r.dip).toBeGreaterThanOrEqual(0);
      expect(r.dip).toBeLessThanOrEqual(1);
      for (const v of [s.armL, s.armR, s.scarf, s.bobble, r.earL, r.earR, r.tail])
        expect(Math.abs(v)).toBeLessThan(1.3);
    }
  });
  it('are alive: they look around, blink, wave and sniff the snow', () => {
    const looks = poses.map((p) => p.snowman.look);
    expect(Math.max(...looks) - Math.min(...looks)).toBeGreaterThan(0.4);
    expect(poses.some((p) => p.snowman.shut)).toBe(true);
    expect(poses.filter((p) => p.snowman.shut).length / poses.length).toBeLessThan(0.1);
    const arm = poses.map((p) => p.snowman.armR);
    expect(Math.max(...arm) - Math.min(...arm)).toBeGreaterThan(0.35);
    expect(Math.max(...poses.map((p) => p.reindeer.dip))).toBeGreaterThan(0.98);
    expect(poses.some((p) => p.reindeer.breath < 1)).toBe(true);
  });
  it('the reindeer lowers its head facing forward (the sprites of that move)', () => {
    for (const { reindeer: r } of poses)
      if (r.dip > 0.02) expect(Math.abs(r.look)).toBeLessThan(0.26);
  });
  it('move smoothly: no jumps from frame to frame', () => {
    for (let i = 1; i < poses.length; i++) {
      const [a, b] = [poses[i - 1]!, poses[i]!];
      expect(Math.abs(b.snowman.look - a.snowman.look)).toBeLessThan(0.06);
      expect(Math.abs(b.reindeer.dip - a.reindeer.dip)).toBeLessThan(0.08);
      expect(Math.abs(b.snowman.scarf - a.snowman.scarf)).toBeLessThan(0.05);
    }
  });
  it('rest on a head turn that has its own sprite (a face between two would look double)', () => {
    const actor = createPropsActor();
    const last = run(actor, 0, 1.1, { x: 1000, y: 500 }).at(-1)!.snowman.look;
    const settled = run(actor, 1.1, 2, { x: 1000, y: 500 }).at(-1)!.snowman.look;
    expect(settled).toBeLessThan(-0.2); // towards the pointer, on its left
    expect(Math.abs(settled - last)).toBeLessThan(0.02);
    const step = settled / LOOK_STEP.snowman;
    expect(Math.abs(step - Math.round(step))).toBeLessThan(0.05);
  });
});

describe('props and the visitor', () => {
  it('a tap makes the one under it hop with happy closed eyes, and only that one', () => {
    const actor = createPropsActor();
    run(actor, 0, 1);
    const s = PROPS.snowman;
    expect(actor.tap(s.x, s.y - 100 * s.k, false)).toBe(true);
    const after = run(actor, 1, 0.6);
    expect(Math.max(...after.map((p) => p.snowman.hop))).toBeGreaterThan(20);
    expect(after[20]!.snowman.shut).toBe(true);
    expect(Math.max(...after.map((p) => p.reindeer.hop))).toBe(0);
    expect(actor.tap(720, 300, false)).toBe(false);
  });
  it('on phones only the snowman answers, at its narrow spot', () => {
    const actor = createPropsActor();
    run(actor, 0, 0.2);
    const n = PROPS.snowman.narrow;
    expect(actor.tap(n.x, n.y - 80 * n.k, true)).toBe(true);
    expect(actor.tap(PROPS.reindeer.x, PROPS.reindeer.y - 80, true)).toBe(false);
  });
  it('GENERAR: everyone hops, the snowman throws its arms up, the firs shake', () => {
    const actor = createPropsActor();
    run(actor, 0, 1);
    actor.cheer();
    const after = run(actor, 1, 1.5);
    expect(Math.max(...after.map((p) => p.snowman.hop))).toBeGreaterThan(20);
    expect(Math.max(...after.map((p) => p.reindeer.hop))).toBeGreaterThan(20);
    // (the right arm rests up already; the left one comes from down and out)
    expect(Math.max(...after.map((p) => p.snowman.armL))).toBeGreaterThan(1.5);
    expect(Math.max(...after.map((p) => Math.abs(p.firs[0]!)))).toBeGreaterThan(6);
  });
  it('a gust lifts the scarf and bends the firs', () => {
    const calm = run(createPropsActor(), 0, 3, null, 30).at(-1)!;
    const gust = run(createPropsActor(), 0, 3, null, 220).at(-1)!;
    expect(gust.snowman.scarf).toBeGreaterThan(calm.snowman.scarf + 0.4);
    expect(gust.firs[0]!).toBeGreaterThan(calm.firs[0]! + 8);
  });
});

describe('sprites', () => {
  it('each atlas is there, with a sprite and an anchor for every pose', () => {
    for (const name of ['snowman', 'reindeer', 'fir'] as const)
      expect(existsSync(resolve('public/xmas', atlas[name].file))).toBe(true);
    for (const name of ['snowman', 'reindeer'] as const) {
      const { yaws, sprites } = atlas[name];
      expect(yaws![0]).toBeCloseTo(LOOK[name][0]);
      expect(yaws!.at(-1)).toBeCloseTo(LOOK[name][1]);
      expect(yaws![1]! - yaws![0]!).toBeCloseTo(LOOK_STEP[name]);
      expect(yaws!.some((y) => Math.abs(y) < 1e-6)).toBe(true);
      expect(sprites.head).toHaveLength(yaws!.length);
      expect(sprites.blink).toHaveLength(yaws!.length);
    }
    expect(atlas.snowman.points.bobble).toHaveLength(atlas.snowman.yaws!.length);
    const poses = atlas.reindeer.yaws!.length + atlas.reindeer.sprites.dip!.length;
    for (const key of ['ear-l', 'ear-r', 'nose'])
      expect(atlas.reindeer.points[key]).toHaveLength(poses);
    for (const key of ['ear-l', 'ear-r']) expect(atlas.reindeer.sprites[key]).toHaveLength(poses);
  });
  it('fit in their canvases, with room for the tallest hop', () => {
    for (const name of ['snowman', 'reindeer', 'fir'] as const) {
      const b = PROP_BOX[name];
      for (const [key, list] of Object.entries(atlas[name].sprites))
        for (const [, , , , x, y, w, h] of list) {
          expect(x, `${name} ${key}`).toBeGreaterThanOrEqual(b.x - 8);
          expect(x + w, `${name} ${key}`).toBeLessThanOrEqual(b.x + b.w + 1);
          expect(
            y - (key === 'shadow' || name === 'fir' ? 0 : 32),
            `${name} ${key}`,
          ).toBeGreaterThanOrEqual(b.y);
          expect(y + h, `${name} ${key}`).toBeLessThanOrEqual(b.y + b.h + 1);
        }
    }
  });
});

describe('snow on the podium', () => {
  const R = 205;
  const shape = rimShape();
  it('closes on itself and is uneven, like real snow', () => {
    expect(shape.width(0)).toBeCloseTo(shape.width(Math.PI * 2));
    const widths = Array.from({ length: 200 }, (_, i) => shape.width((i / 200) * Math.PI * 2));
    expect(Math.min(...widths)).toBeGreaterThan(6);
    expect(Math.max(...widths) / Math.min(...widths)).toBeGreaterThan(2);
  });
  it('lies on the top, covers the edge and never hangs below the podium (19 px thick)', () => {
    for (let a = 0; a < Math.PI * 2; a += 0.05) {
      const s = rimSection(shape, R, a);
      expect(Math.max(...s.map(([, y]) => y))).toBeGreaterThan(3);
      expect(Math.max(...s.map(([r]) => r))).toBeGreaterThan(R);
      expect(Math.min(...s.map(([, y]) => y))).toBeGreaterThan(-19);
      expect(s[0]![1]).toBeLessThanOrEqual(0); // it starts at the surface, no gap
    }
  });
});

describe('one in, one out', () => {
  it('the arch leaves the floor to the reindeer and the snowman', () => {
    expect(XMAS_FLOATERS.length).toBeLessThan(FLOATERS.length);
    for (const arch of ARCH)
      for (const p of [PROPS.snowman, PROPS.reindeer])
        expect(arch.cy + arch.w / 2).toBeLessThan(p.y - 210 * p.k);
  });
});

describe('snowy floor', () => {
  it('its strip has the size the page repeats it at, and both ends meet', async () => {
    const image = sharp(resolve('public/xmas/ground.webp'));
    const { data, info } = await image.ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    expect(info.width).toBe(GROUND.period * GROUND.scale);
    expect(info.height).toBe((GROUND.above + GROUND.below) * GROUND.scale);
    let worst = 0;
    for (let y = 0; y < info.height; y++)
      for (let k = 0; k < 4; k++) {
        const a = data[y * info.width * 4 + k]!;
        const b = data[(y * info.width + info.width - 1) * 4 + k]!;
        // (transparent pixels have no colour to compare)
        if (k === 3 || data[y * info.width * 4 + 3]! > 200)
          worst = Math.max(worst, Math.abs(a - b));
      }
    expect(worst).toBeLessThan(40);
  });
});
