/**
 * The New Year's images (2026-12-30): the clock, the confetti cannon, the volcano, the suitcase and the
 * golden foil digits, sculpted in TypeScript (scripts/sculpt: signed distance functions) and traced
 * with the finish of the official Pokémon UNITE artwork. Each prop is one atlas with what the page moves
 * on its own (the clock's turns, blinks and arms; the cannon's barrel and wheels);
 * `src/data/party-props.json` says where everything is. The page animates them with JavaScript
 * (src/features/hero/partyPose.ts, src/components/hero/partyCanvas.ts).
 *
 *   npm run build:party                        everything (about six minutes)
 *   npm run build:party -- --only clock --draft  one prop, quick and grainy
 *
 * Build-time only. Re-run it after changing a sculpture. Original designs of the project.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { write } from './lettering.ts';
import { floorSvg, FLOOR_MARGIN } from './sculpt/floor.ts';
import { AXLE, MUZZLE } from './sculpt/party.ts';
import { CLOCK_PIVOTS } from './sculpt/clock.ts';
import { outlined } from './sculpt/outline.ts';
import { onScreen } from './sculpt/render.ts';
import { openStudio, type Picture } from './sculpt/studio.ts';
import type { Subject } from './sculpt/worker.ts';
import type { PropAtlas, SpriteRect } from '../src/features/hero/sprites.ts';
import { FLOOR } from '../src/features/hero/newyear.ts';

const ROOT = resolve(import.meta.dirname, '..');
const OUT = resolve(ROOT, 'public/party');
const DATA = resolve(ROOT, 'src/data/party-props.json');
const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const aa = args.includes('--draft') ? 1 : 2;
mkdirSync(OUT, { recursive: true });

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
  scale = 2,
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
      const edge = Math.min(i / 14, j / 14, (pic.width - 1 - i) / 60, (pic.height - 1 - j) / 8, 1);
      pic.data[k + 3] = Math.round(pic.data[k + 3]! * edge);
    }
  return { pic, box, scale: 1 };
};

/** Packs the cuts in rows and writes the atlas. */
async function atlas(
  name: string,
  cuts: Record<string, Cut[]>,
  extra: Partial<PropAtlas> = {},
): Promise<PropAtlas> {
  const all = Object.values(cuts).flat();
  const order = [...all].sort((a, b) => b.pic.height - a.pic.height);
  const limit = Math.max(
    ...all.map((c) => c.pic.width),
    Math.ceil(Math.sqrt(all.reduce((s, c) => s + c.pic.width * c.pic.height, 0)) * 1.15),
  );
  let x = 0;
  let y = 0;
  let row = 0;
  let width = 0;
  const at = new Map<Cut, { x: number; y: number }>();
  for (const c of order) {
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
      all.map((c) => ({
        input: c.pic.data,
        raw: { width: c.pic.width, height: c.pic.height, channels: 4 as const },
        left: at.get(c)!.x,
        top: at.get(c)!.y,
      })),
    )
    .webp({ quality: 78, alphaQuality: 88, effort: 6, smartSubsample: true })
    .toBuffer();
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

async function buildClock(): Promise<PropAtlas> {
  const yaws = Array.from({ length: 17 }, (_, i) => Math.round((i - 8) * 75) / 1000);
  const man = (yaw: number, blink = false): Subject => ({ prop: 'clock', pose: { yaw, blink } });
  const all = ['legs', 'body', 'arm-l', 'arm-r'];
  const solidParts = ['legs', 'body'];
  const [legs, armL, armR, dark, body, blink] = await Promise.all([
    shots(man(0), { x: -44, y: -10, w: 88, h: 56 }, ['legs'], solidParts),
    shots(man(0), { x: -82, y: 28, w: 52, h: 58 }, ['arm-l'], ['body', 'arm-l']),
    shots(man(0), { x: 32, y: 62, w: 56, h: 72 }, ['arm-r'], ['body', 'arm-r']),
    shadow(man(0), { x: -92, y: -26, w: 268, h: 74 }, all),
    Promise.all(
      yaws.map((y) => shots(man(y), { x: -56, y: 28, w: 112, h: 128 }, ['body'], ['body'])),
    ),
    Promise.all(
      yaws.map((y) => shots(man(y, true), { x: -36, y: 68, w: 72, h: 30 }, ['body'], ['body'])),
    ),
  ]);
  return atlas(
    'clock',
    { shadow: [dark], legs: [legs], body, blink, 'arm-l': [armL], 'arm-r': [armR] },
    {
      yaws,
      points: { 'arm-l': [pt(CLOCK_PIVOTS['arm-l'])], 'arm-r': [pt(CLOCK_PIVOTS['arm-r'])] },
    },
  );
}

async function buildCannon(): Promise<PropAtlas> {
  const it: Subject = { prop: 'cannon' };
  const all = ['back', 'barrel', 'wheel'];
  const [dark, back, barrel, wheel] = await Promise.all([
    shadow(it, { x: -60, y: -26, w: 250, h: 74 }, all),
    shots(it, { x: -36, y: -14, w: 72, h: 72 }, ['back'], all),
    shots(it, { x: -46, y: -6, w: 122, h: 128 }, ['barrel'], ['barrel', 'wheel']),
    shots(it, { x: -36, y: -14, w: 72, h: 72 }, ['wheel'], ['wheel', 'barrel']),
  ]);
  return atlas(
    'cannon',
    { shadow: [dark], back: [back], barrel: [barrel], wheel: [wheel] },
    {
      points: {
        axle: [pt(AXLE)],
        muzzle: [pt(MUZZLE)],
        hub: [pt([0, 24.5, 25]), pt([0, 24.5, -25])],
      },
    },
  );
}

const plain = async (prop: 'volcano' | 'suitcase', box: Box, floor: Box) => {
  const [dark, body] = await Promise.all([
    shadow({ prop }, floor, ['body']),
    shots({ prop }, box, ['body'], ['body']),
  ]);
  return atlas(prop, { shadow: [dark], body: [body] });
};

/** One picture of its own, outlined, in the air (no shadow). */
async function picture(
  name: string,
  subject: Subject,
  box: Box,
  scale: number,
  line: number,
  ink?: readonly [number, number, number],
) {
  const pic = outlined(
    await studio.shoot(subject, { ...box, scale, aa, show: ['body'], adrift: true }),
    line,
    ink,
  );
  const webp = await sharp(pic.data, {
    raw: { width: pic.width, height: pic.height, channels: 4 },
  })
    .webp({ quality: 80, alphaQuality: 88, effort: 6, smartSubsample: true })
    .toBuffer();
  writeFileSync(resolve(OUT, `${name}.webp`), webp);
  console.log(`${name}.webp: ${pic.width}×${pic.height} px, ${(webp.length / 1024).toFixed(0)} KB`);
}
/** The digits: for the arch and the card, and bigger ones for the countdown. */
const buildDigits = () =>
  Promise.all(
    [
      ...[0, 2, 7].map((n) => ({ n, name: `digit-${n}`, scale: 3 })),
      ...[1, 2, 3].map((n) => ({ n, name: `count-${n}`, scale: 5 })),
    ].map(({ n, name, scale }) =>
      // (gold borders in its own brown, not in a dark one)
      picture(
        name,
        { prop: 'digit', n },
        { x: -46, y: -62, w: 92, h: 120 },
        scale,
        scale * 0.75,
        [0.62, 0.44, 0.3],
      ),
    ),
  );
/** The balloons tied to the machine's corners. */
const buildBunches = () =>
  Promise.all(
    (['purple', 'orange'] as const).map((kind) =>
      picture(
        `bunch-${kind}`,
        { prop: 'bunch', kind },
        { x: kind === 'purple' ? -130 : -10, y: -4, w: 140, h: 222 },
        2,
        1.3,
        [0.5, 0.42, 0.56],
      ),
    ),
  );

/** What lies on the floor: one period of paper and streamers the page repeats (newyear.ts FLOOR). */
async function buildFloor() {
  const width = Math.round(FLOOR.period * FLOOR.scale);
  const height = Math.round(FLOOR.tall * FLOOR.scale);
  const margin = FLOOR_MARGIN * FLOOR.scale;
  const webp = await sharp(Buffer.from(floorSvg(width + 2 * margin, height)))
    .extract({ left: margin, top: 0, width, height })
    .webp({ quality: 84, alphaQuality: 90, effort: 6, smartSubsample: true })
    .toBuffer();
  writeFileSync(resolve(OUT, 'floor.webp'), webp);
  console.log(`floor.webp: ${width}×${height} px, ${(webp.length / 1024).toFixed(0)} KB`);
}

/** The card's lettering: words in one drawing, each moved to its place. */
function buildLetters() {
  const card = (...words: [word: string, x: number, y: number][]) => {
    const lines = words.map(([word, x, y]) => ({ ...write(word), at: [x, y] as const }));
    const x0 = Math.min(...lines.map((l) => l.box[0] + l.at[0]));
    const y0 = Math.min(...lines.map((l) => l.box[1] + l.at[1]));
    const x1 = Math.max(...lines.map((l) => l.box[0] + l.box[2] + l.at[0]));
    const y1 = Math.max(...lines.map((l) => l.box[1] + l.box[3] + l.at[1]));
    return {
      box: [x0, y0, x1 - x0, y1 - y0],
      lines: lines.map(({ d, pen, at }) => ({ d, pen, at })),
    };
  };
  const json = JSON.stringify({
    es: card(['¡Feliz', 60, 0], ['Año', -190, 262], ['Nuevo!', 262, 262]),
    en: card(['Happy', -110, 0], ['New', -150, 312], ['Year!', 372, 312]),
  });
  writeFileSync(resolve(ROOT, 'src/data/card-lettering.json'), `${json}\n`);
  console.log(`card-lettering.json: ${(json.length / 1024).toFixed(1)} KB`);
}

const started = Date.now();
const data = (existsSync(DATA) ? JSON.parse(readFileSync(DATA, 'utf8')) : {}) as Record<
  string,
  PropAtlas
>;
const wants = (name: string) => !only || only === name;
await Promise.all([
  ...(
    [
      ['clock', buildClock],
      ['cannon', buildCannon],
      [
        'volcano',
        () => plain('volcano', { x: -32, y: -10, w: 64, h: 66 }, { x: -44, y: -20, w: 170, h: 52 }),
      ],
      [
        'suitcase',
        () =>
          plain('suitcase', { x: -50, y: -12, w: 100, h: 90 }, { x: -62, y: -24, w: 220, h: 64 }),
      ],
    ] as const
  )
    .filter(([name]) => wants(name))
    .map(async ([name, make]) => {
      data[name] = await make();
    }),
  wants('digits') ? buildDigits() : null,
  wants('bunches') ? buildBunches() : null,
  wants('floor') ? buildFloor() : null,
  wants('letters') ? buildLetters() : null,
]);
writeFileSync(DATA, `${JSON.stringify(data)}\n`);
console.log(`done in ${Math.round((Date.now() - started) / 1000)} s`);
await studio.close();
