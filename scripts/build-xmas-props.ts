/**
 * The Christmas props' images: the snowman, the reindeer and the fir, sculpted in TypeScript
 * (scripts/xmas-sculpt: signed distance functions) and traced with the finish of the official Pokémon
 * UNITE artwork. Each prop is one atlas with what the page moves on its own (body, arms, scarf,
 * tail, ears) and a run of true 3D head turns, blinks and, for the reindeer, the head going down to
 * the snow; `src/data/xmas-props.json` says where everything is. The page animates them with
 * JavaScript (src/features/hero/propsPose.ts, src/components/hero/propsCanvas.ts).
 *
 *   npm run build:xmas-props                        everything (about 25 minutes)
 *   npm run build:xmas-props -- --only fir --draft  one prop, quick and grainy
 *
 * Build-time only. Re-run it after changing a sculpture. Original designs of the project.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { onScreen } from './xmas-sculpt/render.ts';
import { openStudio, type Picture } from './xmas-sculpt/studio.ts';
import { bobbleAt, SNOWMAN_PIVOTS } from './xmas-sculpt/snowman.ts';
import { earAt, noseAt, tailAt } from './xmas-sculpt/reindeer.ts';
import { groundSvg, MARGIN } from './xmas-sculpt/ground.ts';
import type { Subject } from './xmas-sculpt/worker.ts';
import type { PropAtlas, SpriteRect } from '../src/features/hero/xmasSprites.ts';
import { GROUND } from '../src/features/hero/xmas.ts';

const ROOT = resolve(import.meta.dirname, '..');
const OUT = resolve(ROOT, 'public/xmas');
const DATA = resolve(ROOT, 'src/data/xmas-props.json');
const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const aa = args.includes('--draft') ? 1 : 2;

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Cut {
  pic: Picture;
  box: Box;
  scale: number;
}

const studio = await openStudio();
const shots = async (
  subject: Subject,
  box: Box,
  show: string[],
  cast: string[],
  scale: number,
): Promise<Cut> => ({
  pic: await studio.shoot(subject, { ...box, scale, aa, show, cast }),
  box,
  scale,
});
const shadow = async (subject: Subject, box: Box, cast: string[]): Promise<Cut> => {
  const pic = await studio.shoot(subject, { ...box, scale: 1, aa: 2, show: cast, floor: true });
  // white with the shadow in its alpha (the page tints it with the mode), fading out at the edges
  for (let j = 0; j < pic.height; j++)
    for (let i = 0; i < pic.width; i++) {
      const k = (j * pic.width + i) * 4;
      pic.data.fill(255, k, k + 3);
      const edge = Math.min(i / 14, j / 14, (pic.width - 1 - i) / 70, (pic.height - 1 - j) / 8, 1);
      pic.data[k + 3] = Math.round(pic.data[k + 3]! * edge);
    }
  return { pic, box, scale: 1 };
};
/** Multiplies a cut's alpha by `f(x, y)` (design px). */
const fade = (c: Cut, f: (x: number, y: number) => number): Cut => {
  const { data, width, height } = c.pic;
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const x = c.box.x + (i + 0.5) / c.scale;
      const y = c.box.y + c.box.h - (j + 0.5) / c.scale;
      const k = (j * width + i) * 4 + 3;
      data[k] = Math.round(data[k]! * Math.max(0, Math.min(1, f(x, y))));
    }
  return c;
};

/** Packs the cuts in rows and writes the atlas. */
async function atlas(
  name: string,
  cuts: Record<string, Cut[]>,
  extra: Partial<PropAtlas>,
): Promise<PropAtlas> {
  const all = Object.entries(cuts).flatMap(([key, list]) => list.map((c, i) => ({ key, i, c })));
  const order = [...all].sort((a, b) => b.c.pic.height - a.c.pic.height);
  const limit = Math.max(
    1200,
    Math.ceil(Math.sqrt(all.reduce((s, a) => s + a.c.pic.width * a.c.pic.height, 0)) * 1.1),
  );
  let x = 0;
  let y = 0;
  let row = 0;
  let width = 0;
  const at = new Map<Cut, { x: number; y: number }>();
  for (const { c } of order) {
    if (x + c.pic.width > limit) {
      x = 0;
      y += row + 2;
      row = 0;
    }
    at.set(c, { x, y });
    x += c.pic.width + 2;
    width = Math.max(width, x);
    row = Math.max(row, c.pic.height);
  }
  const height = y + row;
  const file = `${name}.webp`;
  const webp = await sharp({
    create: { width, height, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } },
  })
    .composite(
      all.map(({ c }) => ({
        input: c.pic.data,
        raw: { width: c.pic.width, height: c.pic.height, channels: 4 as const },
        left: at.get(c)!.x,
        top: at.get(c)!.y,
      })),
    )
    .webp({ quality: 76, alphaQuality: 85, effort: 6, smartSubsample: true })
    .toBuffer();
  mkdirSync(OUT, { recursive: true });
  writeFileSync(resolve(OUT, file), webp);
  console.log(`${file}: ${width}×${height} px, ${(webp.length / 1024).toFixed(0)} KB`);
  const sprites: Record<string, SpriteRect[]> = {};
  for (const [key, list] of Object.entries(cuts))
    sprites[key] = list.map((c) => {
      const p = at.get(c)!;
      return [p.x, p.y, c.pic.width, c.pic.height, c.box.x, -(c.box.y + c.box.h), c.box.w, c.box.h];
    });
  return { file, size: [width, height], sprites, points: {}, ...extra };
}

/** Design px from the foot, y down (as the page draws). */
const pt = (p: readonly [number, number, number]): [number, number] => {
  const s = onScreen(p);
  return [Math.round(s.x * 100) / 100, Math.round(-s.y * 100) / 100];
};
const steps = (from: number, step: number, n: number) =>
  Array.from({ length: n }, (_, i) => Math.round((from + step * i) * 1000) / 1000);

async function buildSnowman(): Promise<PropAtlas> {
  const yaws = steps(-0.66, 0.066, 21);
  const man = (yaw: number, blink = false): Subject => ({ prop: 'snowman', pose: { yaw, blink } });
  const S = 2;
  const head: Cut[] = [];
  const blink: Cut[] = [];
  for (const yaw of yaws) {
    // the head with the scarf's turns: a patch that covers the top of the body sprite
    head.push(
      fade(
        await shots(man(yaw), { x: -56, y: 78, w: 140, h: 134 }, ['body'], ['body', 'bobble'], S),
        (_x, y) => (y - 78) / 7,
      ),
    );
    blink.push(
      await shots(
        man(yaw, true),
        { x: -44, y: 122, w: 92, h: 32 },
        ['body'],
        ['body', 'bobble'],
        S,
      ),
    );
  }
  const all = ['body', 'arm-l', 'arm-r', 'scarf', 'bobble'];
  const [bobX, bobY] = pt(bobbleAt(0));
  return atlas(
    'snowman',
    {
      shadow: [await shadow(man(0), { x: -96, y: -24, w: 290, h: 72 }, all)],
      // (with the drift its foot sinks into, which casts no shadow: it is the floor's snow)
      body: [
        await shots(
          man(0),
          { x: -90, y: -16, w: 186, h: 104 },
          ['body', 'drift'],
          ['body', 'drift'],
          S,
        ),
      ],
      head,
      blink,
      'arm-l': [
        await shots(man(0), { x: -96, y: 34, w: 80, h: 76 }, ['arm-l'], ['body', 'arm-l'], S),
      ],
      'arm-r': [
        await shots(man(0), { x: 16, y: 72, w: 78, h: 88 }, ['arm-r'], ['body', 'arm-r'], S),
      ],
      // (its top, in the dark under the knot, fades out)
      scarf: [
        fade(
          await shots(man(0), { x: 2, y: 34, w: 42, h: 80 }, ['scarf'], ['body', 'scarf'], S),
          (_x, y) => (96 - y) / 5,
        ),
      ],
      bobble: [
        await shots(
          man(0),
          { x: Math.round(bobX) - 18, y: -Math.round(bobY) - 18, w: 36, h: 36 },
          ['bobble'],
          ['body', 'bobble'],
          S,
        ),
      ],
    },
    {
      yaws,
      points: {
        'arm-l': [pt(SNOWMAN_PIVOTS['arm-l'])],
        'arm-r': [pt(SNOWMAN_PIVOTS['arm-r'])],
        scarf: [pt(SNOWMAN_PIVOTS.scarf)],
        bobble: yaws.map((y) => pt(bobbleAt(y))),
      },
    },
  );
}

async function buildReindeer(): Promise<PropAtlas> {
  const yaws = steps(-0.8, 0.05, 21);
  const dips = steps(0.065, 0.065, 14);
  const deer = (yaw: number, dip = 0, blink = false): Subject => ({
    prop: 'reindeer',
    pose: { yaw, dip, blink },
  });
  const S = 2;
  const box: Box = { x: -46, y: 20, w: 160, h: 160 };
  // fades into the body sprite at the left and below; the antlers reach over the back, whole
  const patch = (c: Cut) => fade(c, (x, y) => Math.min(y > 106 ? 1 : (x + 24) / 8, (y - 20) / 8));
  const head: Cut[] = [];
  const blink: Cut[] = [];
  const dip: Cut[] = [];
  for (const yaw of yaws) {
    head.push(patch(await shots(deer(yaw), box, ['body'], ['body'], S)));
    blink.push(
      await shots(deer(yaw, 0, true), { x: -12, y: 84, w: 74, h: 44 }, ['body'], ['body'], S),
    );
  }
  for (const d of dips) dip.push(patch(await shots(deer(0, d), box, ['body'], ['body'], S)));
  const all = ['body', 'ear-l', 'ear-r', 'tail'];
  const poses = [...yaws.map((yaw) => ({ yaw, dip: 0 })), ...dips.map((d) => ({ yaw: 0, dip: d }))];
  // each ear in every pose, alone (the page flicks it about its base)
  const ears = async (side: -1 | 1) => {
    const tag = side < 0 ? 'ear-l' : 'ear-r';
    const out: Cut[] = [];
    for (const p of poses) {
      const e = earAt(p, side);
      const [bx, by] = pt(e.base);
      const [tx, ty] = pt(e.tip);
      const at = {
        x: Math.round((bx + tx) / 2) - 22,
        y: Math.round((-by - ty) / 2) - 22,
        w: 44,
        h: 44,
      };
      out.push(await shots(deer(p.yaw, p.dip), at, [tag], ['body', tag], S));
    }
    return out;
  };
  const body = fade(
    await shots(deer(0), { x: -60, y: -16, w: 116, h: 116 }, ['body'], ['body'], S),
    // clear what the head's patch draws, past its faded edges
    (x, y) => (x > -15 && y > 29 ? 0 : 1),
  );
  return atlas(
    'reindeer',
    {
      shadow: [await shadow(deer(0), { x: -72, y: -26, w: 270, h: 72 }, all)],
      body: [body],
      head,
      dip,
      blink,
      'ear-l': await ears(-1),
      'ear-r': await ears(1),
      tail: [await shots(deer(0), { x: -62, y: 50, w: 56, h: 64 }, ['tail'], ['body', 'tail'], S)],
    },
    {
      yaws,
      points: {
        tail: [pt(tailAt())],
        // head turns first, then the dips
        'ear-l': poses.map((p) => pt(earAt(p, -1).base)),
        'ear-r': poses.map((p) => pt(earAt(p, 1).base)),
        nose: poses.map((p) => pt(noseAt(p))),
      },
    },
  );
}

async function buildFir(): Promise<PropAtlas> {
  const tree: Subject = { prop: 'fir' };
  return atlas(
    'fir',
    {
      shadow: [await shadow(tree, { x: -70, y: -22, w: 250, h: 66 }, ['body'])],
      body: [await shots(tree, { x: -58, y: -12, w: 116, h: 172 }, ['body'], ['body'], 1.5)],
    },
    {},
  );
}

/** The flakes the blizzard draws when they are near enough to have a shape. */
async function buildSnow(): Promise<PropAtlas> {
  const box = { x: -26, y: -26, w: 52, h: 52 };
  const one = async (kind: number): Promise<Cut> => ({
    pic: await studio.shoot(
      { prop: 'flake', kind },
      { ...box, scale: 2, aa: aa + 1, show: ['body'], adrift: true },
    ),
    box,
    scale: 2,
  });
  return atlas(
    'snow',
    { crystal: [await one(0), await one(1)], tuft: [await one(2), await one(3)] },
    {},
  );
}

/** The masses of the avalanche that brings the winter. */
async function buildPuffs(): Promise<PropAtlas> {
  const box = { x: -106, y: -106, w: 212, h: 212 };
  const one = async (kind: number): Promise<Cut> => ({
    pic: await studio.shoot(
      { prop: 'puff', kind },
      { ...box, scale: 1.5, aa: aa + 1, show: ['body'], adrift: true },
    ),
    box,
    scale: 1.5,
  });
  return atlas('puffs', { puff: [await one(0), await one(1), await one(2)] }, {});
}

/** The floor: one period of it, in one strip the page repeats (features/hero/xmas.ts GROUND). */
async function buildGround() {
  const width = Math.round(GROUND.period * GROUND.scale);
  const height = Math.round((GROUND.above + GROUND.below) * GROUND.scale);
  const margin = MARGIN * GROUND.scale;
  const drawn = groundSvg(width + 2 * margin, height, GROUND.flat);
  const webp = await sharp(Buffer.from(drawn))
    .extract({ left: margin, top: 0, width, height })
    .webp({ quality: 86, alphaQuality: 92, effort: 6, smartSubsample: true })
    .toBuffer();
  mkdirSync(OUT, { recursive: true });
  writeFileSync(resolve(OUT, 'ground.webp'), webp);
  console.log(`ground.webp: ${width}×${height} px, ${(webp.length / 1024).toFixed(0)} KB`);
}

const started = Date.now();
const data = (existsSync(DATA) ? JSON.parse(readFileSync(DATA, 'utf8')) : {}) as Record<
  string,
  PropAtlas
>;
for (const [name, make] of [
  ['fir', buildFir],
  ['snowman', buildSnowman],
  ['reindeer', buildReindeer],
  ['snow', buildSnow],
  ['puffs', buildPuffs],
] as const) {
  if (only && only !== name) continue;
  data[name] = await make();
  writeFileSync(DATA, `${JSON.stringify(data)}\n`); // after each one: a long run can be cut short
}
if (!only || only === 'ground') await buildGround();
console.log(`done in ${Math.round((Date.now() - started) / 1000)} s`);
await studio.close();
