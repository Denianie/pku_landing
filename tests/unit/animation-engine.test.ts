import { describe, expect, it } from 'vitest';
import { buildTimeline, reelPosition, reelVelocity } from '@/features/animation-engine/timeline';
import {
  AnimationEngine,
  type ReelView,
  type DispatchedEvent,
} from '@/features/animation-engine/AnimationEngine';

describe('Timeline', () => {
  const tl = buildTimeline({ speed: 'cinematic', reducedMotion: false });

  it('follows the approved 4.5 s choreography', () => {
    expect(tl.duration).toBeCloseTo(4.5, 5);
    const stops = tl.events.filter((e) => e.type === 'reel:stop').map((e) => e.at);
    const reveals = tl.events.filter((e) => e.type === 'pokemon:reveal').map((e) => e.at);
    expect(stops).toHaveLength(10);
    expect(Math.min(...stops)).toBeGreaterThanOrEqual(2.0);
    expect(Math.max(...stops)).toBeLessThanOrEqual(3.3);
    expect(Math.min(...reveals)).toBeGreaterThanOrEqual(3.3);
    expect(Math.max(...reveals)).toBeLessThanOrEqual(4.0);
    const complete = tl.events.find((e) => e.type === 'spin:complete')!;
    expect(complete.at).toBeGreaterThanOrEqual(4.0);
    expect(complete.at).toBeLessThanOrEqual(4.5);
    // 2026-12-15: the host Pokémon strikes purple at 0.26 s and orange at 0.76 s; each team's
    // reels start right after its strike, and the stops/reveals keep their times.
    for (const r of tl.reels)
      expect(r.startAt).toBeLessThanOrEqual(r.team === 'purple' ? 0.4 : 0.9);
    const launches = tl.events.filter((e) => e.type === 'team:launch');
    expect(launches.map((e) => e.team)).toEqual(['purple', 'orange']);
    for (const l of launches) {
      const first = Math.min(...tl.reels.filter((r) => r.team === l.team).map((r) => r.startAt));
      expect(first - l.at).toBeGreaterThan(0);
      expect(first - l.at).toBeLessThan(0.05);
      const windup = tl.events.find((e) => e.type === 'team:windup' && e.team === l.team)!;
      expect(l.at - windup.at).toBeCloseTo(0.12, 5);
    }
  });

  it('no reel spins up into its own slow-down, at any speed', () => {
    for (const speed of ['cinematic', 'fast'] as const)
      for (const r of buildTimeline({ speed, reducedMotion: false }).reels)
        expect(r.startAt + r.accel).toBeLessThanOrEqual(r.decelStart + 1e-9);
  });

  it('a glass clink precedes every landing and the heartbeat sits in the final tension', () => {
    const covers = tl.events.filter((e) => e.type === 'reel:cover');
    expect(covers).toHaveLength(10);
    for (const c of covers) {
      const r = tl.reels.find((x) => x.reel === c.reel)!;
      expect(c.at).toBeLessThan(r.stopAt);
      expect(c.at).toBeGreaterThan(r.decelStart);
    }
    const beats = tl.events.filter((e) => e.type === 'spin:heartbeat').map((e) => e.at);
    const lastSlow = Math.max(...tl.reels.map((r) => r.decelStart));
    const firstReveal = Math.min(...tl.reels.map((r) => r.revealAt));
    expect(beats.length).toBeGreaterThan(0);
    for (const b of beats) {
      expect(b).toBeGreaterThan(lastSlow);
      expect(b).toBeLessThan(firstReveal);
    }
    // rerolls keep the plain timeline: no strikes, clinks or heartbeat
    const reroll = buildTimeline({ speed: 'fast', reducedMotion: false, reels: [3] });
    expect(
      reroll.events.filter((e) =>
        ['team:launch', 'team:windup', 'reel:cover', 'spin:heartbeat'].includes(e.type),
      ),
    ).toEqual([]);
  });

  it('stops are staggered (no two reels stop within 60 ms)', () => {
    const stops = tl.events
      .filter((e) => e.type === 'reel:stop')
      .map((e) => e.at)
      .sort((a, b) => a - b);
    for (let i = 1; i < stops.length; i++)
      expect(stops[i]! - stops[i - 1]!).toBeGreaterThanOrEqual(0.06);
  });

  it('events are sorted and ticks slow down during deceleration', () => {
    for (let i = 1; i < tl.events.length; i++)
      expect(tl.events[i]!.at).toBeGreaterThanOrEqual(tl.events[i - 1]!.at);
    const ticks = tl.events.filter((e) => e.type === 'reel:tick');
    expect(ticks.length).toBeGreaterThan(15);
    const gaps = ticks.slice(1).map((t, i) => t.at - ticks[i]!.at);
    expect(gaps.at(-1)!).toBeGreaterThan(gaps[Math.floor(gaps.length / 2)]!);
  });

  it('every reel lands exactly on its integer target and moves continuously', () => {
    for (const r of tl.reels) {
      expect(reelPosition(r, r.stopAt)).toBe(r.distance);
      expect(reelPosition(r, r.stopAt + 1)).toBe(r.distance);
      expect(reelPosition(r, 0)).toBe(0);
      let prev = 0;
      for (let t = r.startAt; t < r.stopAt; t += 0.004) {
        const p = reelPosition(r, t);
        expect(Math.abs(p - prev)).toBeLessThan(0.2); // no jumps between 4 ms samples
        prev = p;
      }
      // Velocity is continuous across the accel → cruise → decel joints.
      const joints = [r.startAt + r.accel, r.decelStart];
      for (const j of joints) {
        expect(Math.abs(reelVelocity(r, j - 0.003) - reelVelocity(r, j + 0.003))).toBeLessThan(
          r.velocity * 0.05,
        );
      }
      // A small overshoot exists (mechanical settle) but stays under 0.15 cells.
      let max = 0;
      for (let t = r.decelStart; t < r.stopAt; t += 0.002) max = Math.max(max, reelPosition(r, t));
      expect(max - r.distance).toBeGreaterThan(0);
      expect(max - r.distance).toBeLessThan(0.15);
    }
  });

  it('fast profile lasts 1.5–2 s and instant is immediate', () => {
    const fast = buildTimeline({ speed: 'fast', reducedMotion: false });
    expect(fast.duration).toBeGreaterThanOrEqual(1.5);
    expect(fast.duration).toBeLessThanOrEqual(2);
    const instant = buildTimeline({ speed: 'instant', reducedMotion: false });
    expect(instant.duration).toBe(0);
    expect(instant.events.filter((e) => e.type === 'pokemon:reveal')).toHaveLength(10);
  });

  it('reduced motion uses fades only', () => {
    const rm = buildTimeline({ speed: 'cinematic', reducedMotion: true });
    expect(rm.style).toBe('fade');
    expect(rm.events.some((e) => e.type === 'reel:tick')).toBe(false);
    expect(rm.reels.every((r) => r.distance === 0)).toBe(true);
  });

  it('single-reel reroll is brief', () => {
    const one = buildTimeline({ speed: 'fast', reducedMotion: false, reels: [7] });
    expect(one.reels).toHaveLength(1);
    expect(one.duration).toBeLessThan(1.3);
  });

  it('the strongest pick lights up exactly at its own reveal, only in full spins', () => {
    for (const [speed, reducedMotion] of [
      ['cinematic', false],
      ['fast', false],
      ['cinematic', true],
    ] as const) {
      const tl = buildTimeline({ speed, reducedMotion, accent: 6 });
      const accents = tl.events.filter((e) => e.type === 'pokemon:accent');
      const reveal = tl.events.find((e) => e.type === 'pokemon:reveal' && e.reel === 6)!;
      expect(accents).toEqual([{ type: 'pokemon:accent', at: reveal.at, reel: 6, team: 'orange' }]);
      expect(accents[0]!.at).toBeLessThan(tl.completeAt);
    }
    // A reroll, a locked reel or an instant spin has no accent.
    expect(
      buildTimeline({ speed: 'fast', reducedMotion: false, reels: [6], accent: 6 }).events,
    ).not.toContainEqual(expect.objectContaining({ type: 'pokemon:accent' }));
    expect(
      buildTimeline({
        speed: 'cinematic',
        reducedMotion: false,
        reels: [0, 1, 2, 3, 4, 5, 7],
        accent: 6,
      }).events,
    ).not.toContainEqual(expect.objectContaining({ type: 'pokemon:accent' }));
    expect(
      buildTimeline({ speed: 'instant', reducedMotion: false, accent: 6 }).events,
    ).not.toContainEqual(expect.objectContaining({ type: 'pokemon:accent' }));
  });
});

describe('AnimationEngine', () => {
  function fakeScheduler() {
    let t = 1000;
    const queue: ((t: number) => void)[] = [];
    return {
      now: () => t,
      request: (cb: (t: number) => void) => queue.push(cb),
      cancel: () => undefined,
      advance(ms: number) {
        t += ms;
        const cb = queue.shift();
        cb?.(t);
      },
      pending: () => queue.length,
    };
  }

  function view(): ReelView & { frames: number; settled: number } {
    return {
      frames: 0,
      settled: 0,
      begin() {},
      frame() {
        this.frames++;
      },
      settle() {
        this.settled++;
      },
      reset() {},
    };
  }

  it('dispatches every event in order and completes', async () => {
    const s = fakeScheduler();
    const events: DispatchedEvent[] = [];
    const phases: string[] = [];
    const engine = new AnimationEngine(
      { onEvent: (e) => events.push(e), onPhase: (p) => phases.push(p) },
      s,
    );
    const views = Array.from({ length: 10 }, () => view());
    views.forEach((v, i) => engine.attach(i, v));
    const tl = buildTimeline({ speed: 'cinematic', reducedMotion: false });
    const done = engine.start(tl, s.now());
    while (s.pending()) s.advance(16.7);
    await expect(done).resolves.toBe('completed');
    expect(events.map((e) => e.type)).toEqual(tl.events.map((e) => e.type));
    expect(phases).toEqual(['SPINNING', 'DECELERATING', 'REVEALING', 'COMPLETED']);
    // Visual dispatch is never early, and late by at most one frame.
    for (const e of events) {
      expect(e.firedPerf).toBeGreaterThanOrEqual(e.duePerf - 0.001);
      expect(e.firedPerf - e.duePerf).toBeLessThan(17);
    }
    expect(views.every((v) => v.frames > 200 && v.settled === 1)).toBe(true);
  });

  it('skip delivers the same final state immediately', async () => {
    const s = fakeScheduler();
    const events: DispatchedEvent[] = [];
    const engine = new AnimationEngine({ onEvent: (e) => events.push(e) }, s);
    engine.attach(0, view());
    const tl = buildTimeline({ speed: 'cinematic', reducedMotion: false });
    const done = engine.start(tl, s.now());
    s.advance(500);
    engine.skip();
    await expect(done).resolves.toBe('skipped');
    expect(events.filter((e) => e.type === 'pokemon:reveal')).toHaveLength(10);
    expect(events.some((e) => e.type === 'spin:skip')).toBe(true);
    expect(events.at(-1)!.type).toBe('spin:complete');
    expect(engine.getPhase()).toBe('COMPLETED');
  });

  it('rejects concurrent spins and supports cancel', async () => {
    const s = fakeScheduler();
    const engine = new AnimationEngine({}, s);
    const tl = buildTimeline({ speed: 'fast', reducedMotion: false });
    const first = engine.start(tl, s.now());
    await expect(engine.start(tl, s.now())).rejects.toThrow();
    engine.cancel();
    await expect(first).resolves.toBe('cancelled');
    expect(engine.getPhase()).toBe('CANCELLED');
  });
});
