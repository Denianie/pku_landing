import { create } from 'zustand';
import type { GenerationResult, LockedSlot, SlotRef, TeamId, TeamResult } from '@/types/domain';
import { SLOT_COUNT, TEAM_SIZE } from '@/types/domain';
import type { DispatchedEvent, SpinPhase } from '@/features/animation-engine/AnimationEngine';
import {
  buildTimeline,
  FULL_SPIN,
  reelPosition as reelPositionForWarmup,
} from '@/features/animation-engine/timeline';
import { SeededRandom, createSeed } from '@/features/team-generator/SeededRandomGenerator';
import {
  isGenerationError,
  type GenerationErrorCode,
  type GenerationSuggestion,
} from '@/features/team-generator/errors';
import type { GenerationOptions } from '@/features/team-generator/TeamGenerator';
import { isModeId, type ModeId } from '@/features/team-generator/modes';
import { SETTLED_VARIANT, loadArt, preload } from '@/features/asset-manager/AssetManager';
import { analytics } from '@/features/analytics/AnalyticsService';
import type { SharePayload } from '@/features/sharing/ShareService';
import type { SavedResult } from '@/features/storage/schemas';
import { catalog, compositionModel, generator } from '@/services/data';
import { animationEngine, audioEngine, reelContent } from '@/services/engines';
import { cancelGpuPrewarm, lowPower, prewarmGpu } from '@/components/roulette/reelEffects';
import { useSettings } from './settingsStore';
import { useLibrary } from './libraryStore';
import { seriesExclusions, useSeries } from './seriesStore';
import { isReducedMotion } from '@/hooks/useReducedMotion';
import { nextFrame, withTimeout } from '@/utils/async';

export const slotIndex = (s: SlotRef) => (s.team === 'purple' ? 0 : TEAM_SIZE) + s.index;
export const slotRef = (i: number): SlotRef => ({
  team: i < TEAM_SIZE ? 'purple' : 'orange',
  index: i % TEAM_SIZE,
});

export interface SpinError {
  code: GenerationErrorCode | 'generic';
  suggestions: GenerationSuggestion[];
}

interface SpinState {
  phase: SpinPhase;
  busy: boolean;
  /** The lineup currently on screen (committed). */
  result: GenerationResult | null;
  /** The lineup being revealed by the reels. */
  pending: GenerationResult | null;
  revealed: boolean[];
  fresh: boolean[];
  spinning: boolean[];
  locks: LockedSlot[];
  rerollCounter: number;
  error: SpinError | null;
  announce: string;
  linkNotice: 'loaded' | 'invalid' | 'missing' | null;
  linkTeamNames: { purple?: string; orange?: string } | null;
  spins: number;
  /** Reel of the strongest pick once it has been revealed in this spin (edge glow). */
  accent: number | null;
  /** Skip pressed before the reels started (while preparing): resolve the spin instantly. */
  skipRequested: boolean;

  displayId: (slot: number) => string | null;
  isLocked: (slot: number) => boolean;
  spin: () => Promise<void>;
  skip: () => void;
  toggleLock: (slot: number) => void;
  reroll: (slot: number) => Promise<void>;
  swap: (index: number) => void;
  ban: (slot: number) => void;
  restore: (saved: SavedResult | SharePayload, source: 'history' | 'favorite' | 'link') => void;
  clearError: () => void;
  setAnnounce: (text: string) => void;
}

const fill = <T>(v: T) => Array<T>(SLOT_COUNT).fill(v);

export function optionsFromSettings(locks: readonly LockedSlot[]): GenerationOptions {
  const s = useSettings.getState();
  // An open All-Star series adds every Pokémon already played to the bans (seriesStore).
  const series = seriesExclusions();
  return {
    allowCrossTeamDuplicates: s.allowCrossTeamDuplicates,
    bannedIds: [...new Set([...s.bannedIds, ...series])].filter((id) => catalog.has(id)),
    locked: locks,
  };
}

function idsOf(r: Pick<GenerationResult, 'purple' | 'orange'> | null): (string | null)[] {
  if (!r) return fill(null);
  return [...r.purple, ...r.orange];
}

function unlockAudio() {
  // Called synchronously inside the click handler: satisfies autoplay policies.
  if (useSettings.getState().soundEnabled) void audioEngine.unlock();
}

/** Reel filler Pokémon per team: a small, fixed subset of the mode's pool (12), so the images
 *  shown while spinning can be preloaded once and reused by every later spin of that mode. */
const FILLER_SIZE = 12;
export function fillerFor(
  modeId: ModeId,
  context: Record<string, string> | null,
): Record<TeamId, string[]> {
  const pools = generator.pools(modeId, optionsFromSettings([]), context);
  const rng = new SeededRandom(`filler:${modeId}:${context?.rule ?? ''}`);
  return {
    purple: rng.sample(pools.purple, Math.min(FILLER_SIZE, pools.purple.length)),
    orange: rng.sample(pools.orange, Math.min(FILLER_SIZE, pools.orange.length)),
  };
}

const lookup = (ids: readonly (string | null)[]) =>
  ids.map((id) => (id ? catalog.get(id) : undefined));

/** What a spin needs decoded: results in both variants (spin while moving, crisp once landed)
 *  and the reel filler in the light spin variant only. */
function artPlan(targets: readonly (string | null)[], filler: Record<TeamId, string[]>) {
  return [
    ...lookup(targets).flatMap((p) =>
      SETTLED_VARIANT === 'spin'
        ? [[p, 'spin'] as const]
        : [[p, SETTLED_VARIANT] as const, [p, 'spin'] as const],
    ),
    ...lookup([...filler.purple, ...filler.orange]).map((p) => [p, 'spin'] as const),
  ];
}

/** After the first interaction: fetch the current mode's filler artwork in the background. */
export function prefetchSpinArt(): void {
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
  if (conn?.saveData) return;
  const f = fillerFor(useSettings.getState().modeId, null);
  for (const p of lookup([...f.purple, ...f.orange])) void loadArt(p, 'spin');
}

/** Idle warm-up: JIT the generator/timeline paths and let reels pre-style their cells. */
export function warmUpSpinPath(): void {
  // On touch / low-core devices the warm-up costs more main-thread time than it saves.
  if (lowPower || useSpin.getState().busy || animationEngine.isRunning()) return;
  try {
    const s = useSettings.getState();
    const r = generator.generate({
      modeId: s.modeId,
      seed: 'warmup',
      options: optionsFromSettings([]),
    });
    reelContent.filler = fillerFor(s.modeId, r.context);
    const tl = buildTimeline({ speed: 'cinematic', reducedMotion: false });
    let sum = 0;
    for (const plan of tl.reels)
      for (let t = 0; t < tl.duration; t += 1 / 60) sum += reelPositionForWarmup(plan, t);
    void sum;
  } catch {
    /* warm-up is best effort */
  }
  animationEngine.warmUp();
  prewarmGpu();
}

export const useSpin = create<SpinState>()((set, get) => ({
  phase: 'IDLE',
  busy: false,
  result: null,
  pending: null,
  revealed: fill(false),
  fresh: fill(false),
  spinning: fill(false),
  locks: [],
  rerollCounter: 0,
  error: null,
  announce: '',
  linkNotice: null,
  linkTeamNames: null,
  spins: 0,
  accent: null,
  skipRequested: false,

  displayId: (slot) => {
    const { pending, result } = get();
    return idsOf(pending ?? result)[slot] ?? null;
  },
  isLocked: (slot) => {
    const ref = slotRef(slot);
    return get().locks.some((l) => l.team === ref.team && l.index === ref.index);
  },

  spin: async () => {
    const state = get();
    if (state.busy || animationEngine.isRunning()) return; // no concurrent spins
    // a finished series: this spin opens a new one (game 1)
    useSeries.getState().restartIfOver();
    cancelGpuPrewarm();
    unlockAudio();
    const settings = useSettings.getState();
    const modeId = settings.modeId;
    set({ busy: true, error: null, linkNotice: null, skipRequested: false });
    animationEngine.markPreparing();

    // Locks only make sense for the lineup on screen.
    const current = state.result;
    const used = new Set(seriesExclusions());
    const locks = current
      ? state.locks.filter(
          (l) => current[l.team][l.index] === l.pokemonId && !used.has(l.pokemonId),
        )
      : [];
    const options = optionsFromSettings(locks);
    let result: GenerationResult;
    try {
      // The full result is computed BEFORE any animation: the reels only reveal it.
      result = generator.generate({ modeId, seed: createSeed(), options });
    } catch (e) {
      const err: SpinError = isGenerationError(e)
        ? { code: e.code, suggestions: e.suggestions }
        : { code: 'generic', suggestions: [] };
      set({ busy: false, error: err, phase: get().result ? 'COMPLETED' : 'IDLE' });
      audioEngine.play('error');
      analytics.track('spin_failed', { mode: modeId, code: err.code });
      return;
    }

    const lockedSlots = new Set(locks.map((l) => slotIndex(l)));
    const reels = Array.from({ length: SLOT_COUNT }, (_, i) => i).filter(
      (i) => !lockedSlots.has(i),
    );
    reelContent.previous = idsOf(current);
    reelContent.targets = idsOf(result);
    reelContent.filler = fillerFor(modeId, result.context);

    set({
      pending: result,
      accent: null,
      revealed: Array.from({ length: SLOT_COUNT }, (_, i) => lockedSlots.has(i)),
      fresh: fill(false),
      spinning: Array.from({ length: SLOT_COUNT }, (_, i) => !lockedSlots.has(i)),
      locks,
      rerollCounter: 0,
      linkTeamNames: null,
    });
    if (
      typeof window !== 'undefined' &&
      window.location.search &&
      !window.location.search.includes('debug')
    ) {
      window.history.replaceState(null, '', window.location.pathname);
    }

    // Results + reel filler artwork. Short bounded wait (the emblem covers anything late and the
    // card switches to the artwork as soon as it decodes); longer only when nothing animates.
    await preload(
      artPlan(idsOf(result), reelContent.filler),
      settings.speed === 'instant' ? 600 : 250,
    );
    // The shared clock (t0) is fixed only once audio is ready: the first AudioContext start-up can
    // block for hundreds of ms on some systems, which would otherwise shift sound against visuals.
    if (settings.soundEnabled) await withTimeout(audioEngine.unlock(), 800, false);
    await nextFrame(); // let the PREPARING state paint before the first reel frame
    const timeline = buildTimeline({
      speed: get().skipRequested ? 'instant' : settings.speed,
      reducedMotion: isReducedMotion(),
      reels,
      accent: strongestReel(result, reels),
    });
    const t0 = performance.now() + 40;
    if (settings.soundEnabled) audioEngine.scheduleTimeline(timeline, t0);
    analytics.spinStarted({ mode: modeId, speed: settings.speed, locks: locks.length });

    const outcome = await animationEngine.start(timeline, t0);
    if (outcome === 'cancelled') {
      set({ busy: false, pending: null, spinning: fill(false), revealed: fill(!!get().result) });
      return;
    }
    set({
      result,
      pending: null,
      busy: false,
      spinning: fill(false),
      revealed: fill(true),
      spins: get().spins + 1,
    });
    useLibrary.getState().record(result);
    analytics.track(outcome === 'skipped' ? 'spin_skipped' : 'spin_completed', {
      mode: modeId,
      balance: result.balance.label,
      speed: settings.speed,
    });
  },

  skip: () => {
    const phase = animationEngine.getPhase();
    if (phase === 'SPINNING' || phase === 'DECELERATING' || phase === 'REVEALING')
      animationEngine.skip();
    else if (get().busy) set({ skipRequested: true }); // still preparing: start straight at the end
  },

  toggleLock: (slot) => {
    const { result, locks, busy } = get();
    if (!result || busy) return;
    const ref = slotRef(slot);
    const id = result[ref.team][ref.index]!;
    const exists = locks.some((l) => l.team === ref.team && l.index === ref.index);
    set({
      locks: exists
        ? locks.filter((l) => !(l.team === ref.team && l.index === ref.index))
        : [...locks, { ...ref, pokemonId: id }],
    });
    audioEngine.play(exists ? 'unlock' : 'lock');
    if (!exists) analytics.track('pokemon_locked', { pokemon: id });
  },

  reroll: async (slot) => {
    const state = get();
    if (!state.result || state.busy || animationEngine.isRunning() || state.isLocked(slot)) return;
    unlockAudio();
    const ref = slotRef(slot);
    const counter = state.rerollCounter + 1;
    let next: GenerationResult;
    try {
      next = generator.reroll(
        state.result,
        ref.team,
        ref.index,
        counter,
        optionsFromSettings(state.locks),
      );
    } catch (e) {
      set({
        error: isGenerationError(e)
          ? { code: e.code, suggestions: e.suggestions }
          : { code: 'generic', suggestions: [] },
      });
      audioEngine.play('error');
      return;
    }
    set({ busy: true, error: null, rerollCounter: counter, pending: next, skipRequested: false });
    reelContent.previous = idsOf(state.result);
    reelContent.targets = idsOf(next);
    reelContent.filler = fillerFor(next.modeId as ModeId, next.context);
    await preload(artPlan(idsOf(next), reelContent.filler), 250);
    const reels = [slot];
    set({
      revealed: Array.from({ length: SLOT_COUNT }, (_, i) => !reels.includes(i)),
      spinning: Array.from({ length: SLOT_COUNT }, (_, i) => reels.includes(i)),
      fresh: fill(false),
    });
    const settings = useSettings.getState();
    const timeline = buildTimeline({
      speed: settings.speed === 'instant' || get().skipRequested ? 'instant' : 'fast',
      reducedMotion: isReducedMotion(),
      reels,
    });
    if (settings.soundEnabled) await withTimeout(audioEngine.unlock(), 800, false);
    await nextFrame();
    const t0 = performance.now() + 30;
    if (settings.soundEnabled) audioEngine.scheduleTimeline(timeline, t0);
    await animationEngine.start(timeline, t0);
    set({ result: next, pending: null, busy: false, spinning: fill(false), revealed: fill(true) });
    useLibrary.getState().updateLatest(next);
    analytics.track('pokemon_rerolled', { mode: next.modeId });
  },

  swap: (index) => {
    const { result, locks, busy } = get();
    if (!result || busy) return;
    try {
      const next = generator.swap(result, index, locks, optionsFromSettings(locks));
      const fresh = fill(false);
      fresh[index] = true;
      fresh[index + TEAM_SIZE] = true;
      set({ result: next, fresh, error: null });
      useLibrary.getState().updateLatest(next);
      audioEngine.play('select');
      analytics.track('team_swapped', { mode: next.modeId });
    } catch (e) {
      set({
        error: isGenerationError(e)
          ? { code: e.code, suggestions: e.suggestions }
          : { code: 'generic', suggestions: [] },
      });
      audioEngine.play('error');
    }
  },

  ban: (slot) => {
    const { result, locks } = get();
    if (!result) return;
    const ref = slotRef(slot);
    const id = result[ref.team][ref.index]!;
    const settings = useSettings.getState();
    if (!settings.bannedIds.includes(id)) settings.setBans([...settings.bannedIds, id]);
    set({ locks: locks.filter((l) => l.pokemonId !== id) });
    analytics.track('pokemon_excluded', { pokemon: id });
  },

  restore: (saved, source) => {
    if (get().busy) return;
    const modeId: ModeId = isModeId(saved.modeId) ? saved.modeId : 'balanced';
    const teams = { purple: [...saved.purple], orange: [...saved.orange] };
    const result: GenerationResult = {
      ...teams,
      modeId,
      seed: saved.seed,
      catalogVersion: saved.catalogVersion,
      balance: generator.balancer.evaluate(teams),
      warnings: [],
      context: { ...(saved.context ?? {}) },
      createdAt: 'createdAt' in saved ? saved.createdAt : new Date().toISOString(),
    };
    const missing = [...teams.purple, ...teams.orange].some((id) => !catalog.has(id));
    useSettings.getState().set('modeId', modeId);
    set({
      result,
      pending: null,
      locks: [],
      rerollCounter: 0,
      revealed: fill(true),
      fresh: fill(true),
      spinning: fill(false),
      phase: 'COMPLETED',
      error: null,
      linkNotice: source === 'link' ? (missing ? 'missing' : 'loaded') : null,
      linkTeamNames: source === 'link' && 'teamNames' in saved ? (saved.teamNames ?? null) : null,
    });
  },

  clearError: () => set({ error: null }),
  setAnnounce: (text) => set({ announce: text }),
}));

/**
 * Listeners of the machine's timeline events (the characters on the reels, components/roulette/
 * reelRig.ts). Called after the store has applied the event, in timeline order, on the frame the
 * engine dispatches it — the same clock as the reels and the sound.
 */
type SpinListener = (ev: DispatchedEvent) => void;
const spinListeners = new Set<SpinListener>();
export function onSpinEvent(cb: SpinListener): () => void {
  spinListeners.add(cb);
  return () => spinListeners.delete(cb);
}

animationEngine.setHooks({
  onPhase: (phase) => useSpin.setState({ phase }),
  onEvent: (ev) => {
    handleEvent(ev);
    for (const cb of spinListeners) {
      try {
        cb(ev);
      } catch {
        /* a listener must never break the spin */
      }
    }
  },
});

function handleEvent(ev: DispatchedEvent) {
  if (ev.type === 'pokemon:reveal' && ev.reel !== undefined) {
    const { revealed, fresh, spinning } = useSpin.getState();
    const r = revealed.slice();
    const f = fresh.slice();
    const s = spinning.slice();
    r[ev.reel] = true;
    f[ev.reel] = !ev.skipped;
    s[ev.reel] = false;
    useSpin.setState({ revealed: r, fresh: f, spinning: s });
  } else if (ev.type === 'pokemon:accent' && ev.reel !== undefined && !ev.skipped) {
    useSpin.setState({ accent: ev.reel });
  } else if (ev.type === 'spin:skip') {
    audioEngine.skipSpin();
  } else if (ev.type === 'spin:cancel') {
    audioEngine.cancelSpin();
  }
}

/**
 * Strength of one Pokémon on a 0–10 scale: the model's power percentile (ranked win rate, pro win
 * rate and pro presence), the same number behind the balance's "strength". Null without the model.
 */
export function strengthOf(id: string): number | null {
  const power = compositionModel?.profile(id)?.power;
  return typeof power === 'number' ? Math.round(power * 10) : null;
}

/** The reel holding the strongest Pokémon among the ones that spin (full spins only). */
export function strongestReel(result: TeamResult, reels: readonly number[]): number | null {
  if (reels.length < FULL_SPIN) return null;
  let best: number | null = null;
  let top = -1;
  for (const reel of reels) {
    const ref = slotRef(reel);
    const power = compositionModel?.profile(result[ref.team][ref.index] ?? '')?.power ?? -1;
    if (power > top) {
      top = power;
      best = reel;
    }
  }
  return top >= 0 ? best : null;
}

export function teamOf(slot: number): TeamId {
  return slotRef(slot).team;
}
