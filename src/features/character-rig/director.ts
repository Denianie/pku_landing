import { CharacterRig, defaultSettings, type RigSettings } from './rig';
import type { MeshActor } from './MeshActor';
import { copyPose, poseDistance, restPose, type Pose } from './pose';
import type { RigState } from './states';

/**
 * Central controller of every rigged character on the page. Owns the single animation loop
 * (one rAF for all actors, delta-time based) and nothing else: the machine's own AnimationEngine
 * keeps its loop and its master clock, and talks to the characters only through events
 * (choreography.ts). Neither can block the other.
 *
 * Power policy: characters stay alive while the visitor is around (pointer, keys, spins) and for
 * AWAKE seconds after; then they ease into a still pose and the loop stops until the next wake().
 * Hidden tab → loop stopped. Off-screen and covered actors are skipped; a pose that barely moved
 * is not re-rendered.
 *
 * Budget governor (the machine comes first): if frames stay long while characters are driven, the
 * rig first drops to 30 updates per second, then steps aside for the rest of the visit (the static
 * artwork comes back). Measured in docs/reports/character-rig-report.md.
 */
export interface Actor {
  readonly key: string;
  readonly rig: CharacterRig;
  readonly mesh: MeshActor;
  /** Shown and driven (false: the original static image is on screen). */
  active: boolean;
  onscreen: boolean;
  /** Shown but hidden behind something (the shot glass): not simulated, not rendered. */
  covered: boolean;
  /** Called when `active` changes (the integration swaps the static image for the mesh). */
  onActive?: (active: boolean) => void;
  /** Last rendered pose. */
  readonly drawn: Pose;
  /** Simulation time not yet applied (half-rate updates). */
  owed: number;
}

export type Budget = 'full' | 'half' | 'off';

export interface FrameStats {
  /** Frames rendered since the loop started. */
  frames: number;
  /** Exponential moving average of the rig's own JS time per frame (ms). */
  jsMs: number;
  /** Median of the page's last 30 frame intervals while characters are driven (ms). */
  frameMs: number;
  /** Actors updated in the last simulated frame. */
  driven: number;
  running: boolean;
  budget: Budget;
}

/** Seconds the characters keep moving after the last sign of the visitor. */
export const AWAKE = 14;
/** Median frame above 26 ms (~38 fps) for 1.5 s → half rate; above 34 ms for 1.5 s more → off. */
const SLOW_MS = 26;
const VERY_SLOW_MS = 34;
/** The governor ignores the page's first seconds (start-up work, not the rig's steady cost). */
const SETTLE_MS = 5000;

/** Median of a short list (frame intervals). */
export function median(values: readonly number[]): number {
  const s = [...values].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m]! : (s[m - 1]! + s[m]!) / 2;
}

/** Pose change under which a frame is not re-rendered (≈ 0.1 px on a reel card). */
const STILL = 4e-4;

export class RigDirector {
  readonly settings: RigSettings = defaultSettings();
  /** Time scale (lab: slow motion / fast forward). */
  speed = 1;
  paused = false;
  /** Hand-drawn feel: update the pose 12 times a second ("on twos") instead of every frame. */
  stepped = false;
  /** Budget governor on (the lab turns it off to keep testing on slow machines). */
  adaptive = true;

  private readonly actors = new Map<string, Actor>();
  private raf = 0;
  private last = 0;
  private acc = 0;
  private half = false;
  private slowFor = 0;
  private parity = 0;
  private readonly recent: number[] = [];
  private awakeUntil = 0;
  private dozing = new Set<string>();
  private listeners = new Set<(dt: number) => void>();
  private budgetListeners = new Set<(b: Budget) => void>();
  readonly stats: FrameStats = {
    frames: 0,
    jsMs: 0,
    frameMs: 16.7,
    driven: 0,
    running: false,
    budget: 'full',
  };

  constructor() {
    if (typeof document !== 'undefined')
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) this.stop();
        else this.wake();
      });
  }

  /** False once the governor has switched the characters off for this visit. */
  get enabled(): boolean {
    return this.stats.budget !== 'off';
  }

  onBudget(cb: (b: Budget) => void): () => void {
    this.budgetListeners.add(cb);
    return () => this.budgetListeners.delete(cb);
  }

  add(key: string, mesh: MeshActor, seed: number): Actor {
    this.remove(key);
    const actor: Actor = {
      key,
      mesh,
      rig: new CharacterRig(seed, this.settings),
      active: false,
      onscreen: true,
      covered: false,
      drawn: restPose(),
      owed: 0,
    };
    this.actors.set(key, actor);
    return actor;
  }

  remove(key: string): void {
    const a = this.actors.get(key);
    if (!a) return;
    if (a.active) this.setActive(a, false);
    this.actors.delete(key);
    this.dozing.delete(key);
  }

  get(key: string): Actor | undefined {
    return this.actors.get(key);
  }

  all(): Actor[] {
    return [...this.actors.values()];
  }

  setActive(actor: Actor, active: boolean): void {
    if (active && !this.enabled) return;
    if (actor.active === active) return;
    actor.active = active;
    if (active) {
      actor.owed = 0;
      actor.rig.snapToRest();
      actor.mesh.render(actor.rig.pose, true);
      copyPose(actor.drawn, actor.rig.pose);
    } else {
      actor.covered = false;
    }
    actor.onActive?.(active);
    if (active) this.wake();
  }

  /** Reports a sign of life (pointer, key, spin): keep animating for `seconds`. */
  wake(seconds = AWAKE): void {
    if (!this.enabled) return;
    const now = typeof performance !== 'undefined' ? performance.now() : 0;
    this.awakeUntil = Math.max(this.awakeUntil, now + seconds * 1000);
    for (const key of this.dozing) {
      const a = this.actors.get(key);
      if (a && a.rig.state === 'rest') a.rig.setState('idle');
    }
    this.dozing.clear();
    this.start();
  }

  /** Called after every simulated frame (lab read-outs). */
  onFrame(cb: (dt: number) => void): () => void {
    this.listeners.add(cb);
    return () => this.listeners.delete(cb);
  }

  /** Sets a state on every active actor (or the given ones). */
  setState(state: RigState, keys?: readonly string[]): void {
    for (const a of this.actors.values()) {
      if (!a.active || (keys && !keys.includes(a.key))) continue;
      a.rig.setState(state);
      this.dozing.delete(a.key);
    }
  }

  /** Re-applies settings (spring parameters) to every rig. */
  touchSettings(): void {
    this.settings.version++;
    this.wake();
  }

  private start() {
    if (this.raf || typeof requestAnimationFrame === 'undefined') return;
    if (typeof document !== 'undefined' && document.hidden) return;
    this.last = performance.now();
    this.stats.running = true;
    this.raf = requestAnimationFrame(this.tick);
  }

  stop(): void {
    if (this.raf) cancelAnimationFrame(this.raf);
    this.raf = 0;
    this.stats.running = false;
  }

  /** Advances every visible actor by dt seconds and renders it (also used by tests and the lab). */
  step(dt: number): number {
    // Characters playing a reaction run every frame; the ones only breathing / looking run at half
    // rate, alternating between even and odd frames (half the work, no visible difference).
    this.parity ^= 1;
    let driven = 0;
    let i = 0;
    for (const a of this.actors.values()) {
      if (!a.active || !a.onscreen || a.covered) continue;
      i++;
      a.owed += dt;
      if (!a.rig.reacting() && (i & 1) !== this.parity) continue;
      const pose = a.rig.update(a.owed);
      a.owed = 0;
      driven++;
      if (poseDistance(pose, a.drawn) < STILL) continue;
      a.mesh.render(pose);
      copyPose(a.drawn, pose);
    }
    return driven;
  }

  /**
   * Lowers the budget from outside (e.g. the machine reports its own frame rate mid-spin). Only
   * ever goes down: full → half → off.
   */
  limit(b: Budget): void {
    const rank: Record<Budget, number> = { full: 0, half: 1, off: 2 };
    if (this.adaptive && rank[b] > rank[this.stats.budget]) this.setBudget(b);
  }

  private setBudget(b: Budget) {
    if (this.stats.budget === b) return;
    this.stats.budget = b;
    this.half = b === 'half';
    if (b === 'off') for (const a of this.actors.values()) this.setActive(a, false);
    for (const cb of this.budgetListeners) cb(b);
  }

  /** Watches the page's frame interval while characters are on screen. */
  private govern(now: number, interval: number, driven: number) {
    // Page start-up (hydration, idle warm-ups) has isolated long frames that say nothing about
    // the steady cost: skip it. Then judge on the median of the last 30 frames, so a single hitch
    // never switches the characters off — only sustained slowness does.
    if (!this.adaptive || driven === 0 || now < SETTLE_MS) return;
    const r = this.recent;
    r.push(interval);
    if (r.length > 30) r.shift();
    if (r.length < 30) return;
    const s = this.stats;
    s.frameMs = median(r);
    const seconds = interval / 1000;
    if (s.frameMs > SLOW_MS) this.slowFor += seconds;
    else this.slowFor = Math.max(0, this.slowFor - seconds * 0.5);
    if (s.budget === 'full' && this.slowFor > 1.5) {
      this.slowFor = 0;
      this.setBudget('half');
    } else if (s.budget === 'half' && this.slowFor > 1.5 && s.frameMs > VERY_SLOW_MS) {
      this.setBudget('off');
    }
  }

  private tick = (now: number) => {
    this.raf = 0;
    const t0 = performance.now();
    const interval = Math.max(0, now - this.last);
    let dt = Math.min(0.1, interval / 1000);
    this.last = now;
    if (this.paused) dt = 0;
    dt *= this.speed;
    let driven = 0;
    if (dt > 0) {
      const period = this.stepped ? 1 / 12 : this.half ? 1 / 31 : 0;
      this.acc += dt;
      if (this.acc >= period) {
        driven = this.step(this.acc);
        this.acc = 0;
      }
      for (const cb of this.listeners) cb(dt);
    }
    this.stats.frames++;
    this.stats.driven = driven;
    this.stats.jsMs = this.stats.jsMs * 0.9 + (performance.now() - t0) * 0.1;
    this.govern(now, interval, driven);
    if (!this.enabled) {
      this.stats.running = false;
      return;
    }

    // Power policy: once nobody has been around for AWAKE s, ease idle actors to a still pose.
    if (now > this.awakeUntil) {
      for (const a of this.actors.values()) {
        if (a.active && a.rig.state === 'idle') {
          a.rig.setState('rest');
          this.dozing.add(a.key);
        }
      }
    }
    const anyAlive = [...this.actors.values()].some(
      (a) => a.active && a.onscreen && !a.covered && (a.rig.state !== 'rest' || a.rig.busy()),
    );
    if (this.paused || anyAlive || now <= this.awakeUntil)
      this.raf = requestAnimationFrame(this.tick);
    else this.stats.running = false;
  };
}

/** The page's director (the machine's reels, the hero and the lab use this one). */
export const rigDirector = new RigDirector();

declare global {
  interface Window {
    __RIG__?: RigDirector;
  }
}
// Read-outs for measurements (same switch as the machine's __UNITE_SPIN_DEBUG__).
if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('debug'))
  window.__RIG__ = rigDirector;
