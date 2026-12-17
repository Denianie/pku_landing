import { CENTER } from '@/features/hero/stage';
import type { ModelSpec } from './model';
import type { ReliefSpec } from './relief';

/**
 * Every 3D figure by Pokémon id: a relief of its official UNITE render (relief.ts), the size of
 * the 2D centre piece it stands in for. Must match CHARACTER_IDS (ids.ts; checked by the tests).
 * The relief is also the fallback of a full figure that fails to load.
 */
export const RELIEFS: Record<string, ReliefSpec> = {
  psyduck: { id: 'psyduck', box: CENTER.w, depth: 0.24 },
};

/**
 * Full 3D figures (model.ts, `public/pokemon/3d/<id>.fig`, built by `npm run build:figure3d`):
 * they have a back and the visitor can turn them. Must match TURNING_IDS (ids.ts). None for now
 * (see TURNING_IDS): an entry looks like `psyduck: { id: 'psyduck', box: CENTER.w }`.
 */
export const MODELS: Record<string, ModelSpec> = {};
