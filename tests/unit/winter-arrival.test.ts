/**
 * The winter's arrival (features/hero/winterArrival.ts, 2026-12-19): its timeline, the arch the four
 * Pokémon rise into (features/hero/xmas.ts).
 */
import { describe, expect, it } from 'vitest';
import { CENTER, FLOATERS, LAYER_DEPTH } from '@/features/hero/stage';
import { ARCH, XMAS_FLOATERS, archOf, archSpot } from '@/features/hero/xmas';
import {
  BEATS,
  END,
  LIGHTS,
  archPose,
  bracePose,
  freshVisit,
  frontX,
  gale,
  leapsAt,
  MOVE,
  presence,
  snowLevel,
  startOf,
  subjectPose,
  tremor,
} from '@/features/hero/winterArrival';

describe('the snow', () => {
  it('is nowhere at first, covers the whole stage and settles out of sight', () => {
    expect(presence(0)).toBe(0);
    expect(gale(0)).toBe(0);
    // the widest masses reach 0.35 of the height (0.2 of a wide stage) beyond the edge
    expect(frontX(BEATS.front)).toBeLessThan(-0.2);
    expect(frontX(BEATS.covered)).toBeGreaterThan(1.1);
    // still over the top while the scene behind it changes, gone below at the end
    expect(snowLevel(BEATS.covered)).toBeLessThan(-0.1);
    expect(snowLevel(BEATS.sink)).toBeLessThan(-0.1);
    expect(snowLevel(BEATS.clear)).toBeGreaterThan(1.15);
    expect(presence(END)).toBe(1);
    expect(gale(END)).toBe(0);
  });

  it('never goes back on itself', () => {
    for (let t = 0; t < END; t += 0.02) {
      expect(frontX(t + 0.02)).toBeGreaterThanOrEqual(frontX(t));
      expect(snowLevel(t + 0.02)).toBeGreaterThanOrEqual(snowLevel(t));
    }
  });

  it('shakes the ground a little, and not for long', () => {
    for (let t = 0; t < END; t += 1 / 60) {
      const { x, y } = tremor(t);
      expect(Math.hypot(x, y)).toBeLessThan(12);
    }
    expect(Math.hypot(tremor(BEATS.shake).x, tremor(BEATS.shake).y)).toBeLessThan(0.5);
  });
});

describe('the Pokémon', () => {
  it('each ends in its place in the arch, upright, its own size, without snow', () => {
    for (const side of [-1, 1]) {
      const p = archPose(END, side);
      expect(p.across).toBeCloseTo(1, 5);
      expect(p.up).toBeCloseTo(1, 5);
      expect(p.bare).toBe(1);
      for (const v of [p.rot, p.dy]) expect(Math.abs(v)).toBeLessThan(0.05);
      for (const v of [p.sx, p.sy]) expect(Math.abs(v - 1)).toBeLessThan(0.005);
    }
    const s = subjectPose(END);
    expect([s.across, s.up, s.bare]).toEqual([0, 0, 1]);
    expect(Math.abs(s.sy - 1)).toBeLessThan(0.005);
  });

  it('move without jumps', () => {
    const dt = 1 / 120;
    for (let t = 0; t < 3; t += dt) {
      for (const f of [(s: number) => archPose(s, 1), subjectPose]) {
        const a = f(t);
        const b = f(t + dt);
        expect(Math.abs(b.rot - a.rot)).toBeLessThan(9);
        expect(Math.abs(b.up - a.up)).toBeLessThan(0.06);
        expect(Math.abs(b.sy - a.sy)).toBeLessThan(0.12);
      }
    }
    expect(Math.abs(bracePose(0, 1).rot)).toBeLessThan(0.01);
  });

  it('shake all their snow off before they leap, one after another', () => {
    for (let k = 0; k < 4; k++) {
      expect(archPose(leapsAt(k) - startOf(k) - 0.01, 1).bare).toBe(1);
      if (k) expect(startOf(k)).toBeGreaterThan(startOf(k - 1));
    }
    expect(startOf(0)).toBeGreaterThan(BEATS.shake);
  });

  it('the garland lights up once the last of the arch has landed', () => {
    expect(LIGHTS).toBeGreaterThan(leapsAt(3) + MOVE.leap);
    expect(LIGHTS).toBeLessThan(leapsAt(3) + MOVE.leap + 0.3);
  });

  it('it is over in about seven seconds', () => {
    expect(END).toBeLessThan(7.5);
  });
});

describe('the arch', () => {
  it('takes the four Pokémon of the sides, two on each, and its sides match', () => {
    expect([...XMAS_FLOATERS]).toEqual([0, 1, 2, 3]);
    for (const fit of ['wide', 'narrow'] as const) {
      const at = ARCH.map((a) => (fit === 'wide' ? a : a.narrow));
      expect(at[0]!.cx + at[3]!.cx).toBeCloseTo(1440);
      expect(at[1]!.cx + at[2]!.cx).toBeCloseTo(1440);
      // higher in the middle
      expect(at[1]!.cy).toBeLessThan(at[0]!.cy);
      expect([at[0]!.cy, at[1]!.cy]).toEqual([at[3]!.cy, at[2]!.cy]);
    }
    // each stays on its own side, and goes up
    for (const a of ARCH) {
      const from = FLOATERS[a.slot]!;
      expect(Math.sign(from.x + from.w / 2 - 720)).toBe(Math.sign(a.cx - 720));
      expect(a.cy).toBeLessThan(from.y + from.w / 2);
    }
    expect(archOf(4)).toBeUndefined();
  });

  it('fits on the screen and leaves the subject’s face clear', () => {
    for (const narrow of [false, true]) {
      const [left, right] = narrow ? [420, 1020] : [0, 1440];
      for (const a of ARCH) {
        const b = archSpot(a, narrow);
        expect(b.x).toBeGreaterThanOrEqual(left + (narrow ? 0 : LAYER_DEPTH.fruit));
        expect(b.x + b.w).toBeLessThanOrEqual(right - (narrow ? 0 : LAYER_DEPTH.fruit));
        // the subject's box is mostly empty at its upper corners: its middle half holds the head
        const head = { l: CENTER.x + CENTER.w * 0.25, r: CENTER.x + CENTER.w * 0.75 };
        const beside = b.x + b.w <= head.l || b.x >= head.r;
        expect(beside || b.y + b.w <= CENTER.y + 10).toBe(true);
      }
    }
  });
});

describe('when it plays', () => {
  const site = 'http://example.test:8080';
  it('on arriving at the site or reloading, not on coming back from its other pages', () => {
    expect(freshVisit('navigate', '', site)).toBe(true);
    expect(freshVisit('navigate', 'https://www.google.com/', site)).toBe(true);
    expect(freshVisit('reload', `${site}/equipos/`, site)).toBe(true);
    expect(freshVisit('navigate', `${site}/equipos/`, site)).toBe(false);
    expect(freshVisit('back_forward', '', site)).toBe(false);
    expect(freshVisit(undefined, '', site)).toBe(true);
  });
});
