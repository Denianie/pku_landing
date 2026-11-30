import type {
  Axis,
  AxisValues,
  DraftData,
  DraftPokemon,
  HardCcFact,
  KitFact,
  KitTags,
  Moveset,
} from './types';
import { AXES } from './types';

/**
 * Tournament draft engine (pure, no DOM). Draft Pick order 1-2-2-2-2-1 after the ban phase.
 *
 * A candidate's score for a side is a sum of log-scale terms, each grounded in data:
 *  - prior:  how often pro teams draft it (recency-weighted Liquipedia picks, patch-adjusted);
 *  - role:   how well it fills the functional role the team still lacks (competitive model);
 *  - syn:    how much more often pros pair it with the side's picks than chance;
 *  - answer: how much more often pros field it against the other side's picks than chance;
 *  - kit:    mechanical counters read from unite-db move text (CC vs mobility, anti-heal vs
 *            healing, dive vs immobile carries, lane pressure vs late scalers, …).
 * Prior, role, syn and answer are validated out of sample (docs/reports/draft-model-report.md);
 * pro win rates per matchup are NOT used: they do not predict winners (backtest ≈ chance).
 */

export type Side = 'ally' | 'enemy';
export type Objective = 'groudon' | 'kyogre' | 'rayquaza';

export interface DraftState {
  first: Side;
  bans: Record<Side, string[]>;
  picks: Record<Side, string[]>;
  /** All-Star Draft: Pokémon used earlier in the series (unavailable to both teams). */
  locked: string[];
  objective: Objective;
  /** Chosen moveset index per picked Pokémon (default 0 = unite-db's first build). */
  sets: Record<string, number>;
}

export const TEAM_SIZE = 5;
export const BANS_PER_TEAM = 3;
/** Pick turns: 0 = team with first pick, 1 = the other team. */
export const PICK_ORDER = [0, 1, 1, 0, 0, 1, 1, 0, 0, 1] as const;

export const WEIGHTS = {
  // Chosen on the validation window 2025-09 → 2026-02 only (scripts/tune-draft-weights.ts).
  role: 2,
  syn: 1,
  answer: 0.75,
  kit: 0.3,
  /** Multiplier on the pick prior after the latest balance patch. */
  buff: 1.15,
  nerf: 0.87,
  objective: 0.15,
  /** Weight of "contested" (ban rate) on the first pick, fading over the first five picks. */
  contest: 1,
} as const;
/** Kit weight inside the "direct counter" card. */
const COUNTER_KIT = 0.9;
/** Contest weight by overall pick number (1-based): blind/early picks secure contested Pokémon. */
const CONTEST_BY_PICK = [1, 0.6, 0.6, 0.3, 0.3, 0, 0, 0, 0, 0];

const R = 5;
const JUNGLE = 0;
const UNIFORM = [0.2, 0.2, 0.2, 0.2, 0.2];
const ln = Math.log;

export const other = (s: Side): Side => (s === 'ally' ? 'enemy' : 'ally');

export function emptyState(first: Side = 'ally', objective: Objective = 'groudon'): DraftState {
  return {
    first,
    bans: { ally: [], enemy: [] },
    picks: { ally: [], enemy: [] },
    locked: [],
    objective,
    sets: {},
  };
}

export interface Turn {
  done: boolean;
  /** 1-based overall pick number (1..10). */
  pickNo: number;
  side: Side;
  /** Picks this side still has in the current turn (1 or 2). */
  left: number;
}

/** Whose pick it is, from the number of picks each side has made. */
export function currentTurn(state: DraftState): Turn {
  const made = state.picks.ally.length + state.picks.enemy.length;
  if (made >= TEAM_SIZE * 2) return { done: true, pickNo: 10, side: state.first, left: 0 };
  const sides = PICK_ORDER.map((t): Side => (t === 0 ? state.first : other(state.first)));
  // Replay the order to find the first slot whose side still owes a pick.
  const used: Record<Side, number> = { ally: 0, enemy: 0 };
  for (let i = 0; i < sides.length; i++) {
    const s = sides[i]!;
    if (used[s] < state.picks[s].length) {
      used[s]++;
      continue;
    }
    const startsTurn = i === 0 || sides[i - 1] !== s;
    const left = startsTurn && sides[i + 1] === s ? 2 : 1;
    return { done: false, pickNo: i + 1, side: s, left };
  }
  return { done: true, pickNo: 10, side: state.first, left: 0 };
}

/** Side owning each of the 10 pick slots. */
export function pickSides(first: Side): Side[] {
  return PICK_ORDER.map((t): Side => (t === 0 ? first : other(first)));
}

export function unavailable(state: DraftState): Set<string> {
  return new Set([
    ...state.bans.ally,
    ...state.bans.enemy,
    ...state.picks.ally,
    ...state.picks.enemy,
    ...state.locked,
  ]);
}

// ───────────────────────── Roles ─────────────────────────

/** Best assignment of a partial team to distinct functional roles (brute force, ≤ 5 members). */
export function assignRoles(team: readonly string[], data: DraftData): number[] {
  const ms = team.map((id) => data.pokemon[id]?.roles ?? UNIFORM);
  let best = -Infinity;
  let bestPerm: number[] = [];
  const used = new Array<boolean>(R).fill(false);
  const cur: number[] = [];
  const walk = (i: number, logp: number) => {
    if (i === ms.length) {
      if (logp > best) {
        best = logp;
        bestPerm = cur.slice();
      }
      return;
    }
    for (let r = 0; r < R; r++) {
      if (used[r]) continue;
      used[r] = true;
      cur.push(r);
      walk(i + 1, logp + ln(Math.max(ms[i]![r]!, 1e-4)));
      cur.pop();
      used[r] = false;
    }
  };
  if (ms.length <= R) walk(0, 0);
  return bestPerm;
}

/** Membership of the candidate in the roles the team still lacks (0..1). */
export function roleFit(id: string, team: readonly string[], data: DraftData): number {
  if (team.length >= TEAM_SIZE) return 0;
  const taken = new Set(assignRoles(team, data));
  const m = data.pokemon[id]?.roles ?? UNIFORM;
  let v = 0;
  for (let r = 0; r < R; r++) if (!taken.has(r)) v = Math.max(v, m[r]!);
  // A second farm-hungry jungler starves both (91 % of pro teams field exactly one).
  if (taken.has(JUNGLE) && m[JUNGLE]! > 0.6) v *= 0.35;
  return v;
}

/** Index (FUNCTIONAL_ROLES order) of the open role the candidate fills best, or null. */
export function filledRole(id: string, team: readonly string[], data: DraftData): number | null {
  if (team.length >= TEAM_SIZE) return null;
  const taken = new Set(assignRoles(team, data));
  const m = data.pokemon[id]?.roles ?? UNIFORM;
  let best: number | null = null;
  for (let r = 0; r < R; r++) if (!taken.has(r) && (best === null || m[r]! > m[best]!)) best = r;
  return best !== null && m[best]! >= 0.3 ? best : null;
}

// ───────────────────────── Kit helpers ─────────────────────────

export interface ResolvedSet extends Moveset {
  tags: KitTags;
}
const resolved = new WeakMap<Moveset, ResolvedSet>();

/** Facts that apply to a moveset: everything except the upgrades it did not choose. */
export function setTags(p: DraftPokemon, set: Moveset): KitTags {
  const keep = (f: KitFact) =>
    (f.slot !== 'move1-upgrade' && f.slot !== 'move2-upgrade') || set.moves.includes(f.move);
  const out = {} as KitTags;
  for (const k of Object.keys(p.kit) as (keyof KitTags)[])
    (out[k] as KitFact[]) = (p.kit[k] as KitFact[]).filter(keep);
  return out;
}

export function setOf(id: string, data: DraftData, state?: DraftState): ResolvedSet | null {
  const p = data.pokemon[id];
  if (!p || !p.sets.length) return null;
  const i = state?.sets[id] ?? 0;
  const set = p.sets[Math.min(Math.max(i, 0), p.sets.length - 1)] ?? p.sets[0]!;
  let r = resolved.get(set);
  if (!r) {
    r = { ...set, tags: setTags(p, set) };
    resolved.set(set, r);
  }
  return r;
}

const dashes = (s: ResolvedSet | null) =>
  s ? s.tags.mobility.filter((m) => m.kind !== 'speed_buff').length : 0;

/** Lockdown that does not depend on aiming: targeted CC only (it locks on to an enemy). */
const reliableLock = (s: ResolvedSet | null): HardCcFact | null =>
  s?.tags.hardCC.find(
    (c) =>
      // Upgrades (and passive/basic): base moves are gone by mid game, the Unite Move is rare.
      c.slot !== 'unite' &&
      c.slot !== 'move1' &&
      c.slot !== 'move2' &&
      c.delivery === 'targeted' &&
      (c.seconds ?? 0.5) >= 0.5,
  ) ?? null;

/** Strong hold that has to land: binds, traps, sleeps, freezes or ≥ 1 s CC, not targeted. */
const aimedLock = (s: ResolvedSet | null): HardCcFact | null =>
  s?.tags.hardCC.find(
    (c) =>
      c.slot !== 'unite' &&
      c.slot !== 'move1' &&
      c.slot !== 'move2' &&
      c.delivery !== 'targeted' &&
      (['bind', 'trap', 'sleep', 'freeze'].includes(c.kind) || (c.seconds ?? 0) >= 1),
  ) ?? null;

const isMobile = (p: DraftPokemon, s: ResolvedSet | null) =>
  p.stats.mobility >= 3.5 || dashes(s) >= 2;
const isImmobileRanged = (p: DraftPokemon, s: ResolvedSet | null) =>
  p.range === 'Ranged' && p.stats.mobility <= 2.5 && dashes(s) <= 1;
const healsAllies = (s: ResolvedSet | null) =>
  !!s && s.tags.heal.some((h) => h.target !== 'self' && h.slot !== 'unite');
const sustainsSelf = (s: ResolvedSet | null) =>
  !!s && s.tags.heal.filter((h) => h.target === 'self').length >= 2;
const lateScaler = (p: DraftPokemon) =>
  (p.earlyGame === 'weak' || p.farmDependency === 'high') &&
  (Math.max(0, ...p.evolutionLevels) >= 7 || (p.spikeLevel ?? 0) >= 7);
const earlyBully = (p: DraftPokemon) => p.earlyGame === 'strong' && (p.spikeLevel ?? 9) <= 5;

export type KitRule =
  | 'lockdown'
  | 'aimedLock'
  | 'antiHeal'
  | 'dive'
  | 'unstoppable'
  | 'poke'
  | 'laneBully'
  | 'peel'
  | 'cleanse';

export interface KitReason {
  rule: KitRule;
  /** The opposing Pokémon this answers. */
  vs: string;
  value: number;
  /** Move and verbatim unite-db sentence that justify it, when it comes from a move. */
  move?: string;
  evidence?: string;
  seconds?: number | null;
  /** Hard-CC kind of a lockdown reason. */
  kind?: HardCcFact['kind'];
}

/** Mechanical counter value of `id` against each opposing pick, with reasons. */
export function kitCounter(
  id: string,
  opponents: readonly string[],
  data: DraftData,
  state?: DraftState,
): { value: number; reasons: KitReason[] } {
  const p = data.pokemon[id];
  const s = setOf(id, data, state);
  if (!p) return { value: 0, reasons: [] };
  const reasons: KitReason[] = [];
  const lock = reliableLock(s);
  const aimed = lock ? null : aimedLock(s);
  const anti = s?.tags.antiHeal[0];
  const unst = s?.tags.unstoppable.find((u) => u.slot !== 'unite' && u.target === 'self');
  const peel =
    s?.tags.shield.find((x) => x.target !== 'self') ??
    s?.tags.heal.find((x) => x.target !== 'self');
  const clean = s?.tags.cleanse.find((x) => x.target !== 'self');
  for (const e of opponents) {
    const q = data.pokemon[e];
    if (!q) continue;
    const t = setOf(e, data, state);
    if (lock && isMobile(q, t))
      reasons.push({
        rule: 'lockdown',
        vs: e,
        value: 0.55 + ((lock.seconds ?? 0) >= 1 ? 0.2 : 0),
        move: lock.move,
        evidence: lock.evidence,
        seconds: lock.seconds,
        kind: lock.kind,
      });
    else if (aimed && isMobile(q, t))
      reasons.push({
        rule: 'aimedLock',
        vs: e,
        value: 0.3,
        move: aimed.move,
        evidence: aimed.evidence,
        seconds: aimed.seconds,
        kind: aimed.kind,
      });
    if (anti && (healsAllies(t) || sustainsSelf(t)))
      reasons.push({
        rule: 'antiHeal',
        vs: e,
        value: 0.5,
        move: anti.move,
        evidence: anti.evidence,
      });
    if (isMobile(p, s) && p.stats.offense >= 3.5 && isImmobileRanged(q, t))
      reasons.push({ rule: 'dive', vs: e, value: 0.55 });
    if (unst && (t?.axes.cc ?? 0) >= 0.6)
      reasons.push({
        rule: 'unstoppable',
        vs: e,
        value: 0.4,
        move: unst.move,
        evidence: unst.evidence,
      });
    if (
      p.range === 'Ranged' &&
      p.stats.offense >= 3.5 &&
      q.range === 'Melee' &&
      q.stats.mobility <= 2.5 &&
      dashes(t) === 0
    )
      reasons.push({ rule: 'poke', vs: e, value: 0.3 });
    if (earlyBully(p) && lateScaler(q)) reasons.push({ rule: 'laneBully', vs: e, value: 0.5 });
    if (peel && q.stats.offense >= 4 && isMobile(q, t))
      reasons.push({ rule: 'peel', vs: e, value: 0.4, move: peel.move, evidence: peel.evidence });
    if (clean && (t?.axes.cc ?? 0) >= 0.7)
      reasons.push({
        rule: 'cleanse',
        vs: e,
        value: 0.4,
        move: clean.move,
        evidence: clean.evidence,
      });
  }
  reasons.sort((a, b) => b.value - a.value);
  return { value: reasons.reduce((v, r) => v + r.value, 0), reasons };
}

// ───────────────────────── Scoring ─────────────────────────

export interface ScoreParts {
  prior: number;
  contest: number;
  role: number;
  syn: number;
  answer: number;
  kit: number;
  objective: number;
}
export interface Scored {
  id: string;
  total: number;
  parts: ScoreParts;
  /** Raw role fit (0..1) for filtering. */
  fit: number;
  reasons: KitReason[];
}

export function priorOf(id: string, data: DraftData): number {
  const p = data.pokemon[id];
  if (!p) return 1e-4;
  const patch = data.patch.changes[id]?.dir;
  const k = patch === 'buff' ? WEIGHTS.buff : patch === 'nerf' ? WEIGHTS.nerf : 1;
  return Math.max(p.pickShare * k, 1e-4);
}

const synLift = (a: string, b: string, data: DraftData) =>
  data.pokemon[a]?.syn[b] ?? data.pokemon[b]?.syn[a] ?? 1;
const answerLift = (picked: string, answer: string, data: DraftData) =>
  data.pokemon[picked]?.answeredBy[answer] ?? 1;

function objectiveFit(id: string, data: DraftData, state: DraftState): number {
  const a = setOf(id, data, state)?.axes;
  if (!a) return 0;
  if (state.objective === 'groudon') return (a.secure + a.burst) / 2; // buff moves to whoever KOs its holder
  if (state.objective === 'kyogre') return (a.sustain + a.cc) / 2; // 4 % HP/s + 45 s weakened goals: long fights
  return (a.secure + a.sustain) / 2; // Rayquaza: shield + fast scoring
}

export function scoreFor(
  id: string,
  side: Side,
  state: DraftState,
  data: DraftData,
  opts: { kit?: boolean; objective?: boolean } = {},
): Scored {
  const mine = state.picks[side];
  const theirs = state.picks[other(side)];
  const fit = roleFit(id, mine, data);
  const kc = opts.kit === false ? { value: 0, reasons: [] } : kitCounter(id, theirs, data, state);
  const pickNo = state.picks.ally.length + state.picks.enemy.length;
  const ban = (data.pokemon[id]?.banRate ?? 0) / 100;
  const parts: ScoreParts = {
    prior: ln(priorOf(id, data)),
    contest: WEIGHTS.contest * (CONTEST_BY_PICK[pickNo] ?? 0) * ln(1 + 3 * ban),
    role: WEIGHTS.role * ln(Math.max(fit, 0.02)),
    syn: WEIGHTS.syn * mine.reduce((s, a) => s + ln(synLift(a, id, data)), 0),
    answer: WEIGHTS.answer * theirs.reduce((s, e) => s + ln(answerLift(e, id, data)), 0),
    kit: WEIGHTS.kit * kc.value,
    objective: opts.objective === false ? 0 : WEIGHTS.objective * objectiveFit(id, data, state),
  };
  const total =
    parts.prior +
    parts.contest +
    parts.role +
    parts.syn +
    parts.answer +
    parts.kit +
    parts.objective;
  return { id, total, parts, fit, reasons: kc.reasons };
}

export function rankFor(
  side: Side,
  state: DraftState,
  data: DraftData,
  opts?: { kit?: boolean; objective?: boolean },
): Scored[] {
  const gone = unavailable(state);
  return Object.keys(data.pokemon)
    .filter((id) => !gone.has(id))
    .map((id) => scoreFor(id, side, state, data, opts))
    .sort((a, b) => b.total - a.total);
}

const withPick = (state: DraftState, side: Side, id: string): DraftState => ({
  ...state,
  picks: { ...state.picks, [side]: [...state.picks[side], id] },
});

// ───────────────────────── Recommendations ─────────────────────────

export type Category = 'safe' | 'counter' | 'deny';

export interface Recommendation {
  category: Category;
  pick: Scored;
  /** For deny: how much the other side wanted it (their score). */
  theirScore?: number;
  /** Most likely answers of the other side if this is picked (their next 1–2 picks). */
  likelyAnswers: Scored[];
}

/** How exposed a pick is: the strength of the best answers the other side still has. */
export function exposure(id: string, side: Side, state: DraftState, data: DraftData): number {
  const s = withPick(state, side, id);
  const answers = rankFor(other(side), s, data)
    .slice(0, 12)
    .map((x) => x.parts.answer + x.parts.kit);
  answers.sort((a, b) => b - a);
  return (answers[0] ?? 0) + (answers[1] ?? 0) / 2;
}

const laneKinds = (lane: string | null) => {
  const l = (lane ?? '').toLowerCase();
  const out: string[] = [];
  if (/tank|protector/.test(l)) out.push('tank');
  if (/support|utility|disrupt/.test(l)) out.push('support');
  if (/damage|carry/.test(l)) out.push('damage');
  return out;
};
const flexCache = new WeakMap<DraftPokemon, number>();

/**
 * How much a pick hides: functional roles it plays (membership ≥ 0.15), how different its
 * movesets are (largest L1 distance between their thermometer profiles) and how many lane kinds
 * its builds cover (tank / support / damage). ≈ 1 for one-trick picks, 3.5–4 for the most flexible.
 */
export function flexibility(id: string, data: DraftData): number {
  const p = data.pokemon[id];
  if (!p) return 0;
  const hit = flexCache.get(p);
  if (hit !== undefined) return hit;
  let dist = 0;
  for (const a of p.sets)
    for (const b of p.sets)
      dist = Math.max(
        dist,
        AXES.reduce((s, k) => s + Math.abs(a.axes[k] - b.axes[k]), 0),
      );
  const kinds = new Set(p.sets.flatMap((s) => laneKinds(s.lane)));
  const v =
    p.roles.filter((m) => m >= 0.15).length + 1.5 * dist + 0.5 * Math.max(0, kinds.size - 1);
  flexCache.set(p, v);
  return v;
}

export function likelyAnswers(id: string, side: Side, state: DraftState, data: DraftData, n = 2) {
  return rankFor(other(side), withPick(state, side, id), data)
    .slice(0, 15)
    .map((x) => ({ x, v: x.total + x.parts.answer + x.parts.kit }))
    .sort((a, b) => b.v - a.v)
    .slice(0, n)
    .map((y) => y.x);
}

/** The three suggestions for the side on turn: safe, direct counter, pick-deny. */
export function recommend(state: DraftState, data: DraftData, side?: Side): Recommendation[] {
  const turn = currentTurn(state);
  const me = side ?? turn.side;
  const ranked = rankFor(me, state, data);
  if (!ranked.length) return [];
  const viable = ranked.filter((x) => x.fit >= 0.15);
  const pool = viable.length ? viable : ranked;
  const out: Recommendation[] = [];
  const taken = new Set<string>();
  const push = (category: Category, pick: Scored | undefined, theirScore?: number) => {
    if (!pick) return;
    taken.add(pick.id);
    out.push({
      category,
      pick,
      theirScore,
      likelyAnswers: likelyAnswers(pick.id, me, state, data),
    });
  };

  // Safe: strong, fits, and hard to answer (lowest exposure among the top of the board).
  const top = pool.slice(0, 8).map((x) => ({ x, risk: exposure(x.id, me, state, data) }));
  top.sort((a, b) => b.x.total - 0.6 * b.risk - (a.x.total - 0.6 * a.risk));
  push('safe', top[0]?.x);

  // Counter: the strongest mechanical/pro answer to what the other side already showed.
  const enemyPicks = state.picks[other(me)];
  if (enemyPicks.length) {
    const c = pool
      .filter((x) => !taken.has(x.id))
      // The direct counter is the mechanics-first card: the kit counts in full there.
      .map((x) => ({
        x,
        v:
          x.parts.kit * (COUNTER_KIT / WEIGHTS.kit) +
          x.parts.answer +
          0.35 * (x.parts.prior + x.parts.role),
      }))
      .sort((a, b) => b.v - a.v)[0];
    push('counter', c?.x);
  } else {
    // No enemy pick yet (blind first pick): the most flexible strong pick hides intentions.
    const f = pool
      .slice(0, 12)
      .filter((x) => !taken.has(x.id))
      .map((x) => ({ x, v: x.total + 0.4 * (flexibility(x.id, data) - 2) }))
      .sort((a, b) => b.v - a.v)[0];
    push('counter', f?.x);
  }

  // Deny: the other side's favourite partner for what it already picked (or, before it has
  // picked, its best pick) — as long as it also fits our team.
  const theirs = rankFor(other(me), state, data)
    .filter((x) => !taken.has(x.id))
    .map((t) => ({
      t,
      v:
        state.picks[other(me)].length > 0
          ? 2 * t.parts.syn + 0.5 * (t.parts.prior + t.parts.role + t.parts.contest)
          : t.total,
    }))
    .sort((a, b) => b.v - a.v);
  const deny = theirs.find(({ t }) => (ranked.find((x) => x.id === t.id)?.fit ?? 0) >= 0.25);
  if (deny)
    push(
      'deny',
      ranked.find((x) => x.id === deny.t.id),
      deny.t.total,
    );
  return out;
}

/** Best pair for a double pick (picks 2–3, 6–7 …): greedy, second pick scored with the first added. */
export function bestPair(state: DraftState, data: DraftData, side: Side): [Scored, Scored] | null {
  const recs = recommend(state, data, side);
  const firstChoice = recs.find((r) => r.category === 'counter')?.pick ?? recs[0]?.pick;
  if (!firstChoice) return null;
  const s = withPick(state, side, firstChoice.id);
  const second = rankFor(side, s, data).find((x) => x.fit >= 0.15);
  return second ? [firstChoice, second] : null;
}

// ───────────────────────── Reading an enemy pick ─────────────────────────

export type Archetype =
  'immobileCarry' | 'healer' | 'initiator' | 'assassin' | 'bruiser' | 'lateScaler' | 'flex';

export interface PickReading {
  id: string;
  archetypes: Archetype[];
  /** Pros' favourite partners for it still available (pick-deny targets). */
  partners: { id: string; lift: number }[];
  /** Pokémon pros field against it most, still available. */
  answers: { id: string; lift: number }[];
}

export function readPick(id: string, state: DraftState, data: DraftData): PickReading {
  const p = data.pokemon[id];
  const s = setOf(id, data, state);
  const out: Archetype[] = [];
  if (!p) return { id, archetypes: [], partners: [], answers: [] };
  const [jg, tank, sup, carry, bru] = p.roles as [number, number, number, number, number];
  if (carry >= 0.5 && isImmobileRanged(p, s)) out.push('immobileCarry');
  if (sup >= 0.5 && healsAllies(s)) out.push('healer');
  if (tank >= 0.45 && (s?.axes.cc ?? 0) >= 0.6) out.push('initiator');
  if (jg >= 0.5 && isMobile(p, s) && p.stats.offense >= 3.5) out.push('assassin');
  if (bru >= 0.5) out.push('bruiser');
  if (lateScaler(p)) out.push('lateScaler');
  if (flexibility(id, data) >= 3.1) out.push('flex');
  const gone = unavailable(state);
  const sortLift = (m: Record<string, number>) =>
    Object.entries(m)
      .filter(([x, l]) => !gone.has(x) && l > 1.05)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([x, lift]) => ({ id: x, lift }));
  const partners = sortLift(
    Object.fromEntries(Object.keys(data.pokemon).map((x) => [x, synLift(id, x, data)] as const)),
  );
  return { id, archetypes: out, partners, answers: sortLift(p.answeredBy) };
}

/** Early-strong Pokémon to punish a late scaler in lane (Scenario B, resource denial). */
export function laneBullies(state: DraftState, data: DraftData, side: Side, n = 3): Scored[] {
  return rankFor(side, state, data)
    .filter((x) => {
      const p = data.pokemon[x.id]!;
      return earlyBully(p) && x.fit >= 0.15;
    })
    .slice(0, n);
}

// ───────────────────────── Ban suggestions ─────────────────────────

export interface BanSuggestion {
  id: string;
  /** Value of the Pokémon to the other team as a first pick. */
  threat: number;
}

/** Bans: the other team's best blind picks (prior + flexibility), excluding the current bans. */
export function suggestBans(state: DraftState, data: DraftData, n = 5): BanSuggestion[] {
  const gone = unavailable(state);
  return Object.keys(data.pokemon)
    .filter((id) => !gone.has(id))
    .map((id) => {
      const p = data.pokemon[id]!;
      const ban = (p.banRate ?? 0) / 100;
      return { id, threat: ln(priorOf(id, data)) + 0.2 * flexibility(id, data) + 2 * ban };
    })
    .sort((a, b) => b.threat - a.threat)
    .slice(0, n);
}

// ───────────────────────── Thermometer ─────────────────────────

export function teamAxes(team: readonly string[], data: DraftData, state?: DraftState): AxisValues {
  const out = Object.fromEntries(AXES.map((a) => [a, 0])) as AxisValues;
  for (const id of team) {
    const a = setOf(id, data, state)?.axes;
    if (!a) continue;
    for (const k of AXES) out[k] += a[k];
  }
  return out;
}

/** Percentile (0–100) of a full-team axis total among pro teams. */
export function axisPercentile(axis: Axis, value: number, data: DraftData): number {
  const q = data.teamAxes[axis];
  if (!q?.length) return 50;
  if (value <= q[0]!) return 0;
  for (let i = 1; i < q.length; i++) {
    if (value <= q[i]!) {
      const span = q[i]! - q[i - 1]!;
      const f = span > 0 ? (value - q[i - 1]!) / span : 0;
      return Math.round(((i - 1 + f) / (q.length - 1)) * 100);
    }
  }
  return 100;
}

export function damageMix(
  team: readonly string[],
  data: DraftData,
): { physical: number; special: number } {
  let physical = 0;
  let special = 0;
  for (const id of team) {
    const d = data.pokemon[id]?.damage;
    if (d === 'Physical') physical++;
    else if (d === 'Special') special++;
  }
  return { physical, special };
}
