import { describe, expect, it } from 'vitest';
import { greetingWanted } from '@/components/hero/greeting';
import lettering from '@/data/card-lettering.json';
import en from '@/i18n/locales/en';
import es from '@/i18n/locales/es';

const eve = new Date(2026, 11, 31);
const july = new Date(2026, 6, 1);

describe('New Year card (2026-12-30)', () => {
  it('greets once per visit, in season only', () => {
    expect(greetingWanted('', eve, false)).toBe(true);
    expect(greetingWanted('', eve, true)).toBe(false);
    expect(greetingWanted('', july, false)).toBe(false);
    expect(greetingWanted('', new Date(2027, 0, 6), false)).toBe(true);
    expect(greetingWanted('', new Date(2027, 0, 7), false)).toBe(false);
  });
  it('can be forced or kept away', () => {
    expect(greetingWanted('?card=1', eve, true)).toBe(true);
    expect(greetingWanted('?card=0', eve, false)).toBe(false);
    expect(greetingWanted('?newyear=0', eve, false)).toBe(false);
    expect(greetingWanted('?newyear=1', july, false)).toBe(true);
    expect(greetingWanted('?card=1', july, false)).toBe(false);
  });
  it('wishes a happy new year, and nothing of Christmas is left in it', () => {
    for (const [t, words] of [
      [es, ['Año Nuevo', '2027', 'salud', 'alegría', 'unidos', 'Pokémon UNITE']],
      [en, ['New Year', '2027', 'health', 'joy', 'united', 'Pokémon UNITE']],
    ] as const) {
      const { title, wish, ribbon } = t.greeting;
      const text = `${title} ${wish.replaceAll('*', '')} ${ribbon}`;
      for (const word of words) expect(text).toContain(word);
      expect(text).not.toMatch(/navidad|christmas/i);
    }
  });
  it('emphasis marks come in pairs, and both languages have their lettering', () => {
    for (const t of [es, en]) expect(t.greeting.wish.split('*').length % 2).toBe(1);
    for (const l of [lettering.es, lettering.en]) {
      expect(l.lines).toHaveLength(3);
      for (const line of l.lines) {
        expect(line.d).toMatch(/^M[-.\d]/);
        expect(line.d).not.toContain('NaN');
        expect(line.pen.length).toBeGreaterThan(2);
      }
    }
  });
});
