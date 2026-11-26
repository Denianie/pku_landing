/**
 * Imports a researched roster file into src/data/pokemon.json.
 *
 *   npm run update:catalog -- --from path/to/roster.json [--version 2026.11.26]
 *
 * Input: array of { slug, name, nameEs, nameJa, role, attackType, range, difficulty, stats,
 * dexNumber, releaseDateGlobal, recommendedLanes, sources, notes } (see DATA_SOURCES.md).
 * Curated fields of existing entries (image, thumbnail, asset*, enabled, tags) are preserved,
 * so re-importing never drops licensed art or manual disables.
 */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { validateCatalog } from '../src/features/pokemon-catalog/catalog-validation';
import type { Pokemon, PokemonCatalog } from '../src/types/domain';

interface ResearchRow {
  slug: string;
  name: string;
  nameEs: string | null;
  nameJa: string | null;
  role: Pokemon['role'];
  attackType: Pokemon['attackType'];
  range: Pokemon['attackRange'];
  difficulty: Pokemon['difficulty'];
  stats: Pokemon['stats'];
  dexNumber: number | null;
  releaseDateGlobal: string | null;
  recommendedLanes: Pokemon['recommendedPositions'];
}

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}

const from = arg('from');
if (!from) {
  console.error(
    'Usage: npm run update:catalog -- --from <roster.json> [--version X] [--game-version Y]',
  );
  process.exit(1);
}
const outPath = resolve('src/data/pokemon.json');
const rows = JSON.parse(readFileSync(resolve(from), 'utf8')) as ResearchRow[];
const previous: PokemonCatalog | null = existsSync(outPath)
  ? JSON.parse(readFileSync(outPath, 'utf8'))
  : null;
const prevById = new Map(previous?.pokemon.map((p) => [p.id, p]) ?? []);
const today = new Date().toISOString().slice(0, 10);

const values = rows.flatMap((r) => (r.stats ? Object.values(r.stats) : []));
const statScale = values.length ? { min: 0, max: 5 } : null;
if (values.some((v) => v < 0 || v > 5))
  throw new Error('Stat values outside the documented 0–5 scale');

const pokemon: Pokemon[] = rows.map((r) => {
  const prev = prevById.get(r.slug);
  const localizedNames: Pokemon['localizedNames'] = { en: r.name };
  if (r.nameEs) localizedNames.es = r.nameEs;
  if (r.nameJa) localizedNames.ja = r.nameJa;
  return {
    id: r.slug,
    slug: r.slug,
    name: r.name,
    localizedNames,
    role: r.role,
    attackType: r.attackType ?? null,
    attackRange: r.range ?? null,
    difficulty: r.difficulty ?? null,
    stats: r.stats ?? null,
    recommendedPositions: r.recommendedLanes?.length ? r.recommendedLanes : null,
    dexNumber: r.dexNumber ?? null,
    releaseDate: r.releaseDateGlobal ?? null,
    image: prev?.image ?? null,
    thumbnail: prev?.thumbnail ?? null,
    tags: prev?.tags ?? [],
    enabled: prev?.enabled ?? true,
    assetSource: prev?.assetSource ?? null,
    assetLicense: prev?.assetLicense ?? null,
  };
});

const catalog: PokemonCatalog = {
  version: arg('version') ?? today.replace(/-/g, '.'),
  updatedAt: today,
  gameVersion: arg('game-version') ?? previous?.gameVersion ?? null,
  statScale,
  pokemon: pokemon.sort(
    (a, b) =>
      (a.releaseDate ?? '').localeCompare(b.releaseDate ?? '') || a.name.localeCompare(b.name),
  ),
};

const { issues } = validateCatalog(catalog);
const errors = issues.filter((i) => i.level === 'error');
if (errors.length) {
  for (const e of errors) console.error(`✗ ${e.pokemonId ?? ''} ${e.message}`);
  process.exit(1);
}
writeFileSync(outPath, `${JSON.stringify(catalog, null, 2)}\n`);
const removed = [...prevById.keys()].filter((id) => !pokemon.some((p) => p.id === id));
console.log(`✓ Wrote ${pokemon.length} Pokémon to ${outPath} (version ${catalog.version})`);
if (removed.length) console.warn(`! Removed since last import: ${removed.join(', ')}`);
