/**
 * Flexible zones of each Pokémon's artwork, for the character rig (docs/design/CHARACTER-RIG.md § 9).
 *
 * The artwork is one flat image, so the rig cannot know where a tail, a wing or a long ear is. This
 * reads the silhouette (alpha) and finds its thin protrusions: parts far (along the silhouette)
 * from the thick body core and thin compared with it. Each becomes a zone from a root (where it
 * joins the body) to a tip; the rig swings those zones with their own lag (follow-through).
 * Nothing is drawn or painted: it only measures the existing image. Run after `optimize:assets`.
 *
 *   npm run build:flex   →   src/data/rig-flex.json
 */
import { readFileSync, writeFileSync } from 'node:fs';
import sharp, { type OutputInfo } from 'sharp';

const SIZE = 72; // analysis width in px (height keeps the aspect)
const MAX_ZONES = 3;

interface Zone {
  root: [number, number];
  tip: [number, number];
  /** Mean thickness / image width. */
  thick: number;
  /** Geodesic length from the core / sqrt(silhouette area), 0…~1.5. */
  len: number;
  score: number;
}

const N8 = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
] as const;

/** Chamfer (3-4) distance to the background, in px, for pixels inside the mask. */
function distanceInside(mask: Uint8Array, w: number, h: number): Float32Array {
  const INF = 1e9;
  const d = new Float32Array(w * h);
  for (let i = 0; i < d.length; i++) d[i] = mask[i] ? INF : 0;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : d[y * w + x]!);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!d[i]) continue;
      d[i] = Math.min(
        d[i]!,
        at(x - 1, y) + 3,
        at(x, y - 1) + 3,
        at(x - 1, y - 1) + 4,
        at(x + 1, y - 1) + 4,
      );
    }
  for (let y = h - 1; y >= 0; y--)
    for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x;
      if (!d[i]) continue;
      d[i] = Math.min(
        d[i]!,
        at(x + 1, y) + 3,
        at(x, y + 1) + 3,
        at(x + 1, y + 1) + 4,
        at(x - 1, y + 1) + 4,
      );
    }
  for (let i = 0; i < d.length; i++) d[i] = d[i]! / 3;
  return d;
}

/** Geodesic (inside the mask) BFS distance from the core, plus which core pixel each came from. */
function fromCore(mask: Uint8Array, core: Uint8Array, w: number, h: number) {
  const dist = new Float32Array(w * h).fill(-1);
  const origin = new Int32Array(w * h).fill(-1);
  const queue: number[] = [];
  for (let i = 0; i < core.length; i++)
    if (core[i]) {
      dist[i] = 0;
      origin[i] = i;
      queue.push(i);
    }
  for (let q = 0; q < queue.length; q++) {
    const i = queue[q]!;
    const x = i % w;
    const y = (i / w) | 0;
    for (const [dx, dy] of N8) {
      const nx = x + dx;
      const ny = y + dy;
      if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
      const j = ny * w + nx;
      if (!mask[j] || dist[j]! >= 0) continue;
      dist[j] = dist[i]! + (dx && dy ? Math.SQRT2 : 1);
      origin[j] = origin[i]!;
      queue.push(j);
    }
  }
  return { dist, origin };
}

export function analyse(alpha: Uint8Array, w: number, h: number): Zone[] {
  const mask = new Uint8Array(w * h);
  let area = 0;
  for (let i = 0; i < mask.length; i++) if ((mask[i] = alpha[i]! > 110 ? 1 : 0)) area++;
  if (area < 50) return [];
  const D = distanceInside(mask, w, h);
  let maxD = 0;
  for (const v of D) maxD = Math.max(maxD, v);
  const core = new Uint8Array(w * h);
  for (let i = 0; i < core.length; i++) core[i] = D[i]! >= 0.5 * maxD ? 1 : 0;
  const { dist, origin } = fromCore(mask, core, w, h);
  const size = Math.sqrt(area);

  // thin and far from the core
  const prot = new Uint8Array(w * h);
  for (let i = 0; i < prot.length; i++)
    prot[i] = mask[i] && D[i]! <= 0.42 * maxD && dist[i]! >= 0.16 * size ? 1 : 0;

  const seen = new Uint8Array(w * h);
  const zones: Zone[] = [];
  for (let s = 0; s < prot.length; s++) {
    if (!prot[s] || seen[s]) continue;
    const comp: number[] = [s];
    seen[s] = 1;
    for (let q = 0; q < comp.length; q++) {
      const i = comp[q]!;
      const x = i % w;
      const y = (i / w) | 0;
      for (const [dx, dy] of N8) {
        const nx = x + dx;
        const ny = y + dy;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h) continue;
        const j = ny * w + nx;
        if (prot[j] && !seen[j]) {
          seen[j] = 1;
          comp.push(j);
        }
      }
    }
    if (comp.length < 0.012 * area) continue;
    let tip = comp[0]!;
    let base = comp[0]!;
    let thick = 0;
    for (const i of comp) {
      if (dist[i]! > dist[tip]!) tip = i;
      if (dist[i]! < dist[base]!) base = i;
      thick += D[i]! * 2;
    }
    const root = origin[base]!;
    const len = dist[tip]! / size;
    const pt = (i: number): [number, number] => [
      +((i % w) / (w - 1)).toFixed(3),
      +(((i / w) | 0) / (h - 1)).toFixed(3),
    ];
    zones.push({
      root: pt(root),
      tip: pt(tip),
      thick: +(thick / comp.length / w).toFixed(3),
      len: +len.toFixed(3),
      score: len * Math.sqrt(comp.length / area),
    });
  }
  return (
    zones
      // legs and feet stay planted on the floor: no zone may end in the bottom 12 % of the image
      .filter((z) => z.len >= 0.3 && z.tip[1] < 0.88)
      .sort((a, b) => b.score - a.score)
      .slice(0, MAX_ZONES)
  );
}

async function main() {
  const catalog = JSON.parse(readFileSync('src/data/pokemon.json', 'utf8')) as {
    pokemon: { id: string }[];
  };
  const out: Record<string, [number, number, number, number, number][]> = {};
  let withZones = 0;
  for (const { id } of catalog.pokemon) {
    const file = `public/pokemon/${id}-thumb.webp`;
    let raw: { data: Buffer; info: OutputInfo };
    try {
      raw = await sharp(file)
        .ensureAlpha()
        .extractChannel('alpha')
        .resize({ width: SIZE })
        .raw()
        .toBuffer({ resolveWithObject: true });
    } catch {
      console.warn(`skip ${id}: no ${file}`);
      continue;
    }
    const zones = analyse(new Uint8Array(raw.data), raw.info.width, raw.info.height);
    if (zones.length) withZones++;
    out[id] = zones.map((z) => [z.root[0], z.root[1], z.tip[0], z.tip[1], z.thick]);
  }
  const doc = {
    generatedAt: new Date().toISOString().slice(0, 10),
    method:
      'Silhouette (alpha) of public/pokemon/<id>-thumb.webp at 72 px wide: thin protrusions far (geodesically) from the thick core. [rootU, rootV, tipU, tipV, thickness] in image fractions (v from the top). scripts/build-rig-flex.ts',
    zones: out,
  };
  writeFileSync('src/data/rig-flex.json', JSON.stringify(doc) + '\n');
  console.log(`rig-flex: ${withZones}/${Object.keys(out).length} Pokémon with flexible zones`);
}

if (process.argv[1]?.includes('build-rig-flex')) void main();
