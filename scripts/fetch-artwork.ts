/**
 * Downloads the artwork selected in docs/research/artwork-sources.json into assets-src/pokemon/
 * and writes assets-src/pokemon/licenses.json (source + rights notice per file).
 *
 *   npx tsx --tsconfig tsconfig.node.json scripts/fetch-artwork.ts [--only id1,id2] [--force]
 *
 * Polite: sequential, 400 ms between requests, identifying User-Agent. Each response must be a
 * real PNG under 25 MB. Official pokemonunite.jp renders carry a name banner at the bottom; it is
 * cropped away here (see BANNER_CROP). Rights: all artwork © Nintendo / Creatures / GAME FREAK /
 * The Pokémon Company — no redistribution license; used at the project owner's discretion.
 */
import sharp from 'sharp';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

interface Candidate {
  source: string;
  kind: string;
  url: string;
  page?: string;
  width: number;
  height: number;
}
interface Row {
  id: string;
  name: string;
  primary: Candidate | null;
}

const UA = 'UNITE-Spin/0.1 (community fan tool; artwork fetch)';
const RIGHTS =
  '© Nintendo / Creatures Inc. / GAME FREAK inc. / The Pokémon Company. No redistribution license; non-commercial fan use at the project owner’s discretion.';
/** Fallback height kept from official 750×889 renders when no transparent gap is found. */
const BANNER_CROP = 790;

/**
 * Official renders: the name banner is the bottom opaque block. Walk up from the bottom through
 * the banner, then through the transparent gap above it; the crop line is the top of that gap.
 */
async function bannerCropHeight(buf: Buffer): Promise<number> {
  const { data, info } = await sharp(buf).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const opaque = (y: number) => {
    let n = 0;
    for (let x = 0; x < info.width; x++) if (data[(y * info.width + x) * 4 + 3]! > 16) n++;
    return n;
  };
  let y = info.height - 1;
  while (y > info.height * 0.6 && opaque(y) === 0) y--; // bottom padding
  while (y > info.height * 0.6 && opaque(y) > 0) y--; // banner block
  const gapBottom = y;
  while (y > info.height * 0.6 && opaque(y) === 0) y--; // gap between art and banner
  return gapBottom - y >= 3 ? y + 2 : Math.min(BANNER_CROP, info.height);
}
const MAX_BYTES = 25 * 1024 * 1024;

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const outDir = resolve('assets-src/pokemon');
mkdirSync(outDir, { recursive: true });
const manifest = JSON.parse(
  readFileSync(resolve('docs/research/artwork-sources.json'), 'utf8'),
) as { pokemon: Row[] };
const only = arg('only')?.split(',');
const force = process.argv.includes('--force');
const licensesPath = join(outDir, 'licenses.json');
const licenses: Record<string, { source: string; license: string; page?: string; kind: string }> =
  existsSync(licensesPath) ? JSON.parse(readFileSync(licensesPath, 'utf8')) : {};

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
let ok = 0;
const failed: string[] = [];

for (const row of manifest.pokemon) {
  if (only && !only.includes(row.id)) continue;
  const c = row.primary;
  if (!c) {
    failed.push(`${row.id}: no source`);
    continue;
  }
  const file = join(outDir, `${row.id}.png`);
  if (existsSync(file) && !force) {
    ok++;
    continue;
  }
  try {
    const res = await fetch(c.url, { headers: { 'User-Agent': UA } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const buf = Buffer.from(await res.arrayBuffer());
    if (buf.length > MAX_BYTES) throw new Error(`too large (${buf.length} B)`);
    if (!buf.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])))
      throw new Error('not a PNG');
    const official = c.source.startsWith('pokemonunite.jp');
    const meta = await sharp(buf).metadata();
    const data = official
      ? await sharp(buf)
          .extract({ left: 0, top: 0, width: meta.width!, height: await bannerCropHeight(buf) })
          .png()
          .toBuffer()
      : buf;
    writeFileSync(file, data);
    licenses[row.id] = { source: c.page ?? c.url, license: RIGHTS, kind: c.kind };
    ok++;
    console.log(
      `✓ ${row.id} ← ${new URL(c.url).host} (${Math.round(buf.length / 1024)} KB)${official ? ' [banner cropped]' : ''}`,
    );
  } catch (e) {
    failed.push(`${row.id}: ${(e as Error).message}`);
    console.warn(`✗ ${row.id}: ${(e as Error).message}`);
  }
  await sleep(400);
}

writeFileSync(licensesPath, `${JSON.stringify(licenses, null, 2)}\n`);
console.log(
  `Done: ${ok} ok, ${failed.length} failed${failed.length ? `\n  ${failed.join('\n  ')}` : ''}`,
);
