/**
 * Checks that every image referenced by the catalog exists, has a recorded license, and that no
 * unlicensed file sits in public/pokemon (which would be published).
 */
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type { PokemonCatalog } from '../src/types/domain';

const catalog = JSON.parse(
  readFileSync(resolve('src/data/pokemon.json'), 'utf8'),
) as PokemonCatalog;
const dir = resolve('public/pokemon');
const errors: string[] = [];
const referenced = new Set<string>();
for (const p of catalog.pokemon) {
  // The spin variant is implied by the thumbnail (see AssetManager.spinUrl).
  const spin = p.thumbnail ? `${p.id}-spin.webp` : null;
  for (const f of [p.image, p.thumbnail, spin]) {
    if (!f) continue;
    referenced.add(f);
    if (!existsSync(join(dir, f))) errors.push(`${p.id}: missing file public/pokemon/${f}`);
  }
  if ((p.image || p.thumbnail) && (!p.assetLicense || !p.assetSource))
    errors.push(`${p.id}: image without license/source`);
}
const present = existsSync(dir) ? readdirSync(dir).filter((f) => !f.startsWith('.')) : [];
for (const f of present)
  if (!referenced.has(f))
    errors.push(
      `public/pokemon/${f} is not referenced by the catalog (would be published unlicensed)`,
    );
const withArt = catalog.pokemon.filter((p) => p.image).length;
console.log(
  `Artwork: ${withArt}/${catalog.pokemon.length} images with a recorded source + rights notice; ${catalog.pokemon.length - withArt} use the original emblem.`,
);
if (errors.length) {
  for (const e of errors) console.error(`✗ ${e}`);
  process.exit(1);
}
console.log('✓ Assets valid');
