/**
 * Functional roles on the REAL catalog and the model learned from pro games
 * (src/data/competitive-model.json, rebuilt by `npm run build:model`).
 */
import { describe, expect, it } from 'vitest';
import rawCatalog from '@/data/pokemon.json';
import rawModel from '@/data/competitive-model.json';
import ranked from '@/data/meta/2026-10/ranked-uniteapi-2026-11-02.json';
import { PokemonCatalogService } from '@/features/pokemon-catalog/PokemonCatalogService';
import { CompetitiveDataService } from '@/features/competitive-data/CompetitiveDataService';
import { CompositionModel } from '@/features/team-balancer/CompositionModel';
import { TeamGenerator, DEFAULT_OPTIONS } from '@/features/team-generator/TeamGenerator';
import type { CompetitiveModel, CompetitiveSnapshot, PokemonCatalog } from '@/types/domain';
import { FUNCTIONAL_ROLES } from '@/types/domain';

const catalog = new PokemonCatalogService(rawCatalog as PokemonCatalog);
const data = rawModel as CompetitiveModel;
const model = new CompositionModel(data);
const competitive = new CompetitiveDataService([ranked as CompetitiveSnapshot], '2026-10');
const generator = new TeamGenerator(catalog, competitive, model);

describe('competitive model data', () => {
  it('has a profile for every catalog Pokémon with memberships summing to 1', () => {
    for (const p of catalog.enabled()) {
      const prof = data.pokemon[p.id];
      expect(prof, p.id).toBeDefined();
      expect(prof!.roles).toHaveLength(FUNCTIONAL_ROLES.length);
      expect(prof!.roles.reduce((a, b) => a + b, 0)).toBeCloseTo(1, 2);
    }
  });

  it('coherence quantiles are sorted and the composition shares sum to ≤ 1', () => {
    const q = data.coherence.quantiles;
    expect(q.length).toBe(41);
    for (let i = 1; i < q.length; i++) expect(q[i]!).toBeGreaterThanOrEqual(q[i - 1]!);
    expect(data.compositions.reduce((s, c) => s + c.share, 0)).toBeLessThanOrEqual(1.0001);
  });
});

describe('reported case: Urshifu + Talonflame', () => {
  it('both are learned as junglers and together they are a critical conflict', () => {
    const r = model.evaluate(['urshifu', 'talonflame', 'blastoise', 'eldegoss', 'mewtwo-y']);
    const conflict = r.issues.find((i) => i.code === 'jungle-conflict');
    expect(conflict?.critical).toBe(true);
    expect(conflict?.ids.sort()).toEqual(['talonflame', 'urshifu']);
  });

  it('the generator never pairs two junglers in Balanced mode', () => {
    for (let s = 0; s < 150; s++) {
      const r = generator.generate({ modeId: 'balanced', seed: `j${s}`, options: DEFAULT_OPTIONS });
      for (const team of ['purple', 'orange'] as const) {
        const comp = r.balance.composition![team];
        expect(
          comp.issues.filter((i) => i.critical),
          `${team} ${r[team].join(',')}`,
        ).toEqual([]);
        expect(comp.assignment.filter((x) => x === 'jungle')).toHaveLength(1);
      }
    }
  }, 30_000);

  it('Meta takes the ranked favourites of each role and fields one per role', () => {
    // Reported 2026-12-10: Meta teams were usually 3 carries and no support (the top 20 of ranked
    // held 8 carries, 2 supports and 1 bruiser).
    const ranking = competitive.rankedRanking(catalog.enabled()).map((r) => r.pokemonId);
    for (let s = 0; s < 120; s++) {
      const r = generator.generate({ modeId: 'meta', seed: `m${s}`, options: DEFAULT_OPTIONS });
      for (const team of ['purple', 'orange'] as const) {
        const comp = r.balance.composition![team];
        const label = `${team} ${r[team].join(',')}`;
        expect([...comp.assignment].sort(), label).toEqual([...FUNCTIONAL_ROLES].sort());
        expect(
          comp.issues.filter((i) => i.critical),
          label,
        ).toEqual([]);
        const primary = r[team].map((id) => model.profile(id)!.primary);
        for (const role of FUNCTIONAL_ROLES)
          expect(primary.filter((x) => x === role).length, label).toBeLessThan(3);
        // Still ranked favourites: everyone is in the top half of ranked presence.
        for (const id of r[team]) expect(ranking.indexOf(id), id).toBeLessThan(ranking.length / 2);
      }
    }
  }, 30_000);

  it('a reroll in Balanced mode does not create a jungle conflict', () => {
    const r = generator.generate({
      modeId: 'balanced',
      seed: 'reroll-j',
      options: DEFAULT_OPTIONS,
    });
    for (let i = 0; i < 5; i++) {
      for (let n = 0; n < 6; n++) {
        const next = generator.reroll(r, 'purple', i, n, DEFAULT_OPTIONS);
        expect(next.balance.composition!.purple.issues.filter((x) => x.critical)).toEqual([]);
      }
    }
  });
});
