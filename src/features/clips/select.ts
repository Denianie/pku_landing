import type { Mission } from '@/features/teams/coach';
import { CLIP_EVENTS, type Clip, type ClipData, type ClipKind } from './types';

/** Picks which clips to show (pure). Order: wanted kind, then event level, then confidence. */

const eventRank = (c: Clip) => CLIP_EVENTS.indexOf(c.event);

/** Kinds that show something close to the wanted one, best first. */
const NEAR: Record<ClipKind, readonly ClipKind[]> = {
  engage: ['engage', 'front', 'damage', 'secure', 'peel', 'lane'],
  front: ['front', 'engage', 'peel', 'damage', 'secure', 'lane'],
  damage: ['damage', 'secure', 'engage', 'front', 'peel', 'lane'],
  peel: ['peel', 'front', 'engage', 'secure', 'damage', 'lane'],
  secure: ['secure', 'damage', 'engage', 'front', 'peel', 'lane'],
  lane: ['lane', 'front', 'engage', 'damage', 'peel', 'secure'],
  mistake: ['mistake'],
};

const order = (want: ClipKind | null) => (a: Clip, b: Clip) => {
  const near = want ? NEAR[want] : null;
  const pos = (c: Clip) => {
    if (!near) return c.kind === 'mistake' ? 1 : 0;
    const i = near.indexOf(c.kind);
    return i < 0 ? 99 : i;
  };
  return (
    pos(a) - pos(b) ||
    (a.confidence === b.confidence ? 0 : a.confidence === 'high' ? -1 : 1) ||
    eventRank(a) - eventRank(b) ||
    a.id.localeCompare(b.id)
  );
};

/** Every clip of a Pokémon, the ones closest to `want` first; mistakes always last. */
export function clipsOf(data: ClipData, pokemon: string, want: ClipKind | null = null): Clip[] {
  return data.clips.filter((c) => c.pokemon === pokemon).sort(order(want));
}

/** A clip of somebody else doing this mission, for Pokémon without a verified clip. */
export function clipOfMission(
  data: ClipData,
  mission: Mission,
  prefer: readonly string[] = [],
): Clip | null {
  const list = data.clips.filter((c) => c.kind === mission);
  const rank = (c: Clip) => {
    const i = prefer.indexOf(c.pokemon);
    return i < 0 ? prefer.length : i;
  };
  return [...list].sort((a, b) => rank(a) - rank(b) || order(mission)(a, b))[0] ?? null;
}

/** Clips that illustrate one section of the Buzzwole guide. */
export function clipsOfTopic(data: ClipData, pokemon: string, topic: string): Clip[] {
  return data.clips
    .filter((c) => c.pokemon === pokemon && c.topics?.includes(topic))
    .sort(order(null));
}

export const youtubeUrl = (c: Clip) =>
  `https://www.youtube.com/watch?v=${c.video}&t=${Math.max(0, c.start)}s`;

/** 75 → "1:15". */
export const clock = (s: number) =>
  `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;
