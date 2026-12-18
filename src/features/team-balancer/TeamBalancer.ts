import type {
  BalanceComponent,
  BalanceComponentKey,
  BalanceLabel,
  BalanceReport,
  Pokemon,
  PokemonRole,
  TeamCompositionReport,
  TeamResult,
} from '@/types/domain';
import { FUNCTIONAL_ROLES, POKEMON_ROLES } from '@/types/domain';
import type { CompositionModel, TeamComposition } from './CompositionModel';
import type { CounterTable } from './counters';

/**
 * balanceScore (0–100): a heuristic of how evenly matched two lineups are.
 * It is NOT a win probability. Each component is a 0..1 similarity; components without
 * data are dropped and the remaining weights are renormalised (missing data never penalises).
 * Rationale, data sources and validation: docs/ALGORITHMS.md § Balance.
 */
export const DEFAULT_BALANCE_WEIGHTS: Record<BalanceComponentKey, number> = {
  composition: 0.21,
  roles: 0.13,
  strength: 0.17,
  tempo: 0.09,
  // Kit counters (added 2026-12-18, owner's request). Kept under strength on purpose: they describe
  // mechanics and cannot be validated against results with public data
  // (docs/reports/draft-model-report.md). Measured on 2 × 400 spins per mode with a tolerance of 5:
  // 13 % → lineups with a counter-pressure gap ≥ 2 Balanced 14–15 %, Meta 9 %; 15 % → 11 % and 7 %;
  // 17 % → 8 % and 5 % (it would outweigh strength). Before: 44–46 % and 38 %. No loss of variety
  // and the same share of «very balanced» labels at all three. The others keep their proportions.
  matchups: 0.15,
  offense: 0.07,
  defense: 0.06,
  utility: 0.06,
  mobility: 0.06,
};

/** A one-sided critical issue (e.g. two junglers on one team only) caps the score here. */
export const CRITICAL_CAP = 45;

export interface BalancerConfig {
  weights: Record<BalanceComponentKey, number>;
  /** Stat-chart scale of the catalog; null ⇒ stat components unavailable. */
  statScale: { min: number; max: number } | null;
  /**
   * Team-sum difference (in stat points) at which an axis similarity reaches 0,
   * expressed as a multiple of the scale span. 1.5 on a 0..5 scale ⇒ 7.5 points.
   */
  axisTolerance: number;
  /** Ranked win-rate gap (pp, team means) at which strength reaches 0 when no model is loaded. */
  strengthTolerancePp: number;
  /** Gap in mean power percentile (0..1) at which strength reaches 0. */
  powerTolerance: number;
  /** Gap in mean early-game power (0..1) at which tempo reaches 0. */
  tempoTolerance: number;
  /**
   * Gap in total kit-counter pressure between the teams at which «matchups» reaches 0. Typical
   * generated lineups take 6–8 each; a gap of 2 (one team clearly more countered) reads 0.6.
   */
  matchupTolerance: number;
  /** Min members per team with data for a component to count. */
  minCoverage: number;
}

export const DEFAULT_BALANCER_CONFIG: Omit<BalancerConfig, 'statScale'> = {
  weights: DEFAULT_BALANCE_WEIGHTS,
  axisTolerance: 1.5,
  strengthTolerancePp: 4,
  powerTolerance: 0.3,
  tempoTolerance: 0.25,
  matchupTolerance: 5,
  minCoverage: 4,
};

export type WinRateLookup = (pokemonId: string) => number | null;

export function labelFor(score: number): BalanceLabel {
  if (score >= 85) return 'very-balanced';
  if (score >= 70) return 'balanced';
  if (score >= 50) return 'moderate';
  return 'asymmetric';
}

const JUNGLE = FUNCTIONAL_ROLES.indexOf('jungle');

/**
 * Early-game power of one member (0..1). Guide research wins when present; otherwise the level of
 * the first move upgrade is the proxy (earlier upgrades ⇒ earlier power). A farm-hungry jungler that
 * this lineup forces into a lane is starved: it reaches its level-5 spike late (first jungle
 * gank / objective window), so its early power is cut.
 */
export function earlyPower(
  profile:
    | {
        earlyGame: string | null;
        spikeLevel: number | null;
        farmDependency: string | null;
        roles: readonly number[];
      }
    | undefined,
  assignedJungle: boolean,
): number | null {
  if (!profile) return null;
  let base: number | null = null;
  if (profile.earlyGame === 'strong') base = 0.85;
  else if (profile.earlyGame === 'average') base = 0.6;
  else if (profile.earlyGame === 'weak') base = 0.35;
  else if (profile.spikeLevel !== null) {
    const l = profile.spikeLevel;
    base = l <= 3 ? 0.75 : l === 4 ? 0.65 : l === 5 ? 0.55 : l === 6 ? 0.45 : 0.4;
  }
  if (base === null) return null;
  if (!assignedJungle && (profile.roles[JUNGLE] ?? 0) >= 0.5) {
    const f = profile.farmDependency;
    base *= f === 'low' ? 0.8 : f === 'medium' ? 0.7 : 0.55;
  }
  return base;
}

export class TeamBalancer {
  private readonly config: BalancerConfig;
  private readonly lookup: (id: string) => Pokemon | undefined;
  private readonly winRate: WinRateLookup;
  readonly model: CompositionModel | null;
  readonly counters: CounterTable | null;

  constructor(
    lookup: (id: string) => Pokemon | undefined,
    config: Partial<BalancerConfig> & { statScale: BalancerConfig['statScale'] },
    winRate: WinRateLookup = () => null,
    model: CompositionModel | null = null,
    counters: CounterTable | null = null,
  ) {
    this.lookup = lookup;
    this.config = { ...DEFAULT_BALANCER_CONFIG, ...config };
    this.winRate = winRate;
    this.model = model;
    this.counters = counters;
  }

  /** Functional-role read of one team (null without a model). */
  composition(ids: readonly string[]): TeamComposition | null {
    return this.model ? this.model.evaluate(ids) : null;
  }

  evaluate(teams: TeamResult): BalanceReport {
    const a = this.members(teams.purple);
    const b = this.members(teams.orange);
    const ca = this.composition(teams.purple);
    const cb = this.composition(teams.orange);
    const w = this.config.weights;

    const components: BalanceComponent[] = [
      { key: 'composition', weight: w.composition, ...this.compositionParity(ca, cb) },
      { key: 'roles', weight: w.roles, ...this.roleParity(a, b, ca, cb) },
      { key: 'strength', weight: w.strength, ...this.strength(a, b) },
      { key: 'tempo', weight: w.tempo, ...this.tempo(teams, ca, cb) },
      { key: 'matchups', weight: w.matchups, ...this.matchups(teams) },
      { key: 'offense', weight: w.offense, ...this.axis(a, b, 'offense') },
      { key: 'defense', weight: w.defense, ...this.axis(a, b, 'endurance') },
      { key: 'utility', weight: w.utility, ...this.axis(a, b, 'support') },
      { key: 'mobility', weight: w.mobility, ...this.axis(a, b, 'mobility') },
    ];

    let total = 0;
    let weightSum = 0;
    let configured = 0;
    for (const c of components) {
      configured += c.weight;
      if (c.value === null) continue;
      total += c.value * c.weight;
      weightSum += c.weight;
    }
    let score = weightSum > 0 ? Math.round((total / weightSum) * 100) : 0;
    const critA = !!ca?.issues.some((i) => i.critical);
    const critB = !!cb?.issues.some((i) => i.critical);
    const capped = critA !== critB && score > CRITICAL_CAP;
    if (capped) score = CRITICAL_CAP;
    const report = (c: TeamComposition): TeamCompositionReport => ({
      coherence: Math.round(c.coherence * 1000) / 1000,
      assignment: c.assignment,
      issues: c.issues,
    });
    return {
      score,
      label: labelFor(score),
      components,
      dataCoverage: configured > 0 ? weightSum / configured : 0,
      composition: ca && cb ? { purple: report(ca), orange: report(cb) } : null,
      capped,
    };
  }

  private members(ids: readonly string[]): Pokemon[] {
    const out: Pokemon[] = [];
    for (const id of ids) {
      const p = this.lookup(id);
      if (p) out.push(p);
    }
    return out;
  }

  /**
   * Kit-counter pressure: how much each lineup is countered by the other's kits (sum over every
   * pair, counters.ts). Even when both take about the same; the team taking less leads.
   */
  private matchups(teams: TeamResult): Pick<BalanceComponent, 'value' | 'leader'> {
    const c = this.counters;
    if (!c || !c.covers(teams.purple) || !c.covers(teams.orange)) return { value: null, leader: null };
    const onPurple = c.pressure(teams.purple, teams.orange);
    const onOrange = c.pressure(teams.orange, teams.purple);
    const gap = Math.abs(onPurple - onOrange);
    return {
      value: 1 - Math.min(1, gap / this.config.matchupTolerance),
      leader: gap < 0.5 ? 'even' : onPurple < onOrange ? 'purple' : 'orange',
    };
  }

  /** How close both lineups are to a composition pros actually field (fairness of structure). */
  private compositionParity(
    ca: TeamComposition | null,
    cb: TeamComposition | null,
  ): Pick<BalanceComponent, 'value' | 'leader'> {
    if (!ca || !cb) return { value: null, leader: null };
    const diff = Math.abs(ca.coherence - cb.coherence);
    return {
      value: 1 - Math.min(1, diff),
      leader: diff < 0.05 ? 'even' : ca.coherence > cb.coherence ? 'purple' : 'orange',
    };
  }

  /** Functional-role counts (soft) when a model exists; official labels otherwise. */
  private roleParity(
    a: Pokemon[],
    b: Pokemon[],
    ca: TeamComposition | null,
    cb: TeamComposition | null,
  ): Pick<BalanceComponent, 'value' | 'leader'> {
    if (ca && cb) {
      let l1 = 0;
      for (let r = 0; r < FUNCTIONAL_ROLES.length; r++)
        l1 += Math.abs(ca.expected[r]! - cb.expected[r]!);
      return { value: Math.max(0, 1 - l1 / 10), leader: null };
    }
    const count = (team: Pokemon[]) => {
      const c = Object.fromEntries(POKEMON_ROLES.map((r) => [r, 0])) as Record<PokemonRole, number>;
      for (const p of team) c[p.role]++;
      return c;
    };
    const x = count(a);
    const y = count(b);
    let l1 = 0;
    for (const r of POKEMON_ROLES) l1 += Math.abs(x[r] - y[r]);
    const maxL1 = a.length + b.length || 1;
    return { value: 1 - l1 / maxL1, leader: null };
  }

  private axis(
    a: Pokemon[],
    b: Pokemon[],
    key: 'offense' | 'endurance' | 'support' | 'mobility',
  ): Pick<BalanceComponent, 'value' | 'leader'> {
    const scale = this.config.statScale;
    if (!scale) return { value: null, leader: null };
    const sa = a.filter((p) => p.stats);
    const sb = b.filter((p) => p.stats);
    if (sa.length < this.config.minCoverage || sb.length < this.config.minCoverage) {
      return { value: null, leader: null };
    }
    // Compare per-member means scaled to a 5-member team so partial coverage stays comparable.
    const mean = (team: Pokemon[]) =>
      team.reduce((s, p) => s + (p.stats?.[key] ?? 0), 0) / team.length;
    const ta = mean(sa) * 5;
    const tb = mean(sb) * 5;
    const tolerance = (scale.max - scale.min) * this.config.axisTolerance;
    const diff = Math.abs(ta - tb);
    return {
      value: tolerance > 0 ? 1 - Math.min(1, diff / tolerance) : 1,
      leader: diff < 0.25 ? 'even' : ta > tb ? 'purple' : 'orange',
    };
  }

  /**
   * Strength: mean "power" percentile (ranked win rate + time-decayed pro win rate + pro presence,
   * see build-competitive-model) when the model has it; ranked win rate alone otherwise.
   */
  private strength(a: Pokemon[], b: Pokemon[]): Pick<BalanceComponent, 'value' | 'leader'> {
    const powers = (team: Pokemon[]) =>
      team
        .map((p) => this.model?.profile(p.id)?.power ?? null)
        .filter((x): x is number => x !== null);
    const pa = powers(a);
    const pb = powers(b);
    if (pa.length >= this.config.minCoverage && pb.length >= this.config.minCoverage) {
      const ma = pa.reduce((s, x) => s + x, 0) / pa.length;
      const mb = pb.reduce((s, x) => s + x, 0) / pb.length;
      const diff = Math.abs(ma - mb);
      return {
        value: 1 - Math.min(1, diff / this.config.powerTolerance),
        leader: diff < 0.03 ? 'even' : ma > mb ? 'purple' : 'orange',
      };
    }
    const rates = (team: Pokemon[]) =>
      team.map((p) => this.winRate(p.id)).filter((x): x is number => x !== null);
    const ra = rates(a);
    const rb = rates(b);
    if (ra.length < this.config.minCoverage || rb.length < this.config.minCoverage) {
      return { value: null, leader: null };
    }
    const ma = ra.reduce((s, x) => s + x, 0) / ra.length;
    const mb = rb.reduce((s, x) => s + x, 0) / rb.length;
    const diff = Math.abs(ma - mb);
    return {
      value: 1 - Math.min(1, diff / this.config.strengthTolerancePp),
      leader: diff < 0.3 ? 'even' : ma > mb ? 'purple' : 'orange',
    };
  }

  /** Early-game tempo: who is stronger before the first jungle ganks and objectives. */
  private tempo(
    teams: TeamResult,
    ca: TeamComposition | null,
    cb: TeamComposition | null,
  ): Pick<BalanceComponent, 'value' | 'leader'> {
    if (!this.model || !ca || !cb) return { value: null, leader: null };
    const team = (ids: readonly string[], c: TeamComposition) =>
      ids
        .map((id, k) => earlyPower(this.model!.profile(id), c.assignment[k] === 'jungle'))
        .filter((x): x is number => x !== null);
    const ea = team(teams.purple, ca);
    const eb = team(teams.orange, cb);
    if (ea.length < this.config.minCoverage || eb.length < this.config.minCoverage) {
      return { value: null, leader: null };
    }
    const ma = ea.reduce((s, x) => s + x, 0) / ea.length;
    const mb = eb.reduce((s, x) => s + x, 0) / eb.length;
    const diff = Math.abs(ma - mb);
    return {
      value: 1 - Math.min(1, diff / this.config.tempoTolerance),
      leader: diff < 0.02 ? 'even' : ma > mb ? 'purple' : 'orange',
    };
  }
}
