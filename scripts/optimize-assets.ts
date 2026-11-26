/**
 * Licensed-artwork pipeline. Drop source images you are AUTHORISED to redistribute in
 * assets-src/pokemon/<slug>.(png|webp|jpg|avif) and declare each one in
 * assets-src/pokemon/licenses.json:  { "<slug>": { "source": "...", "license": "..." } }
 *
 *   npm run optimize:assets
 *
 * For each declared image: trims transparent padding (visual-size normalisation), keeps alpha,
 * writes public/pokemon/<slug>.webp (≤ 640 px) and <slug>-thumb.webp (≤ 384 px),
 * updates src/data/pokemon.json (image/thumbnail/assetSource/assetLicense) and writes the asset
 * manifest docs/asset-manifest.json. Images without a license entry are skipped, never published.
 */
import sharp from 'sharp';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, parse, resolve } from 'node:path';
import type { PokemonCatalog } from '../src/types/domain';

const srcDir = resolve('assets-src/pokemon');
const outDir = resolve('public/pokemon');
const catalogPath = resolve('src/data/pokemon.json');
const manifestPath = resolve('docs/asset-manifest.json');

interface ManifestEntry {
  pokemon: string;
  file: string | null;
  thumbnail: string | null;
  source: string | null;
  license: string | null;
  resolution: string | null;
  format: string | null;
  bytes: number | null;
  status: 'with-rights-notice' | 'placeholder' | 'blocked-no-license' | 'unknown-slug';
}

const catalog = JSON.parse(readFileSync(catalogPath, 'utf8')) as PokemonCatalog;
const licenses: Record<string, { source: string; license: string }> = existsSync(
  join(srcDir, 'licenses.json'),
)
  ? JSON.parse(readFileSync(join(srcDir, 'licenses.json'), 'utf8'))
  : {};
mkdirSync(outDir, { recursive: true });

const files = existsSync(srcDir)
  ? readdirSync(srcDir).filter((f) => /\.(png|webp|jpe?g|avif)$/i.test(f))
  : [];
const manifest = new Map<string, ManifestEntry>();
for (const p of catalog.pokemon) {
  manifest.set(p.id, {
    pokemon: p.id,
    file: p.image,
    thumbnail: p.thumbnail,
    source: p.assetSource,
    license: p.assetLicense,
    resolution: null,
    format: p.image ? 'webp' : null,
    bytes: null,
    status: p.image ? 'with-rights-notice' : 'placeholder',
  });
}

for (const f of files) {
  const slug = parse(f).name.toLowerCase();
  const pokemon = catalog.pokemon.find((p) => p.id === slug);
  if (!pokemon) {
    manifest.set(slug, {
      pokemon: slug,
      file: f,
      thumbnail: null,
      source: null,
      license: null,
      resolution: null,
      format: null,
      bytes: null,
      status: 'unknown-slug',
    });
    console.warn(`! ${f}: no Pokémon with slug "${slug}"`);
    continue;
  }
  const lic = licenses[slug];
  if (!lic?.license || !lic.source) {
    manifest.set(slug, { ...manifest.get(slug)!, status: 'blocked-no-license' });
    console.warn(`! ${f}: skipped — no license declared in licenses.json`);
    continue;
  }
  const trimmed = await sharp(join(srcDir, f)).ensureAlpha().trim({ threshold: 1 }).toBuffer();
  const image = `${slug}.webp`;
  const thumb = `${slug}-thumb.webp`;
  const big = await sharp(trimmed)
    .resize({ height: 640, width: 640, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 86, alphaQuality: 90 })
    .toFile(join(outDir, image));
  // 384 px keeps cards crisp on 2× screens (cards are at most ~190 CSS px wide).
  await sharp(trimmed)
    .resize({ height: 384, width: 384, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 80, alphaQuality: 85, effort: 5 })
    .toFile(join(outDir, thumb));
  // Spin variant (≤ 200 px, lighter): shown only while a reel moves (motion-blurred anyway), so
  // per-frame image swaps decode ~4× fewer pixels. Convention: <slug>-spin.webp next to the thumb.
  await sharp(trimmed)
    .resize({ height: 200, width: 200, fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 70, alphaQuality: 75, effort: 5 })
    .toFile(join(outDir, `${slug}-spin.webp`));
  if (!(await sharp(join(srcDir, f)).metadata()).hasAlpha)
    console.warn(`! ${slug}: source has no transparency`);
  pokemon.image = image;
  pokemon.thumbnail = thumb;
  pokemon.assetSource = lic.source;
  pokemon.assetLicense = lic.license;
  manifest.set(slug, {
    pokemon: slug,
    file: image,
    thumbnail: thumb,
    source: lic.source,
    license: lic.license,
    resolution: `${big.width}x${big.height}`,
    format: 'webp',
    bytes: statSync(join(outDir, image)).size,
    status: 'with-rights-notice',
  });
  console.log(`✓ ${slug}: ${big.width}x${big.height}`);
}

writeFileSync(catalogPath, `${JSON.stringify(catalog, null, 2)}\n`);
mkdirSync(resolve('docs'), { recursive: true });
const entries = [...manifest.values()].sort((a, b) => a.pokemon.localeCompare(b.pokemon));
writeFileSync(
  manifestPath,
  `${JSON.stringify({ generatedAt: new Date().toISOString(), entries }, null, 2)}\n`,
);
const withArt = entries.filter((e) => e.status === 'with-rights-notice').length;
console.log(
  `Asset manifest: ${withArt} with artwork (source + rights notice recorded), ${entries.filter((e) => e.status === 'placeholder').length} emblem placeholder, ${files.length} source files.`,
);
