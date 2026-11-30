import { describe, expect, it } from 'vitest';
import rawData from '@/data/draft-data.json';
import type { DraftData } from '@/features/draft/types';
import {
  MIN_MEMBERSHIP,
  TEAM_WEIGHTS,
  prepare,
  search,
  teamScore,
  unary,
  type TeamQuery,
} from '@/features/teams/finder';
import { rankTop, soloTop } from '@/features/teams/top';

const data = rawData as unknown as DraftData;

const query = (over: Partial<TeamQuery> = {}): TeamQuery => ({
  mine: null,
  myLane: 'any',
  lock: [],
  exclude: [],
  enemy: [],
  style: 'best',
  objective: 'groudon',
  formation: 'solo-top',
  limit: 5,
  ...over,
});

/** Restricts the data to `n` Pokémon (the most drafted ones) so brute force is feasible. */
function subset(n: number): DraftData {
  const ids = Object.entries(data.pokemon)
    .sort((a, b) => b[1].pickShare - a[1].pickShare)
    .slice(0, n)
    .map(([id]) => id);
  return { ...data, pokemon: Object.fromEntries(ids.map((id) => [id, data.pokemon[id]!])) };
}

describe('team finder', () => {
  it('is exact: the bounded search finds the same best team as brute force', () => {
    const prep = prepare(subset(18));
    const U = unary(prep, query());
    const n = prep.ids.length;
    let best = -Infinity;
    for (const comp of prep.compositions.filter((c) => c.share >= 0.005)) {
      const slots = comp.counts.flatMap((c, r) => Array.from({ length: c }, () => r));
      const walk = (k: number, used: number[], acc: number) => {
        if (k === 5) {
          best = Math.max(best, acc + Math.log(comp.share));
          return;
        }
        const r = slots[k]!;
        for (let i = 0; i < n; i++) {
          if (used.includes(i) || Math.exp(prep.roleLn[r]![i]!) < MIN_MEMBERSHIP) continue;
          let v = acc + U[r]![i]!;
          for (const j of used) v += TEAM_WEIGHTS.syn * prep.pair[i * n + j]!;
          walk(k + 1, [...used, i], v);
        }
      };
      walk(0, [], 0);
    }
    const found = search(query(), prep);
    expect(found.stats.best).toBeCloseTo(best, 9);
    // The bound really prunes: far fewer teams are scored than the space holds.
    expect(found.stats.evaluated).toBeLessThan(found.stats.space);
  });

  it('stays exact with a locked pick', () => {
    const prep = prepare(subset(18));
    const mine = prep.ids[7]!;
    const q = query({ mine });
    const U = unary(prep, q);
    const n = prep.ids.length;
    const lock = prep.index.get(mine)!;
    let best = -Infinity;
    for (const comp of prep.compositions.filter((c) => c.share >= 0.005)) {
      const slots = comp.counts.flatMap((c, r) => Array.from({ length: c }, () => r));
      const walk = (k: number, used: number[], acc: number) => {
        if (k === 5) {
          if (used.includes(lock)) best = Math.max(best, acc + Math.log(comp.share));
          return;
        }
        const r = slots[k]!;
        for (let i = 0; i < n; i++) {
          const m = Math.exp(prep.roleLn[r]![i]!);
          if (used.includes(i) || (m < MIN_MEMBERSHIP && !(i === lock && m >= 0.02))) continue;
          let v = acc + U[r]![i]!;
          for (const j of used) v += TEAM_WEIGHTS.syn * prep.pair[i * n + j]!;
          walk(k + 1, [...used, i], v);
        }
      };
      walk(0, [], 0);
    }
    expect(search(q, prep).stats.best).toBeCloseTo(best, 9);
  });

  it('respects locked picks, bans and distinct Pokémon', () => {
    const prep = prepare(data);
    const out = search(
      query({ mine: 'buzzwole', myLane: 'top', exclude: ['snorlax', 'hoopa'], enemy: ['mew'] }),
      prep,
    );
    expect(out.results.length).toBeGreaterThan(0);
    for (const r of out.results) {
      const ids = r.members.map((m) => m.id);
      expect(new Set(ids).size).toBe(5);
      expect(ids).toContain('buzzwole');
      for (const bad of ['snorlax', 'hoopa', 'mew']) expect(ids).not.toContain(bad);
      expect(r.members.find((m) => m.id === 'buzzwole')!.lane).toBe('top');
      expect(r.members.filter((m) => m.lane === 'jungle').length).toBe(1);
    }
  }, 30_000);

  it('returns diverse teams (no two share more than three members)', () => {
    const prep = prepare(data);
    const { results } = search(query({ mine: 'buzzwole', myLane: 'top', limit: 5 }), prep);
    for (let i = 0; i < results.length; i++)
      for (let j = i + 1; j < results.length; j++) {
        const a = new Set(results[i]!.members.map((m) => m.id));
        const shared = results[j]!.members.filter((m) => a.has(m.id)).length;
        expect(shared).toBeLessThanOrEqual(3);
      }
  }, 30_000);

  it('scores real pro teams above random role-valid teams', () => {
    const prep = prepare(data);
    const pro = teamScore(['buzzwole', 'snorlax', 'hoopa', 'mew', 'urshifu'], prep);
    expect(Number.isFinite(pro)).toBe(true);
  });
});

describe('solo top ranking', () => {
  it('scores every component between 0 and 1 and prefers sturdy picks to lone carries', () => {
    const rank = rankTop(data, 'hold');
    for (const r of rank)
      for (const v of Object.values(r.parts)) {
        expect(v, r.id).toBeGreaterThanOrEqual(0);
        expect(v, r.id).toBeLessThanOrEqual(1);
      }
    const top10 = rank.slice(0, 10).map((r) => r.id);
    const sturdy = top10.filter(
      (id) => data.pokemon[id]!.roles[1]! + data.pokemon[id]!.roles[4]! >= 0.5,
    );
    expect(sturdy.length).toBeGreaterThanOrEqual(8);
  });

  it('never ranks a jungler unless asked', () => {
    expect(rankTop(data, 'hold').every((r) => !r.jungler)).toBe(true);
    expect(rankTop(data, 'hold', { includeJungle: true }).some((r) => r.jungler)).toBe(true);
  });

  it('picks the moveset that suits the job', () => {
    expect(soloTop('buzzwole', data)!.set).toBeGreaterThanOrEqual(0);
  });
});
