import { describe, expect, it } from 'vitest';
import rawData from '@/data/draft-data.json';
import type { DraftData, DraftPokemon, KitTags, Moveset } from '@/features/draft/types';
import { AXES } from '@/features/draft/types';
import {
  currentTurn,
  emptyState,
  kitCounter,
  pickSides,
  recommend,
  roleFit,
  setOf,
  unavailable,
} from '@/features/draft/engine';
import catalogJson from '@/data/pokemon.json';

const real = rawData as unknown as DraftData;

// ───────────── synthetic fixture: deterministic engine behaviour ─────────────

const noTags = (): KitTags => ({
  hardCC: [],
  slow: [],
  antiHeal: [],
  statDebuff: [],
  mobility: [],
  unstoppable: [],
  shield: [],
  heal: [],
  cleanse: [],
  untargetable: [],
  execute: [],
  wildBonus: [],
  allyBuff: [],
});
const axes = (v = 0.5) => Object.fromEntries(AXES.map((a) => [a, v])) as Moveset['axes'];
function mon(over: Partial<DraftPokemon> & { roles: number[] }): DraftPokemon {
  return {
    pickShare: 0.1,
    priorSource: 'pro',
    pickRate: 20,
    banRate: 10,
    presence: 30,
    games: 50,
    winRate: 50,
    syn: {},
    synN: {},
    lanes: null,
    answeredBy: {},
    range: 'Melee',
    damage: 'Physical',
    officialRole: 'All-Rounder',
    stats: { offense: 3, endurance: 3, mobility: 2.5, scoring: 2, support: 1 },
    earlyGame: 'average',
    farmDependency: 'medium',
    spikeLevel: 5,
    evolutionLevels: [],
    uniteLevel: 9,
    kit: noTags(),
    sets: [
      {
        name: 'A',
        lane: 'Path Damage',
        moves: ['X', 'Y'],
        unlock: [5, 7],
        axes: axes(),
        held: [],
        battle: null,
      },
    ],
    powerSpikes: null,
    ...over,
  };
}
const J = [1, 0, 0, 0, 0];
const T = [0, 1, 0, 0, 0];
const S = [0, 0, 1, 0, 0];
const C = [0, 0, 0, 1, 0];
const B = [0, 0, 0, 0, 1];

const lockKit = noTags();
lockKit.hardCC.push({
  move: 'Mean Look',
  slot: 'move1-upgrade',
  level: 4,
  evidence: 'surrounded by a black zone they cannot leave for 3s',
  kind: 'trap',
  seconds: 3,
  delivery: 'targeted',
});
const antiKit = noTags();
antiKit.antiHeal.push({
  move: 'Curse',
  slot: 'move2-upgrade',
  level: 6,
  evidence: 'decreasing HP recovery',
});
const healKit = noTags();
healKit.heal.push({
  move: 'Heal',
  slot: 'move1-upgrade',
  level: 5,
  evidence: 'restores allies HP',
  target: 'allies',
});

const fixture: DraftData = {
  ...real,
  patch: { ...real.patch, changes: {} },
  pokemon: {
    jungler: mon({
      roles: J,
      stats: { offense: 4.5, endurance: 2, mobility: 4.5, scoring: 3, support: 0.5 },
    }),
    jungler2: mon({ roles: J }),
    tank: mon({
      roles: T,
      kit: lockKit,
      sets: [
        {
          name: 'Lock',
          lane: 'Path Tank',
          moves: ['Mean Look', 'Y'],
          unlock: [4, 6],
          axes: axes(),
          held: [],
          battle: null,
        },
      ],
    }),
    healer: mon({
      roles: S,
      kit: healKit,
      sets: [
        {
          name: 'Heal',
          lane: 'Path Support',
          moves: ['Heal', 'Y'],
          unlock: [5, 7],
          axes: axes(),
          held: [],
          battle: null,
        },
      ],
      syn: { partner: 4 },
    }),
    curse: mon({
      roles: S,
      kit: antiKit,
      sets: [
        {
          name: 'Curse',
          lane: 'Path Support',
          moves: ['X', 'Curse'],
          unlock: [5, 6],
          axes: axes(),
          held: [],
          battle: null,
        },
      ],
    }),
    carry: mon({
      roles: C,
      range: 'Ranged',
      stats: { offense: 4, endurance: 1.5, mobility: 1.5, scoring: 2, support: 0.5 },
    }),
    partner: mon({ roles: B, pickShare: 0.05 }),
    bruiser: mon({ roles: B, pickShare: 0.2 }),
  },
};

describe('draft order', () => {
  it('alternates 1-2-2-2-2-1 from the first-pick side', () => {
    expect(pickSides('ally').join(',')).toBe(
      'ally,enemy,enemy,ally,ally,enemy,enemy,ally,ally,enemy',
    );
    expect(pickSides('enemy')[0]).toBe('enemy');
  });

  it('reports whose turn it is and how many picks the turn has left', () => {
    const s = emptyState('ally');
    expect(currentTurn(s)).toMatchObject({ side: 'ally', pickNo: 1, left: 1 });
    s.picks.ally = ['a'];
    expect(currentTurn(s)).toMatchObject({ side: 'enemy', pickNo: 2, left: 2 });
    s.picks.enemy = ['b'];
    expect(currentTurn(s)).toMatchObject({ side: 'enemy', pickNo: 3, left: 1 });
    s.picks.enemy = ['b', 'c'];
    expect(currentTurn(s)).toMatchObject({ side: 'ally', pickNo: 4, left: 2 });
    s.picks.ally = ['a', 'd', 'e', 'f', 'g'];
    s.picks.enemy = ['b', 'c', 'h', 'i'];
    expect(currentTurn(s)).toMatchObject({ side: 'enemy', pickNo: 10, left: 1 });
    s.picks.enemy.push('j');
    expect(currentTurn(s).done).toBe(true);
  });

  it('treats bans, picks and All-Star discards as unavailable', () => {
    const s = emptyState();
    s.bans.ally = ['x'];
    s.picks.enemy = ['y'];
    s.locked = ['z'];
    expect([...unavailable(s)].sort()).toEqual(['x', 'y', 'z']);
  });
});

describe('draft engine (fixture)', () => {
  it('never recommends a second jungler over the open roles', () => {
    expect(roleFit('jungler2', ['jungler'], fixture)).toBeLessThan(
      roleFit('tank', ['jungler'], fixture),
    );
  });

  it('answers a mobile pick with reliable lockdown and quotes the move', () => {
    const r = kitCounter('tank', ['jungler'], fixture);
    const lock = r.reasons.find((x) => x.rule === 'lockdown');
    expect(lock?.move).toBe('Mean Look');
    expect(lock?.evidence).toContain('cannot leave');
  });

  it('answers a healer with anti-heal', () => {
    expect(
      kitCounter('curse', ['healer'], fixture).reasons.some((x) => x.rule === 'antiHeal'),
    ).toBe(true);
  });

  it('dives an immobile ranged carry with a mobile high-offense pick', () => {
    expect(kitCounter('jungler', ['carry'], fixture).reasons.some((x) => x.rule === 'dive')).toBe(
      true,
    );
  });

  it('pick-denies the opponent’s favourite partner', () => {
    const s = emptyState('enemy');
    s.picks.enemy = ['healer'];
    const deny = recommend(s, fixture, 'ally').find((r) => r.category === 'deny');
    expect(deny?.pick.id).toBe('partner');
  });

  it('returns distinct, available picks', () => {
    const s = emptyState('ally');
    s.bans.enemy = ['bruiser'];
    const recs = recommend(s, fixture, 'ally');
    const ids = recs.map((r) => r.pick.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).not.toContain('bruiser');
  });
});

describe('draft data (built)', () => {
  const ids = (catalogJson as { pokemon: { id: string }[] }).pokemon.map((p) => p.id);

  it('covers the whole roster with movesets and annotated kits', () => {
    expect(Object.keys(real.pokemon).sort()).toEqual([...ids].sort());
    expect(real.unannotated).toEqual([]);
    for (const id of ids) expect(real.pokemon[id]!.sets.length, id).toBeGreaterThan(0);
  });

  it('keeps a verbatim quote on every fact the UI cites', () => {
    for (const [id, p] of Object.entries(real.pokemon))
      for (const k of ['hardCC', 'antiHeal', 'unstoppable', 'shield', 'heal', 'cleanse'] as const)
        for (const f of p.kit[k]) expect(f.evidence.length, `${id} ${f.move}`).toBeGreaterThan(5);
  });

  it('resolves each moveset to its own upgrades only', () => {
    for (const id of ids) {
      const p = real.pokemon[id]!;
      p.sets.forEach((set, i) => {
        const s = emptyState();
        s.sets[id] = i;
        const tags = setOf(id, real, s)!.tags;
        for (const f of tags.hardCC)
          if (f.slot === 'move1-upgrade' || f.slot === 'move2-upgrade')
            expect(set.moves, `${id} ${f.move}`).toContain(f.move);
      });
    }
  });

  it('beats popularity alone out of sample', () => {
    const b = real.backtest!;
    expect(b.testGames).toBeGreaterThan(100);
    expect(b.completeTop5.model).toBeGreaterThan(b.completeTop5.popularity);
  });

  it('records the latest patch changes for roster Pokémon', () => {
    for (const id of Object.keys(real.patch.changes)) expect(ids).toContain(id);
  });
});
