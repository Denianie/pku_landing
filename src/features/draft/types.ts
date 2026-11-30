/**
 * Tournament draft data (built by scripts/build-draft-data.ts → src/data/draft-data.json).
 * Pure types shared by the build script, the engine and the UI.
 */

export type HardCcKind =
  'stun' | 'throw' | 'sleep' | 'bind' | 'trap' | 'freeze' | 'unable_to_act' | 'shove' | 'pull';
export type CcDelivery = 'targeted' | 'skillshot' | 'area' | 'conditional';
export type MoveSlot =
  'passive' | 'basic' | 'move1' | 'move2' | 'move1-upgrade' | 'move2-upgrade' | 'unite';
export type Target = 'self' | 'ally' | 'allies';

/** One mechanic of one move, with the verbatim unite-db sentence that states it. */
export interface KitFact {
  move: string;
  slot: MoveSlot;
  /** Level at which the move is available (null: from the start / unknown). */
  level: number | null;
  evidence: string;
}
export interface HardCcFact extends KitFact {
  kind: HardCcKind;
  seconds: number | null;
  delivery: CcDelivery;
}
export interface SlowFact extends KitFact {
  percent: number | null;
  seconds: number | null;
}
export interface TargetFact extends KitFact {
  target: Target;
}
export interface MobilityFact extends KitFact {
  kind: 'dash' | 'leap' | 'teleport' | 'fly' | 'speed_buff';
}

/** Mechanics of one moveset (two chosen upgrades + base, passive, basic and Unite moves). */
export interface KitTags {
  hardCC: HardCcFact[];
  slow: SlowFact[];
  antiHeal: KitFact[];
  statDebuff: KitFact[];
  mobility: MobilityFact[];
  unstoppable: TargetFact[];
  shield: TargetFact[];
  heal: TargetFact[];
  cleanse: TargetFact[];
  untargetable: KitFact[];
  execute: KitFact[];
  wildBonus: KitFact[];
  allyBuff: KitFact[];
}

export const AXES = ['burst', 'sustain', 'cc', 'mobility', 'secure'] as const;
export type Axis = (typeof AXES)[number];
export type AxisValues = Record<Axis, number>;

export interface Moveset {
  /** unite-db build name (cleaned) or "<move 1> / <move 2>". */
  name: string;
  /** unite-db lane label, e.g. "Path Support", "Center Damage". */
  lane: string | null;
  moves: [string, string];
  /** Unlock level of each chosen upgrade. */
  unlock: [number | null, number | null];
  /** Per-Pokémon contribution to the composition thermometer (0–1 roster-normalised). */
  axes: AxisValues;
  /** unite-db's suggested held items and battle item (English names), when listed. */
  held: string[];
  battle: string | null;
}

export interface DraftPokemon {
  /** Recency-weighted share of pro teams that picked it (0–1, the draft prior). */
  pickShare: number;
  /** Where the prior comes from: pro games, or ranked pick rate when it has (almost) none. */
  priorSource: 'pro' | 'ranked' | 'floor';
  /** Rates in % over pro games after release (null when the sample is too small). */
  pickRate: number | null;
  banRate: number | null;
  presence: number | null;
  /** Recency-weighted pro games. */
  games: number;
  winRate: number | null;
  /** Same-team association lift with partners (pros draft them together), sparse. */
  syn: Record<string, number>;
  /** Raw pro games behind each same-team lift (same keys as `syn`). */
  synN: Record<string, number>;
  /** Game8 "Best Lanes" stars (community guide, 1–5), or null. */
  lanes: { top: number; jungle: number; bottom: number } | null;
  /** How much more often pros field Y against this Pokémon than chance, sparse (Y → lift). */
  answeredBy: Record<string, number>;
  range: 'Melee' | 'Ranged' | null;
  damage: 'Physical' | 'Special' | null;
  officialRole: string;
  /** Official 0–5 chart. */
  stats: { offense: number; endurance: number; mobility: number; scoring: number; support: number };
  /** From the competitive model: functional-role membership (jungle, tank, support, carry, bruiser). */
  roles: number[];
  earlyGame: 'strong' | 'average' | 'weak' | null;
  farmDependency: 'high' | 'medium' | 'low' | null;
  spikeLevel: number | null;
  evolutionLevels: number[];
  /** unite-db Unite Move level. */
  uniteLevel: number | null;
  /** Every annotated mechanic of every move; a moveset keeps the base/passive/basic/Unite facts
   *  plus those of its two upgrades (see setTags). */
  kit: KitTags;
  sets: Moveset[];
  /** Mechanics notes as written by guides (English), when researched. */
  powerSpikes: string | null;
}

export interface PatchChange {
  dir: 'buff' | 'nerf' | 'adjust';
  es: string;
  en: string;
}

export interface DraftBacktest {
  cut: string;
  testGames: number;
  /** Predicting the hidden 5th pick of a pro team (top-5 hit rate, %). */
  completeTop5: { model: number; popularity: number };
  completeTop1: { model: number; popularity: number };
  /** Predicting the opposing team's picks from one side's picks (precision@5, %). */
  response: { model: number; popularity: number };
  /** Game-winner accuracy (%) from pro win-rate signals: documents why they are not used. */
  outcome: { strength: number; synergy: number; matchups: number };
}

/** Out-of-sample check of the team score (real pro teams against random role-valid teams). */
export interface TeamEval {
  cut: string;
  teams: number;
  negatives: number;
  /** Mean percentile (0–100) of a real team among random teams drawn by popularity. */
  percentileByPopularity: { model: number; popularity: number };
  /** Same, against uniformly random role-valid teams. */
  percentileUniform: { model: number; popularity: number };
  /** Winner accuracy of the score difference on decided test games (50 = chance). */
  winnerAccuracy: number;
}

export interface DraftData {
  version: string;
  generatedAt: string;
  params: Record<string, number>;
  coverage: { games: number; firstGame: string; lastGame: string; tournaments: number };
  backtest: DraftBacktest | null;
  patch: { name: string; date: string; source: string; changes: Record<string, PatchChange> };
  /** Quantiles (0..1 step 0.1) of pro team totals per axis, to read a team's bar as a percentile. */
  teamAxes: Record<Axis, number[]>;
  /** Role compositions of pro teams (share ≥ 0.5 %), from the competitive model. */
  compositions: { counts: number[]; share: number }[];
  /** Quantiles (0..1 step 0.05) of the team-finder additive score over pro teams since 2025-06. */
  teamScoreQuantiles: number[];
  teamEval: TeamEval | null;
  /** Pokémon whose kit annotation is missing (the UI says so). */
  unannotated: string[];
  pokemon: Record<string, DraftPokemon>;
}
