import {
  reelPosition,
  reelVelocity,
  type ReelPlan,
  type Timeline,
  type TimelineEvent,
} from './timeline';

export type SpinPhase =
  'IDLE' | 'PREPARING' | 'SPINNING' | 'DECELERATING' | 'REVEALING' | 'COMPLETED' | 'CANCELLED';

/** Imperative view for one reel. Called every frame with plain numbers — never through React state. */
export interface ReelView {
  /** Called once per spin before the first frame. `plan` is null when this reel doesn't spin. */
  begin(plan: ReelPlan | null, style: Timeline['style']): void;
  frame(position: number, velocity: number): void;
  /** Snap to the final cell (normal end, skip, or hidden tab). */
  settle(): void;
  /** Return to the pre-spin state (cancel). */
  reset(): void;
  /** Optional idle warm-up: exercise the per-frame path invisibly (clipped) once. */
  warm?(): void;
}

export interface DispatchedEvent extends TimelineEvent {
  /** performance.now() at which the event was due. */
  duePerf: number;
  /** performance.now() of the frame that dispatched it (visual time). */
  firedPerf: number;
  skipped: boolean;
}

export interface EngineHooks {
  onPhase?: (phase: SpinPhase) => void;
  onEvent?: (event: DispatchedEvent) => void;
}

interface Scheduler {
  now: () => number;
  request: (cb: (t: number) => void) => number;
  cancel: (id: number) => void;
}

const browserScheduler = (): Scheduler => ({
  now: () => performance.now(),
  request: (cb) => requestAnimationFrame(cb),
  cancel: (id) => cancelAnimationFrame(id),
});

/**
 * One master clock (performance.now at t0) drives every reel and every event. Positions are
 * computed from absolute time, so dropped frames never accumulate drift between reels.
 */
export class AnimationEngine {
  private views = new Map<number, ReelView>();
  private hooks: EngineHooks;
  private scheduler: Scheduler;
  private phase: SpinPhase = 'IDLE';
  private timeline: Timeline | null = null;
  private t0 = 0;
  private cursor = 0;
  private frameId: number | null = null;
  private resolve: ((outcome: 'completed' | 'skipped' | 'cancelled') => void) | null = null;
  private log: DispatchedEvent[] = [];
  private frameTimes: number[] = [];
  private onVisibility = () => {
    if (typeof document !== 'undefined' && document.hidden && this.isRunning()) this.skip();
  };

  constructor(hooks: EngineHooks = {}, scheduler?: Scheduler) {
    this.hooks = hooks;
    this.scheduler = scheduler ?? browserScheduler();
    if (typeof document !== 'undefined')
      document.addEventListener('visibilitychange', this.onVisibility);
  }

  setHooks(hooks: EngineHooks): void {
    this.hooks = hooks;
  }

  attach(reel: number, view: ReelView): () => void {
    this.views.set(reel, view);
    return () => {
      if (this.views.get(reel) === view) this.views.delete(reel);
    };
  }

  getPhase(): SpinPhase {
    return this.phase;
  }

  isRunning(): boolean {
    return (
      this.phase === 'PREPARING' ||
      this.phase === 'SPINNING' ||
      this.phase === 'DECELERATING' ||
      this.phase === 'REVEALING'
    );
  }

  /** Event log of the last spin (for sync measurement and tests). */
  lastLog(): readonly DispatchedEvent[] {
    return this.log;
  }

  /** Frame timestamps of the last spin (FPS measurement). */
  lastFrameTimes(): readonly number[] {
    return this.frameTimes;
  }

  get startTime(): number {
    return this.t0;
  }

  /** Idle-time warm-up so the first real spin doesn't pay first-use costs. No-op while running. */
  warmUp(): void {
    if (this.isRunning()) return;
    for (const view of this.views.values()) view.warm?.();
  }

  markPreparing(): void {
    if (this.isRunning()) return;
    this.setPhase('PREPARING');
  }

  /**
   * Starts a spin. `t0` lets the caller align the visual clock with an audio clock captured at
   * the same instant. Resolves when the timeline completes, is skipped or cancelled.
   */
  start(
    timeline: Timeline,
    t0 = this.scheduler.now(),
  ): Promise<'completed' | 'skipped' | 'cancelled'> {
    if (
      this.phase !== 'IDLE' &&
      this.phase !== 'COMPLETED' &&
      this.phase !== 'CANCELLED' &&
      this.phase !== 'PREPARING'
    ) {
      return Promise.reject(new Error(`Cannot start while ${this.phase}`));
    }
    this.timeline = timeline;
    this.t0 = t0;
    this.cursor = 0;
    this.log = [];
    this.frameTimes = [];
    const planByReel = new Map(timeline.reels.map((r) => [r.reel, r]));
    for (const [reel, view] of this.views) view.begin(planByReel.get(reel) ?? null, timeline.style);
    this.setPhase('SPINNING');
    return new Promise((resolve) => {
      this.resolve = resolve;
      if (timeline.duration === 0) {
        this.finish(false);
        return;
      }
      this.frameId = this.scheduler.request(this.tick);
    });
  }

  private tick = (frameTime: number) => {
    const tl = this.timeline;
    if (!tl || !this.isRunning()) return;
    const now = Math.max(frameTime, this.scheduler.now());
    this.frameTimes.push(now);
    const elapsed = (now - this.t0) / 1000;

    if (tl.style === 'motion') {
      for (const plan of tl.reels) {
        const view = this.views.get(plan.reel);
        if (view) view.frame(reelPosition(plan, elapsed), reelVelocity(plan, elapsed));
      }
    }
    this.dispatchUntil(elapsed, now, false);

    if (elapsed >= tl.duration) {
      this.finish(false);
      return;
    }
    this.frameId = this.scheduler.request(this.tick);
  };

  private dispatchUntil(elapsed: number, firedPerf: number, skipped: boolean) {
    const tl = this.timeline;
    if (!tl) return;
    while (this.cursor < tl.events.length && tl.events[this.cursor]!.at <= elapsed) {
      const ev = tl.events[this.cursor++]!;
      if (skipped && ev.type === 'reel:tick') continue;
      const dispatched: DispatchedEvent = {
        ...ev,
        duePerf: this.t0 + ev.at * 1000,
        firedPerf,
        skipped,
      };
      this.log.push(dispatched);
      if (ev.type === 'reel:decelerate' && this.phase === 'SPINNING') this.setPhase('DECELERATING');
      if (ev.type === 'pokemon:reveal' && this.phase !== 'REVEALING') this.setPhase('REVEALING');
      this.hooks.onEvent?.(dispatched);
    }
  }

  /** Jump to the final state. The result is identical — only the presentation is shortened. */
  skip(): void {
    if (!this.isRunning() || !this.timeline) return;
    const now = this.scheduler.now();
    const skipEvent: DispatchedEvent = {
      type: 'spin:skip',
      at: (now - this.t0) / 1000,
      duePerf: now,
      firedPerf: now,
      skipped: true,
    };
    this.log.push(skipEvent);
    this.hooks.onEvent?.(skipEvent);
    this.finish(true);
  }

  cancel(): void {
    if (!this.isRunning()) return;
    if (this.frameId !== null) this.scheduler.cancel(this.frameId);
    this.frameId = null;
    const now = this.scheduler.now();
    this.hooks.onEvent?.({
      type: 'spin:cancel',
      at: (now - this.t0) / 1000,
      duePerf: now,
      firedPerf: now,
      skipped: true,
    });
    for (const view of this.views.values()) view.reset();
    this.setPhase('CANCELLED');
    this.resolve?.('cancelled');
    this.resolve = null;
  }

  private finish(skipped: boolean) {
    if (this.frameId !== null) this.scheduler.cancel(this.frameId);
    this.frameId = null;
    for (const view of this.views.values()) view.settle();
    this.dispatchUntil(Infinity, this.scheduler.now(), skipped);
    this.setPhase('COMPLETED');
    this.resolve?.(skipped ? 'skipped' : 'completed');
    this.resolve = null;
  }

  private setPhase(phase: SpinPhase) {
    if (this.phase === phase) return;
    this.phase = phase;
    this.hooks.onPhase?.(phase);
  }

  dispose(): void {
    if (this.frameId !== null) this.scheduler.cancel(this.frameId);
    this.frameId = null;
    this.views.clear();
    if (typeof document !== 'undefined')
      document.removeEventListener('visibilitychange', this.onVisibility);
  }
}
