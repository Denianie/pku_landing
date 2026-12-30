/** New Year on the stage (features/hero/newyear.ts, city.ts, 2026-12-30): season, colours and places. */
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import sharp from 'sharp';
import { describe, expect, it } from 'vitest';
import data from '@/data/party-props.json';
import { WHEEL, makeCity } from '@/features/hero/city';
import {
  ARCH,
  BALLOON,
  FLOOR,
  PARTY_FLOATERS,
  PROPS,
  PROP_BOX,
  YEAR,
  archFit,
  archOf,
  archSpot,
  isNewYearSeason,
  mixColor,
  newYearOn,
  nightOf,
  untilMidnight,
  type PropName,
} from '@/features/hero/newyear';
import type { PropAtlas } from '@/features/hero/sprites';
import { CENTER, FLOATERS } from '@/features/hero/stage';
import { LOOK, LOOK_STEP } from '@/features/hero/partyPose';
import { FEATURED_MODES } from '@/features/team-generator/modes';

const atlas = data as unknown as Record<PropName, PropAtlas>;

describe('season', () => {
  it('runs from 26 December 2026 to 6 January 2027, and does not come back', () => {
    expect(isNewYearSeason(new Date(2026, 11, 25))).toBe(false);
    expect(isNewYearSeason(new Date(2026, 11, 26))).toBe(true);
    expect(isNewYearSeason(new Date(2026, 11, 31, 23, 59))).toBe(true);
    expect(isNewYearSeason(new Date(2027, 0, 1))).toBe(true);
    expect(isNewYearSeason(new Date(2027, 0, 6, 23, 59))).toBe(true);
    expect(isNewYearSeason(new Date(2027, 0, 7))).toBe(false);
    expect(isNewYearSeason(new Date(2027, 11, 31))).toBe(false); // the balloons read 2027
    expect(isNewYearSeason(new Date(2026, 0, 2))).toBe(false);
  });
  it('?newyear=1 / ?newyear=0 force it either way', () => {
    const july = new Date(2026, 6, 1);
    const eve = new Date(2026, 11, 31);
    expect(newYearOn('', july)).toBe(false);
    expect(newYearOn('?newyear=1', july)).toBe(true);
    expect(newYearOn('?newyear=0', eve)).toBe(false);
    expect(newYearOn('?debug', eve)).toBe(true);
  });
  it('knows how long is left until the real midnight, on the last day only', () => {
    expect(untilMidnight(new Date(2026, 11, 31, 23, 59, 30))).toBe(30_000);
    expect(untilMidnight(new Date(2026, 11, 30, 12))).toBeNull();
    expect(untilMidnight(new Date(2027, 0, 1, 0, 0, 1))).toBeNull();
  });
});

describe('the night', () => {
  const luminance = (hex: string) => {
    const n = parseInt(hex.slice(1), 16);
    const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
      const c = v / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrast = (a: string, b: string) => {
    const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
    return (x + 0.05) / (y + 0.05);
  };
  it('keeps the header readable in light ink and the text below in dark ink, in every mode', () => {
    for (const mode of FEATURED_MODES) {
      const night = nightOf(mode);
      // the header ends well above the second stop of the sky
      for (const sky of night.sky.slice(0, 2)) {
        expect(contrast('#e4dcf7', sky)).toBeGreaterThan(4.5);
        expect(contrast('#d3bdff', sky)).toBeGreaterThan(4.5);
      }
      for (const ink of ['#1b1530', '#332a4b'])
        expect(contrast(ink, night.floor)).toBeGreaterThan(4.5);
    }
  });
  it('mixes colours', () => {
    expect(mixColor('#000000', '#ffffff', 0.5)).toBe('#808080');
    expect(mixColor('#123456', '#abcdef', 0)).toBe('#123456');
  });
  it('has the same city every time, under the giant word and over the floor', () => {
    const city = makeCity();
    expect(makeCity()).toEqual(city);
    for (const d of [city.far, city.near]) {
      const tops = [...d.matchAll(/V(-?[\d.]+)/g)].map((m) => Number(m[1]));
      expect(Math.min(...tops)).toBeGreaterThan(510); // the word's letters end at y 500
      expect(d.endsWith('Z')).toBe(true);
    }
    for (const lit of city.lights) expect(lit.length).toBeGreaterThan(500);
    expect(WHEEL.y + WHEEL.r).toBeLessThan(FLOOR.line);
  });
});

describe('the arch', () => {
  it('reads the year from left to right, with four Pokémon that already float there', () => {
    expect(ARCH.map((a) => a.digit).join('')).toBe(String(YEAR));
    for (const narrow of [false, true]) {
      const xs = ARCH.map((a) => archSpot(a, narrow).x);
      expect([...xs].sort((a, b) => a - b)).toEqual(xs);
    }
    expect(PARTY_FLOATERS).toHaveLength(4);
    for (const slot of PARTY_FLOATERS) {
      expect(FLOATERS[slot]).toBeDefined();
      expect(archOf(slot)).toBeDefined();
    }
    expect(archOf(4)).toBeUndefined();
  });
  it('fits its balloons under the header and clear of the subject and of the screen’s edges', () => {
    for (const a of ARCH) {
      const wide = archSpot(a, false);
      expect(wide.y + BALLOON.top * wide.w).toBeGreaterThan(74); // the header's links end there
      const half = (BALLOON.w * wide.w) / 2;
      expect(a.cx + half < CENTER.x + 10 || a.cx - half > CENTER.x + CENTER.w - 10).toBe(true);
      const n = archSpot(a, true);
      expect(n.x).toBeGreaterThanOrEqual(420);
      expect(n.x + n.w).toBeLessThanOrEqual(1020);
      expect(n.y + BALLOON.top * n.w).toBeGreaterThan(18); // under the tabs, on a 390 px phone
    }
  });
});

describe('the arch on portrait screens', () => {
  /** The stage's design unit there (styles/stage.css). */
  const unit = (w: number, h: number) => Math.min(w / 600, (h - 350) / 600);
  it('clears the tabs and stays on screen, from phones to tablets and square windows', () => {
    for (const [w, h] of [
      [320, 568],
      [360, 740],
      [390, 844],
      [768, 1024],
      [820, 1180],
      [900, 900],
      [1024, 1366],
    ] as const) {
      const u = unit(w, Math.max(560, h));
      const { spread, drop, push } = archFit(w, Math.max(560, h), u);
      const top = Math.max(560, h) / 2 - 450 * u - 34;
      ARCH.forEach((a, k) => {
        const { cx, cy, w: size } = a.narrow;
        const y = top + (cy + drop - size / 2 + BALLOON.top * size) * u;
        expect(y, `${w}×${h}`).toBeGreaterThanOrEqual(108); // the tabs end at 110, their text at 100
        const out = k === 1 ? -push : k === 2 ? push : 0;
        const x = w / 2 + ((cx - 720) * spread + out - size / 2) * u;
        expect(x, `${w}×${h}`).toBeGreaterThanOrEqual(-1);
        expect(x + size * u, `${w}×${h}`).toBeLessThanOrEqual(w + 1);
      });
    }
  });
});

describe('the props', () => {
  const all = Object.values(PROPS);
  it('stand on the plaza, inside the frame and clear of the podium (x 510–930)', () => {
    for (const p of all) {
      expect(p.y).toBeGreaterThanOrEqual(FLOOR.line + 20);
      expect(p.y).toBeLessThanOrEqual(800); // above the text and buttons under the stage
      const half = 70 * p.k;
      expect(p.x - half).toBeGreaterThan(60);
      expect(p.x + half).toBeLessThan(1440);
      expect(p.x + half < 510 || p.x - half > 930).toBe(true);
    }
  });
  it('on phones only the clock and the cannon stay, inside the crop (x 420–1020)', () => {
    expect(PROPS.volcano.narrow).toBeNull();
    expect(PROPS.suitcase.narrow).toBeNull();
    const { clock, cannon } = PROPS;
    expect(clock.narrow.x + 88 * clock.narrow.k).toBeLessThanOrEqual(1020); // its raised arm
    expect(cannon.narrow.x - 46 * cannon.narrow.k).toBeGreaterThanOrEqual(420);
  });
  it('have their sprites, inside their images and their canvases', async () => {
    for (const name of Object.keys(PROPS) as PropName[]) {
      const { file, size, sprites } = atlas[name];
      const path = resolve('public/party', file);
      expect(existsSync(path)).toBe(true);
      const { width, height } = await sharp(path).metadata();
      expect([width, height]).toEqual(size);
      const box = PROP_BOX[name];
      for (const [x, y, w, h, left, top, wide, tall] of Object.values(sprites).flat()) {
        expect(x + w).toBeLessThanOrEqual(width!);
        expect(y + h).toBeLessThanOrEqual(height!);
        expect(left).toBeGreaterThanOrEqual(box.x);
        expect(top).toBeGreaterThanOrEqual(box.y);
        expect(left + wide).toBeLessThanOrEqual(box.x + box.w);
        expect(top + tall).toBeLessThanOrEqual(box.y + box.h);
      }
    }
  });
  it('the clock has a sprite and closed eyes for every turn it can take', () => {
    const { yaws, sprites } = atlas.clock;
    expect(yaws![0]).toBeCloseTo(LOOK[0]);
    expect(yaws!.at(-1)).toBeCloseTo(LOOK[1]);
    expect(yaws![1]! - yaws![0]!).toBeCloseTo(LOOK_STEP);
    expect(sprites.body).toHaveLength(yaws!.length);
    expect(sprites.blink).toHaveLength(yaws!.length);
  });
  it('the balloons, the countdown and the floor have their pictures', () => {
    for (const name of ['digit-0', 'digit-2', 'digit-7', 'count-1', 'count-2', 'count-3', 'floor'])
      expect(existsSync(resolve('public/party', `${name}.webp`)), name).toBe(true);
    for (const team of ['purple', 'orange'])
      expect(existsSync(resolve('public/party', `bunch-${team}.webp`))).toBe(true);
  });
});
