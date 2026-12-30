/** The New Year's fireworks and confetti (features/hero/fireworks.ts, confetti.ts, 2026-12-30). */
import { describe, expect, it } from 'vitest';
import {
  blast,
  cleared,
  makeScraps,
  puff,
  scatter,
  stepScraps,
  type Air,
} from '@/features/hero/confetti';
import {
  brightness,
  climb,
  glow,
  isOver,
  lifeOf,
  makeShell,
  skySpot,
  sparkAt,
  type Bloom,
} from '@/features/hero/fireworks';
import { seeded } from '@/features/hero/random';

const BLOOMS: Bloom[] = ['peony', 'ring', 'star', 'willow'];

describe('a firework', () => {
  it('climbs from the city to its point without going past it', () => {
    const s = makeShell({ x: 300, y: 180 }, seeded(1));
    expect(climb(s, 0)).toEqual({ x: s.x0, y: s.y0 });
    expect(climb(s, 1)).toEqual({ x: 300, y: 180 });
    for (let k = 0; k < 1; k += 0.05) expect(climb(s, k + 0.05).y).toBeLessThan(climb(s, k).y);
  });
  it('opens to about its size, whatever its bloom, and goes out', () => {
    for (const bloom of BLOOMS) {
      const s = makeShell({ x: 0, y: 0, bloom, size: 150 }, seeded(5));
      expect(s.sparks.length).toBeGreaterThan(40);
      const reach = Math.max(
        ...s.sparks.map((p) => {
          const a = sparkAt(bloom, p, 1.2);
          return Math.abs(a.x);
        }),
      );
      expect(reach, bloom).toBeGreaterThan(100);
      expect(reach, bloom).toBeLessThan(175);
      // every spark is out by the time the shell is thrown away
      const last = lifeOf(s) - s.rise;
      for (const p of s.sparks) expect(brightness(p.life, last)).toBe(0);
      expect(isOver({ ...s, age: lifeOf(s) })).toBe(true);
    }
  });
  it('sparks start together, slow down and fall', () => {
    const s = makeShell({ x: 0, y: 0, bloom: 'willow' }, seeded(3));
    const p = s.sparks[4]!;
    const start = sparkAt('willow', p, 0);
    expect(Math.hypot(start.x, start.y)).toBe(0);
    const step = (t: number) =>
      Math.abs(sparkAt('willow', p, t + 0.1).x - sparkAt('willow', p, t).x);
    expect(step(1)).toBeLessThan(step(0) * 0.5);
    expect(sparkAt('willow', p, 2.4).y).toBeGreaterThan(sparkAt('willow', p, 0.6).y);
  });
  it('small machines draw fewer sparks', () => {
    const many = makeShell({ x: 0, y: 0, bloom: 'peony' }, seeded(2)).sparks.length;
    const few = makeShell({ x: 0, y: 0, bloom: 'peony', density: 0.5 }, seeded(2)).sparks.length;
    expect(few).toBeLessThan(many * 0.6);
  });
  it('lights the sky once and softly: it swells in 0.1 s and only fades after that', () => {
    const s = makeShell({ x: 0, y: 0, rise: 1 }, seeded(2));
    expect(glow({ ...s, age: 0.99 })).toBe(0);
    let last = 1;
    for (let t = 0.13; t < 2; t += 0.02) {
      const g = glow({ ...s, age: 1 + t });
      expect(g).toBeLessThanOrEqual(last);
      last = g;
    }
  });
  it('the next one goes somewhere else in the open sky', () => {
    const rnd = seeded(9);
    for (const narrow of [false, true]) {
      let last: number | undefined;
      for (let i = 0; i < 200; i++) {
        const p = skySpot(rnd, narrow, last);
        expect(p.x).toBeGreaterThanOrEqual(narrow ? 450 : 70);
        expect(p.x).toBeLessThanOrEqual(narrow ? 990 : 1370);
        expect(p.y).toBeLessThan(340);
        if (last !== undefined) expect(Math.abs(p.x - last)).toBeGreaterThan(narrow ? 50 : 130);
        last = p.x;
      }
    }
  });
});

describe('the confetti', () => {
  const air = (patch: Partial<Air> = {}): Air => ({
    w: 1440,
    h: 900,
    floor: 730,
    t: 0,
    drifting: 0,
    brush: null,
    ...patch,
  });
  const run = (scraps: ReturnType<typeof makeScraps>, seconds: number, a: Air) => {
    const rnd = seeded(4);
    for (let t = 0; t < seconds; t += 1 / 60) stepScraps(scraps, 1 / 60, { ...a, t }, rnd);
  };
  it('waits until it is thrown; then flies, falls and is gone', () => {
    const scraps = makeScraps(80, seeded(1));
    expect(cleared(scraps)).toBe(true);
    const shot = { x: 340, y: 680, aim: -1, spread: 0.3, speed: 1700, n: 50 };
    expect(blast(scraps, shot, seeded(2))).toBe(50);
    expect(scraps.filter((s) => !s.idle)).toHaveLength(50);
    run(scraps, 0.6, air());
    const up = scraps.filter((s) => !s.idle);
    expect(Math.min(...up.map((s) => s.y))).toBeLessThan(350); // up into the sky
    expect(Math.max(...up.map((s) => s.x))).toBeGreaterThan(500); // where it was aimed
    run(scraps, 28, air()); // (the lightest take over twenty seconds to come down)
    expect(cleared(scraps)).toBe(true);
  });
  it('never throws more than there is', () => {
    const scraps = makeScraps(10, seeded(1));
    expect(blast(scraps, { x: 0, y: 0, aim: 0, spread: 1, speed: 900, n: 40 }, seeded(2))).toBe(10);
  });
  it('a few keep drifting down on their own, no more than asked', () => {
    const scraps = makeScraps(60, seeded(1));
    scatter(scraps, 20, { w: 1440, floor: 730 }, seeded(3));
    run(scraps, 30, air({ drifting: 20 }));
    const flying = scraps.filter((s) => !s.idle).length;
    expect(flying).toBeGreaterThan(12);
    expect(flying).toBeLessThanOrEqual(20);
    run(scraps, 28, air());
    expect(cleared(scraps)).toBe(true);
  });
  it('the pointer carries it along and a tap blows it away', () => {
    const scraps = makeScraps(1, seeded(1));
    const s = scraps[0]!;
    Object.assign(s, { idle: false, alpha: 1, x: 500, y: 300, vx: 0, vy: 60 });
    const brush = { x: 500, y: 300, vx: 900, vy: 0, radius: 140 };
    run(scraps, 0.1, air({ brush }));
    expect(s.vx).toBeGreaterThan(200);
    Object.assign(s, { x: 500, y: 300, vx: 0, vy: 0 });
    puff(scraps, 480, 300);
    expect(s.vx).toBeGreaterThan(200);
  });
});
