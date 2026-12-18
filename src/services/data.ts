import type { CompetitiveSnapshot, PokemonCatalog } from '@/types/domain';
import rawCatalog from '@/data/pokemon.json';
import { PokemonCatalogService } from '@/features/pokemon-catalog/PokemonCatalogService';
import { CompetitiveDataService } from '@/features/competitive-data/CompetitiveDataService';
import { TeamGenerator } from '@/features/team-generator/TeamGenerator';
import metaIndex from '@/data/meta/index.json';
import rawModel from '@/data/competitive-model.json';
import { CompositionModel, isCompetitiveModel } from '@/features/team-balancer/CompositionModel';
import rawCounters from '@/data/counters.json';
import { CounterTable, isCounterTableData } from '@/features/team-balancer/counters';

/**
 * Every snapshot JSON under src/data/meta and src/data/tournaments is bundled automatically.
 * New periods are added as new files — historical snapshots are never edited or removed.
 */
const snapshotModules = import.meta.glob<{ default: unknown }>(
  // Half-year archive buckets (e.g. 2026-h1) stay in the repo but out of the bundle.
  [
    '../data/meta/**/*.json',
    '../data/tournaments/**/*.json',
    '!../data/meta/index.json',
    // Superseded weekly ranked snapshots are moved here by `npm run update:daily`.
    '!../data/meta/archive/**',
    '!../data/tournaments/*-h[12]/**',
  ],
  { eager: true },
);

function loadSnapshots(): CompetitiveSnapshot[] {
  const out: CompetitiveSnapshot[] = [];
  // Bundled files are schema-validated at build time (npm run validate:catalog) and in tests.
  for (const mod of Object.values(snapshotModules)) out.push(mod.default as CompetitiveSnapshot);
  return out.sort((a, b) => a.id.localeCompare(b.id));
}

export interface MetaIndex {
  activePeriod: string;
  /** Period whose tournament snapshots feed tournament modes (defaults to activePeriod). */
  tournamentPeriod?: string;
  /** The project's reference period (October 2026); always kept in the bundle. */
  referencePeriod?: string;
  /** When true, `npm run update:daily` activates each new weekly ranked snapshot. */
  autoAdvance?: boolean;
  periods: { period: string; label: Record<string, string>; note: Record<string, string> }[];
  endOfService: string | null;
}

export const META_INDEX = metaIndex as MetaIndex;
export const catalog = new PokemonCatalogService(rawCatalog as PokemonCatalog);
export const snapshots = loadSnapshots();
export const competitive = new CompetitiveDataService(
  snapshots,
  META_INDEX.activePeriod,
  undefined,
  META_INDEX.tournamentPeriod ?? META_INDEX.activePeriod,
);
/** Functional roles + pro strength, rebuilt by `npm run build:model` (docs/ALGORITHMS.md). */
export const compositionModel = isCompetitiveModel(rawModel)
  ? new CompositionModel(rawModel)
  : null;
/** Kit-mechanics counters between Pokémon, rebuilt by `npm run build:counters` (2.5 KB gzipped). */
export const counterTable = isCounterTableData(rawCounters) ? new CounterTable(rawCounters) : null;
export const generator = new TeamGenerator(catalog, competitive, compositionModel, counterTable);
