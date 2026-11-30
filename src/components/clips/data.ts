import raw from '@/data/clips.json';
import type { ClipData } from '@/features/clips/types';

/** Loaded only with the competitive teams chunk. */
export const clips = raw as unknown as ClipData;
