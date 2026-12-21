/**
 * The winter props' atlases (public/xmas/*.webp + src/data/xmas-props.json), written by
 * `npm run build:xmas-props` from the sculptures in scripts/xmas-sculpt. Type only.
 */

/**
 * Where a sprite is in the atlas (x, y, width, height in px) and where it goes from the prop's foot
 * (left, top, width, height in design px, y down).
 */
export type SpriteRect = [number, number, number, number, number, number, number, number];
export type Point = [number, number];

export interface PropAtlas {
  file: string;
  /** The image's width and height in px. */
  size?: [number, number];
  /** Each part's sprites; `head`, `blink` and `dip` have one per pose. */
  sprites: Record<string, SpriteRect[]>;
  /** Pivots and anchors in design px from the foot; per head pose where the part rides the head. */
  points: Record<string, Point[]>;
  /** Head turns (radians) of the `head` sprites. */
  yaws?: number[];
}
