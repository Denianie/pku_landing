import type { FunctionalRole, Pokemon } from '@/types/domain';
import { FUNCTIONAL_ROLES } from '@/types/domain';
import type { ModeId } from '@/features/team-generator/modes';
import type { PokemonCatalogService } from '@/features/pokemon-catalog/PokemonCatalogService';
import type { CompositionModel } from '@/features/team-balancer/CompositionModel';
import type { TeamGenerator } from '@/features/team-generator/TeamGenerator';
import { DEFAULT_OPTIONS } from '@/features/team-generator/TeamGenerator';
import { SeededRandom } from '@/features/team-generator/SeededRandomGenerator';
import { CORNERS, FLOATERS } from './stage';

/**
 * Who appears on each mode's stage. Chosen from real data, never hand-picked:
 *  - Equilibrado: the most-played pro Pokémon of each functional role (presence × role share),
 *    so one stage shows a real jungle, tank, support, carry and bruiser.
 *  - Meta: highest competitive power (ranked WR + pro WR + presence percentiles).
 *  - Caos: a fixed seeded draw from the whole roster.
 *  - Any other mode: that mode's own pool, strongest first.
 * Deterministic, so the prerendered HTML and the first client render match.
 */
export interface StageCast {
  center: string;
  floaters: string[];
  corners: string[];
  /** Candidates the idle shuffle may swap into each floater slot. */
  pools: string[][];
}

export interface CastSources {
  catalog: PokemonCatalogService;
  model: CompositionModel | null;
  generator: TeamGenerator;
}

const NEED = 1 + FLOATERS.length + CORNERS.length;

function withArt(list: readonly Pokemon[]): Pokemon[] {
  return list.filter((p) => !!p.thumbnail);
}

function power(src: CastSources, id: string): number {
  return src.model?.profile(id)?.power ?? -1;
}

function byPower(src: CastSources, list: readonly Pokemon[]): string[] {
  return [...list]
    .sort((a, b) => power(src, b.id) - power(src, a.id) || a.id.localeCompare(b.id))
    .map((p) => p.id);
}

/** Pro presence weighted by how much of a role each Pokémon actually plays. */
function topForRole(src: CastSources, pool: readonly Pokemon[], role: FunctionalRole): string[] {
  const idx = FUNCTIONAL_ROLES.indexOf(role);
  const score = (p: Pokemon) => {
    const prof = src.model?.profile(p.id);
    if (!prof) return -1;
    return (prof.pro.presence ?? 0) * (prof.roles[idx] ?? 0);
  };
  return pool
    .filter((p) => src.model?.profile(p.id)?.primary === role)
    .sort((a, b) => score(b) - score(a) || a.id.localeCompare(b.id))
    .map((p) => p.id);
}

/** Lays an ordered list onto the stage; short lists repeat (decoration only). */
function fromRanking(ranked: readonly string[], poolSize = 24): StageCast {
  const list = ranked.length ? ranked : [];
  const at = (i: number) => list[i % list.length]!;
  const pool = list.slice(0, Math.max(poolSize, NEED));
  return {
    center: at(0),
    floaters: FLOATERS.map((_, i) => at(i + 1)),
    corners: CORNERS.map((_, i) => at(i + 1 + FLOATERS.length)),
    pools: FLOATERS.map(() => pool),
  };
}

/** Floater slots for Equilibrado, in stage order (top-left, upper-right, mid-left, far-right, lower-right). */
const BALANCED_SLOTS: readonly FunctionalRole[] = ['jungle', 'support', 'tank', 'bruiser', 'carry'];

function balancedCast(src: CastSources, all: readonly Pokemon[]): StageCast | null {
  if (!src.model) return null;
  const ranked = Object.fromEntries(
    FUNCTIONAL_ROLES.map((r) => [r, topForRole(src, all, r)]),
  ) as Record<FunctionalRole, string[]>;
  if (FUNCTIONAL_ROLES.some((r) => ranked[r].length < 2)) return null;
  // Centre: the most-played carry; the floaters complete a real five-role team around it.
  const center = ranked.carry[0]!;
  const used = new Set([center]);
  const take = (role: FunctionalRole) => {
    const id = ranked[role].find((x) => !used.has(x)) ?? ranked[role][0]!;
    used.add(id);
    return id;
  };
  const floaters = BALANCED_SLOTS.map(take);
  const corners = [take('tank'), take('jungle')];
  return { center, floaters, corners, pools: BALANCED_SLOTS.map((r) => ranked[r].slice(0, 8)) };
}

export function stageCast(modeId: ModeId, src: CastSources): StageCast {
  const all = withArt(src.catalog.enabled());
  if (modeId === 'balanced') {
    const cast = balancedCast(src, all);
    if (cast) return cast;
  }
  if (modeId === 'chaos') {
    const order = new SeededRandom('stage:chaos').shuffle(all).map((p) => p.id);
    return { ...fromRanking(order), pools: FLOATERS.map(() => all.map((p) => p.id)) };
  }
  if (modeId === 'meta') return fromRanking(byPower(src, all));
  let pool: Pokemon[] = all;
  try {
    const ids = new Set(src.generator.pools(modeId, DEFAULT_OPTIONS).purple);
    const own = all.filter((p) => ids.has(p.id));
    if (own.length) pool = own;
  } catch {
    /* mode unavailable: fall back to the whole roster */
  }
  return fromRanking(byPower(src, pool));
}
