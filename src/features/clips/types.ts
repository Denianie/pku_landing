import type { Mission } from '@/features/teams/coach';

/** What a tournament clip shows: one of the coach's missions, a lane play, or a mistake to avoid. */
export const CLIP_KINDS = [
  'engage',
  'front',
  'damage',
  'peel',
  'secure',
  'lane',
  'mistake',
] as const;
export type ClipKind = (typeof CLIP_KINDS)[number];

export const CLIP_EVENTS = [
  'worlds26',
  'naic26',
  'euic26',
  'puacl26',
  'laic26',
  'regional26',
  'latam26',
  'europe26',
] as const;
export type ClipEvent = (typeof CLIP_EVENTS)[number];

export const CLIP_STAGES = [
  'final',
  'semifinal',
  'quarterfinal',
  'top16',
  'bracket',
  'group',
  'league',
] as const;
export type ClipStage = (typeof CLIP_STAGES)[number];

export interface LocalText {
  es: string;
  en: string;
}

export interface ClipMoment extends LocalText {
  /** Absolute second in the broadcast. */
  t: number;
}

/**
 * A stretch of an official tournament broadcast on YouTube. Nothing is re-hosted: only the video id,
 * the two marks and our own description are stored (docs/research/clips/README.md).
 */
export interface Clip {
  id: string;
  pokemon: string;
  kind: ClipKind;
  video: string;
  start: number;
  end: number;
  lang: 'en' | 'es' | 'ja' | 'pt';
  event: ClipEvent;
  stage: ClipStage;
  /** Left (purple) team first, as shown in the broadcast overlay. */
  teams: [string, string];
  game: number | null;
  team: string;
  /** Colour of that team's bars on screen. */
  color: 'purple' | 'orange';
  replay: boolean;
  moments: ClipMoment[];
  see: LocalText;
  confidence: 'high' | 'medium';
  /** Where the pick was confirmed: Liquipedia's line-up, or only the broadcast overlay. */
  pick: 'liquipedia' | 'broadcast';
  /** Sections of the Buzzwole guide this clip illustrates. */
  topics?: string[];
}

export interface ClipData {
  generatedAt: string;
  /** Day the embeds were last checked with YouTube's oEmbed endpoint; null if never online. */
  checkedAt: string | null;
  videos: Record<string, { title: string; channel: string }>;
  clips: Clip[];
}

export const isMission = (k: ClipKind): k is Mission => k !== 'lane' && k !== 'mistake';
