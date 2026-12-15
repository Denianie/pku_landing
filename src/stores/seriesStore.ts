import { create } from 'zustand';
import type { GenerationResult, TeamId } from '@/types/domain';
import { StorageService } from '@/features/storage/StorageService';
import { seriesSchema } from '@/features/storage/schemas';
import { analytics } from '@/features/analytics/AnalyticsService';
import {
  excludedIds,
  isOver,
  recordGame,
  score,
  seriesWinner,
  type SeriesGame,
} from '@/features/series/series';

/**
 * Best-of-3 series with the All-Star Draft rule (features/series/series.ts). Persisted, so a reload
 * mid-series keeps the score and the used Pokémon. Hydrated in an effect (never during the first
 * render, which must match the prerendered HTML).
 */
interface SeriesState {
  active: boolean;
  games: SeriesGame[];
  hydrated: boolean;
  hydrate: () => void;
  /** Starts a new series (game 1) or leaves it. */
  setActive: (on: boolean) => void;
  /** Records the lineup on screen as the game just played and who won it. */
  record: (lineup: GenerationResult, winner: TeamId) => void;
  /** A finished series and a new spin: start over at game 1. */
  restartIfOver: () => void;
}

const KEY = 'series';

export const useSeries = create<SeriesState>()((set, get) => ({
  active: false,
  games: [],
  hydrated: false,
  hydrate: () => {
    if (get().hydrated) return;
    const { value } = StorageService.read(
      KEY,
      (raw) => {
        const r = seriesSchema.safeParse(raw);
        return r.success
          ? { success: true as const, data: r.data as { active: boolean; games: SeriesGame[] } }
          : { success: false as const };
      },
      { active: false, games: [] as SeriesGame[] },
    );
    set({ ...value, hydrated: true });
  },
  setActive: (on) => {
    set({ active: on, games: [] });
    if (on) analytics.track('series_started');
  },
  record: (lineup, winner) => {
    const { active, games } = get();
    if (!active) return;
    const next = recordGame(games, lineup, winner);
    if (next.length === games.length) return;
    set({ games: next });
    analytics.track('series_game_recorded', { game: next.length, mode: lineup.modeId });
    if (isOver(next)) {
      const s = score(next);
      analytics.track('series_finished', {
        games: next.length,
        winner: seriesWinner(next),
        score: `${s.purple}-${s.orange}`,
      });
    }
  },
  restartIfOver: () => {
    const { active, games } = get();
    if (active && isOver(games)) set({ games: [] });
  },
}));

useSeries.subscribe((state) => {
  if (!state.hydrated) return;
  StorageService.write(KEY, { active: state.active, games: state.games });
});

/**
 * Pokémon the next game may not use: every Pokémon of the recorded games while a series is open
 * (All-Star Draft). Empty outside a series or once it is over.
 */
export function seriesExclusions(): string[] {
  const { active, games } = useSeries.getState();
  return active && !isOver(games) ? excludedIds(games) : [];
}
