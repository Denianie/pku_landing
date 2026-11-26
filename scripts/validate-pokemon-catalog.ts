/**
 * Validates the catalog, the competitive snapshots and their cross-references.
 * Runs before every production build (npm run build). Exit code 1 on any error.
 */
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { validateCatalog } from '../src/features/pokemon-catalog/catalog-validation';
import { competitiveSnapshotSchema } from '../src/features/pokemon-catalog/schema';
import type { CompetitiveSnapshot, PokemonCatalog } from '../src/types/domain';
import { POKEMON_ROLES } from '../src/types/domain';

const root = resolve('.');
const raw = JSON.parse(readFileSync(join(root, 'src/data/pokemon.json'), 'utf8'));
const { catalog, issues } = validateCatalog(raw, {
  assetExists: (p) => existsSync(join(root, 'public/pokemon', p)),
});

let errors = issues
  .filter((i) => i.level === 'error')
  .map((i) => `catalog ${i.pokemonId ?? ''}: ${i.message}`);
const warnings = issues.filter((i) => i.level === 'warning');

function walk(dir: string): string[] {
  if (!existsSync(dir)) return [];
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory()
      ? walk(p)
      : p.endsWith('.json') && !p.endsWith('index.json')
        ? [p]
        : [];
  });
}

const ids = new Set((catalog as PokemonCatalog | null)?.pokemon.map((p) => p.id) ?? []);
const snapshotIds = new Set<string>();
const files = [...walk(join(root, 'src/data/meta')), ...walk(join(root, 'src/data/tournaments'))];
for (const file of files) {
  const parsed = competitiveSnapshotSchema.safeParse(JSON.parse(readFileSync(file, 'utf8')));
  if (!parsed.success) {
    errors.push(
      `${file}: ${parsed.error.issues.map((i) => `${i.path.join('.')} ${i.message}`).join('; ')}`,
    );
    continue;
  }
  const snap = parsed.data as CompetitiveSnapshot;
  if (snapshotIds.has(snap.id)) errors.push(`${file}: duplicate snapshot id ${snap.id}`);
  snapshotIds.add(snap.id);
  if (snap.startDate > snap.endDate) errors.push(`${file}: startDate after endDate`);
  const seen = new Set<string>();
  for (const row of snap.stats) {
    if (!ids.has(row.pokemonId)) errors.push(`${file}: unknown Pokémon "${row.pokemonId}"`);
    if (seen.has(row.pokemonId)) errors.push(`${file}: duplicate row for ${row.pokemonId}`);
    seen.add(row.pokemonId);
    if (row.period !== snap.period)
      errors.push(`${file}: row period mismatch for ${row.pokemonId}`);
    if (snap.sampleSize && row.picks !== null && row.picks > snap.sampleSize) {
      errors.push(`${file}: ${row.pokemonId} has more picks than games`);
    }
  }
}

const index = JSON.parse(readFileSync(join(root, 'src/data/meta/index.json'), 'utf8')) as {
  activePeriod: string;
  periods: { period: string }[];
};
if (!index.periods.some((p) => p.period === index.activePeriod))
  errors.push('meta/index.json: activePeriod not listed in periods');

if (catalog) {
  const counts = Object.fromEntries(
    POKEMON_ROLES.map((r) => [r, catalog.pokemon.filter((p) => p.enabled && p.role === r).length]),
  );
  console.log(`Catalog ${catalog.version}: ${catalog.pokemon.length} Pokémon`, counts);
  for (const [role, n] of Object.entries(counts)) {
    if (n < 10)
      console.warn(
        `! Role ${role} has only ${n} Pokémon — single-role modes need 10 (or cross-team duplicates).`,
      );
  }
}
console.log(`Snapshots: ${files.length} files`);
if (warnings.length)
  console.log(
    `Warnings: ${warnings.length} (e.g. ${warnings
      .slice(0, 3)
      .map((w) => `${w.pokemonId}: ${w.message}`)
      .join(', ')})`,
  );
errors = [...new Set(errors)];
if (errors.length) {
  for (const e of errors) console.error(`✗ ${e}`);
  process.exit(1);
}
console.log('✓ Catalog and snapshots valid');
