import type {
  GenerationResult,
  GenerationWarning,
  LockedSlot,
  Pokemon,
  TeamId,
  TeamResult,
} from '@/types/domain';
import { TEAM_SIZE } from '@/types/domain';
import type { PokemonCatalogService } from '@/features/pokemon-catalog/PokemonCatalogService';
import type { CompetitiveDataService } from '@/features/competitive-data/CompetitiveDataService';
import { TeamBalancer } from '@/features/team-balancer/TeamBalancer';
import { ISSUE_THRESHOLDS, type CompositionModel } from '@/features/team-balancer/CompositionModel';
import { SeededRandom } from './SeededRandomGenerator';
import { GenerationError } from './errors';
import {
  DEFAULT_CUSTOM_CONFIG,
  STRATEGIES,
  modeAvailability,
  poolRequirement,
  type CustomModeConfig,
  type DraftRuleId,
  type ModeEnv,
  type ModeId,
  type ModePlan,
  type SlotSpec,
  type TeamPlan,
} from './modes';

export interface GenerationOptions {
  allowCrossTeamDuplicates: boolean;
  bannedIds: readonly string[];
  locked: readonly LockedSlot[];
  custom?: CustomModeConfig;
  draftRuleId?: DraftRuleId | null;
  /** Local date YYYY-MM-DD (daily challenge). */
  date?: string;
}

export interface GenerationRequest {
  modeId: ModeId;
  seed: string;
  options: GenerationOptions;
}

export const DEFAULT_OPTIONS: GenerationOptions = {
  allowCrossTeamDuplicates: false,
  bannedIds: [],
  locked: [],
};

const TEAMS: TeamId[] = ['purple', 'orange'];
/** Hard safety net. Attempt counts are fixed per mode, so results stay seed-deterministic. */
const TIME_BUDGET_MS = 250;
/**
 * Composition rule: no critical issue (two farm-hungry junglers, or nobody who can jungle) and, in
 * 'enforce' modes, a fit at least as good as the 10 % least coherent real pro teams (percentile
 * 0.10). See docs/ALGORITHMS.md § Composition rule.
 */
export const MIN_COHERENCE = 0.1;
/** Extra attempts (× candidates) spent looking for rule-abiding lineups. */
const COMPOSITION_SEARCH = { enforce: 6, prefer: 3 } as const;

type Partial5 = (string | null)[];

function today(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

/**
 * TeamGenerator — pure, UI-agnostic. The result is fully computed before any animation starts;
 * the slot machine only *reveals* it.
 */
export class TeamGenerator {
  readonly catalog: PokemonCatalogService;
  readonly competitive: CompetitiveDataService;
  readonly balancer: TeamBalancer;
  readonly model: CompositionModel | null;

  constructor(
    catalog: PokemonCatalogService,
    competitive: CompetitiveDataService,
    model: CompositionModel | null = null,
  ) {
    this.catalog = catalog;
    this.competitive = competitive;
    this.model = model;
    this.balancer = new TeamBalancer(
      (id) => catalog.get(id),
      { statScale: catalog.catalog.statScale },
      (id) => competitive.rankedWinRate(id),
      model,
    );
  }

  env(
    rng: SeededRandom,
    options: GenerationOptions,
    previousContext: Record<string, string> | null = null,
    ignoreFilters = false,
  ): ModeEnv {
    const banned = new Set(ignoreFilters ? [] : options.bannedIds);
    return {
      catalog: this.catalog,
      competitive: this.competitive,
      composition: this.model,
      pool: this.catalog.enabled().filter((p) => !banned.has(p.id)),
      rng,
      custom: options.custom ?? DEFAULT_CUSTOM_CONFIG,
      draftRuleId: options.draftRuleId ?? null,
      date: options.date ?? today(),
      previousContext,
    };
  }

  availability(modeId: ModeId, options: GenerationOptions = DEFAULT_OPTIONS) {
    const rng = new SeededRandom(`availability:${modeId}`);
    const ignore = modeId === 'daily';
    return modeAvailability(
      modeId,
      this.env(rng, options, null, ignore),
      options.allowCrossTeamDuplicates,
    );
  }

  /** Daily ignores user bans/locks so everyone gets the same challenge. */
  private plan(
    modeId: ModeId,
    rng: SeededRandom,
    options: GenerationOptions,
    previousContext: Record<string, string> | null,
  ): ModePlan {
    return STRATEGIES[modeId].plan(this.env(rng, options, previousContext, modeId === 'daily'));
  }

  generate(request: GenerationRequest): GenerationResult {
    const { modeId, options } = request;
    const seed =
      modeId === 'daily' ? dailySeed(options.date ?? today(), this.catalog.version) : request.seed;
    const availability = this.availability(modeId, options);
    if (!availability.available) {
      throw new GenerationError(
        'mode-unavailable',
        `Mode ${modeId} unavailable: ${availability.reason}`,
        {
          details: { reason: availability.reason ?? 'unknown' },
          suggestions:
            availability.reason === 'insufficient-pool'
              ? suggestionsFor(options)
              : ['choose-other-mode'],
        },
      );
    }

    const rng = new SeededRandom(`${modeId}:${seed}`);
    const plan = this.plan(modeId, rng, options, null);
    const dupAllowed = !!plan.forceCrossTeamDuplicates || options.allowCrossTeamDuplicates;
    const warnings: GenerationWarning[] = [];
    if (modeId === 'custom')
      validateCustomConfig(options.custom ?? DEFAULT_CUSTOM_CONFIG, this.catalog, options);
    const userLocks = plan.ignoreUserFilters ? [] : [...options.locked];
    const requiredLocks =
      modeId === 'custom' ? requiredAsLocks(options.custom?.requiredIds ?? [], userLocks) : [];
    const locks = this.validateLocks([...userLocks, ...requiredLocks], dupAllowed);
    if (plan.mirror && locks.some((l) => l.team === 'orange')) {
      warnings.push({ code: 'locked-outside-mode', detail: 'mirror-orange-locks-ignored' });
    }
    const effectiveLocks = plan.mirror ? locks.filter((l) => l.team === 'purple') : locks;

    const started = now();
    const wanted = plan.objective === 'balance' ? plan.candidates : 1;
    const rule = this.model && plan.composition ? plan.composition : null;
    const maxAttempts = rule ? wanted * COMPOSITION_SEARCH[rule] : wanted;
    const ruleTeams: TeamId[] = plan.mirror ? ['purple'] : TEAMS;
    // 'enforce' also demands a pro-like fit; 'prefer' only rules out critical role conflicts.
    const minCoherence = rule === 'enforce' ? MIN_COHERENCE : 0;
    const candidates: {
      teams: TeamResult;
      score: number;
      ok: boolean;
      warnings: GenerationWarning[];
    }[] = [];
    let valid = 0;
    // Search beyond `wanted` only while fewer than topK rule-abiding lineups exist.
    for (let i = 0; i < maxAttempts && (i < wanted || valid < plan.topK); i++) {
      const w: GenerationWarning[] = [];
      const teams = this.buildCandidate(plan, effectiveLocks, dupAllowed, rng, w);
      const ok = !rule || ruleTeams.every((t) => this.model!.acceptable(teams[t], minCoherence));
      const score = plan.objective === 'balance' ? this.balancer.evaluate(teams).score : 0;
      candidates.push({ teams, score, ok, warnings: w });
      if (ok) valid++;
      if (now() - started > TIME_BUDGET_MS && candidates.length >= 1) {
        warnings.push({ code: 'balance-fallback', detail: `stopped-after-${candidates.length}` });
        break;
      }
    }
    // Rule-abiding lineups only, when there are any; otherwise the best of what was found.
    const eligible = valid > 0 ? candidates.filter((c) => c.ok) : candidates;
    if (rule && valid === 0) warnings.push({ code: 'composition-relaxed' });

    // Rank by score (stable), then pick at random among the top K: quality without repetition.
    const ranked = eligible
      .map((c, index) => ({ ...c, index }))
      .sort((a, b) => b.score - a.score || a.index - b.index);
    const top = ranked.slice(0, Math.max(1, Math.min(plan.topK, ranked.length)));
    const chosen = top[rng.int(top.length)]!;

    const allWarnings = dedupeWarnings([...warnings, ...chosen.warnings]);
    if (
      dupAllowed &&
      !plan.mirror &&
      chosen.teams.purple.some((id) => chosen.teams.orange.includes(id))
    ) {
      allWarnings.push({ code: 'cross-team-duplicates-used' });
    }
    for (const l of effectiveLocks) {
      const plannedPool = plan[l.team].pool;
      if (!plannedPool.some((p) => p.id === l.pokemonId)) {
        allWarnings.push({ code: 'locked-outside-mode', detail: l.pokemonId });
      }
    }

    return {
      purple: chosen.teams.purple,
      orange: chosen.teams.orange,
      modeId,
      seed,
      catalogVersion: this.catalog.version,
      balance: this.balancer.evaluate(chosen.teams),
      warnings: dedupeWarnings(allWarnings),
      context: plan.context,
      createdAt: new Date().toISOString(),
    };
  }

  private validateLocks(locked: readonly LockedSlot[], dupAllowed: boolean): LockedSlot[] {
    const seen = new Map<string, Set<string>>([
      ['purple', new Set()],
      ['orange', new Set()],
    ]);
    const positions = new Set<string>();
    for (const l of locked) {
      if (!this.catalog.has(l.pokemonId)) {
        throw new GenerationError(
          'invalid-lock',
          `Locked Pokémon ${l.pokemonId} is not in the catalog`,
        );
      }
      if (!Number.isInteger(l.index) || l.index < 0 || l.index >= TEAM_SIZE) {
        throw new GenerationError('invalid-lock', `Invalid lock index ${l.index}`);
      }
      const key = `${l.team}:${l.index}`;
      if (positions.has(key)) throw new GenerationError('invalid-lock', `Slot ${key} locked twice`);
      positions.add(key);
      if (seen.get(l.team)!.has(l.pokemonId)) {
        throw new GenerationError('duplicate-in-team', `${l.pokemonId} locked twice in ${l.team}`);
      }
      seen.get(l.team)!.add(l.pokemonId);
    }
    if (!dupAllowed) {
      for (const id of seen.get('purple')!) {
        if (seen.get('orange')!.has(id)) {
          throw new GenerationError('invalid-lock', `${id} is locked on both teams`, {
            suggestions: ['enable-cross-team-duplicates', 'reduce-locks'],
          });
        }
      }
    }
    return [...locked];
  }

  /**
   * One candidate: locks are placed first, then the most constrained open slot is filled each step
   * (minimum-remaining-values), so scarce roles are never starved by earlier picks.
   */
  private buildCandidate(
    plan: ModePlan,
    locks: readonly LockedSlot[],
    dupAllowed: boolean,
    rng: SeededRandom,
    warnings: GenerationWarning[],
  ): TeamResult {
    const teams: Record<TeamId, Partial5> = {
      purple: Array(TEAM_SIZE).fill(null),
      orange: Array(TEAM_SIZE).fill(null),
    };
    for (const l of locks) teams[l.team][l.index] = l.pokemonId;

    const activeTeams: TeamId[] = plan.mirror ? ['purple'] : TEAMS;
    const open: { team: TeamId; pos: number; spec: SlotSpec; order: number }[] = [];
    for (const team of activeTeams) {
      const specs = assignSpecsToLocks(
        plan[team].slots,
        teams[team],
        (id) => this.catalog.get(id),
        this.model,
      );
      let k = 0;
      for (let pos = 0; pos < TEAM_SIZE; pos++) {
        if (teams[team][pos] !== null) continue;
        open.push({ team, pos, spec: specs[k++] ?? { roles: null }, order: open.length });
      }
    }

    const free = (team: TeamId, p: Pokemon) =>
      !teams[team].includes(p.id) &&
      (dupAllowed || !teams[team === 'purple' ? 'orange' : 'purple'].includes(p.id));
    const optionsFor = (team: TeamId, spec: SlotSpec, relax: boolean): Pokemon[] =>
      (relax ? plan[team].pool : this.slotPool(plan[team], spec)).filter((p) => free(team, p));
    // |admitted pool| − members already taken from it: O(team size) instead of a pool scan.
    const countOptions = (team: TeamId, spec: SlotSpec): number => {
      const pool = this.slotPool(plan[team], spec);
      const ids = this.poolIds(pool);
      const taken = new Set<string>();
      for (const id of teams[team]) if (id !== null && ids.has(id)) taken.add(id);
      if (!dupAllowed)
        for (const id of teams[team === 'purple' ? 'orange' : 'purple'])
          if (id !== null && ids.has(id)) taken.add(id);
      return pool.length - taken.size;
    };

    while (open.length) {
      let bestIdx = 0;
      let bestCount = Infinity;
      // Slots with the same admitted pool (e.g. all wildcards of a team) share one count per step.
      const counted = new Map<Pokemon[], Partial<Record<TeamId, number>>>();
      for (let i = 0; i < open.length; i++) {
        const o = open[i]!;
        const poolOf = this.slotPool(plan[o.team], o.spec);
        let byTeam = counted.get(poolOf);
        if (!byTeam) counted.set(poolOf, (byTeam = {}));
        const count = (byTeam[o.team] ??= countOptions(o.team, o.spec));
        if (count < bestCount || (count === bestCount && o.order < open[bestIdx]!.order)) {
          bestCount = count;
          bestIdx = i;
        }
      }
      const slot = open.splice(bestIdx, 1)[0]!;
      let options = optionsFor(slot.team, slot.spec, false);
      if (!options.length) {
        options = optionsFor(slot.team, slot.spec, true);
        if (options.length)
          warnings.push({
            code: 'role-template-relaxed',
            detail: slot.spec.functional ?? slot.spec.roles?.join('|'),
          });
      }
      if (!options.length) {
        throw new GenerationError(
          'insufficient-pool',
          `Not enough Pokémon to fill ${slot.team} slot ${slot.pos + 1}`,
          {
            details: { team: slot.team, slot: slot.pos, pool: plan[slot.team].pool.length },
            suggestions: [
              ...(dupAllowed ? [] : (['enable-cross-team-duplicates'] as const)),
              'reduce-bans',
              'reduce-locks',
              'choose-other-mode',
            ],
          },
        );
      }
      if (this.model && plan.composition) {
        const last = !open.some((o) => o.team === slot.team);
        options = this.guardJungle(options, teams[slot.team], last);
      }
      const weight = plan[slot.team].weight;
      const choice = weight ? rng.weightedSample(options, weight, 1)[0]! : rng.pick(options);
      teams[slot.team][slot.pos] = choice.id;
    }

    if (plan.mirror) teams.orange = teams.purple.slice();
    return { purple: teams.purple as string[], orange: teams.orange as string[] };
  }

  /**
   * Composition rule, applied while filling (cheap and incremental): a team that already has a
   * farm-hungry jungler gets no second one, and the team's last open slot goes to someone who can
   * jungle if nobody can yet. Never empties the options (falls back to them unchanged).
   */
  private guardJungle(options: Pokemon[], team: readonly (string | null)[], last: boolean) {
    const model = this.model!;
    const jungle = (id: string) => model.jungle(id);
    const members = team.filter((id): id is string => id !== null);
    let out = options;
    if (members.some((id) => jungle(id) >= ISSUE_THRESHOLDS.jungler)) {
      const f = out.filter((p) => jungle(p.id) < ISSUE_THRESHOLDS.jungler);
      if (f.length) out = f;
    }
    if (last && !members.some((id) => jungle(id) >= ISSUE_THRESHOLDS.anyJungler)) {
      const f = out.filter((p) => jungle(p.id) >= ISSUE_THRESHOLDS.anyJungler);
      if (f.length) out = f;
    }
    return out;
  }

  /**
   * Pool members a slot spec admits (official roles / functional role). Static for a plan, so it is
   * memoised per (pool, spec): slot filling asks for it hundreds of times per generation.
   */
  private readonly poolIdSets = new WeakMap<readonly Pokemon[], Set<string>>();
  private poolIds(pool: readonly Pokemon[]): Set<string> {
    let set = this.poolIdSets.get(pool);
    if (!set) this.poolIdSets.set(pool, (set = new Set(pool.map((p) => p.id))));
    return set;
  }

  private readonly slotPools = new WeakMap<readonly Pokemon[], Map<string, Pokemon[]>>();
  private slotPool(teamPlan: TeamPlan, spec: SlotSpec): Pokemon[] {
    // Wildcards admit the whole pool: share that array so equivalent slots share counts.
    if (!spec.roles && !spec.functional) return teamPlan.pool;
    let bySpec = this.slotPools.get(teamPlan.pool);
    if (!bySpec) {
      bySpec = new Map();
      this.slotPools.set(teamPlan.pool, bySpec);
    }
    const key = `${spec.roles?.join('|') ?? '*'}#${spec.functional ?? ''}`;
    let list = bySpec.get(key);
    if (!list) {
      list = teamPlan.pool.filter(
        (p) =>
          (!spec.roles || spec.roles.includes(p.role)) &&
          (!spec.functional || !this.model || this.model.plays(p.id, spec.functional)),
      );
      bySpec.set(key, list);
    }
    return list;
  }

  /** Pokémon each team can draw from in a mode (used for reel filler so spins look on-theme). */
  pools(
    modeId: ModeId,
    options: GenerationOptions,
    context: Record<string, string> | null = null,
  ): Record<TeamId, string[]> {
    const rng = new SeededRandom(`pools:${modeId}`);
    try {
      const plan = this.plan(modeId, rng, options, context);
      const orangePool = plan.mirror ? plan.purple.pool : plan.orange.pool;
      return { purple: plan.purple.pool.map((p) => p.id), orange: orangePool.map((p) => p.id) };
    } catch {
      const all = this.catalog.enabled().map((p) => p.id);
      return { purple: all, orange: all };
    }
  }

  /** Re-draw a single slot; the other nine stay untouched. Deterministic per (seed, slot, counter). */
  reroll(
    result: GenerationResult,
    team: TeamId,
    index: number,
    counter: number,
    options: GenerationOptions,
  ): GenerationResult {
    const rng = new SeededRandom(
      `${result.modeId}:${result.seed}:reroll:${team}:${index}:${counter}`,
    );
    const plan = this.plan(result.modeId as ModeId, rng, options, result.context);
    const dupAllowed = !!plan.forceCrossTeamDuplicates || options.allowCrossTeamDuplicates;
    const current = team === 'purple' ? result.purple : result.orange;
    const other = team === 'purple' ? result.orange : result.purple;
    const currentId = current[index];
    if (currentId === undefined) throw new GenerationError('invalid-config', `No slot ${index}`);
    const currentMon = this.catalog.get(currentId);

    // Templated modes keep the slot's role so the composition stays coherent: the functional role
    // this member plays in its team (functional templates) or its official role (official ones).
    const functional = !!this.model && plan[team].slots.some((s) => s.functional);
    const slotRole = functional ? this.model!.evaluate(current).assignment[index] : undefined;
    const templated = plan[team].slots.some((s) => s.roles !== null);
    const sameRole =
      !!slotRole ||
      (templated && currentMon && plan[team].slots.some((s) => s.roles?.includes(currentMon.role)));
    const pool = plan[team].pool;
    const base = (strictRole: boolean) =>
      pool.filter(
        (p) =>
          p.id !== currentId &&
          !current.includes(p.id) &&
          (plan.mirror || dupAllowed || !other.includes(p.id)) &&
          (!strictRole ||
            (slotRole ? this.model!.plays(p.id, slotRole) : p.role === currentMon?.role)),
      );
    let choices = base(!!sameRole);
    if (!choices.length) choices = base(false);
    // Composition rule: prefer replacements that leave the team without critical role conflicts.
    if (this.model && plan.composition) {
      const safe = choices.filter((p) => {
        const next = current.slice();
        next[index] = p.id;
        return this.model!.acceptable(next, plan.composition === 'enforce' ? MIN_COHERENCE : 0);
      });
      if (safe.length) choices = safe;
    }
    if (!choices.length) {
      throw new GenerationError(
        'insufficient-pool',
        'No alternative Pokémon available for this slot',
        {
          suggestions: dupAllowed
            ? ['reduce-bans', 'choose-other-mode']
            : ['enable-cross-team-duplicates', 'reduce-bans'],
        },
      );
    }
    const weight = plan[team].weight;
    const choice = weight ? rng.weightedSample(choices, weight, 1)[0]! : rng.pick(choices);
    const next = { purple: result.purple.slice(), orange: result.orange.slice() };
    next[team][index] = choice.id;
    if (plan.mirror) next[team === 'purple' ? 'orange' : 'purple'][index] = choice.id;
    return { ...result, ...next, balance: this.balancer.evaluate(next) };
  }

  /** Swap the Pokémon at `index` between teams, validating the active mode's constraints. */
  swap(
    result: GenerationResult,
    index: number,
    locked: readonly LockedSlot[],
    options: GenerationOptions,
  ): GenerationResult {
    if (locked.some((l) => l.index === index)) {
      throw new GenerationError('swap-locked', 'Unlock the slot before swapping');
    }
    const rng = new SeededRandom(`${result.modeId}:${result.seed}:swap`);
    const plan = this.plan(result.modeId as ModeId, rng, options, result.context);
    if (plan.mirror) throw new GenerationError('swap-violates-mode', 'Mirror teams are identical');
    const a = result.purple[index];
    const b = result.orange[index];
    if (a === undefined || b === undefined)
      throw new GenerationError('invalid-config', `No slot ${index}`);
    if (a === b) return result;
    if (!plan.orange.pool.some((p) => p.id === a) || !plan.purple.pool.some((p) => p.id === b)) {
      throw new GenerationError(
        'swap-violates-mode',
        'The swap would break this mode’s team rules',
      );
    }
    const purple = result.purple.slice();
    const orange = result.orange.slice();
    purple[index] = b;
    orange[index] = a;
    if (purple.filter((id) => id === b).length > 1 || orange.filter((id) => id === a).length > 1) {
      throw new GenerationError('duplicate-in-team', 'That Pokémon is already on the other team');
    }
    const next = { purple, orange };
    return { ...result, ...next, balance: this.balancer.evaluate(next) };
  }
}

/** Maps the plan's slot specs onto locked members first; returns the specs left for open slots. */
function assignSpecsToLocks(
  slots: readonly SlotSpec[],
  team: Partial5,
  lookup: (id: string) => Pokemon | undefined,
  model: CompositionModel | null = null,
): SlotSpec[] {
  const remaining = slots.slice();
  for (const id of team) {
    if (id === null) continue;
    const role = lookup(id)?.role;
    // Prefer the most specific spec that fits this locked member, then a wildcard, then drop one.
    let best = -1;
    for (let i = 0; i < remaining.length; i++) {
      const s = remaining[i]!;
      if (
        role &&
        s.roles?.includes(role) &&
        (best < 0 || (remaining[best]!.roles?.length ?? 99) > s.roles.length)
      ) {
        best = i;
      }
    }
    // Functional slots: the locked member takes the slot of the role it actually plays.
    if (best < 0 && model) {
      const primary = model.profile(id)?.primary;
      best = remaining.findIndex((s) => s.functional !== undefined && s.functional === primary);
      if (best < 0)
        best = remaining.findIndex(
          (s) => s.functional !== undefined && model.plays(id, s.functional),
        );
    }
    if (best < 0) best = remaining.findIndex((s) => s.roles === null && !s.functional);
    if (best < 0) best = remaining.findIndex((s) => s.roles === null);
    if (best < 0) best = remaining.length - 1;
    remaining.splice(best, 1);
  }
  return remaining;
}

/** Custom mode: required Pokémon are placed alternately (purple, orange, …) in the first free slots. */
function requiredAsLocks(
  requiredIds: readonly string[],
  locks: readonly LockedSlot[],
): LockedSlot[] {
  const out: LockedSlot[] = [];
  const taken = new Set(locks.map((l) => `${l.team}:${l.index}`));
  const already = new Set(locks.map((l) => `${l.team}:${l.pokemonId}`));
  let turn = 0;
  for (const id of requiredIds) {
    if (already.has(`purple:${id}`) || already.has(`orange:${id}`)) continue;
    let placed = false;
    for (let attempt = 0; attempt < 2 && !placed; attempt++) {
      const team: TeamId = (turn + attempt) % 2 === 0 ? 'purple' : 'orange';
      for (let index = 0; index < TEAM_SIZE; index++) {
        if (taken.has(`${team}:${index}`)) continue;
        out.push({ team, index, pokemonId: id });
        taken.add(`${team}:${index}`);
        placed = true;
        break;
      }
    }
    if (!placed) {
      throw new GenerationError('invalid-config', 'Too many required Pokémon for the free slots', {
        suggestions: ['reduce-locks', 'relax-quotas'],
      });
    }
    turn++;
  }
  return out;
}

export function validateCustomConfig(
  cfg: CustomModeConfig,
  catalog: PokemonCatalogService,
  options: GenerationOptions,
): void {
  if (!cfg.allowedRoles.length)
    throw new GenerationError('invalid-config', 'Select at least one role');
  let total = 0;
  for (const [role, n] of Object.entries(cfg.roleQuotas)) {
    if (n === undefined) continue;
    if (!Number.isInteger(n) || n < 0 || n > TEAM_SIZE)
      throw new GenerationError('invalid-config', `Bad quota for ${role}`);
    if (n > 0 && !cfg.allowedRoles.includes(role as never)) {
      throw new GenerationError('invalid-config', `Quota for excluded role ${role}`, {
        suggestions: ['relax-quotas'],
      });
    }
    total += n;
  }
  if (total > TEAM_SIZE)
    throw new GenerationError('invalid-config', 'Role quotas exceed 5 per team', {
      suggestions: ['relax-quotas'],
    });
  if (cfg.requiredIds.length > TEAM_SIZE * 2)
    throw new GenerationError('invalid-config', 'At most 10 required Pokémon');
  for (const id of cfg.requiredIds) {
    if (!catalog.has(id))
      throw new GenerationError('invalid-config', `Unknown required Pokémon ${id}`);
    if (options.bannedIds.includes(id)) {
      throw new GenerationError('invalid-config', `${id} is both required and banned`, {
        suggestions: ['reduce-bans'],
      });
    }
  }
}

function dedupeWarnings(list: GenerationWarning[]): GenerationWarning[] {
  const seen = new Set<string>();
  return list.filter((w) => {
    const key = `${w.code}:${w.detail ?? ''}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

function suggestionsFor(options: GenerationOptions) {
  return [
    ...(options.allowCrossTeamDuplicates ? [] : (['enable-cross-team-duplicates'] as const)),
    ...(options.bannedIds.length ? (['reduce-bans'] as const) : []),
    'choose-other-mode' as const,
  ];
}

export function dailySeed(date: string, catalogVersion: string): string {
  return `daily-${date}-v${catalogVersion}`.toLowerCase().replace(/[^a-z0-9:_.-]/g, '-');
}

export { poolRequirement };
