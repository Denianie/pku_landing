import type { FunctionalRole, Pokemon, PokemonRole } from '@/types/domain';
import { FUNCTIONAL_ROLES, TEAM_SIZE } from '@/types/domain';
import type { PokemonCatalogService } from '@/features/pokemon-catalog/PokemonCatalogService';
import type {
  CompetitiveDataService,
  PresenceEntry,
} from '@/features/competitive-data/CompetitiveDataService';
import type { CompositionModel } from '@/features/team-balancer/CompositionModel';
import type { SeededRandom } from './SeededRandomGenerator';
import modeConfig from '@/data/game-modes.json';

/**
 * The three modes the site keeps (owner's decision, 2026-12-15: the other 17 were not used):
 * Equilibrado (one real jungler, tank, support, carry and bruiser per team), Caos total (anything)
 * and Meta (the ranked favourites of each role, one per role). History entries and share links
 * of removed modes still open: their lineup is shown and the mode falls back to Equilibrado.
 */
export type ModeId = 'balanced' | 'chaos' | 'meta';

export type ModeCategory = 'core' | 'competitive';
export type DataRequirement = 'rankedStats';

export interface ModeMeta {
  id: ModeId;
  icon: string;
  category: ModeCategory;
  requirements: DataRequirement[];
}

export const MODE_META: readonly ModeMeta[] = modeConfig.modes as ModeMeta[];
export const FEATURED_MODES = modeConfig.featured as ModeId[];
export const MODE_IDS = MODE_META.map((m) => m.id);

export function isModeId(value: unknown): value is ModeId {
  return typeof value === 'string' && (MODE_IDS as string[]).includes(value);
}

/** Modes removed on 2026-12-15. Old links and history entries with them still open. */
export const RETIRED_MODE_IDS: readonly string[] = [
  'anti-meta',
  'tournament-picks',
  'forgotten-legends',
  'meta-vs-anti',
  'only-defender',
  'only-supporter',
  'only-attacker',
  'only-all-rounder',
  'only-speedster',
  'offensive-force',
  'fortress',
  'extreme-speed',
  'mirror',
  'protect-carry',
  'daily',
  'draft-challenge',
  'custom',
];

/** A current or retired mode id (anything else in a link is rejected). */
export function isKnownModeId(value: unknown): value is string {
  return isModeId(value) || (typeof value === 'string' && RETIRED_MODE_IDS.includes(value));
}

/** A mode id from storage or an old link: removed modes fall back to Equilibrado. */
export function toModeId(value: unknown): ModeId {
  return isModeId(value) ? value : 'balanced';
}

/**
 * `roles: null` ⇒ any Pokémon from the team pool. `functional` restricts the slot to Pokémon that
 * actually play that functional role (learned from pro games), regardless of their official label.
 */
export interface SlotSpec {
  roles: PokemonRole[] | null;
  functional?: FunctionalRole;
}

export interface TeamPlan {
  pool: Pokemon[];
  slots: SlotSpec[];
  weight?: (p: Pokemon) => number;
}

export interface ModePlan {
  purple: TeamPlan;
  orange: TeamPlan;
  objective: 'balance' | 'random';
  candidates: number;
  topK: number;
  /** Generic generator options (no current mode uses them). */
  mirror?: boolean;
  forceCrossTeamDuplicates?: boolean;
  ignoreUserFilters?: boolean;
  /**
   * Composition rule (needs the competitive model): candidates whose lineup has a critical issue
   * (two junglers, no jungler) are rejected; 'enforce' also rejects lineups that fit worse than
   * 90 % of real pro teams and searches harder. Both fall back with a `composition-relaxed`
   * warning when the pool makes it impossible.
   */
  composition?: 'enforce' | 'prefer';
  context: Record<string, string>;
}

export interface ModeEnv {
  catalog: PokemonCatalogService;
  competitive: CompetitiveDataService;
  /** Functional-role model learned from pro games; null ⇒ official-role templates. */
  composition: CompositionModel | null;
  /** Enabled Pokémon minus the user's ban list (and the series' used Pokémon). */
  pool: Pokemon[];
  rng: SeededRandom;
  /** Context of the result being rerolled. */
  previousContext: Record<string, string> | null;
}

const BALANCED_TEMPLATE: SlotSpec[] = [
  { roles: ['Defender'] },
  { roles: ['Supporter'] },
  { roles: ['Attacker'] },
  { roles: ['All-Rounder'] },
  { roles: ['Speedster'] },
];

/** One per functional role: how pro teams are actually built (91 % of recorded pro teams). */
const FUNCTIONAL_TEMPLATE: SlotSpec[] = [
  { roles: null, functional: 'jungle' },
  { roles: null, functional: 'tank' },
  { roles: null, functional: 'support' },
  { roles: null, functional: 'carry' },
  { roles: null, functional: 'bruiser' },
];

/** Functional template when the model is loaded; the official one-of-each-role template otherwise. */
export function balancedTemplate(env: Pick<ModeEnv, 'composition'>): SlotSpec[] {
  return env.composition ? FUNCTIONAL_TEMPLATE : BALANCED_TEMPLATE;
}

const anySlots = (): SlotSpec[] => Array.from({ length: TEAM_SIZE }, () => ({ roles: null }));
/** Data-driven modes: one per functional role with the model; any slots without it. */
const roleTemplate = (env: Pick<ModeEnv, 'composition'>): SlotSpec[] =>
  env.composition ? FUNCTIONAL_TEMPLATE : anySlots();

const BALANCE = { objective: 'balance' as const, candidates: 32, topK: 4 };
const PREFER = { composition: 'prefer' as const };
const ENFORCE = { composition: 'enforce' as const };
const composition = (env: Pick<ModeEnv, 'composition'>) => (env.composition ? ENFORCE : PREFER);
const RANDOM = { objective: 'random' as const, candidates: 1, topK: 1 };

/** Size of the "popular" pool for Meta. */
export const PRESENCE_POOL_SIZE = 20;

function symmetric(pool: Pokemon[], slots: SlotSpec[], weight?: (p: Pokemon) => number) {
  return { purple: { pool, slots, weight }, orange: { pool, slots, weight } };
}

/** Meta takes the most-played ranked Pokémon of each functional role (5 × 4 = the same 20). */
export const META_PER_ROLE = PRESENCE_POOL_SIZE / FUNCTIONAL_ROLES.length;

/**
 * `perRole` entries of a presence ranking for each functional role, in ranking order: specialists
 * (their primary role) first, then anyone who also plays it.
 */
function topPerRole(
  ranking: readonly PresenceEntry[],
  model: CompositionModel,
  perRole = META_PER_ROLE,
): PresenceEntry[] {
  const ids = new Set<string>();
  for (const role of FUNCTIONAL_ROLES) {
    const main = ranking.filter((r) => model.profile(r.pokemonId)?.primary === role);
    const also = ranking.filter((r) => !main.includes(r) && model.plays(r.pokemonId, role));
    for (const r of [...main, ...also].slice(0, perRole)) ids.add(r.pokemonId);
  }
  return ranking.filter((r) => ids.has(r.pokemonId));
}

/** Square-root damping: favours top picks without letting the #1 dominate every spin. */
const presenceWeight = (ranking: readonly PresenceEntry[]) => {
  const presence = new Map(ranking.map((r) => [r.pokemonId, r.presence]));
  return (p: Pokemon) => Math.sqrt(presence.get(p.id) ?? 0) + 0.5;
};

const inRanking = (env: ModeEnv, ranking: readonly PresenceEntry[]) => {
  const ids = new Set(ranking.map((r) => r.pokemonId));
  return env.pool.filter((p) => ids.has(p.id));
};

/**
 * The 20 most present in ranked are mostly carries and junglers (8 carries, 2 supports and 1
 * bruiser in 2026-10), so a team drawn from them was usually 3 carries and no support. With the
 * competitive model the pool is the top 4 of each role instead: specialists first (their primary
 * role), then anyone who also plays it. The ranking is computed on the pool left after bans and
 * the series' used Pokémon, so the next favourites step in.
 */
export function metaPool(env: ModeEnv): { pool: Pokemon[]; weight: (p: Pokemon) => number } {
  const all = env.competitive.rankedRanking(env.pool);
  const ranking = env.composition
    ? topPerRole(all, env.composition)
    : all.slice(0, PRESENCE_POOL_SIZE);
  return { pool: inRanking(env, ranking), weight: presenceWeight(ranking) };
}

export interface ModeStrategy {
  id: ModeId;
  plan(env: ModeEnv): ModePlan;
}

export const STRATEGIES: Record<ModeId, ModeStrategy> = {
  balanced: {
    id: 'balanced',
    plan: (env) => ({
      ...symmetric(env.pool, balancedTemplate(env)),
      ...BALANCE,
      ...ENFORCE,
      context: {},
    }),
  },
  chaos: {
    id: 'chaos',
    plan: (env) => ({ ...symmetric(env.pool, anySlots()), ...RANDOM, context: {} }),
  },
  meta: {
    id: 'meta',
    plan: (env) => {
      const { pool, weight } = metaPool(env);
      // One per functional role, like Balanced: the ranked favourites of each role.
      return {
        ...symmetric(pool, roleTemplate(env), weight),
        ...BALANCE,
        ...composition(env),
        context: { period: env.competitive.period },
      };
    },
  },
};

// ───────────────────────── Availability ─────────────────────────

export type UnavailableReason = 'missing-ranked-data' | 'insufficient-pool' | 'invalid-config';

export interface Availability {
  available: boolean;
  reason?: UnavailableReason;
  /** Number of distinct Pokémon the mode could draw from (smallest team pool). */
  poolSize?: number;
}

export function requirementMet(
  req: DataRequirement,
  env: Pick<ModeEnv, 'catalog' | 'competitive'>,
): boolean {
  switch (req) {
    case 'rankedStats':
      return env.competitive.hasRankedData();
  }
}

const REASON_FOR: Record<DataRequirement, UnavailableReason> = {
  rankedStats: 'missing-ranked-data',
};

/** Minimum distinct Pokémon a team pool needs. */
export function poolRequirement(crossTeamDuplicates: boolean): number {
  return crossTeamDuplicates ? TEAM_SIZE : TEAM_SIZE * 2;
}

function planIsFeasible(
  plan: ModePlan,
  crossTeamDuplicates: boolean,
): { ok: boolean; poolSize: number } {
  const dup = crossTeamDuplicates || !!plan.forceCrossTeamDuplicates;
  const a = plan.purple.pool;
  const b = plan.orange.pool;
  const poolSize = Math.min(a.length, b.length);
  if (a.length < TEAM_SIZE || b.length < TEAM_SIZE) return { ok: false, poolSize };
  if (plan.mirror || dup) return { ok: true, poolSize };
  const union = new Set([...a, ...b].map((p) => p.id)).size;
  return { ok: union >= TEAM_SIZE * 2, poolSize };
}

export function modeAvailability(
  id: ModeId,
  env: ModeEnv,
  crossTeamDuplicates: boolean,
): Availability {
  const meta = MODE_META.find((m) => m.id === id);
  if (!meta) return { available: false, reason: 'invalid-config' };
  for (const req of meta.requirements) {
    if (!requirementMet(req, env)) return { available: false, reason: REASON_FOR[req] };
  }
  try {
    const plan = STRATEGIES[id].plan({ ...env, rng: env.rng.fork(`availability:${id}`) });
    const { ok, poolSize } = planIsFeasible(plan, crossTeamDuplicates);
    return ok
      ? { available: true, poolSize }
      : { available: false, reason: 'insufficient-pool', poolSize };
  } catch {
    return { available: false, reason: 'insufficient-pool' };
  }
}
