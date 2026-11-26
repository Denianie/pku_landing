import type { LocaleCode, PokemonCatalog } from '@/types/domain';
import { POKEMON_ROLES } from '@/types/domain';
import { catalogSchema } from './schema';

/*
 * Build-time / test-time validation (zod). Not imported by the runtime bundle: the shipped JSON is
 * validated by `npm run validate:catalog` before every build.
 */

export interface CatalogIssue {
  level: 'error' | 'warning';
  pokemonId?: string;
  message: string;
}

/** Structural + referential validation of a catalog file. */
export function validateCatalog(
  raw: unknown,
  opts: { assetExists?: (path: string) => boolean } = {},
): {
  catalog: PokemonCatalog | null;
  issues: CatalogIssue[];
} {
  const parsed = catalogSchema.safeParse(raw);
  if (!parsed.success) {
    return {
      catalog: null,
      issues: parsed.error.issues.map((i) => ({
        level: 'error' as const,
        message: `${i.path.join('.')}: ${i.message}`,
      })),
    };
  }
  const catalog = parsed.data as PokemonCatalog;
  const issues: CatalogIssue[] = [];
  const ids = new Set<string>();
  const names = new Set<string>();
  const allowedLocales: LocaleCode[] = ['es', 'en', 'pt', 'ja', 'fr'];

  for (const p of catalog.pokemon) {
    if (ids.has(p.id)) issues.push({ level: 'error', pokemonId: p.id, message: 'Duplicate id' });
    ids.add(p.id);
    const nameKey = p.name.toLowerCase();
    if (names.has(nameKey))
      issues.push({ level: 'error', pokemonId: p.id, message: `Duplicate name "${p.name}"` });
    names.add(nameKey);
    if (p.id !== p.slug)
      issues.push({ level: 'error', pokemonId: p.id, message: 'id and slug differ' });
    if (!p.name.trim()) issues.push({ level: 'error', pokemonId: p.id, message: 'Empty name' });
    if (!POKEMON_ROLES.includes(p.role))
      issues.push({ level: 'error', pokemonId: p.id, message: `Invalid role ${p.role}` });
    for (const key of Object.keys(p.localizedNames)) {
      if (!allowedLocales.includes(key as LocaleCode)) {
        issues.push({ level: 'error', pokemonId: p.id, message: `Unknown locale key "${key}"` });
      }
    }
    if (p.stats && catalog.statScale) {
      for (const [axis, value] of Object.entries(p.stats)) {
        if (value < catalog.statScale.min || value > catalog.statScale.max) {
          issues.push({
            level: 'error',
            pokemonId: p.id,
            message: `Stat ${axis}=${value} outside scale`,
          });
        }
      }
    }
    if (p.stats && !catalog.statScale) {
      issues.push({
        level: 'error',
        pokemonId: p.id,
        message: 'Stats present but catalog.statScale is null',
      });
    }
    if ((p.image === null) !== (p.thumbnail === null)) {
      issues.push({
        level: 'error',
        pokemonId: p.id,
        message: 'image and thumbnail must both be set or both null',
      });
    }
    if (p.image && !p.assetLicense) {
      issues.push({ level: 'error', pokemonId: p.id, message: 'Image without recorded license' });
    }
    if (opts.assetExists) {
      for (const path of [p.image, p.thumbnail]) {
        if (path && !opts.assetExists(path)) {
          issues.push({ level: 'error', pokemonId: p.id, message: `Missing asset file ${path}` });
        }
      }
    }
    if (!p.enabled) issues.push({ level: 'warning', pokemonId: p.id, message: 'Disabled' });
    if (!p.stats)
      issues.push({ level: 'warning', pokemonId: p.id, message: 'No official stat chart' });
  }
  return { catalog, issues };
}
