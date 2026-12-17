/**
 * Mode stage (hero): wipe timing curve, layout invariants and the data-driven casts.
 */
import { describe, expect, it } from 'vitest';
import rawCatalog from '@/data/pokemon.json';
import rawModel from '@/data/competitive-model.json';
import ranked from '@/data/meta/2026-10/ranked-uniteapi-2026-11-02.json';
import { PokemonCatalogService } from '@/features/pokemon-catalog/PokemonCatalogService';
import { CompetitiveDataService } from '@/features/competitive-data/CompetitiveDataService';
import { CompositionModel } from '@/features/team-balancer/CompositionModel';
import { TeamGenerator } from '@/features/team-generator/TeamGenerator';
import { MODE_IDS } from '@/features/team-generator/modes';
import { stageCast } from '@/features/hero/cast';
import {
  ART_SCALE,
  CENTER,
  CORNERS,
  FLOATERS,
  STAGE_COLORS,
  arrive,
  bobTiming,
  cover,
  spotFor,
  stageColor,
} from '@/features/hero/stage';
import type { CompetitiveModel, CompetitiveSnapshot, PokemonCatalog } from '@/types/domain';
import { FUNCTIONAL_ROLES } from '@/types/domain';

const catalog = new PokemonCatalogService(rawCatalog as PokemonCatalog);
const model = new CompositionModel(rawModel as CompetitiveModel);
const competitive = new CompetitiveDataService([ranked as CompetitiveSnapshot], '2026-10');
const generator = new TeamGenerator(catalog, competitive, model);
const src = { catalog, model, generator };

/** WCAG relative luminance contrast. */
function contrast(a: string, b: string): number {
  const lum = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r! + 0.7152 * g! + 0.0722 * bl!;
  };
  const [hi, lo] = [lum(a), lum(b)].sort((x, y) => y - x);
  return (hi! + 0.05) / (lo! + 0.05);
}

describe('stage wipe curve', () => {
  it('cover() runs 0 → 1, monotonic, slow start and fast middle', () => {
    expect(cover(0)).toBe(0);
    expect(cover(1)).toBe(1);
    let prev = 0;
    for (let i = 1; i <= 200; i++) {
      const c = cover(i / 200);
      expect(c).toBeGreaterThanOrEqual(prev - 1e-12);
      prev = c;
    }
    expect(cover(0.5)).toBeLessThan(0.25); // half the time covers under a quarter
    expect(cover(0.62)).toBeGreaterThan(0.8); // the rush through the middle
  });

  it('arrive() starts halfway and lands before the sweep ends', () => {
    expect(arrive(0.4)).toBe(0);
    expect(arrive(0.5)).toBe(0);
    expect(arrive(0.92)).toBe(1);
    expect(arrive(0.7)).toBeGreaterThan(0.5);
  });

  it('bob timing is deterministic and within 3.2–5 s', () => {
    for (let i = 0; i < 12; i++) {
      const a = bobTiming(i);
      expect(a).toEqual(bobTiming(i));
      expect(a.duration).toBeGreaterThanOrEqual(3.2);
      expect(a.duration).toBeLessThanOrEqual(5);
      expect(a.delay).toBeLessThanOrEqual(0);
      expect(a.delay).toBeGreaterThanOrEqual(-4);
    }
  });
});

describe('stage palette', () => {
  it('ink text on every stage colour meets WCAG AA (4.5:1)', () => {
    for (const c of Object.values(STAGE_COLORS)) {
      expect(contrast('#1B1530', c)).toBeGreaterThanOrEqual(4.5);
      expect(contrast('#42395A', c)).toBeGreaterThanOrEqual(4.5); // --color-ink-3 on the page
    }
  });
  it('every mode has a stage colour', () => {
    for (const id of MODE_IDS) expect(Object.values(STAGE_COLORS)).toContain(stageColor(id));
  });
});

describe('stage casts (real data)', () => {
  it('Equilibrado shows a real five-role team: the centre plus four floaters cover all roles', () => {
    const cast = stageCast('balanced', src);
    const team = [cast.center, ...cast.floaters.slice(0, 4)];
    const roles = new Set(team.map((id) => model.profile(id)?.primary));
    expect([...roles].sort()).toEqual([...FUNCTIONAL_ROLES].sort());
    // and the idle shuffle keeps each slot's role
    cast.pools.forEach((pool, i) => {
      const role = model.profile(cast.floaters[i]!)?.primary;
      for (const id of pool) expect(model.profile(id)?.primary).toBe(role);
    });
  });

  it('Meta is ordered by competitive power', () => {
    const cast = stageCast('meta', src);
    const order = [cast.center, ...cast.floaters].map((id) => model.profile(id)?.power ?? -1);
    for (let i = 1; i < order.length; i++) expect(order[i]).toBeLessThanOrEqual(order[i - 1]!);
  });

  it('every mode gets a full, deterministic cast of Pokémon with artwork', () => {
    for (const id of MODE_IDS) {
      const a = stageCast(id, src);
      expect(a).toEqual(stageCast(id, src));
      const all = [a.center, ...a.floaters, ...a.corners];
      expect(all).toHaveLength(1 + FLOATERS.length + CORNERS.length);
      for (const pid of all) expect(catalog.get(pid)?.thumbnail).toBeTruthy();
      expect(a.pools).toHaveLength(FLOATERS.length);
    }
  });

  it('the subject sits in the phone crop (centre 600 design px of the frame)', () => {
    expect(CENTER.x).toBeGreaterThanOrEqual(720 - 300);
    expect(CENTER.x + CENTER.w).toBeLessThanOrEqual(720 + 300);
  });

  it('a subject grown for its optical size keeps its feet in place and stays in the phone crop', () => {
    for (const id of Object.keys(ART_SCALE)) {
      const s = spotFor(CENTER, id);
      expect(s.w).toBeGreaterThan(CENTER.w);
      expect(s.x + s.w / 2).toBeCloseTo(CENTER.x + CENTER.w / 2, 5);
      expect(s.y + s.w).toBe(CENTER.y + CENTER.w);
      expect(s.x).toBeGreaterThanOrEqual(720 - 300);
      expect(s.x + s.w).toBeLessThanOrEqual(720 + 300);
      expect(s.y).toBeGreaterThan(0);
    }
    expect(spotFor(CENTER, 'pikachu')).toBe(CENTER);
  });
});
