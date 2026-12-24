/**
 * The Christmas card's pieces (components/hero/XmasCard.tsx, 2026-12-24): the garland with its bow and
 * the two baubles, sculpted and traced like the other winter props (scripts/xmas-sculpt), and the
 * lettering, drawn stroke by stroke (scripts/xmas-lettering.ts). Original designs of the project.
 *
 *   npm run build:xmas-card              everything (about two and a half minutes)
 *   npm run build:xmas-card -- --draft   quick and grainy;  --only letters | garland | baubles
 *
 * Build-time only: writes public/xmas/card-*.webp and src/data/xmas-lettering.json.
 */
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { openStudio, type Picture } from './xmas-sculpt/studio.ts';
import { write } from './xmas-lettering.ts';

const ROOT = resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const aa = args.includes('--draft') ? 1 : 2;
const wants = (what: string) => !only || only === what;

/** The artwork's thin outline, in a deep tone of whatever it borders (`r` px wide). */
function outlined({ data, width, height }: Picture, r: number): Picture {
  const out = Buffer.from(data);
  const R = Math.ceil(r) + 1;
  for (let j = 0; j < height; j++)
    for (let i = 0; i < width; i++) {
      const k = (j * width + i) * 4;
      const a = data[k + 3]! / 255;
      if (a > 0.99) continue;
      let near = 1e9;
      let at = -1;
      for (let v = Math.max(0, j - R); v <= Math.min(height - 1, j + R); v++)
        for (let u = Math.max(0, i - R); u <= Math.min(width - 1, i + R); u++) {
          const q = (v * width + u) * 4;
          if (data[q + 3]! < 128) continue;
          const d = Math.hypot(u - i, v - j);
          if (d < near) {
            near = d;
            at = q;
          }
        }
      if (at < 0) continue;
      const line = Math.min(1, Math.max(0, r + 0.5 - near));
      const alpha = a + line * (1 - a);
      if (alpha <= 0) continue;
      const ink = [0.36, 0.3, 0.42];
      for (let c = 0; c < 3; c++)
        out[k + c] = Math.round(
          (data[k + c]! * a + data[at + c]! * ink[c]! * line * (1 - a)) / alpha,
        );
      out[k + 3] = Math.round(alpha * 255);
    }
  return { data: out, width, height };
}

async function save(name: string, pic: Picture) {
  const webp = await sharp(pic.data, {
    raw: { width: pic.width, height: pic.height, channels: 4 },
  })
    .webp({ quality: 80, alphaQuality: 88, effort: 6, smartSubsample: true })
    .toBuffer();
  writeFileSync(resolve(ROOT, 'public/xmas', `${name}.webp`), webp);
  console.log(`${name}.webp: ${pic.width}×${pic.height} px, ${(webp.length / 1024).toFixed(0)} KB`);
}

const started = Date.now();
if (wants('letters')) {
  /** Two lines in one drawing: the second under the first, moved `dx`, `dy`. */
  const card = (first: string, second: string, dx: number, dy: number) => {
    const lines = [write(first), write(second)].map((w, i) => ({
      ...w,
      at: i ? [dx, dy] : [0, 0],
    }));
    const x0 = Math.min(...lines.map((l) => l.box[0] + l.at[0]!));
    const y0 = Math.min(...lines.map((l) => l.box[1] + l.at[1]!));
    const x1 = Math.max(...lines.map((l) => l.box[0] + l.box[2] + l.at[0]!));
    const y1 = Math.max(...lines.map((l) => l.box[1] + l.box[3] + l.at[1]!));
    return {
      box: [x0, y0, x1 - x0, y1 - y0],
      lines: lines.map(({ d, pen, at }) => ({ d, pen, at })),
    };
  };
  const json = JSON.stringify({
    es: card('¡Feliz', 'Navidad!', 60, 244),
    en: card('Merry', 'Christmas!', -240, 246),
  });
  writeFileSync(resolve(ROOT, 'src/data/xmas-lettering.json'), `${json}\n`);
  console.log(`xmas-lettering.json: ${(json.length / 1024).toFixed(1)} KB`);
}
if (wants('garland') || wants('baubles')) {
  const studio = await openStudio();
  const jobs: Promise<void>[] = [];
  if (wants('garland'))
    jobs.push(
      studio
        .shoot(
          { prop: 'garland' },
          { x: -224, y: -88, w: 448, h: 148, scale: 2.4, aa, show: ['bough', 'bow'], adrift: true },
        )
        .then((p) => save('card-garland', outlined(p, 2.6))),
    );
  if (wants('baubles'))
    for (const kind of ['purple', 'orange'] as const)
      jobs.push(
        studio
          .shoot(
            { prop: 'bauble', kind },
            { x: -28, y: -72, w: 56, h: 74, scale: 3, aa, show: ['body'], adrift: true },
          )
          .then((p) => save(`card-bauble-${kind}`, outlined(p, 3))),
      );
  await Promise.all(jobs);
  await studio.close();
}
console.log(`done in ${Math.round((Date.now() - started) / 1000)} s`);
