/**
 * Core domain types. Pure data — no React, no DOM.
 * Every engine (generator, balancer, animation, audio) depends only on these.
 */

export const POKEMON_ROLES = [
  'Attacker',
  'Defender',
  'All-Rounder',
  'Supporter',
  'Speedster',
] as const;
export type PokemonRole = (typeof POKEMON_ROLES)[number];

export type AttackType = 'Physical' | 'Special';
export type AttackRange = 'Melee' | 'Ranged';
export type Difficulty = 'Novice' | 'Intermediate' | 'Expert';
export type Lane = 'Top' | 'Jungle' | 'Bottom';

/** Official 5-axis rating chart published per Pokémon (scale documented in DATA_SOURCES.md). */
export interface OfficialStatChart {
  offense: number;
  endurance: number;
  mobility: number;
  scoring: number;
  support: number;
}

export type LocaleCode = 'es' | 'en' | 'pt' | 'ja' | 'fr';

export interface Pokemon {
  id: string;
  slug: string;
  name: string;
  localizedNames: Partial<Record<LocaleCode, string>>;
  role: PokemonRole;
  attackType: AttackType | null;
  attackRange: AttackRange | null;
  difficulty: Difficulty | null;
  stats: OfficialStatChart | null;
  recommendedPositions: Lane[] | null;
  dexNumber: number | null;
  releaseDate: string | null;
  /** Relative path under /pokemon/ when licensed art exists; null → generated placeholder emblem. */
  image: string | null;
  thumbnail: string | null;
  tags: string[];
  enabled: boolean;
  assetSource: string | null;
  assetLicense: string | null;
}

export interface PokemonCatalog {
  version: string;
  updatedAt: string;
  gameVersion: string | null;
  statScale: { min: number; max: number } | null;
  pokemon: Pokemon[];
}

export type CompetitionType = 'ranked' | 'tournament-regional' | 'tournament-international';

export interface CompetitiveStats {
  pokemonId: string;
  period: string;
  gameVersion: string | null;
  competitionType: CompetitionType;
  region: string | null;
  pickRate: number | null;
  banRate: number | null;
  winRate: number | null;
  /** Raw counts — used for sample-size rules. */
  picks: number | null;
  bans: number | null;
  matchesAnalyzed: number | null;
  source: string;
  updatedAt: string;
}

export interface CompetitiveSnapshot {
  id: string;
  /** Reference period key, e.g. "2026-10". Snapshots are never overwritten — new periods are added. */
  period: string;
  startDate: string;
  endDate: string;
  label: string;
  collectedAt: string;
  gameVersion: string | null;
  competitionType: CompetitionType;
  region: string | null;
  source: string;
  sourceUrl: string;
  methodology: string;
  limitations: string;
  /** Total games/matches observed in the dataset (sample size). */
  sampleSize: number | null;
  stats: CompetitiveStats[];
}

/**
 * Functional roles: what a Pokémon actually does in a match, as opposed to its official label.
 * Learned from every recorded tournament game (see docs/ALGORITHMS.md § Functional roles).
 * Order matters: it is the index order of `PokemonProfile.roles`.
 */
export const FUNCTIONAL_ROLES = ['jungle', 'tank', 'support', 'carry', 'bruiser'] as const;
export type FunctionalRole = (typeof FUNCTIONAL_ROLES)[number];

/** The functional role an official label promises (Speedster ⇒ jungle, Defender ⇒ tank, …). */
export const EXPECTED_FUNCTIONAL_ROLE: Record<PokemonRole, FunctionalRole> = {
  Speedster: 'jungle',
  Defender: 'tank',
  Supporter: 'support',
  Attacker: 'carry',
  'All-Rounder': 'bruiser',
};

export type EarlyGame = 'strong' | 'average' | 'weak';
export type FarmDependency = 'high' | 'medium' | 'low';

export interface PokemonProfile {
  /** Membership over FUNCTIONAL_ROLES (sums to 1). */
  roles: number[];
  primary: FunctionalRole;
  /** Primary functional role differs from what the official role promises. */
  pseudo: boolean;
  /** Time-decayed pro team-games behind `roles`; 0 ⇒ only the kit-based prior. */
  evidence: number;
  /** Level of the first move upgrade (power spike), from unite-db. */
  spikeLevel: number | null;
  evolutionLevels: number[];
  /** Upgrade options whose move type is a dash. */
  dashOptions: number;
  earlyGame: EarlyGame | null;
  farmDependency: FarmDependency | null;
  /** Time-decayed tournament record (half-life in the model params). */
  pro: { games: number; winRate: number | null; presence: number | null };
  /** 0..1 composite percentile of ranked win rate, pro win rate and pro presence. */
  power: number | null;
}

export interface CompositionShare {
  /** Count per FUNCTIONAL_ROLES index, e.g. [1,1,1,1,1]. */
  counts: number[];
  share: number;
}

export interface CompetitiveModel {
  version: string;
  generatedAt: string;
  params: Record<string, number | string>;
  coverage: {
    games: number;
    tournaments: number;
    firstGame: string | null;
    lastGame: string | null;
    perYear: Record<string, number>;
  };
  /** How often pro teams field each functional-role composition. */
  compositions: CompositionShare[];
  /**
   * Raw fit (likelihood ÷ best likelihood) of every real pro team, as 41 quantiles (0 %, 2.5 %, …,
   * 100 %). The app maps a lineup's fit onto this to get its coherence percentile.
   */
  coherence: { quantiles: number[] };
  pokemon: Record<string, PokemonProfile>;
}

export type TeamId = 'purple' | 'orange';
export const TEAM_SIZE = 5;
export const SLOT_COUNT = TEAM_SIZE * 2;

/** A team is an ordered list of 5 Pokémon ids (slot order matters for the reels). */
export type TeamRoster = string[];

export interface SlotRef {
  team: TeamId;
  index: number;
}

export interface LockedSlot extends SlotRef {
  pokemonId: string;
}

export type BalanceLabel = 'very-balanced' | 'balanced' | 'moderate' | 'asymmetric';

export interface BalanceComponent {
  key: BalanceComponentKey;
  /** 0..1 similarity; null when data is unavailable (weight is renormalised). */
  value: number | null;
  weight: number;
  /** Which team leads on this axis, when meaningful. */
  leader: TeamId | 'even' | null;
}

export type BalanceComponentKey =
  | 'composition'
  | 'roles'
  | 'strength'
  | 'tempo'
  /** Kit-mechanics counter pressure each team takes from the other (team-balancer/counters.ts). */
  | 'matchups'
  | 'offense'
  | 'defense'
  | 'utility'
  | 'mobility';

export type CompositionIssueCode =
  /** Two or more farm-hungry junglers: one of them is starved of jungle farm. */
  | 'jungle-conflict'
  /** Nobody who can jungle: the team concedes the jungle and the first objective fights. */
  | 'no-jungler'
  /** The same lane role twice (two tanks, two supports, two carries…). */
  | 'duplicate-role'
  /** No tank or no support at all. */
  | 'missing-role';

export interface CompositionIssue {
  code: CompositionIssueCode;
  role: FunctionalRole;
  /** Members responsible (ids). */
  ids: string[];
  /** Issues that decide early games on their own; a one-sided one caps the score. */
  critical: boolean;
}

export interface TeamCompositionReport {
  /** 0..1: share of real pro teams whose composition fits no better than this lineup. */
  coherence: number;
  /** Most likely functional role of each member in this team (index-aligned with the roster). */
  assignment: FunctionalRole[];
  issues: CompositionIssue[];
}

export interface BalanceReport {
  /** 0..100 heuristic. Not a win probability. */
  score: number;
  label: BalanceLabel;
  components: BalanceComponent[];
  /** Fraction (0..1) of the configured weight that had data behind it. */
  dataCoverage: number;
  /** Functional-role read of each team; null when no competitive model is loaded. */
  composition?: Record<TeamId, TeamCompositionReport> | null;
  /** True when a one-sided critical issue (e.g. two junglers on one team only) capped the score. */
  capped?: boolean;
}

export interface TeamResult {
  purple: TeamRoster;
  orange: TeamRoster;
}

export interface GenerationResult extends TeamResult {
  modeId: string;
  seed: string;
  catalogVersion: string;
  balance: BalanceReport;
  warnings: GenerationWarning[];
  /** Mode-specific context, e.g. the Draft Challenge rule that was drawn. */
  context: Record<string, string>;
  createdAt: string;
}

export type GenerationWarningCode =
  | 'role-template-relaxed'
  | 'cross-team-duplicates-used'
  | 'locked-outside-mode'
  | 'small-sample'
  | 'balance-fallback'
  /** No lineup free of role conflicts could be found with this pool (bans, locks, mode). */
  | 'composition-relaxed';

export interface GenerationWarning {
  code: GenerationWarningCode;
  detail?: string;
}
