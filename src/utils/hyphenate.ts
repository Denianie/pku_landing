const VOWEL = /[aeiouyáéíóúü]/i;
const SHY = '­';

/**
 * Inserts soft hyphens at simple vowel–consonant–vowel syllable boundaries in long words, so
 * narrow cards wrap "Fera-ligatr" instead of "Feraligat-r". Browsers only show the hyphen if they
 * actually break there. Keeps ≥ 2 letters before and ≥ 3 after each break.
 */
export function softHyphenate(text: string, minWord = 8): string {
  return text
    .split(' ')
    .map((word) => {
      if (word.length < minWord) return word;
      let out = '';
      for (let i = 0; i < word.length; i++) {
        out += word[i];
        const a = word[i]!;
        const b = word[i + 1];
        const c = word[i + 2];
        if (
          b &&
          c &&
          i >= 1 &&
          word.length - (i + 1) >= 3 &&
          VOWEL.test(a) &&
          !VOWEL.test(b) &&
          /\p{L}/u.test(b) &&
          VOWEL.test(c)
        ) {
          out += SHY;
        }
      }
      return out;
    })
    .join(' ');
}
