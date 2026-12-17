/**
 * Pokémon that have a 3D figure (characters/*.ts). Kept apart from the models so the page can know
 * it without loading three.js: when the mode's centre Pokémon is listed, its 2D artwork hides and
 * the figure stands on the podium instead.
 */
export const CHARACTER_IDS: readonly string[] = ['psyduck'];

/**
 * Those with a full figure (a back): dragging them turns them instead of swiping the stage.
 * Empty since 2026-12-17: Psyduck's only full figure came from Hunyuan3D-2, whose licence forbids
 * showing it in the EU, the UK and South Korea, so it is never published. A shape the owner
 * models (tools/blender) can take its place. Must match MODELS (index.ts).
 */
export const TURNING_IDS: readonly string[] = [];

export const hasCharacter = (id: string | null | undefined): id is string =>
  !!id && CHARACTER_IDS.includes(id);

export const turnsFigure = (id: string | null | undefined): id is string =>
  !!id && TURNING_IDS.includes(id);
