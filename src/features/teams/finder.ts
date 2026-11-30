import type { Axis, AxisValues, DraftData, DraftPokemon } from '@/features/draft/types';
import { AXES } from '@/features/draft/types';
import { axisPercentile, kitCounter, priorOf, setOf } from '@/features/draft/engine';
import type { DraftState, Objective, KitReason } from '@/features/draft/engine';
import { FUNCTIONAL_ROLES } from '@/types/domain';
import { soloTop } from './top';

/**
 * Exhaustive competitive-team search (pure, no DOM).
 *
 * Every role-valid team is scored: for each role composition real pro teams use (1-1-1-1-1 in 91 %
 * of them), every assignment of Pokémon to slots whose membership is ≥ MIN_MEMBERSHIP. The additive
 * score is a pro-likeness log-score: role membership, draft popularity (patch-adjusted) and
 * same-team lift, plus the objective, the style and the answers to the opponent's known picks. A
 * second pass re-ranks the best candidates with the non-additive parts (weak axes, one damage type,
 * quality of the solo top laner). docs/ALGORITHMS.md § 8.
 *
 * It measures how much a team looks like what pros assemble. It does NOT predict winners: no public
 * signal does (docs/reports/draft-model-report.md).
 */

export type Lane = 'top' | 'jungle' | 'bottom';
export const STYLES = ['best', 'front', 'dive', 'poke', 'pick', 'early', 'secure'] as const;
export type Style = (typeof STYLES)[number];
export type Formation = 'solo-top' | 'duo-top';

export interface TeamQuery {
  /** The user's own Pokémon (always in the team), or null. */
  mine: string | null;
  /** Lane the user plays. */
  myLane: Lane | 'any';
  /** Other Pokémon that must be in the team. */
  lock: string[];
  /** Banned, taken or unwanted Pokémon. */
  exclude: string[];
  /** Known opponent picks. */
  enemy: string[];
  style: Style;
  objective: Objective;
  formation: Formation;
  limit: number;
}

export const TEAM_WEIGHTS = {
  // Chosen on the validation window 2025-09 → 2026-02 only (scripts/build-draft-data.ts tuneTeams).
  role: 2,
  prior: 0.25,
  syn: 2.5,
  // The rest is not validated (no public data to do it with): deliberate, moderate nudges.
  style: 1.2,
  objective: 0.5,
  enemyKit: 1,
  enemyAnswer: 1,
  balance: 2,
  soloTop: 2.5,
};
export const MIN_MEMBERSHIP = 0.2;
/** Candidates kept for the second pass. */
const KEEP = 3000;

const ln = Math.log;

export interface TeamMember {
  id: string;
  /** Functional role index (FUNCTIONAL_ROLES). */
  role: number;
  lane: Lane;
  /** Moveset index used for the analysis. */
  set: number;
}
export interface TeamResult {
  members: TeamMember[];
  score: number;
  parts: {
    role: number;
    prior: number;
    syn: number;
    composition: number;
    style: number;
    objective: number;
    enemy: number;
    balance: number;
    top: number;
  };
  axes: AxisValues;
  /** Axis percentile vs pro teams since June 2025. */
  pct: Record<Axis, number>;
  damage: { physical: number; special: number };
  /** Share of pro teams (percentile of the additive score) this team outranks, 0–100. */
  proPct: number;
  synergies: { a: string; b: string; lift: number; games: number }[];
  threats: { id: string; value: number; reason: KitReason | null }[];
  /** Best replacements per slot when a member is banned or taken. */
  alternatives: { out: string; in: string; delta: number }[];
  soloTopScore: number | null;
}
export interface SearchStats {
  /** Complete role-valid teams scored one by one. */
  evaluated: number;
  /**
   * Role-valid combinations covered (upper bound, counting slot assignments). Those not scored one
   * by one were discarded by an admissible bound: none could beat the best ones kept.
   */
  space: number;
  compositions: number;
  ms: number;
  /** Best additive score found (before the second pass); equals brute force (unit test). */
  best: number;
}

// ───────────────────────── Preparation ─────────────────────────

export interface Prepared {
  data: DraftData;
  ids: string[];
  index: Map<string, number>;
  /** ln membership per role. */
  roleLn: Float64Array[];
  prior: Float64Array;
  /** ln lift, symmetric, n×n. */
  pair: Float64Array;
  compositions: { counts: number[]; share: number }[];
}

export function prepare(data: DraftData): Prepared {
  const ids = Object.keys(data.pokemon);
  const n = ids.length;
  const index = new Map(ids.map((id, i) => [id, i]));
  const roleLn = FUNCTIONAL_ROLES.map((_, r) => {
    const a = new Float64Array(n);
    ids.forEach((id, i) => (a[i] = ln(Math.max(data.pokemon[id]!.roles[r] ?? 0, 1e-4))));
    return a;
  });
  const prior = new Float64Array(n);
  ids.forEach((id, i) => (prior[i] = ln(priorOf(id, data))));
  const pair = new Float64Array(n * n);
  ids.forEach((a, i) => {
    const p = data.pokemon[a]!;
    for (const [b, lift] of Object.entries(p.syn)) {
      const j = index.get(b);
      if (j === undefined) continue;
      const v = ln(lift);
      pair[i * n + j] = v;
      pair[j * n + i] = v;
    }
  });
  return { data, ids, index, roleLn, prior, pair, compositions: data.compositions };
}

// ───────────────────────── Style & objective (additive) ─────────────────────────

const STYLE_WEIGHTS: Record<Exclude<Style, 'best'>, Partial<Record<Axis, number>>> = {
  front: { sustain: 0.7, cc: 0.6 },
  dive: { mobility: 0.8, burst: 0.6 },
  poke: { burst: 0.5, secure: 0.4 },
  pick: { cc: 0.7, burst: 0.6 },
  early: { burst: 0.3 },
  secure: { secure: 1, burst: 0.2 },
};

function styleValue(p: DraftPokemon, style: Style): number {
  if (style === 'best') return 0;
  const set = p.sets[0];
  if (!set) return 0;
  let v = 0;
  const w = STYLE_WEIGHTS[style];
  for (const a of AXES) v += (w[a] ?? 0) * set.axes[a];
  if (style === 'early') {
    v += p.earlyGame === 'strong' ? 0.6 : p.earlyGame === 'weak' ? -0.4 : 0;
    v += (p.spikeLevel ?? 9) <= 5 ? 0.3 : 0;
  }
  if (style === 'poke') v += p.range === 'Ranged' ? 0.5 : -0.2;
  if (style === 'dive') v += p.range === 'Melee' ? 0.1 : 0;
  return v;
}

function objectiveValue(p: DraftPokemon, objective: Objective): number {
  const a = p.sets[0]?.axes;
  if (!a) return 0;
  if (objective === 'groudon') return (a.secure + a.burst) / 2;
  if (objective === 'kyogre') return (a.sustain + a.cc) / 2;
  return (a.secure + a.sustain) / 2;
}

// ───────────────────────── Search ─────────────────────────

interface HeapItem {
  score: number;
  team: number[];
  roles: number[];
  comp: number;
}

/** Bounded min-heap of the best candidates. */
class TopK {
  items: HeapItem[] = [];
  private readonly k: number;
  constructor(k: number) {
    this.k = k;
  }
  get floor() {
    return this.items.length < this.k ? -Infinity : this.items[0]!.score;
  }
  push(x: HeapItem) {
    const a = this.items;
    if (a.length < this.k) {
      a.push(x);
      let i = a.length - 1;
      while (i > 0) {
        const p = (i - 1) >> 1;
        if (a[p]!.score <= a[i]!.score) break;
        [a[p], a[i]] = [a[i]!, a[p]!];
        i = p;
      }
      return;
    }
    if (x.score <= a[0]!.score) return;
    a[0] = x;
    let i = 0;
    for (;;) {
      const l = 2 * i + 1;
      const r = l + 1;
      let m = i;
      if (l < a.length && a[l]!.score < a[m]!.score) m = l;
      if (r < a.length && a[r]!.score < a[m]!.score) m = r;
      if (m === i) break;
      [a[m], a[i]] = [a[i]!, a[m]!];
      i = m;
    }
  }
}

export interface SearchOutput {
  results: TeamResult[];
  stats: SearchStats;
}

/** The per-slot unary score of a Pokémon in a role (everything except synergy and composition). */
export function unary(prep: Prepared, q: TeamQuery): Float64Array[] {
  const { data, ids } = prep;
  const state = toState(q);
  const enemyAnswer = new Float64Array(ids.length);
  const enemyKit = new Float64Array(ids.length);
  const style = new Float64Array(ids.length);
  const objective = new Float64Array(ids.length);
  ids.forEach((id, i) => {
    const p = data.pokemon[id]!;
    for (const e of q.enemy) enemyAnswer[i]! += ln(data.pokemon[e]?.answeredBy[id] ?? 1);
    enemyKit[i] = q.enemy.length ? kitCounter(id, q.enemy, data, state).value : 0;
    style[i] = styleValue(p, q.style);
    objective[i] = objectiveValue(p, q.objective);
  });
  return FUNCTIONAL_ROLES.map((_, r) => {
    const a = new Float64Array(ids.length);
    for (let i = 0; i < ids.length; i++)
      a[i] =
        TEAM_WEIGHTS.role * prep.roleLn[r]![i]! +
        TEAM_WEIGHTS.prior * prep.prior[i]! +
        TEAM_WEIGHTS.style * style[i]! +
        TEAM_WEIGHTS.objective * objective[i]! +
        TEAM_WEIGHTS.enemyAnswer * enemyAnswer[i]! +
        TEAM_WEIGHTS.enemyKit * enemyKit[i]!;
    return a;
  });
}

function toState(q: TeamQuery): DraftState {
  return {
    first: 'ally',
    bans: { ally: [], enemy: [] },
    picks: { ally: [], enemy: q.enemy },
    locked: [],
    objective: q.objective,
    sets: {},
  };
}

/** Positions of roles for a composition, e.g. [1,1,1,0,2] → [0,1,2,4,4]. */
const slotsOf = (counts: readonly number[]) =>
  counts.flatMap((c, r) => Array.from({ length: c }, () => r));

export function search(
  q: TeamQuery,
  prep: Prepared,
  onProgress?: (evaluated: number) => void,
): SearchOutput {
  const t0 = now();
  const { ids, index, pair } = prep;
  const n = ids.length;
  const blocked = new Uint8Array(n);
  for (const id of q.exclude) {
    const i = index.get(id);
    if (i !== undefined) blocked[i] = 1;
  }
  for (const id of q.enemy) {
    const i = index.get(id);
    if (i !== undefined) blocked[i] = 1;
  }
  const locks = [...new Set([...(q.mine ? [q.mine] : []), ...q.lock])]
    .map((id) => index.get(id))
    .filter((i): i is number => i !== undefined);
  for (const i of locks) blocked[i] = 0;

  const U = unary(prep, q);
  const cands = FUNCTIONAL_ROLES.map((_, r) => {
    const out: number[] = [];
    for (let i = 0; i < n; i++) {
      if (blocked[i]) continue;
      const m = Math.exp(prep.roleLn[r]![i]!);
      if (m >= MIN_MEMBERSHIP || (locks.includes(i) && m >= 0.02)) out.push(i);
    }
    // Best unary first: the bound prunes more.
    return out.sort((a, b) => U[r]![b]! - U[r]![a]!);
  });
  const bestU = FUNCTIONAL_ROLES.map((_, r) =>
    cands[r]!.length ? U[r]![cands[r]![0]!]! : -Infinity,
  );
  let pairMax = 0;
  for (let k = 0; k < pair.length; k++) if (pair[k]! > pairMax) pairMax = pair[k]!;
  pairMax *= TEAM_WEIGHTS.syn;

  const top = new TopK(KEEP);
  let evaluated = 0;
  const comps = prep.compositions.filter((c) => c.share >= 0.005);
  const team: number[] = [];
  const roles: number[] = [];
  let space = 0;

  for (let ci = 0; ci < comps.length; ci++) {
    const slots = slotsOf(comps[ci]!.counts);
    const compLn = ln(comps[ci]!.share);
    space += slots.reduce((v, r) => v * Math.max(1, cands[r]!.length), 1);
    const rem: number[] = new Array(6).fill(0);
    for (let k = 4; k >= 0; k--) rem[k] = rem[k + 1]! + bestU[slots[k]!]!;
    const walk = (k: number, acc: number, need: number) => {
      if (need > 5 - k) return; // not enough slots left for the locked picks
      if (k === 5) {
        const s = acc + compLn;
        if (s > top.floor)
          top.push({ score: s, team: team.slice(), roles: roles.slice(), comp: ci });
        return;
      }
      const r = slots[k]!;
      const list = cands[r]!;
      // A role repeated in the composition is enumerated in index order to avoid duplicates.
      const prev = k > 0 && slots[k - 1] === r ? team[k - 1]! : -1;
      const mustLock = need === 5 - k && need > 0; // only the locked picks fit from here
      for (let c = 0; c < list.length; c++) {
        const i = list[c]!;
        if (mustLock && !locks.includes(i)) continue;
        if (prev >= 0 && i <= prev) continue;
        let dup = false;
        for (let x = 0; x < k; x++) if (team[x] === i) dup = true;
        if (dup) continue;
        let v = acc + U[r]![i]!;
        for (let x = 0; x < k; x++) v += TEAM_WEIGHTS.syn * pair[i * n + team[x]!]!;
        // Admissible bound: best unary for the rest plus the best possible synergy for every pair
        // not scored yet (10 pairs in all, k + 1 members placed). Never discards a better team.
        const bound = v + rem[k + 1]! + pairMax * (10 - ((k + 1) * k) / 2) + compLn;
        if (k === 4 && ++evaluated % 400_000 === 0) onProgress?.(evaluated);
        if (bound <= top.floor) {
          // Candidates are sorted by unary: at the first slot every later one is worse.
          if (k === 0 && prev < 0) break;
          continue;
        }
        team[k] = i;
        roles[k] = r;
        walk(k + 1, v, need - (locks.includes(i) ? 1 : 0));
      }
    };
    walk(0, 0, locks.length);
  }
  onProgress?.(evaluated);

  const best = top.items.reduce((m, x) => Math.max(m, x.score), -Infinity);

  // Second pass: non-additive parts, de-duplicated by set of Pokémon.
  const byKey = new Map<string, HeapItem>();
  for (const x of top.items) {
    const key = [...x.team].sort((a, b) => a - b).join(',');
    const old = byKey.get(key);
    if (!old || x.score > old.score) byKey.set(key, x);
  }
  const refined = [...byKey.values()]
    .map((x) => refine(x, q, prep, U))
    .sort((a, b) => b.score - a.score);

  // Diversity: each shown team differs from the others in at least two members.
  const chosen: TeamResult[] = [];
  for (const r of refined) {
    if (chosen.length >= q.limit) break;
    const set = new Set(r.members.map((m) => m.id));
    if (chosen.every((c) => c.members.filter((m) => set.has(m.id)).length <= 3)) chosen.push(r);
  }
  for (const r of chosen) {
    r.alternatives = alternatives(r, q, prep, U);
    r.threats = threats(r, q, prep);
  }
  return {
    results: chosen,
    stats: { evaluated, space, compositions: comps.length, ms: Math.round(now() - t0), best },
  };
}

const now = () => (typeof performance !== 'undefined' ? performance.now() : Date.now());

// ───────────────────────── Second pass ─────────────────────────

/** Lanes: the jungle role goes centre; the rest split by the formation. */
export function assignLanes(
  members: { id: string; role: number }[],
  q: Pick<TeamQuery, 'formation' | 'mine' | 'myLane'>,
  data: DraftData,
): { lanes: Lane[]; topId: string | null } {
  const lanes: Lane[] = members.map(() => 'bottom');
  const jungle = members.findIndex((m) => m.role === 0);
  if (jungle >= 0) lanes[jungle] = 'jungle';
  const others = members.map((_, i) => i).filter((i) => i !== jungle);
  const topStars = (i: number) => data.pokemon[members[i]!.id]?.lanes?.top ?? 3;
  const scoreTop = (i: number) => soloTop(members[i]!.id, data)?.score ?? 0;
  if (q.formation === 'solo-top') {
    const mineI = q.mine && q.myLane === 'top' ? members.findIndex((m) => m.id === q.mine) : -1;
    const top =
      mineI >= 0 && mineI !== jungle
        ? mineI
        : others.slice().sort((a, b) => scoreTop(b) - scoreTop(a))[0]!;
    lanes[top] = 'top';
    return { lanes, topId: members[top]!.id };
  }
  const order = others.slice().sort((a, b) => topStars(b) - topStars(a));
  const mineI = q.mine && q.myLane === 'top' ? members.findIndex((m) => m.id === q.mine) : -1;
  if (mineI >= 0) {
    lanes[mineI] = 'top';
    const mate = order.find((i) => i !== mineI);
    if (mate !== undefined) lanes[mate] = 'top';
  } else for (const i of order.slice(0, 2)) lanes[i] = 'top';
  const topId = members[lanes.indexOf('top')]?.id ?? null;
  return { lanes, topId };
}

function refine(x: HeapItem, q: TeamQuery, prep: Prepared, U: Float64Array[]): TeamResult {
  const { data, ids, pair } = prep;
  const n = ids.length;
  const members = x.team.map((i, k) => ({ id: ids[i]!, role: x.roles[k]! }));
  const { lanes, topId } = assignLanes(members, q, data);
  const axes = Object.fromEntries(AXES.map((a) => [a, 0])) as AxisValues;
  let physical = 0;
  let special = 0;
  for (const m of members) {
    const s = setOf(m.id, data);
    if (s) for (const a of AXES) axes[a] += s.axes[a];
    const d = data.pokemon[m.id]!.damage;
    if (d === 'Physical') physical++;
    else if (d === 'Special') special++;
  }
  const pct = Object.fromEntries(AXES.map((a) => [a, axisPercentile(a, axes[a], data)])) as Record<
    Axis,
    number
  >;
  let weak = 0;
  for (const a of AXES) weak += Math.max(0, 25 - pct[a]) / 25;
  const oneType = physical === 0 || special === 0 ? 0.5 : 0;
  const balance = -TEAM_WEIGHTS.balance * weak - oneType;
  const topScore = topId && q.formation === 'solo-top' ? (soloTop(topId, data)?.score ?? 0) : null;
  const topPart = topScore === null ? 0 : TEAM_WEIGHTS.soloTop * (topScore - 0.5);

  let role = 0;
  let prior = 0;
  let style = 0;
  let objective = 0;
  let enemy = 0;
  const state = toState(q);
  members.forEach((m, k) => {
    const i = x.team[k]!;
    role += TEAM_WEIGHTS.role * prep.roleLn[m.role]![i]!;
    prior += TEAM_WEIGHTS.prior * prep.prior[i]!;
    const p = data.pokemon[m.id]!;
    style += TEAM_WEIGHTS.style * styleValue(p, q.style);
    objective += TEAM_WEIGHTS.objective * objectiveValue(p, q.objective);
    if (q.enemy.length) {
      enemy +=
        TEAM_WEIGHTS.enemyKit * kitCounter(m.id, q.enemy, data, state).value +
        TEAM_WEIGHTS.enemyAnswer *
          q.enemy.reduce((s, e) => s + ln(data.pokemon[e]?.answeredBy[m.id] ?? 1), 0);
    }
  });
  let syn = 0;
  const synergies: TeamResult['synergies'] = [];
  for (let a = 0; a < 5; a++)
    for (let b = a + 1; b < 5; b++) {
      const v = pair[x.team[a]! * n + x.team[b]!]!;
      syn += TEAM_WEIGHTS.syn * v;
      if (v > 0.15) {
        const [p, r] = [members[a]!.id, members[b]!.id].sort() as [string, string];
        synergies.push({
          a: p,
          b: r,
          lift: Math.round(Math.exp(v) * 100) / 100,
          games: data.pokemon[p]?.synN[r] ?? 0,
        });
      }
    }
  synergies.sort((a, b) => b.lift - a.lift);
  void U;
  const score = x.score + balance + topPart;
  return {
    members: members.map((m, k) => ({ ...m, lane: lanes[k]!, set: 0 })),
    score,
    parts: {
      role,
      prior,
      syn,
      composition: ln(prep.compositions.filter((c) => c.share >= 0.005)[x.comp]?.share ?? 1),
      style,
      objective,
      enemy,
      balance,
      top: topPart,
    },
    axes,
    pct,
    damage: { physical, special },
    proPct: proPercentile(role + prior + syn + compLnOf(x, prep), prep.data),
    synergies,
    threats: [],
    alternatives: [],
    soloTopScore: topScore,
  };
}

const compLnOf = (x: HeapItem, prep: Prepared) =>
  ln(prep.compositions.filter((c) => c.share >= 0.005)[x.comp]?.share ?? 1);

/** Percentile (0–100) of a team's additive score among real pro teams (stored quantiles). */
export function proPercentile(score: number, data: DraftData): number {
  const q = data.teamScoreQuantiles;
  if (!q?.length) return 50;
  if (score <= q[0]!) return 0;
  for (let i = 1; i < q.length; i++)
    if (score <= q[i]!) {
      const span = q[i]! - q[i - 1]!;
      const f = span > 0 ? (score - q[i - 1]!) / span : 0;
      return Math.round(((i - 1 + f) / (q.length - 1)) * 100);
    }
  return 100;
}

/** Best replacement of each member given the other four (same role), when it must change. */
function alternatives(
  r: TeamResult,
  q: TeamQuery,
  prep: Prepared,
  U: Float64Array[],
): TeamResult['alternatives'] {
  const { ids, index, pair } = prep;
  const n = ids.length;
  const inTeam = new Set(r.members.map((m) => m.id));
  const out: TeamResult['alternatives'] = [];
  for (const m of r.members) {
    if (m.id === q.mine) continue;
    const rest = r.members.filter((x) => x !== m).map((x) => index.get(x.id)!);
    let best = -1;
    let bv = -Infinity;
    for (let i = 0; i < n; i++) {
      const id = ids[i]!;
      if (inTeam.has(id) || q.exclude.includes(id) || q.enemy.includes(id)) continue;
      if (Math.exp(prep.roleLn[m.role]![i]!) < MIN_MEMBERSHIP) continue;
      let v = U[m.role]![i]!;
      for (const x of rest) v += TEAM_WEIGHTS.syn * pair[i * n + x]!;
      if (v > bv) {
        bv = v;
        best = i;
      }
    }
    if (best < 0) continue;
    const cur = index.get(m.id)!;
    let cv = U[m.role]![cur]!;
    for (const x of rest) cv += TEAM_WEIGHTS.syn * pair[cur * n + x]!;
    out.push({ out: m.id, in: ids[best]!, delta: Math.round((bv - cv) * 100) / 100 });
  }
  return out;
}

/** Opposing Pokémon whose kit (and pro usage) answers this team best. */
function threats(r: TeamResult, q: TeamQuery, prep: Prepared): TeamResult['threats'] {
  const { data, ids } = prep;
  const team = r.members.map((m) => m.id);
  const out: TeamResult['threats'] = [];
  for (const id of ids) {
    if (team.includes(id) || q.exclude.includes(id)) continue;
    const kc = kitCounter(id, team, data);
    let v = kc.value;
    for (const t of team) v += 0.5 * ln(data.pokemon[t]?.answeredBy[id] ?? 1);
    v += 0.4 * (ln(priorOf(id, data)) + 3); // a realistic threat is one opponents do draft
    out.push({ id, value: v, reason: kc.reasons[0] ?? null });
  }
  return out.sort((a, b) => b.value - a.value).slice(0, 3);
}

/** Additive pro-likeness of one concrete team (the best role assignment over compositions). */
export function teamScore(team: readonly string[], prep: Prepared): number {
  const { index, pair, roleLn, prior } = prep;
  const ix = team.map((id) => index.get(id));
  if (ix.some((i) => i === undefined)) return -Infinity;
  const t = ix as number[];
  const n = prep.ids.length;
  let best = -Infinity;
  for (const c of prep.compositions) {
    if (c.share < 0.005) continue;
    const slots = slotsOf(c.counts);
    const used = new Array<boolean>(5).fill(false);
    const walk = (k: number, acc: number) => {
      if (k === 5) {
        if (acc + ln(c.share) > best) best = acc + ln(c.share);
        return;
      }
      for (let x = 0; x < 5; x++) {
        if (used[x]) continue;
        used[x] = true;
        walk(k + 1, acc + TEAM_WEIGHTS.role * roleLn[slots[k]!]![t[x]!]!);
        used[x] = false;
      }
    };
    walk(0, 0);
  }
  let s = best;
  for (const i of t) s += TEAM_WEIGHTS.prior * prior[i]!;
  for (let a = 0; a < 5; a++)
    for (let b = a + 1; b < 5; b++) s += TEAM_WEIGHTS.syn * pair[t[a]! * n + t[b]!]!;
  return s;
}
