/**
 * Kit counters in team generation (2026-12-18): measured effect on real Balanced / Meta spins.
 * Before the change, a counter-pressure gap >= 2 showed up in 44 % (Balanced) and 38 % (Meta) of
 * spins, and a jungler or carry countered by all five opponents with >= 2.8 in ~4 % / ~13 %.
 */
import { describe, expect, it } from 'vitest';
import rawCatalog from '@/data/pokemon.json';
import rawModel from '@/data/competitive-model.json';
import ranked from '@/data/meta/2026-10/ranked-uniteapi-2026-11-02.json';
import rawCounters from '@/data/counters.json';
import { PokemonCatalogService } from '@/features/pokemon-catalog/PokemonCatalogService';
import { CompetitiveDataService } from '@/features/competitive-data/CompetitiveDataService';
import { CompositionModel } from '@/features/team-balancer/CompositionModel';
import { CounterTable, type CounterTableData } from '@/features/team-balancer/counters';
import { DEFAULT_OPTIONS, TeamGenerator } from '@/features/team-generator/TeamGenerator';
import type { CompetitiveModel, CompetitiveSnapshot, PokemonCatalog } from '@/types/domain';

const catalog = new PokemonCatalogService(rawCatalog as PokemonCatalog);
const model = new CompositionModel(rawModel as CompetitiveModel);
const competitive = new CompetitiveDataService([ranked as CompetitiveSnapshot], '2026-10');
const table = new CounterTable(rawCounters as CounterTableData);
const withCounters = new TeamGenerator(catalog, competitive, model, table);
const without = new TeamGenerator(catalog, competitive, model);
const N = 300;

function run(g: TeamGenerator, mode: 'balanced' | 'meta') {
  let lopsided = 0;
  let extreme = 0;
  const seen = new Map<string, number>();
  for (let i = 0; i < N; i++) {
    const r = g.generate({ modeId: mode, options: DEFAULT_OPTIONS, seed: `stats-ct-${i}` });
    const gap = Math.abs(table.pressure(r.purple, r.orange) - table.pressure(r.orange, r.purple));
    if (gap >= 2) lopsided++;
    const rep = withCounters.balancer.evaluate(r);
    if (withCounters.extremeMatchup(r, rep)) extreme++;
    for (const id of [...r.purple, ...r.orange]) seen.set(id, (seen.get(id) ?? 0) + 1);
  }
  return {
    lopsided: lopsided / N,
    extreme: extreme / N,
    distinct: seen.size,
    top: Math.max(...seen.values()) / N,
  };
}

describe('kit counters in generation', () => {
  for (const mode of ['balanced', 'meta'] as const) {
    it(`${mode}: far fewer lopsided matchups, no extreme ones, same variety`, () => {
      const before = run(without, mode);
      const after = run(withCounters, mode);
      console.log(
        `${mode}: lopsided ${(before.lopsided * 100).toFixed(1)}% -> ${(after.lopsided * 100).toFixed(1)}%, extreme ${(before.extreme * 100).toFixed(1)}% -> ${(after.extreme * 100).toFixed(1)}%, distinct ${before.distinct} -> ${after.distinct}, most frequent ${(before.top * 100).toFixed(0)}% -> ${(after.top * 100).toFixed(0)}%`,
      );
      expect(after.lopsided).toBeLessThan(0.15);
      expect(after.lopsided).toBeLessThan(before.lopsided / 2.5);
      expect(after.extreme).toBe(0);
      expect(after.distinct).toBe(before.distinct);
      expect(after.top).toBeLessThanOrEqual(before.top + 0.05);
    });
  }
});
