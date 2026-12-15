import { catalog, compositionModel, generator } from '@/services/data';
import type { ModeId } from '@/features/team-generator/modes';
import { stageCast, type StageCast } from './cast';

const casts = new Map<ModeId, StageCast>();

/** Each mode's stage cast, computed once (the stage and the machine's host Pokémon share it). */
export function castOf(id: ModeId): StageCast {
  let c = casts.get(id);
  if (!c) {
    c = stageCast(id, { catalog, model: compositionModel, generator });
    casts.set(id, c);
  }
  return c;
}
