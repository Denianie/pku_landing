/**
 * Versioned, validated localStorage wrapper. Every read goes through a parser; corrupted or
 * schema-incompatible values are discarded (and reported) instead of crashing the app.
 */
export const STORAGE_PREFIX = 'unitespin:v1:';

export interface ParseResult<T> {
  value: T;
  corrupted: boolean;
}

type Parser<T> = (raw: unknown) => { success: true; data: T } | { success: false };

function storage(): Storage | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const probe = `${STORAGE_PREFIX}__probe`;
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return null; // private mode / disabled storage
  }
}

let cached: Storage | null | undefined;
const store = () => (cached === undefined ? (cached = storage()) : cached);

export const StorageService = {
  available(): boolean {
    return store() !== null;
  },

  read<T>(key: string, parse: Parser<T>, fallback: T): ParseResult<T> {
    const s = store();
    if (!s) return { value: fallback, corrupted: false };
    let raw: string | null;
    try {
      raw = s.getItem(STORAGE_PREFIX + key);
    } catch {
      return { value: fallback, corrupted: false };
    }
    if (raw === null) return { value: fallback, corrupted: false };
    try {
      const parsed = parse(JSON.parse(raw));
      if (parsed.success) return { value: parsed.data, corrupted: false };
    } catch {
      /* fall through */
    }
    try {
      s.removeItem(STORAGE_PREFIX + key);
    } catch {
      /* ignore */
    }
    return { value: fallback, corrupted: true };
  },

  write(key: string, value: unknown): boolean {
    const s = store();
    if (!s) return false;
    try {
      s.setItem(STORAGE_PREFIX + key, JSON.stringify(value));
      return true;
    } catch {
      return false; // quota exceeded — non-fatal
    }
  },

  remove(key: string): void {
    try {
      store()?.removeItem(STORAGE_PREFIX + key);
    } catch {
      /* ignore */
    }
  },

  /** Removes every UNITE Spin key (all versions), nothing else. */
  clearAll(): void {
    const s = store();
    if (!s) return;
    const keys: string[] = [];
    for (let i = 0; i < s.length; i++) {
      const k = s.key(i);
      if (k?.startsWith('unitespin:')) keys.push(k);
    }
    for (const k of keys) s.removeItem(k);
  },

  /** Test hook. */
  _reset(): void {
    cached = undefined;
  },
};
