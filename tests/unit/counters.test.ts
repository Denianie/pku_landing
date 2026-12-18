/**
 * Kit counters in team generation (2026-12-18): the compact table, the balancer's «matchups»
 * criterion, the generator's brake on extreme matchups, and their effect on real Balanced / Meta
 * spins (measured before the change: a counter-pressure gap ≥ 2 in 44 % / 38 % of spins).
 */
import { describe, expect, it } from 'vitest';
import rawCatalog from '@/data/pokemon.json';
import rawModel from '@/data/competitive-model.json';
import ranked from '@/data/meta/2026-10/ranked-uniteapi-2026-11-02.json';
import rawCounters from '@/data/counters.json';
import draftData from '@/data/draft-data.json';
import { PokemonCatalogService } from '@/features/pokemon-catalog/PokemonCatalogService';
import { CompetitiveDataService } from '@/features/competitive-data/CompetitiveDataService';
import { CompositionModel } from '@/features/team-balancer/CompositionModel';
import {
  CounterTable,
  isCounterTableData,
  type CounterTableData,
} from '@/features/team-balancer/counters';
import { EXTREME_RECEIVED, TeamGenerator } from '@/features/team-generator/TeamGenerator';
import { kitCounter } from '@/features/draft/engine';
import type { DraftData } from '@/features/draft/types';
import type { CompetitiveModel, CompetitiveSnapshot, PokemonCatalog } from '@/types/domain';

const catalog = new PokemonCatalogService(rawCatalog as PokemonCatalog);
const model = new CompositionModel(rawModel as CompetitiveModel);
const competitive = new CompetitiveDataService([ranked as CompetitiveSnapshot], '2026-10');
const table = new CounterTable(rawCounters as CounterTableData);
const generator = new TeamGenerator(catalog, competitive, model, table);

// the owner's Meta example of 2026-12-17
const A = ['zoroark', 'blissey', 'snorlax', 'zacian', 'decidueye'];
const B = ['mega-charizard-x', 'buzzwole', 'pikachu', 'blissey', 'blastoise'];

describe('counter table', () => {
  it('covers every enabled Pokémon and matches the draft engine', () => {
    expect(isCounterTableData(rawCounters)).toBe(true);
    expect(table.covers(catalog.enabled().map((p) => p.id))).toBe(true);
    const data = draftData as unknown as DraftData;
    for (const [a, b] of [
      ['mega-charizard-x', 'zoroark'],
      ['blissey', 'zacian'],
      ['zoroark', 'pikachu'],
      ['pikachu', 'blissey'],
    ] as const) {
      expect(table.value(a, b)).toBeCloseTo(kitCounter(a, [b], data).value, 1);
    }
    expect(table.value('zoroark', 'zoroark')).toBe(0);
    expect(table.value('nobody', 'zoroark')).toBe(0);
  });

  it('reads the example as the draft simulator does: Zoroark is countered by 4 of 5', () => {
    expect(table.received('zoroark', B).count).toBe(4);
    expect(table.received('blissey', B).count).toBe(0);
    // overall, both teams take similar pressure (7.2 vs 6.2)
    expect(table.pressure(A, B)).toBeCloseTo(7.15, 1);
    expect(table.pressure(B, A)).toBeCloseTo(6.2, 1);
  });
});

describe('«matchups» balance criterion', () => {
  it('is part of the score, with the less-countered team leading', () => {
    const report = generator.balancer.evaluate({ purple: A, orange: B });
    const m = report.components.find((c) => c.key === 'matchups')!;
    const gap = table.pressure(A, B) - table.pressure(B, A);
    expect(m.value).toBeCloseTo(1 - Math.abs(gap) / 5, 2);
    expect(m.leader).toBe('orange');
  });

  it('drops out (renormalised) without a counter table', () => {
    const plain = new TeamGenerator(catalog, competitive, model);
    const m = plain.balancer
      .evaluate({ purple: A, orange: B })
      .components.find((c) => c.key === 'matchups')!;
    expect(m.value).toBeNull();
  });
});

describe('brake on extreme matchups', () => {
  it('flags a jungler or carry countered by all five with ≥ EXTREME_RECEIVED in total', () => {
    // a table where every Pokémon counters every other one hard
    const ids = [...new Set([...A, ...B])];
    const n = ids.length;
    const bytes = new Uint8Array(n * n).fill(60); // 1.2 each ⇒ 6.0 from five opponents
    for (let i = 0; i < n; i++) bytes[i * n + i] = 0;
    const harsh = new CounterTable({
      ids,
      scale: 50,
      value: btoa(String.fromCharCode(...bytes)),
    });
    const g = new TeamGenerator(catalog, competitive, model, harsh);
    const teams = {
      purple: A,
      orange: ['mega-charizard-x', 'buzzwole', 'pikachu', 'comfey', 'blastoise'],
    };
    expect(g.extremeMatchup(teams, g.balancer.evaluate(teams))).toBe(true);
    // the real table does not flag the owner's example (Zoroark: 4 counters, 1.45)
    expect(
      generator.extremeMatchup(
        { purple: A, orange: B },
        generator.balancer.evaluate({ purple: A, orange: B }),
      ),
    ).toBe(false);
    expect(EXTREME_RECEIVED).toBeGreaterThan(2);
  });
});

// The effect on real Balanced / Meta spins (lopsided / extreme rates, variety) is measured in
// tests/stats/counters.test.ts: it needs hundreds of spins and a quiet machine (time budget).
