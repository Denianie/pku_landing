import { describe, expect, it } from 'vitest';
import {
  SeededRandom,
  createSeed,
  isValidSeed,
} from '@/features/team-generator/SeededRandomGenerator';
import { TeamBalancer, labelFor, CRITICAL_CAP, DEFAULT_BALANCE_WEIGHTS } from '@/features/team-balancer/TeamBalancer';
import { CompositionModel } from '@/features/team-balancer/CompositionModel';
import type { PokemonProfile } from '@/types/domain';
import { makePokemon, setup } from './fixtures';

describe('SeededRandom', () => {
  it('is deterministic', () => {
    const a = new SeededRandom('hello');
    const b = new SeededRandom('hello');
    for (let i = 0; i < 100; i++) expect(a.nextUint32()).toBe(b.nextUint32());
  });
  it('int() is roughly uniform', () => {
    const rng = new SeededRandom('uniform');
    const counts = new Array(10).fill(0);
    for (let i = 0; i < 100_000; i++) counts[rng.int(10)]++;
    for (const c of counts) expect(Math.abs(c - 10_000)).toBeLessThan(500);
  });
  it('sample() returns distinct items', () => {
    const rng = new SeededRandom('s');
    const out = rng.sample([1, 2, 3, 4, 5, 6, 7, 8], 5);
    expect(new Set(out).size).toBe(5);
  });
  it('weightedSample() never returns zero-weight items and respects weights', () => {
    const rng = new SeededRandom('w');
    const items = ['a', 'b', 'c'];
    const w = (x: string) => (x === 'a' ? 3 : x === 'b' ? 1 : 0);
    const counts: Record<string, number> = { a: 0, b: 0, c: 0 };
    for (let i = 0; i < 20_000; i++) counts[rng.weightedSample(items, w, 1)[0]!]!++;
    expect(counts.c).toBe(0);
    expect(counts.a! / counts.b!).toBeGreaterThan(2.6);
    expect(counts.a! / counts.b!).toBeLessThan(3.4);
  });
  it('createSeed() yields valid shareable seeds', () => {
    for (let i = 0; i < 50; i++) expect(isValidSeed(createSeed())).toBe(true);
    expect(isValidSeed('<script>')).toBe(false);
  });
});

describe('TeamBalancer', () => {
  it('identical teams score 100', () => {
    const { catalog } = setup(12);
    const balancer = new TeamBalancer((id) => catalog.get(id), { statScale: { min: 1, max: 5 } });
    const team = catalog
      .enabled()
      .slice(0, 5)
      .map((p) => p.id);
    expect(balancer.evaluate({ purple: team, orange: team }).score).toBe(100);
  });
  it('renormalises weights when data is missing (no penalty)', () => {
    const mons = Array.from({ length: 10 }, (_, i) => makePokemon(i, 'Attacker', { stats: null }));
    const lookup = (id: string) => mons.find((m) => m.id === id);
    const balancer = new TeamBalancer(lookup, { statScale: null });
    const r = balancer.evaluate({
      purple: mons.slice(0, 5).map((m) => m.id),
      orange: mons.slice(5).map((m) => m.id),
    });
    expect(r.score).toBe(100); // only role parity available, and roles match
    // only role parity has data: coverage is its share of the weights (they sum to 1)
    expect(r.dataCoverage).toBeCloseTo(DEFAULT_BALANCE_WEIGHTS.roles, 5);
    expect(r.components.filter((c) => c.value === null).map((c) => c.key)).toEqual(
      expect.arrayContaining([
        'composition',
        'tempo',
        'offense',
        'defense',
        'utility',
        'mobility',
        'strength',
      ]),
    );
    expect(r.composition).toBeNull();
  });
  it('penalises role asymmetry', () => {
    const a = Array.from({ length: 5 }, (_, i) => makePokemon(i, 'Defender'));
    const b = Array.from({ length: 5 }, (_, i) => makePokemon(10 + i, 'Attacker'));
    const all = [...a, ...b];
    const balancer = new TeamBalancer((id) => all.find((m) => m.id === id), { statScale: null });
    expect(
      balancer.evaluate({ purple: a.map((m) => m.id), orange: b.map((m) => m.id) }).score,
    ).toBe(0);
  });
  it('labels thresholds', () => {
    expect(labelFor(90)).toBe('very-balanced');
    expect(labelFor(75)).toBe('balanced');
    expect(labelFor(55)).toBe('moderate');
    expect(labelFor(20)).toBe('asymmetric');
  });
});

/** Synthetic functional profiles: index → role vector (J, T, S, C, B). */
function profile(roles: number[], extra: Partial<PokemonProfile> = {}): PokemonProfile {
  const names = ['jungle', 'tank', 'support', 'carry', 'bruiser'] as const;
  return {
    roles,
    primary: names[roles.indexOf(Math.max(...roles))]!,
    pseudo: false,
    evidence: 100,
    spikeLevel: 5,
    evolutionLevels: [],
    dashOptions: 0,
    earlyGame: null,
    farmDependency: null,
    pro: { games: 100, winRate: 50, presence: 20 },
    power: 0.5,
    ...extra,
  };
}

describe('CompositionModel + TeamBalancer (functional roles)', () => {
  const pure = (r: number) => [0, 1, 2, 3, 4].map((k) => (k === r ? 0.96 : 0.01));
  const pokemon: Record<string, PokemonProfile> = {
    j1: profile(pure(0)),
    j2: profile(pure(0)),
    t1: profile(pure(1)),
    s1: profile(pure(2)),
    c1: profile(pure(3)),
    b1: profile(pure(4)),
    b2: profile(pure(4)),
    flex: profile([0.45, 0.01, 0.01, 0.01, 0.52]),
  };
  const model = new CompositionModel({
    compositions: [
      { counts: [1, 1, 1, 1, 1], share: 0.9 },
      { counts: [1, 1, 1, 0, 2], share: 0.1 },
    ],
    pokemon,
  });

  it('a textbook lineup fits; two junglers is a critical conflict', () => {
    const good = model.evaluate(['j1', 't1', 's1', 'c1', 'b1']);
    expect(good.issues).toEqual([]);
    expect(good.assignment).toEqual(['jungle', 'tank', 'support', 'carry', 'bruiser']);
    const bad = model.evaluate(['j1', 'j2', 't1', 's1', 'c1']);
    expect(bad.issues.map((i) => i.code)).toContain('jungle-conflict');
    expect(bad.issues.find((i) => i.code === 'jungle-conflict')!.ids.sort()).toEqual(['j1', 'j2']);
    expect(bad.fit).toBeLessThan(good.fit / 10);
  });

  it('flags a team with nobody who can jungle', () => {
    const r = model.evaluate(['t1', 's1', 'c1', 'b1', 'b2']);
    expect(r.issues.some((i) => i.code === 'no-jungler' && i.critical)).toBe(true);
  });

  it('a flex jungler/bruiser next to a real jungler plays bruiser, not a conflict', () => {
    const r = model.evaluate(['j1', 'flex', 't1', 's1', 'c1']);
    expect(r.issues.some((i) => i.critical)).toBe(false);
    expect(r.assignment[1]).toBe('bruiser');
  });

  it('a one-sided critical issue caps the score; a symmetric one does not', () => {
    const lookup = (id: string) => makePokemon(id.charCodeAt(0), 'Attacker', { id, stats: null });
    const balancer = new TeamBalancer(lookup, { statScale: null }, () => null, model);
    const oneSided = balancer.evaluate({
      purple: ['j1', 'j2', 't1', 's1', 'c1'],
      orange: ['j1', 't1', 's1', 'c1', 'b1'],
    });
    expect(oneSided.capped).toBe(true);
    expect(oneSided.score).toBeLessThanOrEqual(CRITICAL_CAP);
    expect(oneSided.label).toBe('asymmetric');
    const fair = balancer.evaluate({
      purple: ['j1', 't1', 's1', 'c1', 'b1'],
      orange: ['j2', 't1', 's1', 'c1', 'b2'],
    });
    expect(fair.capped).toBe(false);
    expect(fair.score).toBeGreaterThanOrEqual(85);
  });
});
