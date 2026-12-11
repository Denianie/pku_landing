import type { FunctionalRole, Pokemon, PokemonRole } from '@/types/domain';
import { FUNCTIONAL_ROLES, POKEMON_ROLES, TEAM_SIZE } from '@/types/domain';
import type { PokemonCatalogService } from '@/features/pokemon-catalog/PokemonCatalogService';
import type { CompetitiveDataService } from '@/features/competitive-data/CompetitiveDataService';
import type { CompositionModel } from '@/features/team-balancer/CompositionModel';
import type { SeededRandom } from './SeededRandomGenerator';
import modeConfig from '@/data/game-modes.json';

export type ModeId =
  | 'balanced'
  | 'chaos'
  | 'meta'
  | 'anti-meta'
  | 'tournament-picks'
  | 'forgotten-legends'
  | 'meta-vs-anti'
  | 'only-defender'
  | 'only-supporter'
  | 'only-attacker'
  | 'only-all-rounder'
  | 'only-speedster'
  | 'offensive-force'
  | 'fortress'
  | 'extreme-speed'
  | 'mirror'
  | 'protect-carry'
  | 'daily'
  | 'draft-challenge'
  | 'custom';

export type ModeCategory = 'core' | 'roles' | 'competitive' | 'themed' | 'challenge' | 'custom';
export type DataRequirement =
  | 'rankedStats'
  | 'tournamentStats'
  | 'officialStats'
  | 'releaseDates'
  | 'attackType'
  | 'attackRange'
  | 'difficulty';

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

export type BalanceLevel = 'off' | 'normal' | 'strict';

export interface CustomModeConfig {
  allowedRoles: PokemonRole[];
  roleQuotas: Partial<Record<PokemonRole, number>>;
  requiredIds: string[];
  balanceLevel: BalanceLevel;
}

export const DEFAULT_CUSTOM_CONFIG: CustomModeConfig = {
  allowedRoles: [...POKEMON_ROLES],
  roleQuotas: {},
  requiredIds: [],
  balanceLevel: 'normal',
};

export interface ModeEnv {
  catalog: PokemonCatalogService;
  competitive: CompetitiveDataService;
  /** Functional-role model learned from pro games; null ⇒ official-role templates. */
  composition: CompositionModel | null;
  /** Enabled Pokémon minus the user's ban list (unless the mode ignores user filters). */
  pool: Pokemon[];
  rng: SeededRandom;
  custom: CustomModeConfig;
  draftRuleId: DraftRuleId | null;
  /** Local calendar date YYYY-MM-DD for the daily challenge. */
  date: string;
  /** Context of the result being rerolled, so rule-based modes keep their drawn rule. */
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
const roleSlots = (...roles: (PokemonRole | PokemonRole[])[]): SlotSpec[] =>
  roles.map((r) => ({ roles: Array.isArray(r) ? r : [r] }));

const BALANCE = { objective: 'balance' as const, candidates: 32, topK: 4 };
const PREFER = { composition: 'prefer' as const };
const ENFORCE = { composition: 'enforce' as const };
const RANDOM = { objective: 'random' as const, candidates: 1, topK: 1 };

/** Size of the "popular"/"unpopular" pools for data-driven modes. */
export const PRESENCE_POOL_SIZE = 20;

function symmetric(pool: Pokemon[], slots: SlotSpec[], weight?: (p: Pokemon) => number) {
  return { purple: { pool, slots, weight }, orange: { pool, slots, weight } };
}

function byRole(pool: Pokemon[], roles: PokemonRole[]): Pokemon[] {
  return pool.filter((p) => roles.includes(p.role));
}

/** Meta takes the most-played ranked Pokémon of each functional role (5 × 4 = the same 20). */
export const META_PER_ROLE = PRESENCE_POOL_SIZE / FUNCTIONAL_ROLES.length;

/**
 * The 20 most present in ranked are mostly carries and junglers (8 carries, 2 supports and 1
 * bruiser in 2026-10), so a team drawn from them was usually 3 carries and no support. With the
 * competitive model the pool is the top 4 of each role instead: specialists first (their primary
 * role), then anyone who also plays it.
 */
export function metaPool(env: ModeEnv): { pool: Pokemon[]; weight: (p: Pokemon) => number } {
  const all = env.competitive.rankedRanking(env.pool);
  const model = env.composition;
  let ranking = all.slice(0, PRESENCE_POOL_SIZE);
  if (model) {
    const ids = new Set<string>();
    for (const role of FUNCTIONAL_ROLES) {
      const main = all.filter((r) => model.profile(r.pokemonId)?.primary === role);
      const also = all.filter((r) => !main.includes(r) && model.plays(r.pokemonId, role));
      for (const r of [...main, ...also].slice(0, META_PER_ROLE)) ids.add(r.pokemonId);
    }
    ranking = all.filter((r) => ids.has(r.pokemonId));
  }
  const presence = new Map(ranking.map((r) => [r.pokemonId, r.presence]));
  return {
    pool: env.pool.filter((p) => presence.has(p.id)),
    // Square-root damping: favours top picks without letting the #1 dominate every spin.
    weight: (p) => Math.sqrt(presence.get(p.id) ?? 0) + 0.5,
  };
}

export function antiMetaPool(env: ModeEnv): Pokemon[] {
  const ranking = env.competitive.rankedRanking(env.pool);
  const ids = new Set(ranking.slice(-PRESENCE_POOL_SIZE).map((r) => r.pokemonId));
  return env.pool.filter((p) => ids.has(p.id));
}

export function tournamentTopPool(env: ModeEnv): {
  pool: Pokemon[];
  weight: (p: Pokemon) => number;
} {
  const ranking = env.competitive.tournamentRanking(env.pool).slice(0, PRESENCE_POOL_SIZE);
  const presence = new Map(ranking.map((r) => [r.pokemonId, r.presence]));
  return {
    pool: env.pool.filter((p) => presence.has(p.id)),
    weight: (p) => Math.sqrt(presence.get(p.id) ?? 0) + 0.5,
  };
}

export function forgottenPool(env: ModeEnv): Pokemon[] {
  const ranking = env.competitive.tournamentRanking(env.pool);
  const ids = new Set(ranking.slice(-PRESENCE_POOL_SIZE).map((r) => r.pokemonId));
  return env.pool.filter((p) => ids.has(p.id));
}

/** Pokémon whose official Mobility rating is in the top ~30% of the catalog. */
export function highMobilityPool(env: ModeEnv): Pokemon[] {
  const rated = env.catalog.enabled().filter((p) => p.stats);
  if (!rated.length) return [];
  const values = rated.map((p) => p.stats!.mobility).sort((a, b) => a - b);
  const threshold = values[Math.floor(values.length * 0.7)] ?? Infinity;
  return env.pool.filter((p) => p.stats && p.stats.mobility >= threshold);
}

// ───────────────────────── Draft Challenge rules ─────────────────────────

export type DraftRuleId =
  | 'melee-vs-ranged'
  | 'physical-vs-special'
  | 'no-supporters'
  | 'double-speedster'
  | 'triple-attacker'
  | 'experts-only'
  | 'novice-squad'
  | 'all-ranged'
  | 'forgotten-draft';

interface DraftRule {
  id: DraftRuleId;
  requirements: DataRequirement[];
  build(env: ModeEnv): Pick<ModePlan, 'purple' | 'orange'>;
}

export const DRAFT_RULES: readonly DraftRule[] = [
  {
    id: 'melee-vs-ranged',
    requirements: ['attackRange'],
    build: (env) => ({
      purple: { pool: env.pool.filter((p) => p.attackRange === 'Melee'), slots: anySlots() },
      orange: { pool: env.pool.filter((p) => p.attackRange === 'Ranged'), slots: anySlots() },
    }),
  },
  {
    id: 'physical-vs-special',
    requirements: ['attackType'],
    build: (env) => ({
      purple: { pool: env.pool.filter((p) => p.attackType === 'Physical'), slots: anySlots() },
      orange: { pool: env.pool.filter((p) => p.attackType === 'Special'), slots: anySlots() },
    }),
  },
  {
    id: 'no-supporters',
    requirements: [],
    build: (env) =>
      symmetric(
        env.pool.filter((p) => p.role !== 'Supporter'),
        roleSlots('Defender', 'Attacker', 'All-Rounder', 'Speedster', [
          'Defender',
          'Attacker',
          'All-Rounder',
          'Speedster',
        ]),
      ),
  },
  {
    id: 'double-speedster',
    requirements: [],
    build: (env) =>
      symmetric(env.pool, roleSlots('Speedster', 'Speedster', 'Defender', 'Attacker', 'Supporter')),
  },
  {
    id: 'triple-attacker',
    requirements: [],
    build: (env) =>
      symmetric(env.pool, roleSlots('Attacker', 'Attacker', 'Attacker', 'Defender', 'Supporter')),
  },
  {
    id: 'experts-only',
    requirements: ['difficulty'],
    build: (env) =>
      symmetric(
        env.pool.filter((p) => p.difficulty === 'Expert'),
        anySlots(),
      ),
  },
  {
    id: 'novice-squad',
    requirements: ['difficulty'],
    build: (env) =>
      symmetric(
        env.pool.filter((p) => p.difficulty === 'Novice'),
        anySlots(),
      ),
  },
  {
    id: 'all-ranged',
    requirements: ['attackRange'],
    build: (env) =>
      symmetric(
        env.pool.filter((p) => p.attackRange === 'Ranged'),
        anySlots(),
      ),
  },
  {
    id: 'forgotten-draft',
    requirements: ['tournamentStats', 'releaseDates'],
    build: (env) => symmetric(forgottenPool(env), anySlots()),
  },
];

export const DRAFT_RULE_IDS = DRAFT_RULES.map((r) => r.id);

export function isDraftRuleId(value: unknown): value is DraftRuleId {
  return typeof value === 'string' && (DRAFT_RULE_IDS as string[]).includes(value);
}

// ───────────────────────── Strategies ─────────────────────────

export interface ModeStrategy {
  id: ModeId;
  plan(env: ModeEnv): ModePlan;
}

const onlyRole = (id: ModeId, role: PokemonRole): ModeStrategy => ({
  id,
  plan: (env) => ({ ...symmetric(byRole(env.pool, [role]), anySlots()), ...RANDOM, context: {} }),
});

export function customPlan(env: ModeEnv): ModePlan {
  const cfg = env.custom;
  const pool = byRole(env.pool, cfg.allowedRoles);
  const slots: SlotSpec[] = [];
  for (const role of POKEMON_ROLES) {
    const n = cfg.allowedRoles.includes(role) ? (cfg.roleQuotas[role] ?? 0) : 0;
    for (let i = 0; i < n; i++) slots.push({ roles: [role] });
  }
  while (slots.length < TEAM_SIZE) slots.push({ roles: null });
  const level =
    cfg.balanceLevel === 'off'
      ? RANDOM
      : cfg.balanceLevel === 'strict'
        ? { objective: 'balance' as const, candidates: 64, topK: 2, ...ENFORCE }
        : { ...BALANCE, ...PREFER };
  return { ...symmetric(pool, slots.slice(0, TEAM_SIZE)), ...level, context: {} };
}

function pickDraftRule(env: ModeEnv, available: DraftRuleId[]): DraftRuleId {
  const prev = env.previousContext?.rule;
  if (isDraftRuleId(prev) && available.includes(prev)) return prev;
  if (env.draftRuleId && available.includes(env.draftRuleId)) return env.draftRuleId;
  return env.rng.pick(available);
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
        ...symmetric(pool, env.composition ? FUNCTIONAL_TEMPLATE : anySlots(), weight),
        ...BALANCE,
        ...(env.composition ? ENFORCE : PREFER),
        context: { period: env.competitive.period },
      };
    },
  },
  'anti-meta': {
    id: 'anti-meta',
    plan: (env) => ({
      ...symmetric(antiMetaPool(env), anySlots()),
      ...BALANCE,
      ...PREFER,
      context: { period: env.competitive.period },
    }),
  },
  'tournament-picks': {
    id: 'tournament-picks',
    plan: (env) => {
      const { pool, weight } = tournamentTopPool(env);
      return {
        ...symmetric(pool, anySlots(), weight),
        ...BALANCE,
        ...PREFER,
        context: { period: env.competitive.period },
      };
    },
  },
  'forgotten-legends': {
    id: 'forgotten-legends',
    plan: (env) => ({
      ...symmetric(forgottenPool(env), anySlots()),
      ...BALANCE,
      ...PREFER,
      context: { period: env.competitive.period },
    }),
  },
  'meta-vs-anti': {
    id: 'meta-vs-anti',
    plan: (env) => {
      const meta = metaPool(env);
      return {
        purple: { pool: meta.pool, slots: anySlots(), weight: meta.weight },
        orange: { pool: antiMetaPool(env), slots: anySlots() },
        ...BALANCE,
        ...PREFER,
        context: { period: env.competitive.period },
      };
    },
  },
  'only-defender': onlyRole('only-defender', 'Defender'),
  'only-supporter': onlyRole('only-supporter', 'Supporter'),
  'only-attacker': onlyRole('only-attacker', 'Attacker'),
  'only-all-rounder': onlyRole('only-all-rounder', 'All-Rounder'),
  'only-speedster': onlyRole('only-speedster', 'Speedster'),
  'offensive-force': {
    id: 'offensive-force',
    plan: (env) => ({
      ...symmetric(
        byRole(env.pool, ['Attacker', 'All-Rounder']),
        roleSlots('Attacker', 'All-Rounder', 'Attacker', 'All-Rounder', [
          'Attacker',
          'All-Rounder',
        ]),
      ),
      ...BALANCE,
      context: {},
    }),
  },
  fortress: {
    id: 'fortress',
    plan: (env) => ({
      ...symmetric(
        byRole(env.pool, ['Defender', 'Supporter']),
        roleSlots('Defender', 'Supporter', 'Defender', 'Supporter', ['Defender', 'Supporter']),
      ),
      ...BALANCE,
      context: {},
    }),
  },
  'extreme-speed': {
    id: 'extreme-speed',
    plan: (env) => ({
      // Themed: the most mobile Pokémon are mostly junglers, so no composition rule here.
      ...symmetric(highMobilityPool(env), anySlots()),
      ...BALANCE,
      context: {},
    }),
  },
  mirror: {
    id: 'mirror',
    plan: (env) => ({
      ...symmetric(env.pool, balancedTemplate(env)),
      ...RANDOM,
      ...ENFORCE,
      mirror: true,
      forceCrossTeamDuplicates: true,
      context: {},
    }),
  },
  'protect-carry': {
    id: 'protect-carry',
    plan: (env) => ({
      // Speedsters are not part of this composition: keep the pool consistent with the slots.
      ...symmetric(
        byRole(env.pool, ['Attacker', 'Supporter', 'Defender', 'All-Rounder']),
        roleSlots(
          'Attacker',
          'Supporter',
          'Defender',
          ['Supporter', 'Defender'],
          ['All-Rounder', 'Defender', 'Supporter'],
        ),
      ),
      ...BALANCE,
      context: { carrySlot: '0' },
    }),
  },
  daily: {
    id: 'daily',
    plan: (env) => {
      // Same composition for everyone on the same local date + catalog version: user filters are ignored.
      const available = availableDraftRules(env).filter((r) => r !== 'forgotten-draft');
      const choices: (DraftRuleId | 'balanced')[] = ['balanced', ...available];
      const prev = env.previousContext?.rule;
      const rule =
        prev && (choices as string[]).includes(prev)
          ? (prev as DraftRuleId | 'balanced')
          : env.rng.pick(choices);
      const base =
        rule === 'balanced'
          ? symmetric(env.pool, balancedTemplate(env))
          : DRAFT_RULES.find((r) => r.id === rule)!.build(env);
      return {
        ...base,
        ...BALANCE,
        // Draft rules are themed on purpose (e.g. two Speedsters): only the balanced rule is held
        // to the composition rule; the balance score still reports any role conflict.
        ...(rule === 'balanced' ? ENFORCE : {}),
        ignoreUserFilters: true,
        context: { rule, date: env.date },
      };
    },
  },
  'draft-challenge': {
    id: 'draft-challenge',
    plan: (env) => {
      const available = availableDraftRules(env);
      const rule = pickDraftRule(env, available);
      const built = DRAFT_RULES.find((r) => r.id === rule)!.build(env);
      return { ...built, ...BALANCE, context: { rule } };
    },
  },
  custom: { id: 'custom', plan: (env) => customPlan(env) },
};

// ───────────────────────── Availability ─────────────────────────

export type UnavailableReason =
  | 'missing-ranked-data'
  | 'missing-tournament-data'
  | 'missing-official-stats'
  | 'missing-release-dates'
  | 'missing-attributes'
  | 'insufficient-pool'
  | 'invalid-config';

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
    case 'tournamentStats':
      return env.competitive.hasTournamentData();
    case 'officialStats':
      return env.catalog.statCoverage() >= 0.9;
    case 'releaseDates':
      return (
        env.catalog.enabled().filter((p) => p.releaseDate).length / Math.max(1, env.catalog.size) >=
        0.9
      );
    case 'attackType':
      return env.catalog.attributeCoverage('attackType') >= 0.9;
    case 'attackRange':
      return env.catalog.attributeCoverage('attackRange') >= 0.9;
    case 'difficulty':
      return env.catalog.attributeCoverage('difficulty') >= 0.9;
  }
}

const REASON_FOR: Record<DataRequirement, UnavailableReason> = {
  rankedStats: 'missing-ranked-data',
  tournamentStats: 'missing-tournament-data',
  officialStats: 'missing-official-stats',
  releaseDates: 'missing-release-dates',
  attackType: 'missing-attributes',
  attackRange: 'missing-attributes',
  difficulty: 'missing-attributes',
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

export function availableDraftRules(env: ModeEnv, crossTeamDuplicates = false): DraftRuleId[] {
  return DRAFT_RULES.filter((rule) => {
    if (!rule.requirements.every((r) => requirementMet(r, env))) return false;
    const built = rule.build(env);
    return planIsFeasible({ ...built, ...RANDOM, context: {} }, crossTeamDuplicates).ok;
  }).map((r) => r.id);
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
  if (id === 'draft-challenge' || id === 'daily') {
    const rules = availableDraftRules(env, crossTeamDuplicates);
    if (id === 'draft-challenge' && rules.length === 0)
      return { available: false, reason: 'insufficient-pool' };
  }
  if (id === 'custom' && env.custom.allowedRoles.length === 0)
    return { available: false, reason: 'invalid-config' };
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
