import { describe, expect, it } from 'vitest';
import { setup, makeCatalog } from './fixtures';
import { MODE_IDS, STRATEGIES, type ModeId } from '@/features/team-generator/modes';
import { DEFAULT_OPTIONS, type GenerationOptions } from '@/features/team-generator/TeamGenerator';
import { validateTeams } from '@/features/team-generator/ConstraintValidator';
import { SeededRandom } from '@/features/team-generator/SeededRandomGenerator';
import { GenerationError } from '@/features/team-generator/errors';
import { PokemonCatalogService } from '@/features/pokemon-catalog/PokemonCatalogService';
import { CompetitiveDataService } from '@/features/competitive-data/CompetitiveDataService';
import { TeamGenerator } from '@/features/team-generator/TeamGenerator';

const opts = (o: Partial<GenerationOptions> = {}): GenerationOptions => ({
  ...DEFAULT_OPTIONS,
  ...o,
});

describe('TeamGenerator — invariants for every mode', () => {
  const { generator, catalog } = setup(12);
  for (const modeId of MODE_IDS) {
    it(`${modeId}: 5 per team, 10 picks, no duplicates, constraints hold`, () => {
      for (let s = 0; s < 25; s++) {
        const r = generator.generate({
          modeId,
          seed: `seed-${s}`,
          options: opts({ date: '2026-11-26' }),
        });
        expect(r.purple).toHaveLength(5);
        expect(r.orange).toHaveLength(5);
        expect(new Set(r.purple).size).toBe(5);
        expect(new Set(r.orange).size).toBe(5);
        const env = generator.env(
          new SeededRandom(`${modeId}:${r.seed}`),
          opts({ date: '2026-11-26' }),
          r.context,
          modeId === 'daily',
        );
        const plan = STRATEGIES[modeId].plan(env);
        const issues = validateTeams({ teams: r, catalog, allowCrossTeamDuplicates: false, plan });
        expect(issues).toEqual([]);
        if (modeId !== 'mirror') {
          expect(r.purple.some((id) => r.orange.includes(id))).toBe(false);
        }
        expect(r.balance.score).toBeGreaterThanOrEqual(0);
        expect(r.balance.score).toBeLessThanOrEqual(100);
      }
    });
  }
});

describe('Determinism', () => {
  const { generator } = setup(12);
  it('same seed + mode ⇒ identical teams', () => {
    for (const modeId of ['balanced', 'chaos', 'meta', 'draft-challenge'] as ModeId[]) {
      const a = generator.generate({ modeId, seed: 'abc123', options: opts() });
      const b = generator.generate({ modeId, seed: 'abc123', options: opts() });
      expect([a.purple, a.orange]).toEqual([b.purple, b.orange]);
    }
  });
  it('different seeds produce different teams', () => {
    const seen = new Set<string>();
    for (let s = 0; s < 50; s++) {
      const r = generator.generate({ modeId: 'chaos', seed: `s${s}`, options: opts() });
      seen.add([...r.purple, ...r.orange].join(','));
    }
    expect(seen.size).toBe(50);
  });
  it('daily challenge is identical for any request seed on the same date', () => {
    const a = generator.generate({
      modeId: 'daily',
      seed: 'x',
      options: opts({ date: '2026-11-26' }),
    });
    const b = generator.generate({
      modeId: 'daily',
      seed: 'y',
      options: opts({ date: '2026-11-26', bannedIds: ['mon-000'] }),
    });
    const c = generator.generate({
      modeId: 'daily',
      seed: 'x',
      options: opts({ date: '2026-11-27' }),
    });
    expect([a.purple, a.orange]).toEqual([b.purple, b.orange]);
    expect([a.purple, a.orange]).not.toEqual([c.purple, c.orange]);
  });
});

describe('Balanced mode', () => {
  const { generator, catalog } = setup(12);
  it('uses one of each role per team by default', () => {
    for (let s = 0; s < 50; s++) {
      const r = generator.generate({ modeId: 'balanced', seed: `b${s}`, options: opts() });
      for (const team of [r.purple, r.orange]) {
        const roles = team.map((id) => catalog.require(id).role).sort();
        expect(roles).toEqual(['All-Rounder', 'Attacker', 'Defender', 'Speedster', 'Supporter']);
      }
    }
  });
  it('relaxes the template (with a warning) when a role runs out', () => {
    const { generator: g } = setup({
      Attacker: 12,
      Defender: 12,
      'All-Rounder': 12,
      Supporter: 1,
      Speedster: 12,
    });
    const r = g.generate({ modeId: 'balanced', seed: 'x', options: opts() });
    expect(r.warnings.some((w) => w.code === 'role-template-relaxed')).toBe(true);
    expect(new Set([...r.purple, ...r.orange]).size).toBe(10);
  });
});

describe('Role modes', () => {
  const { generator, catalog } = setup(12);
  const cases: [ModeId, string[]][] = [
    ['only-defender', ['Defender']],
    ['only-supporter', ['Supporter']],
    ['only-attacker', ['Attacker']],
    ['only-all-rounder', ['All-Rounder']],
    ['only-speedster', ['Speedster']],
    ['offensive-force', ['Attacker', 'All-Rounder']],
    ['fortress', ['Defender', 'Supporter']],
  ];
  for (const [modeId, roles] of cases) {
    it(`${modeId} only uses ${roles.join('/')}`, () => {
      for (let s = 0; s < 30; s++) {
        const r = generator.generate({ modeId, seed: `r${s}`, options: opts() });
        for (const id of [...r.purple, ...r.orange])
          expect(roles).toContain(catalog.require(id).role);
      }
    });
  }
  it('reports insufficient pool and suggests cross-team duplicates', () => {
    const { generator: g } = setup({
      Attacker: 12,
      Defender: 7,
      'All-Rounder': 12,
      Supporter: 12,
      Speedster: 12,
    });
    expect(g.availability('only-defender').available).toBe(false);
    expect(
      g.availability('only-defender', opts({ allowCrossTeamDuplicates: true })).available,
    ).toBe(true);
    try {
      g.generate({ modeId: 'only-defender', seed: 'x', options: opts() });
      throw new Error('should fail');
    } catch (e) {
      expect(e).toBeInstanceOf(GenerationError);
      expect((e as GenerationError).suggestions).toContain('enable-cross-team-duplicates');
    }
    const ok = g.generate({
      modeId: 'only-defender',
      seed: 'x',
      options: opts({ allowCrossTeamDuplicates: true }),
    });
    expect(ok.purple).toHaveLength(5);
  });
});

describe('Locks, bans, reroll, swap', () => {
  const { generator, catalog } = setup(12);
  it('locked Pokémon stay in their slot across regenerations', () => {
    const first = generator.generate({ modeId: 'balanced', seed: 'l1', options: opts() });
    const locked = [
      { team: 'purple' as const, index: 2, pokemonId: first.purple[2]! },
      { team: 'orange' as const, index: 0, pokemonId: first.orange[0]! },
    ];
    for (let s = 0; s < 30; s++) {
      const r = generator.generate({
        modeId: 'balanced',
        seed: `l${s}`,
        options: opts({ locked }),
      });
      expect(r.purple[2]).toBe(locked[0]!.pokemonId);
      expect(r.orange[0]).toBe(locked[1]!.pokemonId);
      expect(validateTeams({ teams: r, catalog, allowCrossTeamDuplicates: false, locked })).toEqual(
        [],
      );
    }
  });
  it('banned Pokémon never appear', () => {
    const bannedIds = catalog
      .enabled()
      .slice(0, 20)
      .map((p) => p.id);
    for (let s = 0; s < 40; s++) {
      const r = generator.generate({
        modeId: 'chaos',
        seed: `ban${s}`,
        options: opts({ bannedIds }),
      });
      for (const id of [...r.purple, ...r.orange]) expect(bannedIds).not.toContain(id);
    }
  });
  it('reroll changes exactly one slot and keeps the role in templated modes', () => {
    const r = generator.generate({ modeId: 'balanced', seed: 'rr', options: opts() });
    const next = generator.reroll(r, 'orange', 3, 1, opts());
    const changed = [...next.purple, ...next.orange].filter(
      (id, i) => id !== [...r.purple, ...r.orange][i],
    );
    expect(changed).toHaveLength(1);
    expect(catalog.require(next.orange[3]!).role).toBe(catalog.require(r.orange[3]!).role);
    expect(new Set([...next.purple, ...next.orange]).size).toBe(10);
  });
  it('reroll keeps mirror teams identical', () => {
    const r = generator.generate({ modeId: 'mirror', seed: 'm', options: opts() });
    expect(r.orange).toEqual(r.purple);
    const next = generator.reroll(r, 'purple', 1, 1, opts());
    expect(next.orange).toEqual(next.purple);
    expect(next.purple[1]).not.toBe(r.purple[1]);
  });
  it('swap exchanges a column and rejects locked slots / mode violations', () => {
    const r = generator.generate({ modeId: 'balanced', seed: 'sw', options: opts() });
    const s = generator.swap(r, 2, [], opts());
    expect(s.purple[2]).toBe(r.orange[2]);
    expect(s.orange[2]).toBe(r.purple[2]);
    expect(() =>
      generator.swap(r, 2, [{ team: 'purple', index: 2, pokemonId: r.purple[2]! }], opts()),
    ).toThrow(GenerationError);
    const mva = generator.generate({ modeId: 'meta-vs-anti', seed: 'q', options: opts() });
    expect(() => generator.swap(mva, 0, [], opts())).toThrow(/rules/);
  });
  it('rejects the same Pokémon locked on both teams unless duplicates are allowed', () => {
    const id = catalog.enabled()[0]!.id;
    const locked = [
      { team: 'purple' as const, index: 0, pokemonId: id },
      { team: 'orange' as const, index: 0, pokemonId: id },
    ];
    expect(() =>
      generator.generate({ modeId: 'chaos', seed: 'x', options: opts({ locked }) }),
    ).toThrow(GenerationError);
    const r = generator.generate({
      modeId: 'chaos',
      seed: 'x',
      options: opts({ locked, allowCrossTeamDuplicates: true }),
    });
    expect(r.purple[0]).toBe(id);
    expect(r.orange[0]).toBe(id);
  });
});

describe('Data-dependent modes', () => {
  it('are disabled without competitive data', () => {
    const { generator } = setup(12, false);
    for (const id of [
      'meta',
      'anti-meta',
      'tournament-picks',
      'forgotten-legends',
      'meta-vs-anti',
    ] as ModeId[]) {
      const a = generator.availability(id);
      expect(a.available).toBe(false);
      expect(a.reason).toMatch(/missing-(ranked|tournament)-data/);
      expect(() => generator.generate({ modeId: id, seed: 'x', options: opts() })).toThrow(
        GenerationError,
      );
    }
    expect(generator.availability('balanced').available).toBe(true);
  });
  it('meta draws from the most present Pokémon; anti-meta from the least', () => {
    const { generator, competitive, catalog } = setup(12);
    const ranking = competitive.rankedRanking(catalog.enabled()).map((r) => r.pokemonId);
    const top = new Set(ranking.slice(0, 20));
    const bottom = new Set(ranking.slice(-20));
    for (let s = 0; s < 20; s++) {
      const m = generator.generate({ modeId: 'meta', seed: `m${s}`, options: opts() });
      for (const id of [...m.purple, ...m.orange]) expect(top.has(id)).toBe(true);
      const a = generator.generate({ modeId: 'anti-meta', seed: `a${s}`, options: opts() });
      for (const id of [...a.purple, ...a.orange]) expect(bottom.has(id)).toBe(true);
    }
  });
  it('forgotten legends excludes Pokémon released after the event (not "zero data")', () => {
    const raw = makeCatalog(12);
    const late = raw.pokemon.slice(-12).map((p) => p.id);
    for (const p of raw.pokemon) if (late.includes(p.id)) p.releaseDate = '2026-10-13';
    const catalog = new PokemonCatalogService(raw);
    const { competitive: base } = setup(12);
    const competitive = new CompetitiveDataService(base.snapshots, '2026-10');
    const g = new TeamGenerator(catalog, competitive);
    for (let s = 0; s < 20; s++) {
      const r = g.generate({ modeId: 'forgotten-legends', seed: `f${s}`, options: opts() });
      for (const id of [...r.purple, ...r.orange]) expect(late).not.toContain(id);
    }
  });
});

describe('Custom mode', () => {
  const { generator, catalog } = setup(12);
  it('honours allowed roles, quotas and required Pokémon', () => {
    const required = catalog
      .byRole('Speedster')
      .slice(0, 2)
      .map((p) => p.id);
    const custom = {
      allowedRoles: ['Attacker', 'Defender', 'Speedster'] as const,
      roleQuotas: { Defender: 2 },
      requiredIds: required,
      balanceLevel: 'normal' as const,
    };
    for (let s = 0; s < 20; s++) {
      const r = generator.generate({
        modeId: 'custom',
        seed: `c${s}`,
        options: opts({ custom: { ...custom, allowedRoles: [...custom.allowedRoles] } }),
      });
      const all = [...r.purple, ...r.orange];
      for (const id of required) expect(all).toContain(id);
      for (const team of [r.purple, r.orange]) {
        const roles = team.map((id) => catalog.require(id).role);
        expect(roles.filter((x) => x === 'Defender').length).toBeGreaterThanOrEqual(2);
        for (const role of roles) expect(['Attacker', 'Defender', 'Speedster']).toContain(role);
      }
    }
  });
  it('rejects invalid configs', () => {
    const bad = {
      allowedRoles: ['Attacker' as const],
      roleQuotas: { Attacker: 6 },
      requiredIds: [],
      balanceLevel: 'off' as const,
    };
    expect(() =>
      generator.generate({ modeId: 'custom', seed: 'x', options: opts({ custom: bad }) }),
    ).toThrow(GenerationError);
  });
});

describe('Scale', () => {
  it('handles catalogs above 100 Pokémon quickly', () => {
    const { generator } = setup(30); // 150 Pokémon
    const t0 = performance.now();
    for (let s = 0; s < 200; s++)
      generator.generate({ modeId: 'balanced', seed: `big${s}`, options: opts() });
    const perSpin = (performance.now() - t0) / 200;
    expect(perSpin).toBeLessThan(25);
  });
  it('fails cleanly on catalogs too small for any team', () => {
    const { generator } = setup(1); // 5 Pokémon total
    expect(generator.availability('chaos').available).toBe(false);
    expect(
      generator.availability('chaos', opts({ allowCrossTeamDuplicates: true })).available,
    ).toBe(true);
  });
});
