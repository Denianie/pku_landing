import {
  buildTimeline,
  type SpinSpeed,
  type Timeline,
  type TimelineEvent,
} from '@/features/animation-engine/timeline';

/**
 * The lab's stand-in for the AnimationEngine: same timeline (buildTimeline), same events, but its
 * clock can be paused, slowed down and restarted, so the synchronisation can be inspected.
 */
export class SimMachine {
  timeline: Timeline | null = null;
  time = 0;
  playing = false;
  speed = 1;
  private cursor = 0;
  private readonly emit: (ev: TimelineEvent & { skipped?: boolean }) => void;

  constructor(emit: (ev: TimelineEvent & { skipped?: boolean }) => void) {
    this.emit = emit;
  }

  start(opts: { speed: SpinSpeed; reels?: number[]; accent?: number | null }): void {
    if (this.playing && this.timeline) this.skip();
    this.timeline = buildTimeline({
      speed: opts.speed,
      reducedMotion: false,
      reels: opts.reels,
      accent: opts.accent,
    });
    this.time = 0;
    this.cursor = 0;
    this.playing = true;
    this.advance(0);
  }

  /** Jump to the end: remaining events fire as skipped (like the real skip button). */
  skip(): void {
    const tl = this.timeline;
    if (!tl) return;
    this.emit({ type: 'spin:skip', at: this.time, skipped: true });
    while (this.cursor < tl.events.length) {
      const ev = tl.events[this.cursor++]!;
      if (ev.type !== 'reel:tick') this.emit({ ...ev, skipped: true });
    }
    this.time = tl.duration;
    this.playing = false;
  }

  /** Advances the clock by dt (s, already in real time) and fires due events. */
  advance(dt: number): void {
    const tl = this.timeline;
    if (!tl || !this.playing) return;
    this.time += dt * this.speed;
    while (this.cursor < tl.events.length && tl.events[this.cursor]!.at <= this.time) {
      const ev = tl.events[this.cursor++]!;
      if (ev.type !== 'reel:tick') this.emit(ev);
    }
    if (this.time >= tl.duration && this.cursor >= tl.events.length) this.playing = false;
  }
}
