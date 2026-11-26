import { describe, expect, it, beforeEach } from 'vitest';
import rawCatalog from '@/data/pokemon.json';
import { PokemonCatalogService } from '@/features/pokemon-catalog/PokemonCatalogService';
import { validateCatalog } from '@/features/pokemon-catalog/catalog-validation';
import { CompetitiveDataService } from '@/features/competitive-data/CompetitiveDataService';
import { competitiveSnapshotSchema } from '@/features/pokemon-catalog/schema';
import { TeamGenerator, DEFAULT_OPTIONS } from '@/features/team-generator/TeamGenerator';
import { MODE_IDS } from '@/features/team-generator/modes';
import {
  decodeShare,
  encodeShare,
  sanitizeTeamName,
  buildShareText,
} from '@/features/sharing/ShareService';
import { monogram, qualifier } from '@/features/asset-manager/emblem';
import { StorageService } from '@/features/storage/StorageService';
import type { CompetitiveSnapshot, PokemonCatalog } from '@/types/domain';
import worlds from '@/data/tournaments/2026-10/pokemon-unite-world-championship-2026.json';
import ranked from '@/data/meta/2026-10/ranked-uniteapi-2026-11-02.json';

const snapshots = [ranked, worlds].map(
  (s) => competitiveSnapshotSchema.parse(s) as CompetitiveSnapshot,
);

describe('Bundled catalog (real data)', () => {
  it('passes validation with no errors', () => {
    const { catalog, issues } = validateCatalog(rawCatalog);
    expect(catalog).not.toBeNull();
    expect(issues.filter((i) => i.level === 'error')).toEqual([]);
  });
  it('has the verified roster size and enough Pokémon per role for single-role modes', () => {
    const c = new PokemonCatalogService(rawCatalog as PokemonCatalog);
    expect(c.size).toBe(102);
    for (const n of Object.values(c.roleCounts())) expect(n).toBeGreaterThanOrEqual(10);
    expect(c.statCoverage()).toBe(1);
  });
  it('validation catches duplicates, bad roles and unlicensed images', () => {
    const bad = structuredClone(rawCatalog) as PokemonCatalog;
    bad.pokemon.push({ ...bad.pokemon[0]! });
    bad.pokemon[1]!.image = 'x.webp';
    bad.pokemon[1]!.thumbnail = 'x-thumb.webp';
    bad.pokemon[1]!.assetLicense = null;
    const { issues } = validateCatalog(bad);
    const messages = issues.filter((i) => i.level === 'error').map((i) => i.message);
    expect(messages.some((m) => m.includes('Duplicate id'))).toBe(true);
    expect(messages.some((m) => m.includes('without recorded license'))).toBe(true);
    const wrongRole = structuredClone(rawCatalog) as { pokemon: { role: string }[] };
    wrongRole.pokemon[0]!.role = 'Tank';
    expect(validateCatalog(wrongRole).catalog).toBeNull();
  });
  it('every mode is available with the real data, and generates valid lineups', () => {
    const c = new PokemonCatalogService(rawCatalog as PokemonCatalog);
    const g = new TeamGenerator(c, new CompetitiveDataService(snapshots, '2026-10'));
    for (const id of MODE_IDS) {
      expect(g.availability(id).available, id).toBe(true);
      const r = g.generate({
        modeId: id,
        seed: 'real',
        options: { ...DEFAULT_OPTIONS, date: '2026-11-26' },
      });
      expect(new Set([...r.purple, ...r.orange]).size).toBe(id === 'mirror' ? 5 : 10);
    }
  });
  it('forgotten legends never draws Pokémon released after Worlds 2026', () => {
    const c = new PokemonCatalogService(rawCatalog as PokemonCatalog);
    const g = new TeamGenerator(c, new CompetitiveDataService(snapshots, '2026-10'));
    const late = c
      .enabled()
      .filter((p) => (p.releaseDate ?? '') > '2026-08-28')
      .map((p) => p.id);
    expect(late).toEqual(expect.arrayContaining(['jolteon', 'flareon', 'toxtricity', 'morpeko']));
    for (let s = 0; s < 50; s++) {
      const r = g.generate({
        modeId: 'forgotten-legends',
        seed: `f${s}`,
        options: DEFAULT_OPTIONS,
      });
      for (const id of [...r.purple, ...r.orange]) expect(late).not.toContain(id);
    }
  });
});

describe('Share links', () => {
  const payload = {
    modeId: 'balanced' as const,
    seed: 'abc234',
    catalogVersion: '2026.11.26',
    purple: ['snorlax', 'pikachu', 'lucario', 'eldegoss', 'absol'],
    orange: ['blastoise', 'cinderace', 'machamp', 'blissey', 'talonflame'],
    teamNames: { purple: 'Los Ronchos', orange: '<b>Naranja</b>' },
    context: { rule: 'triple-attacker' },
  };
  it('round-trips explicit Pokémon ids', () => {
    const decoded = decodeShare(`?${encodeShare(payload)}`);
    expect(decoded.ok).toBe(true);
    if (!decoded.ok) return;
    expect(decoded.payload.purple).toEqual(payload.purple);
    expect(decoded.payload.orange).toEqual(payload.orange);
    expect(decoded.payload.teamNames?.purple).toBe('Los Ronchos');
    expect(decoded.payload.teamNames?.orange).toBe('bNaranja/b');
    expect(decoded.payload.context?.rule).toBe('triple-attacker');
  });
  it('rejects malformed or hostile params', () => {
    expect(decodeShare('').ok).toBe(false);
    expect(decodeShare('?m=balanced&p=a.b.c&o=d.e.f.g.h&s=x&c=1')).toEqual({
      ok: false,
      reason: 'invalid',
    });
    expect(decodeShare('?m=evil&p=a.b.c.d.e&o=f.g.h.i.j&s=x&c=1')).toEqual({
      ok: false,
      reason: 'invalid',
    });
    expect(decodeShare('?m=chaos&p=a.b.c.d.<script>&o=f.g.h.i.j&s=x&c=1')).toEqual({
      ok: false,
      reason: 'invalid',
    });
    expect(decodeShare('?m=chaos&p=a.a.c.d.e&o=f.g.h.i.j&s=x&c=1')).toEqual({
      ok: false,
      reason: 'invalid',
    });
  });
  it('sanitises team names', () => {
    expect(sanitizeTeamName('  \u0007Equipo <img>  ')).toBe('Equipo img');
    expect(sanitizeTeamName('x'.repeat(50))).toHaveLength(24);
    expect(sanitizeTeamName('   ')).toBeUndefined();
  });
  it('builds the share text', () => {
    const text = buildShareText({
      header: 'UNITE SPIN — Desafío 5v5',
      purpleLabel: 'Equipo Morado',
      orangeLabel: 'Equipo Naranja',
      purple: ['Snorlax'],
      orange: ['Blastoise'],
      modeLine: 'Modo: Equilibrado',
      footer: 'Genera tu propio desafío en UNITE Spin.',
    });
    expect(text.split('\n')[0]).toBe('UNITE SPIN — Desafío 5v5');
    expect(text).toContain('Equipo Morado:\nSnorlax');
  });
});

describe('Emblem monograms', () => {
  it.each([
    ['Snorlax', 'Sn'],
    ['Mr. Mime', 'MM'],
    ['Mewtwo X', 'MX'],
    ['Mega Charizard Y', 'CY'],
    ['Mega Lucario', 'Lu'],
    ['Alolan Ninetales', 'Ni'],
    ['Ho-Oh', 'HO'],
    ["Sirfetch'd", 'Si'],
  ])('%s → %s', (name, mono) => expect(monogram(name)).toBe(mono));
  it('qualifiers', () => {
    expect(qualifier('Galarian Rapidash')).toBe('GALAR');
    expect(qualifier('Mega Gyarados')).toBe('MEGA');
    expect(qualifier('Pikachu')).toBeNull();
  });
});

describe('StorageService', () => {
  const mem = new Map<string, string>();
  beforeEach(() => {
    mem.clear();
    (globalThis as { window?: unknown }).window = {
      localStorage: {
        getItem: (k: string) => mem.get(k) ?? null,
        setItem: (k: string, v: string) => void mem.set(k, v),
        removeItem: (k: string) => void mem.delete(k),
        key: (i: number) => [...mem.keys()][i] ?? null,
        get length() {
          return mem.size;
        },
      },
    };
    StorageService._reset();
  });
  const parse = (raw: unknown) =>
    Array.isArray(raw) && raw.every((x) => typeof x === 'number')
      ? { success: true as const, data: raw as number[] }
      : { success: false as const };

  it('reads what it wrote', () => {
    StorageService.write('k', [1, 2]);
    expect(StorageService.read('k', parse, [])).toEqual({ value: [1, 2], corrupted: false });
  });
  it('discards corrupted JSON and invalid shapes instead of crashing', () => {
    mem.set('unitespin:v1:k', '{not json');
    expect(StorageService.read('k', parse, [9])).toEqual({ value: [9], corrupted: true });
    expect(mem.has('unitespin:v1:k')).toBe(false);
    mem.set('unitespin:v1:k', '["a"]');
    expect(StorageService.read('k', parse, [9]).corrupted).toBe(true);
  });
  it('clearAll only removes UNITE Spin keys', () => {
    mem.set('other-app', 'x');
    StorageService.write('a', [1]);
    StorageService.clearAll();
    expect([...mem.keys()]).toEqual(['other-app']);
  });
});
