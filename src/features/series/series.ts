import type { TeamId, TeamResult } from '@/types/domain';

/**
 * Best-of-3 series with the **All-Star Draft** rule of the Aeos Crown 2027 LATAM South
 * qualifiers (Dec 12–13, 2026; start.gg + the 2026-04-16 patch notes, see CLAUDE.md): every
 * game's 10 Pokémon become unavailable to BOTH teams for the rest of the series.
 *
 * The machine does not know who won a custom match, so the players report it; the lineup on
 * screen at that moment is the one recorded. Pure data + functions: the store persists it and the
 * spin turns `excludedIds` into bans. Inspired by the rules that change as a match goes on in
 * Drunken Goddess Reflux (docs/research/drunken-goddess-mechanics.md, proposal 1).
 */
export const BEST_OF = 3;
export const WINS_NEEDED = Math.ceil(BEST_OF / 2);

export interface SeriesGame {
  purple: string[];
  orange: string[];
  winner: TeamId;
  modeId: string;
}

export function score(games: readonly SeriesGame[]): Record<TeamId, number> {
  const s = { purple: 0, orange: 0 };
  for (const g of games) s[g.winner]++;
  return s;
}

/** The team that has won the series, or null while it is still open. */
export function seriesWinner(games: readonly SeriesGame[]): TeamId | null {
  const s = score(games);
  if (s.purple >= WINS_NEEDED) return 'purple';
  if (s.orange >= WINS_NEEDED) return 'orange';
  return null;
}

export function isOver(games: readonly SeriesGame[]): boolean {
  return seriesWinner(games) !== null || games.length >= BEST_OF;
}

/** Number of the game being played now (1-based); BEST_OF once the series is over. */
export function gameNumber(games: readonly SeriesGame[]): number {
  return Math.min(BEST_OF, games.length + 1);
}

/** Every Pokémon used in the recorded games: unavailable for the next ones (All-Star Draft). */
export function excludedIds(games: readonly SeriesGame[]): string[] {
  const ids = new Set<string>();
  for (const g of games) for (const id of [...g.purple, ...g.orange]) ids.add(id);
  return [...ids];
}

/** True when this lineup is the one already recorded as the last game (no double reports). */
export function isRecorded(games: readonly SeriesGame[], lineup: TeamResult): boolean {
  const last = games[games.length - 1];
  if (!last) return false;
  const same = (a: readonly string[], b: readonly string[]) =>
    a.length === b.length && a.every((id, i) => id === b[i]);
  return same(last.purple, lineup.purple) && same(last.orange, lineup.orange);
}

/**
 * Records the game just played. Returns the same list when the series is already over, the
 * lineup is incomplete or it is the one already recorded.
 */
export function recordGame(
  games: readonly SeriesGame[],
  lineup: TeamResult & { modeId: string },
  winner: TeamId,
): SeriesGame[] {
  const complete = (ids: readonly (string | null | undefined)[]) =>
    ids.length > 0 && ids.every((id) => typeof id === 'string' && id.length > 0);
  if (isOver(games) || isRecorded(games, lineup)) return [...games];
  if (!complete(lineup.purple) || !complete(lineup.orange)) return [...games];
  return [
    ...games,
    {
      purple: [...lineup.purple] as string[],
      orange: [...lineup.orange] as string[],
      winner,
      modeId: lineup.modeId,
    },
  ];
}
