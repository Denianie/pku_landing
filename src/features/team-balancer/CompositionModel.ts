import type {
  CompetitiveModel,
  CompositionIssue,
  CompositionShare,
  FunctionalRole,
  PokemonProfile,
  TeamCompositionReport,
} from '@/types/domain';
import { FUNCTIONAL_ROLES, TEAM_SIZE } from '@/types/domain';

const R = FUNCTIONAL_ROLES.length;
const JUNGLE = 0;
const UNIFORM = Array.from({ length: R }, () => 1 / R);
const CACHE_SIZE = 512;
/** Membership from which a Pokémon can fill a functional slot (besides its primary role). */
const PLAYS_MIN = 0.4;

/** All distinct role sequences of length TEAM_SIZE with the given per-role counts. */
function sequences(counts: readonly number[]): Uint8Array[] {
  const out: Uint8Array[] = [];
  const left = counts.slice();
  const cur = new Uint8Array(TEAM_SIZE);
  const walk = (pos: number) => {
    if (pos === TEAM_SIZE) {
      out.push(cur.slice());
      return;
    }
    for (let r = 0; r < R; r++) {
      if (!left[r]) continue;
      left[r]!--;
      cur[pos] = r;
      walk(pos + 1);
      left[r]!++;
    }
  };
  walk(0);
  return out;
}

export interface TeamComposition extends TeamCompositionReport {
  /** Expected number of members per functional role (sum of memberships). */
  expected: number[];
  /** Raw fit: likelihood under the pro composition model ÷ best possible likelihood (0..1). */
  fit: number;
}

/** Thresholds for the issues a team composition can raise. */
export const ISSUE_THRESHOLDS = {
  /** Membership at which a Pokémon counts as a jungler for conflict detection. */
  jungler: 0.5,
  /** Below this best jungle membership nobody can take the jungle. */
  anyJungler: 0.25,
  /** Expected count at which a lane role is doubled. */
  duplicate: 1.75,
  /** Expected count below which tank/support is missing. */
  missing: 0.3,
} as const;

/**
 * Scores 5-Pokémon teams against the functional-role compositions real pro teams field.
 * Pure and deterministic; ~600 products per team, so it is cheap enough for every candidate.
 */
export class CompositionModel {
  /** Every role sequence of every kept composition, flattened (TEAM_SIZE entries each). */
  private readonly seqFlat: Uint8Array;
  private readonly seqShare: Float64Array;
  private readonly best: number;
  /** Scratch buffer: memberships of the team being evaluated (TEAM_SIZE × R). */
  private readonly theta = new Float64Array(TEAM_SIZE * R);
  /** Candidates are scored by the rule check and the balancer: memoise recent teams. */
  private readonly cache = new Map<string, TeamComposition>();
  private readonly profiles: Record<string, PokemonProfile>;
  private readonly quantiles: readonly number[] | null;

  constructor(
    model: {
      compositions: readonly CompositionShare[];
      pokemon: Record<string, PokemonProfile>;
      coherence?: { quantiles: number[] } | null;
    },
    minShare = 0.001,
  ) {
    this.profiles = model.pokemon;
    const q = model.coherence?.quantiles;
    this.quantiles = q && q.length >= 2 ? q : null;
    const kept = model.compositions.filter((c) => c.share >= minShare);
    const rows = kept.flatMap((c) => sequences(c.counts).map((seq) => ({ seq, share: c.share })));
    this.seqFlat = new Uint8Array(rows.length * TEAM_SIZE);
    this.seqShare = new Float64Array(rows.length);
    rows.forEach((row, i) => {
      this.seqFlat.set(row.seq, i * TEAM_SIZE);
      this.seqShare[i] = row.share;
    });
    this.best = Math.max(1e-9, ...kept.map((c) => c.share));
  }

  profile(id: string): PokemonProfile | undefined {
    return this.profiles[id];
  }

  memberships(id: string): readonly number[] {
    return this.profiles[id]?.roles ?? UNIFORM;
  }

  /** Jungle membership (hot path of the generator's jungle guard). */
  jungle(id: string): number {
    return this.profiles[id]?.roles[JUNGLE] ?? 1 / R;
  }

  /** Can this Pokémon fill `role`? (its primary role, or a membership ≥ `min`). */
  plays(id: string, role: FunctionalRole, min = PLAYS_MIN): boolean {
    if (min === PLAYS_MIN) return this.playsSet(role).has(id);
    const p = this.profiles[id];
    if (!p) return false;
    return p.primary === role || (p.roles[FUNCTIONAL_ROLES.indexOf(role)] ?? 0) >= min;
  }

  private readonly sets = new Map<FunctionalRole, Set<string>>();
  /** Ids that can fill `role` at the default threshold (memoised: hot path of slot filling). */
  private playsSet(role: FunctionalRole): Set<string> {
    let set = this.sets.get(role);
    if (!set) {
      const r = FUNCTIONAL_ROLES.indexOf(role);
      set = new Set(
        Object.entries(this.profiles)
          .filter(([, p]) => p.primary === role || (p.roles[r] ?? 0) >= PLAYS_MIN)
          .map(([id]) => id),
      );
      this.sets.set(role, set);
    }
    return set;
  }

  /** No critical issue and a fit at least as good as `minCoherence` of real pro teams. */
  acceptable(ids: readonly string[], minCoherence: number): boolean {
    const c = this.evaluate(ids);
    return c.coherence >= minCoherence && !c.issues.some((i) => i.critical);
  }

  evaluate(ids: readonly string[]): TeamComposition {
    const key = ids.join('|');
    const hit = this.cache.get(key);
    if (hit) return hit;
    const n = ids.length;
    const theta = this.theta;
    for (let k = 0; k < n; k++) {
      const t = this.memberships(ids[k]!);
      for (let r = 0; r < R; r++) theta[k * R + r] = t[r] ?? 0;
    }
    const expected = [0, 0, 0, 0, 0];
    for (let k = 0; k < n; k++) for (let r = 0; r < R; r++) expected[r]! += theta[k * R + r]!;
    let likelihood = 0;
    let bestScore = -1;
    let bestAt = -1;
    if (n === TEAM_SIZE) {
      const seqs = this.seqFlat;
      const shares = this.seqShare;
      for (let i = 0, o = 0; i < shares.length; i++, o += TEAM_SIZE) {
        const p =
          shares[i]! *
          theta[seqs[o]!]! *
          theta[R + seqs[o + 1]!]! *
          theta[2 * R + seqs[o + 2]!]! *
          theta[3 * R + seqs[o + 3]!]! *
          theta[4 * R + seqs[o + 4]!]!;
        likelihood += p;
        if (p > bestScore) {
          bestScore = p;
          bestAt = o;
        }
      }
    }
    const assignment: FunctionalRole[] = [];
    for (let k = 0; k < n; k++) {
      if (bestAt >= 0) {
        assignment.push(FUNCTIONAL_ROLES[this.seqFlat[bestAt + k]!]!);
        continue;
      }
      let best = 0;
      for (let r = 1; r < R; r++) if (theta[k * R + r]! > theta[k * R + best]!) best = r;
      assignment.push(FUNCTIONAL_ROLES[best]!);
    }
    const fit = Math.min(1, likelihood / this.best);
    const result: TeamComposition = {
      coherence: this.percentile(fit),
      fit,
      assignment,
      expected,
      issues: this.issues(ids, expected),
    };
    if (this.cache.size >= CACHE_SIZE) this.cache.clear();
    this.cache.set(key, result);
    return result;
  }

  /** Position of a raw fit among real pro teams (linear between stored quantiles). */
  percentile(fit: number): number {
    const q = this.quantiles;
    if (!q) return fit;
    if (fit <= q[0]!) return 0;
    const last = q.length - 1;
    if (fit >= q[last]!) return 1;
    let lo = 0;
    let hi = last;
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (q[mid]! <= fit) lo = mid;
      else hi = mid;
    }
    const span = q[hi]! - q[lo]! || 1;
    return (lo + (fit - q[lo]!) / span) / last;
  }

  private issues(ids: readonly string[], expected: readonly number[]): CompositionIssue[] {
    const out: CompositionIssue[] = [];
    const T = ISSUE_THRESHOLDS;
    const theta = this.theta;
    const by = (r: number, min: number) => ids.filter((_, k) => theta[k * R + r]! >= min);
    const junglers = by(JUNGLE, T.jungler);
    let bestJungle = 0;
    for (let k = 0; k < ids.length; k++) bestJungle = Math.max(bestJungle, theta[k * R + JUNGLE]!);
    if (junglers.length >= 2) {
      out.push({ code: 'jungle-conflict', role: 'jungle', ids: junglers, critical: true });
    } else if (ids.length && bestJungle < T.anyJungler) {
      out.push({ code: 'no-jungler', role: 'jungle', ids: [], critical: true });
    }
    for (let r = 1; r < R; r++) {
      const role = FUNCTIONAL_ROLES[r]!;
      if (expected[r]! >= T.duplicate) {
        out.push({ code: 'duplicate-role', role, ids: by(r, 0.45), critical: false });
      } else if ((role === 'tank' || role === 'support') && expected[r]! < T.missing) {
        out.push({ code: 'missing-role', role, ids: [], critical: false });
      }
    }
    return out;
  }
}

export function isCompetitiveModel(value: unknown): value is CompetitiveModel {
  const v = value as CompetitiveModel | null;
  return !!v && Array.isArray(v.compositions) && typeof v.pokemon === 'object';
}
