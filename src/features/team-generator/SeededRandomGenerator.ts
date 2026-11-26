/**
 * Deterministic PRNG: cyrb128 string hash → sfc32 generator.
 * Same seed string ⇒ identical sequence on every platform (pure 32-bit integer math).
 */

export const SEED_ALPHABET = '23456789abcdefghjkmnpqrstuvwxyz'; // no 0/1/i/l/o — readable when shared
export const SEED_PATTERN = /^[a-z0-9:_.-]{1,64}$/;

function cyrb128(input: string): [number, number, number, number] {
  let h1 = 1779033703;
  let h2 = 3144134277;
  let h3 = 1013904242;
  let h4 = 2773480762;
  for (let i = 0; i < input.length; i++) {
    const k = input.charCodeAt(i);
    h1 = h2 ^ Math.imul(h1 ^ k, 597399067);
    h2 = h3 ^ Math.imul(h2 ^ k, 2869860233);
    h3 = h4 ^ Math.imul(h3 ^ k, 951274213);
    h4 = h1 ^ Math.imul(h4 ^ k, 2716044179);
  }
  h1 = Math.imul(h3 ^ (h1 >>> 18), 597399067);
  h2 = Math.imul(h4 ^ (h2 >>> 22), 2869860233);
  h3 = Math.imul(h1 ^ (h3 >>> 17), 951274213);
  h4 = Math.imul(h2 ^ (h4 >>> 19), 2716044179);
  h1 ^= h2 ^ h3 ^ h4;
  h2 ^= h1;
  h3 ^= h1;
  h4 ^= h1;
  return [h1 >>> 0, h2 >>> 0, h3 >>> 0, h4 >>> 0];
}

export class SeededRandom {
  private a: number;
  private b: number;
  private c: number;
  private d: number;
  readonly seed: string;

  constructor(seed: string) {
    this.seed = seed;
    [this.a, this.b, this.c, this.d] = cyrb128(seed);
    // Warm up: discard the first outputs, which correlate with the hash.
    for (let i = 0; i < 12; i++) this.nextUint32();
  }

  nextUint32(): number {
    this.a >>>= 0;
    this.b >>>= 0;
    this.c >>>= 0;
    this.d >>>= 0;
    let t = (this.a + this.b) | 0;
    this.a = this.b ^ (this.b >>> 9);
    this.b = (this.c + (this.c << 3)) | 0;
    this.c = (this.c << 21) | (this.c >>> 11);
    this.d = (this.d + 1) | 0;
    t = (t + this.d) | 0;
    this.c = (this.c + t) | 0;
    return t >>> 0;
  }

  /** Uniform float in [0, 1). */
  next(): number {
    return this.nextUint32() / 4294967296;
  }

  /** Uniform integer in [0, max). Uses rejection sampling to avoid modulo bias. */
  int(max: number): number {
    if (!Number.isInteger(max) || max <= 0)
      throw new RangeError(`int(max) needs a positive integer, got ${max}`);
    const limit = 4294967296 - (4294967296 % max);
    let x = this.nextUint32();
    while (x >= limit) x = this.nextUint32();
    return x % max;
  }

  pick<T>(items: readonly T[]): T {
    if (items.length === 0) throw new RangeError('pick() on empty list');
    return items[this.int(items.length)] as T;
  }

  /** Fisher–Yates on a copy. */
  shuffle<T>(items: readonly T[]): T[] {
    const out = items.slice();
    for (let i = out.length - 1; i > 0; i--) {
      const j = this.int(i + 1);
      [out[i], out[j]] = [out[j] as T, out[i] as T];
    }
    return out;
  }

  /** k distinct items, uniform, without replacement. */
  sample<T>(items: readonly T[], k: number): T[] {
    if (k > items.length) throw new RangeError(`sample(${k}) from ${items.length} items`);
    return this.shuffle(items).slice(0, k);
  }

  /**
   * Weighted sampling without replacement (Efraimidis–Spirakis A-Res).
   * Items with weight ≤ 0 are never chosen.
   */
  weightedSample<T>(items: readonly T[], weight: (item: T) => number, k: number): T[] {
    const keyed: { item: T; key: number }[] = [];
    for (const item of items) {
      const w = weight(item);
      if (!(w > 0) || !Number.isFinite(w)) continue;
      const u = Math.max(this.next(), Number.EPSILON);
      keyed.push({ item, key: Math.log(u) / w });
    }
    if (k > keyed.length)
      throw new RangeError(`weightedSample(${k}) from ${keyed.length} weighted items`);
    keyed.sort((x, y) => y.key - x.key);
    return keyed.slice(0, k).map((x) => x.item);
  }

  /** Derive an independent child stream (e.g. per reroll) without disturbing this one. */
  fork(label: string): SeededRandom {
    return new SeededRandom(`${this.seed}/${label}`);
  }
}

/** Fresh human-shareable seed. Uses crypto when available; never used for security. */
export function createSeed(length = 8): string {
  const bytes = new Uint8Array(length);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  let out = '';
  for (const b of bytes) out += SEED_ALPHABET[b % SEED_ALPHABET.length];
  return out;
}

export function isValidSeed(seed: unknown): seed is string {
  return typeof seed === 'string' && SEED_PATTERN.test(seed);
}

/** Stable 32-bit hash for non-RNG uses (filler sequences, colours). */
export function hashString(input: string): number {
  return cyrb128(input)[0];
}
