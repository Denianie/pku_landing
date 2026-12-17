/**
 * Shared spin timeline. Pure + deterministic: the same (speed, motion) always yields the same
 * timestamps, which both the AnimationEngine (visuals) and the AudioEngine (sound) consume.
 * All times are seconds from t0 (the moment the user pressed GENERATE).
 */
import type { TeamId } from '@/types/domain';
import { SLOT_COUNT, TEAM_SIZE } from '@/types/domain';

export type SpinSpeed = 'cinematic' | 'fast' | 'instant';
export type MotionStyle = 'motion' | 'fade' | 'none';

export type TimelineEventType =
  | 'spin:start'
  | 'reel:accelerate'
  | 'reel:tick'
  | 'reel:decelerate'
  | 'reel:stop'
  | 'pokemon:reveal'
  /** The strongest Pokémon of a full spin is revealed (edge glow + low hit), at its reveal time. */
  | 'pokemon:accent'
  /**
   * Full spins (2026-12-15): the mode's Pokémon on top of the machine winds up (team:windup) and
   * strikes (team:launch), one team after the other; that team's reels start right after.
   */
  | 'team:windup'
  | 'team:launch'
  /** The shot glass comes down over a reel, just before it lands (glass clink). */
  | 'reel:cover'
  /** Final tension, between the last reel slowing down and the first reveal. */
  | 'spin:heartbeat'
  | 'team:complete'
  | 'spin:complete'
  | 'spin:skip'
  | 'spin:cancel';

export interface TimelineEvent {
  type: TimelineEventType;
  at: number;
  reel?: number;
  team?: TeamId;
  /** 0..1 — used by audio for pitch/intensity (e.g. tick rate during deceleration). */
  intensity?: number;
  /** Order index (stop order / reveal order) for musical voicing. */
  order?: number;
}

export interface ReelPlan {
  reel: number;
  team: TeamId;
  column: number;
  startAt: number;
  accel: number;
  decelStart: number;
  stopAt: number;
  /** Integer number of cells travelled; the target sits exactly at cell `distance`. */
  distance: number;
  /** Cruise velocity in cells/second (solved so the reel lands exactly on the target). */
  velocity: number;
  revealAt: number;
}

export interface Timeline {
  speed: SpinSpeed;
  style: MotionStyle;
  duration: number;
  /** When the VS/balance/controls become active. */
  completeAt: number;
  reels: ReelPlan[];
  events: TimelineEvent[];
}

/** easeOutBack overshoot constant — small, so the settle reads as mechanical, not cartoonish. */
export const SETTLE_OVERSHOOT = 0.8;

interface Profile {
  activationEnd: number;
  /** Full spins: the first team's strike (impact) and the gap before the second team's. */
  firstLaunch: number;
  teamLaunchGap: number;
  reelStartBase: number;
  reelStartStep: number;
  accel: number;
  firstStop: number;
  columnStep: number;
  teamOffset: number;
  decel: number;
  revealStart: number;
  revealStep: number;
  teamGap: number;
  complete: number;
  duration: number;
  cruiseCellsPerSecond: number;
}

/**
 * Cinematic profile follows the approved 4.5 s choreography:
 *  0.0–0.3 activation · 0.3–2.0 spin · 2.0–3.3 staggered stops · 3.3–4.0 reveals · 4.0–4.5 result.
 */
const PROFILES: Record<'cinematic' | 'fast', Profile> = {
  cinematic: {
    activationEnd: 0.3,
    firstLaunch: 0.26,
    teamLaunchGap: 0.5,
    reelStartBase: 0.14,
    reelStartStep: 0.025,
    accel: 0.5,
    firstStop: 2.08,
    columnStep: 0.27,
    teamOffset: 0.11,
    decel: 0.95,
    revealStart: 3.32,
    revealStep: 0.058,
    teamGap: 0.06,
    complete: 4.02,
    duration: 4.5,
    cruiseCellsPerSecond: 15,
  },
  fast: {
    activationEnd: 0.1,
    firstLaunch: 0.04,
    teamLaunchGap: 0.12,
    reelStartBase: 0.05,
    reelStartStep: 0.01,
    accel: 0.22,
    firstStop: 0.78,
    columnStep: 0.11,
    teamOffset: 0.05,
    decel: 0.42,
    revealStart: 1.36,
    revealStep: 0.026,
    teamGap: 0.03,
    complete: 1.66,
    duration: 1.8,
    cruiseCellsPerSecond: 15,
  },
};

export function reelTeam(reel: number): TeamId {
  return reel < TEAM_SIZE ? 'purple' : 'orange';
}
export function reelColumn(reel: number): number {
  return reel % TEAM_SIZE;
}

function solveDistance(
  p: Profile,
  startAt: number,
  stopAt: number,
  accel = p.accel,
): { distance: number; velocity: number } {
  const cruise = Math.max(0, stopAt - p.decel - (startAt + accel));
  // Distance covered per unit of cruise velocity (accel ease-in-quad + cruise + easeOutBack decel).
  const k = accel / 3 + cruise + p.decel / (SETTLE_OVERSHOOT + 3);
  const distance = Math.max(4, Math.round(p.cruiseCellsPerSecond * k));
  return { distance, velocity: distance / k };
}

export interface TimelineOptions {
  speed: SpinSpeed;
  reducedMotion: boolean;
  /** Only these reels spin (single-slot reroll); others are static. Defaults to all 10. */
  reels?: number[];
  /** Reel of the strongest Pokémon (full spins only): its reveal also fires 'pokemon:accent'. */
  accent?: number | null;
}

/** A spin of at least this many reels counts as a full spin (not a reroll). */
export const FULL_SPIN = 6;

/** Seconds the host Pokémon winds up before its strike (moves.ts 'strike' lands at this time). */
export const STRIKE_WINDUP = 0.12;
/**
 * When the host Pokémon first shows up in a full spin (its first windup), in seconds from the
 * spin's start. The stage's jump (components/hero/stageJump.ts) starts the spin this much before
 * it lands, so the host's first strike comes right as it arrives.
 */
export function firstWindupAt(speed: 'cinematic' | 'fast'): number {
  return Math.max(0, PROFILES[speed].firstLaunch - STRIKE_WINDUP);
}
/** Reels of a team start this long after the strike lands. */
const AFTER_STRIKE = 0.02;
/**
 * The glass comes down over the reel shortly before it lands (at most 0.32 s, or 40 % of the
 * slow-down), so the slow-down stays visible and the landing itself stays hidden.
 */
export const CAP_LEAD = 0.32;
export const coverTime = (p: ReelPlan) =>
  p.stopAt - Math.min(CAP_LEAD, 0.4 * (p.stopAt - p.decelStart));
/** Heartbeats of the final tension: spacing (s). */
const HEARTBEAT = 0.5;

function pushAccent(
  events: TimelineEvent[],
  plans: readonly ReelPlan[],
  accent: number | null | undefined,
) {
  if (accent === null || accent === undefined || plans.length < FULL_SPIN) return;
  const plan = plans.find((p) => p.reel === accent);
  if (plan)
    events.push({ type: 'pokemon:accent', at: plan.revealAt, reel: accent, team: plan.team });
}

export function buildTimeline({ speed, reducedMotion, reels, accent }: TimelineOptions): Timeline {
  const active = reels ?? Array.from({ length: SLOT_COUNT }, (_, i) => i);

  if (speed === 'instant') {
    const events: TimelineEvent[] = [{ type: 'spin:start', at: 0 }];
    active.forEach((reel, order) =>
      events.push({ type: 'pokemon:reveal', at: 0, reel, team: reelTeam(reel), order }),
    );
    pushTeamComplete(events, active, 0);
    events.push({ type: 'spin:complete', at: 0 });
    return { speed, style: 'none', duration: 0, completeAt: 0, reels: [], events };
  }

  if (reducedMotion) return buildFadeTimeline(speed, active, accent);

  const p = PROFILES[speed];
  const single = active.length === 1;
  const full = active.length >= FULL_SPIN;
  const plans: ReelPlan[] = [];
  const events: TimelineEvent[] = [{ type: 'spin:start', at: 0 }];

  // Full spins: one strike per team that spins (purple first), half a second apart (cinematic).
  // Stops and reveals keep their times, so the whole spin still lasts the same.
  const launch: Partial<Record<TeamId, number>> = {};
  if (full) {
    const teams = (['purple', 'orange'] as TeamId[]).filter((t) =>
      active.some((r) => reelTeam(r) === t),
    );
    teams.forEach((team, i) => {
      const at = p.firstLaunch + i * p.teamLaunchGap;
      launch[team] = at;
      events.push({ type: 'team:windup', at: Math.max(0, at - STRIKE_WINDUP), team });
      events.push({ type: 'team:launch', at, team, order: i });
    });
  }

  // Stop order: column by column, purple then orange — a left-to-right cascade across both rows.
  const stopOrder = [...active].sort(
    (a, b) =>
      reelColumn(a) - reelColumn(b) ||
      (reelTeam(a) === 'purple' ? -1 : 1) - (reelTeam(b) === 'purple' ? -1 : 1),
  );
  // Reveal order: the purple row sweeps first, then orange — a team-by-team presentation.
  const revealOrder = [...active].sort((a, b) => a - b);

  for (const reel of active) {
    const column = reelColumn(reel);
    const team = reelTeam(reel);
    const struck = launch[team];
    const startAt = single
      ? 0.06
      : struck !== undefined
        ? struck + AFTER_STRIKE + column * p.reelStartStep
        : p.reelStartBase +
          column * p.reelStartStep +
          (team === 'orange' ? p.reelStartStep / 2 : 0);
    const stopIdx = stopOrder.indexOf(reel);
    const stopAt = single
      ? Math.max(p.firstStop * 0.55, startAt + p.accel + p.decel + 0.2)
      : p.firstStop + column * p.columnStep + (team === 'orange' ? p.teamOffset : 0);
    // A later start keeps the same stop: the spin-up shortens if it would run into the slow-down.
    const accel = Math.min(p.accel, Math.max(0.12, stopAt - p.decel - startAt - 0.05));
    const { distance, velocity } = solveDistance(p, startAt, stopAt, accel);
    const revealIdx = revealOrder.indexOf(reel);
    const revealAt = single
      ? stopAt + 0.04
      : p.revealStart + revealIdx * p.revealStep + (team === 'orange' ? p.teamGap : 0);
    plans.push({
      reel,
      team,
      column,
      startAt,
      accel,
      decelStart: stopAt - p.decel,
      stopAt,
      distance,
      velocity,
      revealAt,
    });
    events.push({ type: 'reel:accelerate', at: startAt, reel, team });
    events.push({ type: 'reel:decelerate', at: stopAt - p.decel, reel, team });
    events.push({ type: 'reel:stop', at: stopAt, reel, team, order: stopIdx });
    events.push({ type: 'pokemon:reveal', at: revealAt, reel, team, order: revealIdx });
    if (full) {
      const plan = plans[plans.length - 1]!;
      events.push({ type: 'reel:cover', at: coverTime(plan), reel, team, order: stopIdx });
    }
  }

  // Rhythmic ticks follow the longest-running reel: cell crossings, ≥ 55 ms apart. As the reel
  // slows, the ticks naturally space out (the "falling frequency" of the deceleration phase).
  const reference = plans.reduce((a, b) => (b.stopAt - b.startAt > a.stopAt - a.startAt ? b : a));
  for (const tick of computeTicks(reference, 0.055)) events.push(tick);

  // Final tension: a heartbeat from the last reel's slow-down until the first result.
  if (full) {
    const lastSlow = Math.max(...plans.map((r) => r.decelStart));
    const firstReveal = Math.min(...plans.map((r) => r.revealAt));
    for (let t = lastSlow + 0.1, i = 0; t < firstReveal - 0.12; t += HEARTBEAT, i++)
      events.push({ type: 'spin:heartbeat', at: t, order: i });
  }

  const lastReveal = Math.max(...plans.map((r) => r.revealAt));
  pushAccent(events, plans, accent);
  pushTeamComplete(events, active, 0, plans);
  const completeAt = single ? lastReveal + 0.08 : Math.max(p.complete, lastReveal + 0.05);
  events.push({ type: 'spin:complete', at: completeAt });
  events.sort((a, b) => a.at - b.at);
  return {
    speed,
    style: 'motion',
    duration: single ? completeAt + 0.15 : p.duration,
    completeAt,
    reels: plans,
    events,
  };
}

function buildFadeTimeline(speed: SpinSpeed, active: number[], accent?: number | null): Timeline {
  const step = speed === 'fast' ? 0.03 : 0.07;
  const start = speed === 'fast' ? 0.15 : 0.45;
  const events: TimelineEvent[] = [{ type: 'spin:start', at: 0 }];
  const plans: ReelPlan[] = [];
  active.forEach((reel, order) => {
    const at = start + order * step;
    events.push({ type: 'pokemon:reveal', at, reel, team: reelTeam(reel), order });
    plans.push({
      reel,
      team: reelTeam(reel),
      column: reelColumn(reel),
      startAt: 0,
      accel: 0,
      decelStart: at,
      stopAt: at,
      distance: 0,
      velocity: 0,
      revealAt: at,
    });
  });
  const last = start + (active.length - 1) * step;
  pushAccent(events, plans, accent);
  pushTeamComplete(events, active, 0, plans);
  const completeAt = last + 0.2;
  events.push({ type: 'spin:complete', at: completeAt });
  events.sort((a, b) => a.at - b.at);
  return { speed, style: 'fade', duration: completeAt + 0.1, completeAt, reels: plans, events };
}

function pushTeamComplete(
  events: TimelineEvent[],
  active: number[],
  fallbackAt: number,
  plans?: ReelPlan[],
) {
  for (const team of ['purple', 'orange'] as TeamId[]) {
    const teamReels = active.filter((r) => reelTeam(r) === team);
    if (!teamReels.length) continue;
    const at = plans
      ? Math.max(...plans.filter((p) => p.team === team).map((p) => p.revealAt)) + 0.02
      : fallbackAt;
    events.push({ type: 'team:complete', at, team });
  }
}

/** Integer-cell crossings of a reel, thinned to a minimum spacing. */
export function computeTicks(plan: ReelPlan, minSpacing: number): TimelineEvent[] {
  const out: TimelineEvent[] = [];
  let lastCell = 0;
  let lastAt = -Infinity;
  const dt = 0.001;
  for (let t = plan.startAt; t <= plan.stopAt; t += dt) {
    const cell = Math.floor(reelPosition(plan, t));
    if (cell > lastCell) {
      lastCell = cell;
      if (t - lastAt >= minSpacing) {
        const v = reelVelocity(plan, t);
        out.push({
          type: 'reel:tick',
          at: t,
          reel: plan.reel,
          intensity: Math.min(1, v / Math.max(1, plan.velocity)),
        });
        lastAt = t;
      }
    }
  }
  return out;
}

// ───────────────────────── Reel kinematics ─────────────────────────

function easeOutBack(s: number, c1 = SETTLE_OVERSHOOT): number {
  const c3 = c1 + 1;
  const u = s - 1;
  return 1 + c3 * u * u * u + c1 * u * u;
}

/** Position (in cells) at time t. Exactly 0 before start and exactly `distance` after stop. */
export function reelPosition(p: ReelPlan, t: number): number {
  if (t <= p.startAt || p.distance === 0) return 0;
  if (t >= p.stopAt) return p.distance;
  const V = p.velocity;
  const accelEnd = p.startAt + p.accel;
  const dAcc = (V * p.accel) / 3;
  if (t < accelEnd) {
    const s = (t - p.startAt) / p.accel;
    return dAcc * s * s * s;
  }
  if (t < p.decelStart) return dAcc + V * (t - accelEnd);
  const cruise = p.decelStart - accelEnd;
  const decel = p.stopAt - p.decelStart;
  const dDec = (V * decel) / (SETTLE_OVERSHOOT + 3);
  const s = (t - p.decelStart) / decel;
  return dAcc + V * cruise + dDec * easeOutBack(s);
}

/** Instantaneous velocity (cells/s), via a symmetric difference — only used for blur & ticks. */
export function reelVelocity(p: ReelPlan, t: number): number {
  const h = 0.002;
  return (reelPosition(p, t + h) - reelPosition(p, t - h)) / (2 * h);
}
