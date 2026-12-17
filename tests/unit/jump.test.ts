/**
 * The stage Pokémon's jump into the machine (features/hero/jump.ts): arc, phases, camera.
 */
import { describe, expect, it } from 'vitest';
import {
  JUMP_TIMING,
  arcRise,
  arcY,
  cameraProgress,
  jumpDuration,
  jumpMarks,
  jumpPose,
} from '@/features/hero/jump';
import { firstWindupAt } from '@/features/animation-engine/timeline';

const lowest = (y0: number, y1: number, rise: number) => {
  let min = Infinity;
  for (let i = 0; i <= 1000; i++) min = Math.min(min, arcY(y0, y1, rise, i / 1000));
  return min;
};

describe('jump arc', () => {
  it('starts on the podium, ends in the machine and rises `rise` above the take-off', () => {
    for (const [y0, y1, rise] of [
      [600, 1400, 120],
      [600, 600, 80],
      [676, 432, 371],
    ] as const) {
      expect(arcY(y0, y1, rise, 0)).toBeCloseTo(y0, 6);
      expect(arcY(y0, y1, rise, 1)).toBeCloseTo(y1, 6);
      expect(y0 - lowest(y0, y1, rise)).toBeCloseTo(rise, 0);
    }
  });

  it('drops onto the machine from above even when the machine ends higher on screen', () => {
    const y0 = 676;
    const y1 = 432; // the page scrolled under the jump
    const rise = arcRise(598, 109, y1 - y0);
    expect(rise).toBeGreaterThan(y0 - y1);
    // the last stretch of the flight goes down
    expect(arcY(y0, y1, rise, 0.9)).toBeLessThan(arcY(y0, y1, rise, 1));
  });
});

describe('jump phases', () => {
  for (const speed of ['cinematic', 'fast'] as const) {
    const timing = JUMP_TIMING[speed];
    const { takeoff, touchdown, end } = jumpMarks(timing);

    it(`${speed}: crouch → flight → land → settle → rest, continuous at every change`, () => {
      expect(jumpPose(0, timing)).toMatchObject({ sx: 1, sy: 1, u: 0 });
      const crouch = jumpPose(takeoff * 0.99, timing);
      expect(crouch.phase).toBe('crouch');
      expect(crouch.sy).toBeLessThan(0.9);
      expect(crouch.sx).toBeGreaterThan(1.05);
      const flight = jumpPose(takeoff + timing.flight / 2, timing);
      expect(flight.phase).toBe('flight');
      const land = jumpPose(touchdown + timing.land * 0.99, timing);
      expect(land.phase).toBe('land');
      expect(land.sy).toBeLessThan(0.85);
      expect(jumpPose(end + 0.01, timing)).toMatchObject({ phase: 'done', sx: 1, sy: 1, u: 1 });
      // no jumps in shape between phases
      for (const at of [takeoff, touchdown, touchdown + timing.land, end]) {
        const a = jumpPose(at - 1e-4, timing);
        const b = jumpPose(at + 1e-4, timing);
        expect(Math.abs(a.sy - b.sy)).toBeLessThan(0.02);
        expect(Math.abs(a.sx - b.sx)).toBeLessThan(0.02);
      }
    });

    it(`${speed}: moves along the arc and shrinks to the machine's size, never backwards`, () => {
      let u = -1;
      let size = -1;
      for (let t = takeoff; t <= touchdown; t += 0.005) {
        const p = jumpPose(t, timing);
        expect(p.u).toBeGreaterThanOrEqual(u);
        expect(p.size).toBeGreaterThanOrEqual(size);
        u = p.u;
        size = p.size;
      }
      expect(jumpPose(touchdown, timing).size).toBe(1);
    });

    it(`${speed}: the page scrolls after take-off and arrives at touchdown`, () => {
      expect(cameraProgress(takeoff, timing)).toBe(0);
      expect(cameraProgress(touchdown, timing)).toBe(1);
      let c = 0;
      for (let t = 0; t <= end; t += 0.01) {
        const k = cameraProgress(t, timing);
        expect(k).toBeGreaterThanOrEqual(c);
        c = k;
      }
    });

    it(`${speed}: the spin can start before it lands so the first strike meets it`, () => {
      const lead = firstWindupAt(speed);
      expect(lead).toBeGreaterThanOrEqual(0);
      expect(lead).toBeLessThan(jumpDuration(timing) - touchdown + timing.flight);
    });
  }

  it('fast is quicker than cinematic and both stay about a second or less', () => {
    expect(jumpDuration(JUMP_TIMING.fast)).toBeLessThan(jumpDuration(JUMP_TIMING.cinematic));
    expect(jumpDuration(JUMP_TIMING.cinematic)).toBeLessThanOrEqual(1.05);
  });
});
