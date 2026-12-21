/**
 * The Christmas blizzard (features/hero/blizzard.ts, 2026-12-18): depth, wind and gusts, the
 * pointer's brush, a tap's puff, settling on the floor, GENERAR's swirl, and the snowfall that stops
 * while the visitor is away (2026-12-21) and starts again when they are back.
 */
import { describe, expect, it } from 'vitest';
import {
  FRONT_DEPTH,
  burst,
  cleared,
  makeFlakes,
  seeded,
  step,
  streak,
  swirlLift,
  windAt,
  type Weather,
} from '@/features/hero/blizzard';

const W = 1440;
const H = 900;
const calm = (t = 0): Weather => ({ w: W, h: H, floor: 820, t, swirlAt: -Infinity, brush: null });

describe('flakes', () => {
  it('are the same on every load (seeded), mostly far and small, a few near, big crystals', () => {
    const a = makeFlakes(300, W, H, 7);
    const b = makeFlakes(300, W, H, 7);
    expect(a).toEqual(b);
    const near = a.filter((f) => f.depth >= FRONT_DEPTH);
    expect(near.length).toBeGreaterThan(20);
    expect(near.length).toBeLessThan(a.length / 2);
    for (const f of a) {
      expect(f.size).toBeGreaterThan(1);
      expect(f.size).toBeLessThanOrEqual(9.4);
      if (f.crystal) expect(f.depth).toBeGreaterThan(0.6);
    }
    const far = a.filter((f) => f.depth < 0.2);
    const avg = (list: typeof a) => list.reduce((s, f) => s + f.size, 0) / list.length;
    expect(avg(near)).toBeGreaterThan(avg(far) * 2);
  });
  it('fall, drift with the wind, and nearer ones move faster', () => {
    const flakes = makeFlakes(200, W, H, 3).filter((f) => f.y < 400);
    const start = flakes.map((f) => ({ x: f.x, y: f.y }));
    const rnd = seeded(1);
    for (let i = 0; i < 60; i++) step(flakes, 1 / 60, calm(i / 60), rnd);
    flakes.forEach((f, i) => expect(f.y).toBeGreaterThan(start[i]!.y));
    const near = flakes.find((f) => f.depth > 0.8)!;
    const far = flakes.find((f) => f.depth < 0.1)!;
    expect(near.vy).toBeGreaterThan(far.vy);
  });
});

describe('wind', () => {
  it('blows to the right, builds into gusts and stays bounded', () => {
    let min = Infinity;
    let max = -Infinity;
    for (let t = 0; t < 60; t += 0.05) {
      const w = windAt(t);
      min = Math.min(min, w);
      max = Math.max(max, w);
    }
    expect(min).toBeGreaterThan(10);
    expect(max).toBeGreaterThan(140); // gusts
    expect(max).toBeLessThan(220);
  });
  it('GENERAR stirs up a short blizzard that dies down', () => {
    expect(windAt(10.2, 10)).toBeGreaterThan(windAt(10.2) + 250);
    expect(windAt(14, 10)).toBeCloseTo(windAt(14));
    expect(swirlLift(10.15, 10)).toBeGreaterThan(0.5);
    expect(swirlLift(13, 10)).toBe(0);
    expect(swirlLift(5)).toBe(0);
  });
});

describe('interaction', () => {
  it('the pointer brushes nearby snow along with it, and leaves far snow alone', () => {
    const flakes = makeFlakes(400, W, H, 5);
    const near = flakes.filter((f) => Math.hypot(f.x - 700, f.y - 400) < 60);
    const away = flakes.filter((f) => Math.hypot(f.x - 700, f.y - 400) > 400);
    const before = away.map((f) => f.vx);
    const weather = { ...calm(), brush: { x: 700, y: 400, vx: -900, vy: 0, radius: 150 } };
    step(flakes, 1 / 60, weather, seeded(2));
    for (const f of near) expect(f.vx).toBeLessThan(0); // pushed left, against the wind
    away.forEach((f, i) => expect(f.vx).toBeGreaterThanOrEqual(before[i]!)); // only the wind
  });
  it('a tap throws the snow around it outwards, more for near flakes', () => {
    const flakes = makeFlakes(400, W, H, 9);
    burst(flakes, 700, 450);
    for (const f of flakes) {
      const d = Math.hypot(f.x - 700, f.y - 450);
      if (d > 20 && d < 150) expect((f.x - 700) * f.vx).toBeGreaterThanOrEqual(0);
      if (d >= 230) expect(f.vx).toBe(0);
    }
  });
  it('fast near flakes streak along their motion; slow ones stay round', () => {
    const [f] = makeFlakes(1, W, H, 4);
    f!.depth = 1;
    f!.vx = 0;
    f!.vy = 0;
    expect(streak(f!)).toBe(1);
    f!.vx = 600;
    expect(streak(f!)).toBeGreaterThan(1.5);
  });
});

describe('floor', () => {
  it('flakes reaching the snowy floor fade and fall again from the top', () => {
    const flakes = makeFlakes(50, W, H, 11);
    for (const f of flakes) {
      f.y = 900;
      f.depth = 0;
    }
    const rnd = seeded(3);
    for (let i = 0; i < 40; i++) step(flakes, 1 / 60, calm(i / 60), rnd);
    for (const f of flakes) {
      expect(f.alpha).toBeGreaterThan(0);
      expect(f.y).toBeLessThan(100);
    }
  });
});

describe('rest', () => {
  it('when it stops snowing, landed flakes stay down until the air is clear', () => {
    const flakes = makeFlakes(90, W, H, 5);
    const rnd = seeded(9);
    let t = 0;
    const stopping = (): Weather => ({ ...calm(t), stopping: true });
    // the slowest, farthest flakes take about 35 s to cross the stage
    for (let i = 0; i < 60 * 60 && !cleared(flakes); i++, t += 1 / 60)
      step(flakes, 1 / 60, stopping(), rnd);
    expect(cleared(flakes)).toBe(true);
    for (const f of flakes) expect(f.alpha).toBe(0);
    // a while later nothing has come back
    for (let i = 0; i < 120; i++, t += 1 / 60) step(flakes, 1 / 60, stopping(), rnd);
    expect(cleared(flakes)).toBe(true);
  });

  it('snows again from the top, a few at a time, when the visitor is back', () => {
    const flakes = makeFlakes(90, W, H, 5);
    for (const f of flakes) {
      f.parked = true;
      f.alpha = 0;
    }
    const rnd = seeded(4);
    step(flakes, 1 / 60, calm(0), rnd);
    expect(flakes.some((f) => f.parked)).toBe(false);
    for (const f of flakes) {
      expect(f.alpha).toBe(1);
      expect(f.y).toBeLessThan(0); // above the stage: they fall in, none pops up mid-air
    }
    const heights = flakes.map((f) => f.y);
    expect(Math.max(...heights) - Math.min(...heights)).toBeGreaterThan(H * 0.3); // staggered
  });
});
