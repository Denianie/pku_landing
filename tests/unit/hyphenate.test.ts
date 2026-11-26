import { describe, expect, it } from 'vitest';
import { softHyphenate } from '@/utils/hyphenate';

describe('softHyphenate', () => {
  it.each([
    ['Feraligatr', 'Fe-ra-li-gatr'],
    ['Mamoswine', 'Ma-moswine'],
    ['Pikachu', 'Pikachu'],
    ['Ninetales de Alola', 'Ni-ne-ta-les de Alola'],
  ])('%s', (input, expected) => {
    const out = softHyphenate(input);
    expect(out.replace(/­/g, '-')).toBe(expected);
    expect(out.replace(/­/g, '')).toBe(input);
  });
});
