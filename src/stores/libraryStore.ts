import { create } from 'zustand';
import type { GenerationResult } from '@/types/domain';
import { StorageService } from '@/features/storage/StorageService';
import {
  historySchema,
  personalStatsSchema,
  type PersonalStats,
  type SavedResult,
} from '@/features/storage/schemas';

export const HISTORY_LIMIT = 50;
export const FAVORITES_LIMIT = 100;

const EMPTY_STATS: PersonalStats = {
  spins: 0,
  modes: {},
  pokemon: {},
  firstVisit: null,
  lastVisit: null,
};

const parseHistory = (raw: unknown) => {
  const r = historySchema.safeParse(raw);
  return r.success ? { success: true as const, data: r.data } : { success: false as const };
};
const parseStats = (raw: unknown) => {
  const r = personalStatsSchema.safeParse(raw);
  return r.success ? { success: true as const, data: r.data } : { success: false as const };
};

export function toSaved(result: GenerationResult, name?: string): SavedResult {
  return {
    id: `${result.createdAt}-${result.seed}`.slice(0, 64),
    createdAt: result.createdAt,
    modeId: result.modeId,
    seed: result.seed,
    catalogVersion: result.catalogVersion,
    purple: [...result.purple],
    orange: [...result.orange],
    balanceScore: result.balance.score,
    balanceLabel: result.balance.label,
    context: { ...result.context },
    ...(name ? { name } : {}),
  };
}

export function sameLineup(
  a: Pick<SavedResult, 'purple' | 'orange'>,
  b: Pick<SavedResult, 'purple' | 'orange'>,
) {
  return a.purple.join() === b.purple.join() && a.orange.join() === b.orange.join();
}

interface LibraryState {
  hydrated: boolean;
  corrupted: boolean;
  history: SavedResult[];
  favorites: SavedResult[];
  stats: PersonalStats;
  /** true when this visit follows an earlier one (for the session_returned event). */
  returning: boolean;
  hydrate: () => void;
  record: (result: GenerationResult) => void;
  updateLatest: (result: GenerationResult) => void;
  toggleFavorite: (result: GenerationResult) => boolean;
  removeFavorite: (id: string) => void;
  renameFavorite: (id: string, name: string) => void;
  clearHistory: () => void;
  clearAll: () => void;
}

export const useLibrary = create<LibraryState>()((set, get) => ({
  hydrated: false,
  corrupted: false,
  history: [],
  favorites: [],
  stats: EMPTY_STATS,
  returning: false,
  hydrate: () => {
    if (get().hydrated) return;
    const h = StorageService.read<SavedResult[]>('history', parseHistory, []);
    const f = StorageService.read<SavedResult[]>('favorites', parseHistory, []);
    const s = StorageService.read<PersonalStats>('stats', parseStats, EMPTY_STATS);
    const now = new Date().toISOString();
    const stats = { ...s.value, firstVisit: s.value.firstVisit ?? now, lastVisit: now };
    set({
      hydrated: true,
      corrupted: h.corrupted || f.corrupted || s.corrupted,
      history: h.value,
      favorites: f.value,
      stats,
      returning: !!s.value.lastVisit,
    });
    StorageService.write('stats', stats);
  },
  record: (result) => {
    const saved = toSaved(result);
    const history = [saved, ...get().history].slice(0, HISTORY_LIMIT);
    const stats = {
      ...get().stats,
      modes: { ...get().stats.modes },
      pokemon: { ...get().stats.pokemon },
    };
    stats.spins += 1;
    stats.modes[result.modeId] = (stats.modes[result.modeId] ?? 0) + 1;
    for (const id of [...result.purple, ...result.orange])
      stats.pokemon[id] = (stats.pokemon[id] ?? 0) + 1;
    set({ history, stats });
    StorageService.write('history', history);
    StorageService.write('stats', stats);
  },
  /** After a reroll/swap, the newest entry reflects the lineup actually being played. */
  updateLatest: (result) => {
    const [first, ...rest] = get().history;
    if (!first) return;
    const history = [{ ...toSaved(result), id: first.id }, ...rest];
    set({ history });
    StorageService.write('history', history);
  },
  toggleFavorite: (result) => {
    const favs = get().favorites;
    const existing = favs.find((f) => sameLineup(f, result));
    const favorites = existing
      ? favs.filter((f) => f !== existing)
      : [toSaved(result), ...favs].slice(0, FAVORITES_LIMIT);
    set({ favorites });
    StorageService.write('favorites', favorites);
    return !existing;
  },
  removeFavorite: (id) => {
    const favorites = get().favorites.filter((f) => f.id !== id);
    set({ favorites });
    StorageService.write('favorites', favorites);
  },
  renameFavorite: (id, name) => {
    const favorites = get().favorites.map((f) =>
      f.id === id ? { ...f, name: name.slice(0, 40) } : f,
    );
    set({ favorites });
    StorageService.write('favorites', favorites);
  },
  clearHistory: () => {
    set({ history: [] });
    StorageService.write('history', []);
  },
  clearAll: () => {
    StorageService.clearAll();
    set({ history: [], favorites: [], stats: EMPTY_STATS, returning: false });
  },
}));
