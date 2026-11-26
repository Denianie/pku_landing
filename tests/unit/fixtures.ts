import type { CompetitiveSnapshot, Pokemon, PokemonCatalog, PokemonRole } from '@/types/domain';
import { POKEMON_ROLES } from '@/types/domain';
import { PokemonCatalogService } from '@/features/pokemon-catalog/PokemonCatalogService';
import { CompetitiveDataService } from '@/features/competitive-data/CompetitiveDataService';
import { TeamGenerator } from '@/features/team-generator/TeamGenerator';
import { hashString } from '@/features/team-generator/SeededRandomGenerator';

/** Synthetic Pokémon — deterministic attributes derived from the index (never shipped). */
export function makePokemon(
  i: number,
  role: PokemonRole,
  overrides: Partial<Pokemon> = {},
): Pokemon {
  const id = `mon-${String(i).padStart(3, '0')}`;
  const h = hashString(id);
  const axis = (shift: number) => 1 + ((h >>> shift) % 9) / 2; // 1..5 in 0.5 steps
  return {
    id,
    slug: id,
    name: `Mon ${i}`,
    localizedNames: { en: `Mon ${i}` },
    role,
    attackType: h % 2 ? 'Physical' : 'Special',
    attackRange: (h >>> 1) % 2 ? 'Melee' : 'Ranged',
    difficulty: (['Novice', 'Intermediate', 'Expert'] as const)[(h >>> 2) % 3]!,
    stats: {
      offense: axis(3),
      endurance: axis(7),
      mobility: axis(11),
      scoring: axis(15),
      support: axis(19),
    },
    recommendedPositions: null,
    dexNumber: i + 1,
    releaseDate: '2024-01-01',
    image: null,
    thumbnail: null,
    tags: [],
    enabled: true,
    assetSource: null,
    assetLicense: null,
    ...overrides,
  };
}

export function makeCatalog(
  perRole: number | Partial<Record<PokemonRole, number>>,
  extra: Pokemon[] = [],
): PokemonCatalog {
  const counts =
    typeof perRole === 'number'
      ? Object.fromEntries(POKEMON_ROLES.map((r) => [r, perRole]))
      : perRole;
  const pokemon: Pokemon[] = [];
  let i = 0;
  for (const role of POKEMON_ROLES) {
    for (let k = 0; k < (counts[role] ?? 0); k++) pokemon.push(makePokemon(i++, role));
  }
  return {
    version: 'test.1',
    updatedAt: '2026-11-26',
    gameVersion: null,
    statScale: { min: 1, max: 5 },
    pokemon: [...pokemon, ...extra],
  };
}

export function makeRankedSnapshot(
  catalog: PokemonCatalog,
  period = '2026-10',
): CompetitiveSnapshot {
  return {
    id: 'test-ranked',
    period,
    startDate: '2026-10-01',
    endDate: '2026-10-31',
    label: 'test',
    collectedAt: '2026-11-26',
    gameVersion: null,
    competitionType: 'ranked',
    region: null,
    source: 'fixture',
    sourceUrl: 'https://example.invalid',
    methodology: 'fixture',
    limitations: 'fixture',
    sampleSize: 10000,
    stats: catalog.pokemon.map((p, i) => ({
      pokemonId: p.id,
      period,
      gameVersion: null,
      competitionType: 'ranked' as const,
      region: null,
      pickRate: Math.max(0.5, 30 - i * 0.6),
      banRate: i < 5 ? 20 : 1,
      winRate: 45 + (hashString(p.id) % 100) / 10,
      picks: null,
      bans: null,
      matchesAnalyzed: null,
      source: 'fixture',
      updatedAt: '2026-11-26',
    })),
  };
}

export function makeTournamentSnapshot(
  catalog: PokemonCatalog,
  period = '2026-10',
): CompetitiveSnapshot {
  return {
    id: 'test-tournament',
    period,
    startDate: '2026-08-28',
    endDate: '2026-08-30',
    label: 'test event',
    collectedAt: '2026-11-26',
    gameVersion: null,
    competitionType: 'tournament-international',
    region: 'International',
    source: 'fixture',
    sourceUrl: 'https://example.invalid',
    methodology: 'fixture',
    limitations: 'fixture',
    sampleSize: 84,
    // Only the first 40 appear — the rest are eligible with 0 picks/bans (real observation).
    stats: catalog.pokemon.slice(0, 40).map((p, i) => ({
      pokemonId: p.id,
      period,
      gameVersion: null,
      competitionType: 'tournament-international' as const,
      region: 'International',
      pickRate: null,
      banRate: null,
      winRate: null,
      picks: Math.max(1, 48 - i),
      bans: i % 3,
      matchesAnalyzed: 84,
      source: 'fixture',
      updatedAt: '2026-11-26',
    })),
  };
}

export function setup(
  perRole: number | Partial<Record<PokemonRole, number>> = 12,
  withStats = true,
) {
  const raw = makeCatalog(perRole);
  const catalog = new PokemonCatalogService(raw);
  const snapshots = withStats ? [makeRankedSnapshot(raw), makeTournamentSnapshot(raw)] : [];
  const competitive = new CompetitiveDataService(snapshots, '2026-10');
  const generator = new TeamGenerator(catalog, competitive);
  return { raw, catalog, competitive, generator };
}
