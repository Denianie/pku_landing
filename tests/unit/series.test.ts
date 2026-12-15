import { describe, expect, it } from 'vitest';
import rawCatalog from '@/data/pokemon.json';
import rawModel from '@/data/competitive-model.json';
import ranked from '@/data/meta/2026-10/ranked-uniteapi-2026-11-02.json';
import { PokemonCatalogService } from '@/features/pokemon-catalog/PokemonCatalogService';
import { CompetitiveDataService } from '@/features/competitive-data/CompetitiveDataService';
import { CompositionModel } from '@/features/team-balancer/CompositionModel';
import { TeamGenerator, DEFAULT_OPTIONS } from '@/features/team-generator/TeamGenerator';
import { MODE_IDS } from '@/features/team-generator/modes';
import {
  BEST_OF,
  excludedIds,
  gameNumber,
  isOver,
  isRecorded,
  recordGame,
  score,
  seriesWinner,
  type SeriesGame,
} from '@/features/series/series';
import type { CompetitiveModel, CompetitiveSnapshot, PokemonCatalog } from '@/types/domain';
import { FUNCTIONAL_ROLES } from '@/types/domain';

const lineup = (p: string, o: string, modeId = 'balanced') => ({
  purple: [1, 2, 3, 4, 5].map((i) => `${p}${i}`),
  orange: [1, 2, 3, 4, 5].map((i) => `${o}${i}`),
  modeId,
});

describe('series rules (best of 3, All-Star Draft)', () => {
  it('ends at 2-0 or after three games, never records more', () => {
    let g: SeriesGame[] = [];
    expect(gameNumber(g)).toBe(1);
    g = recordGame(g, lineup('a', 'b'), 'purple');
    g = recordGame(g, lineup('c', 'd'), 'purple');
    expect(isOver(g)).toBe(true);
    expect(seriesWinner(g)).toBe('purple');
    expect(recordGame(g, lineup('e', 'f'), 'orange')).toHaveLength(2);

    let h: SeriesGame[] = [];
    h = recordGame(h, lineup('a', 'b'), 'purple');
    h = recordGame(h, lineup('c', 'd'), 'orange');
    expect(isOver(h)).toBe(false);
    expect(gameNumber(h)).toBe(3);
    h = recordGame(h, lineup('e', 'f'), 'orange');
    expect(score(h)).toEqual({ purple: 1, orange: 2 });
    expect(seriesWinner(h)).toBe('orange');
    expect(h).toHaveLength(BEST_OF);
  });

  it('every Pokémon played is banned for the rest of the series, for both teams', () => {
    let g: SeriesGame[] = [];
    g = recordGame(g, lineup('a', 'b'), 'orange');
    expect(excludedIds(g).sort()).toEqual(
      [...lineup('a', 'b').purple, ...lineup('a', 'b').orange].sort(),
    );
    g = recordGame(g, lineup('c', 'd'), 'purple');
    expect(excludedIds(g)).toHaveLength(20);
  });

  it('the same lineup is not recorded twice, and incomplete lineups are ignored', () => {
    let g: SeriesGame[] = [];
    g = recordGame(g, lineup('a', 'b'), 'purple');
    expect(isRecorded(g, lineup('a', 'b'))).toBe(true);
    expect(recordGame(g, lineup('a', 'b'), 'orange')).toHaveLength(1);
    const broken = {
      ...lineup('x', 'y'),
      purple: ['x1', 'x2', null, 'x4', 'x5'] as unknown as string[],
    };
    expect(recordGame(g, broken, 'purple')).toHaveLength(1);
  });
});

describe('a full series on the real catalog', () => {
  const catalog = new PokemonCatalogService(rawCatalog as PokemonCatalog);
  const model = new CompositionModel(rawModel as CompetitiveModel);
  const competitive = new CompetitiveDataService([ranked as CompetitiveSnapshot], '2026-10');
  const generator = new TeamGenerator(catalog, competitive, model);

  for (const modeId of MODE_IDS) {
    it(`${modeId}: three games, no Pokémon repeated anywhere in the series`, () => {
      for (let run = 0; run < 25; run++) {
        let games: SeriesGame[] = [];
        for (let game = 1; game <= BEST_OF; game++) {
          const r = generator.generate({
            modeId,
            seed: `series-${run}-${game}`,
            options: { ...DEFAULT_OPTIONS, bannedIds: excludedIds(games) },
          });
          const ids = [...r.purple, ...r.orange];
          expect(new Set(ids).size).toBe(10);
          for (const id of ids) expect(excludedIds(games)).not.toContain(id);
          if (modeId !== 'chaos') {
            // still one real jungler, tank, support, carry and bruiser per team in game 3
            for (const team of ['purple', 'orange'] as const)
              expect([...r.balance.composition![team].assignment].sort()).toEqual(
                [...FUNCTIONAL_ROLES].sort(),
              );
          }
          // purple wins game 1, orange game 2: the series always goes to three
          games = recordGame(games, r, game === 2 ? 'orange' : 'purple');
        }
        expect(excludedIds(games)).toHaveLength(30);
        expect(isOver(games)).toBe(true);
      }
    }, 60_000);
  }
});
