import type { CompetitiveSnapshot, CompetitiveStats, Pokemon } from '@/types/domain';

export interface CompetitiveThresholds {
  /** Minimum Pokémon with ranked data for ranked-based modes. */
  minRankedPokemon: number;
  /** Minimum games across all tournament snapshots in the period. */
  minTournamentGames: number;
  /** A Pokémon must have been released this many days before an event to count as eligible. */
  eligibilityGraceDays: number;
}

export const DEFAULT_THRESHOLDS: CompetitiveThresholds = {
  minRankedPokemon: 30,
  minTournamentGames: 40,
  eligibilityGraceDays: 0,
};

export interface PresenceEntry {
  pokemonId: string;
  /** Presence = pick share + ban share, in percent of games. */
  presence: number;
  picks: number | null;
  bans: number | null;
  games: number | null;
}

const DAY_MS = 86_400_000;

/**
 * Read-only view over versioned competitive snapshots. Never fabricates values:
 * a Pokémon without a data row is "unknown" — not "zero presence".
 */
export class CompetitiveDataService {
  readonly snapshots: readonly CompetitiveSnapshot[];
  readonly period: string;
  /** Period whose tournament snapshots feed tournament modes (defaults to `period`). */
  readonly tournamentPeriod: string;
  private readonly thresholds: CompetitiveThresholds;

  constructor(
    snapshots: readonly CompetitiveSnapshot[],
    period: string,
    thresholds = DEFAULT_THRESHOLDS,
    tournamentPeriod: string = period,
  ) {
    this.snapshots = snapshots;
    this.period = period;
    this.tournamentPeriod = tournamentPeriod;
    this.thresholds = thresholds;
  }

  periods(): string[] {
    return [...new Set(this.snapshots.map((s) => s.period))].sort();
  }

  /** The most recent ranked snapshot of the active period (weekly snapshots may share a month). */
  rankedSnapshot(): CompetitiveSnapshot | null {
    let best: CompetitiveSnapshot | null = null;
    for (const s of this.snapshots) {
      if (s.period !== this.period || s.competitionType !== 'ranked') continue;
      if (!best || s.endDate > best.endDate) best = s;
    }
    return best;
  }

  tournamentSnapshots(): CompetitiveSnapshot[] {
    return this.snapshots.filter(
      (s) => s.period === this.tournamentPeriod && s.competitionType !== 'ranked',
    );
  }

  private rankedRow(pokemonId: string): CompetitiveStats | null {
    return this.rankedSnapshot()?.stats.find((r) => r.pokemonId === pokemonId) ?? null;
  }

  hasRankedData(): boolean {
    const snap = this.rankedSnapshot();
    if (!snap) return false;
    const usable = snap.stats.filter((r) => r.pickRate !== null).length;
    return usable >= this.thresholds.minRankedPokemon;
  }

  tournamentGames(): number {
    return this.tournamentSnapshots().reduce((sum, s) => sum + (s.sampleSize ?? 0), 0);
  }

  hasTournamentData(): boolean {
    return this.tournamentGames() >= this.thresholds.minTournamentGames;
  }

  rankedWinRate(pokemonId: string): number | null {
    return this.rankedRow(pokemonId)?.winRate ?? null;
  }

  /** pickRate + banRate (percent). null when the Pokémon has no row or no pick rate. */
  rankedPresence(pokemonId: string): number | null {
    const row = this.rankedRow(pokemonId);
    if (!row || row.pickRate === null) return null;
    return row.pickRate + (row.banRate ?? 0);
  }

  /**
   * Aggregated tournament presence over every event in the period where the Pokémon was eligible.
   * Eligible + absent from the stats table ⇒ 0 picks / 0 bans (a real observation).
   * Not yet released at the event ⇒ excluded from that event's denominator.
   */
  tournamentPresence(pokemon: Pokemon): PresenceEntry | null {
    let picks = 0;
    let bans = 0;
    let games = 0;
    for (const snap of this.tournamentSnapshots()) {
      if (!snap.sampleSize) continue;
      if (!this.isEligible(pokemon, snap)) continue;
      const row = snap.stats.find((r) => r.pokemonId === pokemon.id);
      picks += row?.picks ?? 0;
      bans += row?.bans ?? 0;
      games += snap.sampleSize;
    }
    if (games === 0) return null;
    return { pokemonId: pokemon.id, presence: ((picks + bans) / games) * 100, picks, bans, games };
  }

  isEligible(pokemon: Pokemon, snap: CompetitiveSnapshot): boolean {
    if (!pokemon.releaseDate) return false; // unknown release ⇒ can't assert eligibility
    const release = Date.parse(pokemon.releaseDate);
    const start = Date.parse(snap.startDate);
    return release + this.thresholds.eligibilityGraceDays * DAY_MS <= start;
  }

  /** Pokémon sorted by ranked presence, descending. Only those with data. */
  rankedRanking(pool: readonly Pokemon[]): PresenceEntry[] {
    const out: PresenceEntry[] = [];
    for (const p of pool) {
      const presence = this.rankedPresence(p.id);
      if (presence === null) continue;
      out.push({ pokemonId: p.id, presence, picks: null, bans: null, games: null });
    }
    return out.sort((a, b) => b.presence - a.presence || a.pokemonId.localeCompare(b.pokemonId));
  }

  tournamentRanking(pool: readonly Pokemon[]): PresenceEntry[] {
    const out: PresenceEntry[] = [];
    for (const p of pool) {
      const entry = this.tournamentPresence(p);
      if (entry) out.push(entry);
    }
    return out.sort((a, b) => b.presence - a.presence || a.pokemonId.localeCompare(b.pokemonId));
  }
}
