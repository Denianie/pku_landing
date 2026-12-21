/** Christmas on the stage (features/hero/xmas.ts, 2026-12-18): season, colours and props. */
import { describe, expect, it } from 'vitest';
import { PROPS, christmasOn, isChristmasSeason, mixColor } from '@/features/hero/xmas';

describe('Christmas season', () => {
  it('runs from 1 December to 6 January', () => {
    expect(isChristmasSeason(new Date(2026, 11, 1))).toBe(true);
    expect(isChristmasSeason(new Date(2026, 11, 25))).toBe(true);
    expect(isChristmasSeason(new Date(2027, 0, 6))).toBe(true);
    expect(isChristmasSeason(new Date(2027, 0, 7))).toBe(false);
    expect(isChristmasSeason(new Date(2026, 10, 30))).toBe(false);
  });
  it('?xmas=1 / ?xmas=0 force it either way', () => {
    const july = new Date(2026, 6, 1);
    const dec = new Date(2026, 11, 18);
    expect(christmasOn('', july)).toBe(false);
    expect(christmasOn('?xmas=1', july)).toBe(true);
    expect(christmasOn('?xmas=0', dec)).toBe(false);
    expect(christmasOn('?debug', dec)).toBe(true);
  });
});

describe('colours', () => {
  it('mixes colours', () => {
    expect(mixColor('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mixColor('#123456', '#abcdef', 0)).toBe('#123456');
  });
});

describe('winter props on the floor (snowman, reindeer, firs)', () => {
  const all = [PROPS.snowman, PROPS.reindeer, ...PROPS.firs];
  it('stand on the snowy floor, inside the frame', () => {
    for (const p of all) {
      expect(p.y).toBeGreaterThanOrEqual(700); // the drifts start at y 700
      expect(p.y).toBeLessThanOrEqual(800); // above the text and buttons under the stage
      expect(p.x).toBeGreaterThan(100);
      expect(p.x).toBeLessThan(1440 - 40);
    }
  });
  it('keep clear of the centre Pokémon and its podium (x 510–930)', () => {
    for (const p of all) {
      const half = 70 * p.k;
      expect(p.x + half < 510 || p.x - half > 930).toBe(true);
    }
  });
  it('on phones only the snowman stays, inside the crop (x 420–1020) with its arms out', () => {
    expect(PROPS.reindeer.narrow).toBeNull();
    for (const f of PROPS.firs) expect(f.narrow).toBeNull();
    const n = PROPS.snowman.narrow!;
    expect(n.x - 70 * n.k).toBeGreaterThanOrEqual(420);
    expect(n.x + 70 * n.k).toBeLessThanOrEqual(1020);
  });
});
