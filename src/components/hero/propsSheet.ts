import type { PropAtlas, SpriteRect } from '@/features/hero/xmasSprites';

/**
 * A prop's sprites prepared once for the size they are shown at: scaled down, and each with the thin
 * coloured outline the official artwork has around its figures (ochre at the top, brown at the foot)
 * as a separate, slightly larger silhouette. Drawing first every part's silhouette and then every
 * part gives one outline around the whole figure, however its parts move, for the price of a few
 * `drawImage` calls a frame.
 */

/** Room around a sprite for its outline (design px). */
const PAD = 2.5;
/** Prepared a little larger than shown, so turned and stretched parts stay sharp. */
const SPARE = 1.25;

export interface OutlineStyle {
  /** Its width, and the figure's height for its colours (design px). */
  width: number;
  tall: number;
  /** Fades out at the foot: snow and trunks melt into the snowy floor; hooves stand on it. */
  melts: boolean;
  /**
   * Design px above its foot where the figure is snow lying on the floor's snow (the snowman's base,
   * owner 2026-12-21: «que se vea que se junta con la nieve en el suelo»): the outline fades out over
   * the 20 px above it and is gone below, and the figure itself fades out from 9 px above its foot to
   * 10 px under it, so the base reads as one with the snowy floor.
   */
  sinks?: number;
  /** Its colours at the top and at the foot; the artwork's ochre and brown by default. */
  ink?: readonly [top: string, foot: string];
}

export interface Sheet {
  /** The canvas px per design px it was made for. */
  scale: number;
  /** Draws a sprite's outline or the sprite itself where it goes. */
  paint(g: CanvasRenderingContext2D, layer: Layer, sprite: SpriteRect): void;
  /** The same in horizontal slices that `bend` moves: from a height to where that slice goes. */
  slices(
    g: CanvasRenderingContext2D,
    layer: Layer,
    sprite: SpriteRect,
    n: number,
    bend: (y: number) => readonly [dx: number, y: number],
  ): void;
  /** Draws `a` and `b` blended exactly (premultiplied), `f` of the way to `b`. */
  blend(g: CanvasRenderingContext2D, a: SpriteRect, b: SpriteRect, f: number): void;
}
/** `both`: outline and art in one image, for a figure of a single piece. */
export type Layer = 'line' | 'art' | 'both';

const canvasOf = (w: number, h: number) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.ceil(w));
  c.height = Math.max(1, Math.ceil(h));
  return c;
};

/** Sprites that are patches on another one: they never need an outline. */
const INNER = new Set(['blink', 'shadow']);

export function makeSheet(
  atlas: PropAtlas,
  image: CanvasImageSource,
  scale: number,
  style: OutlineStyle,
): Sheet {
  const res = Math.min(2, scale * SPARE); // the atlas has 2 px per design px
  const [inkTop, inkFoot] = style.ink ?? ['#c98a2e', '#683a22'];
  const list = Object.entries(atlas.sprites)
    .filter(([key]) => key !== 'shadow')
    .flatMap(([key, run]) => run.map((sprite) => ({ sprite, outlined: !INNER.has(key) })))
    .sort((a, b) => b.sprite[7] - a.sprite[7]);

  // cells in rows: [x, y, w, h] in the sheet, then where it goes in design px
  const pad = Math.ceil(PAD * res);
  const cells = new Map<SpriteRect, SpriteRect>();
  const area = list.reduce(
    (s, { sprite: r }) => s + (r[6] * res + 2 * pad) * (r[7] * res + 2 * pad),
    0,
  );
  const limit = Math.max(
    Math.sqrt(area) * 1.15,
    ...list.map(({ sprite: r }) => r[6] * res + 2 * pad),
  );
  let x = 0;
  let y = 0;
  let row = 0;
  let width = 0;
  for (const { sprite: r } of list) {
    const w = Math.ceil(r[6] * res) + 2 * pad;
    const h = Math.ceil(r[7] * res) + 2 * pad;
    if (x + w > limit + 1) {
      x = 0;
      y += row;
      row = 0;
    }
    cells.set(r, [x, y, w, h, r[4] - pad / res, r[5] - pad / res, w / res, h / res]);
    x += w;
    width = Math.max(width, x);
    row = Math.max(row, h);
  }
  const height = y + row;
  const art = canvasOf(width, height);
  const line = canvasOf(width, height);
  const a = art.getContext('2d')!;
  const l = line.getContext('2d')!;
  a.imageSmoothingQuality = 'high';
  l.imageSmoothingQuality = 'high';
  const r8 = Math.max(0.9 * SPARE, style.width * res);
  for (const { sprite: r, outlined } of list) {
    const c = cells.get(r)!;
    const at = [c[0] + pad, c[1] + pad, r[6] * res, r[7] * res] as const;
    a.drawImage(image, r[0], r[1], r[2], r[3], ...at);
    const down = (v: number) => c[1] + (v - c[5]) * res;
    if (style.sinks) {
      // its edge on the floor fades into the floor's snow
      a.save();
      a.beginPath();
      a.rect(c[0], c[1], c[2], c[3]);
      a.clip();
      const fade = a.createLinearGradient(0, down(-9), 0, down(10));
      fade.addColorStop(0, '#000');
      fade.addColorStop(1, '#0000');
      a.globalCompositeOperation = 'destination-in';
      a.fillStyle = fade;
      a.fillRect(c[0], c[1], c[2], c[3]);
      a.restore();
    }
    if (!outlined) continue;
    l.save();
    l.beginPath();
    l.rect(c[0], c[1], c[2], c[3]);
    l.clip();
    for (let i = 0; i < 12; i++) {
      const t = (i / 12) * Math.PI * 2;
      l.drawImage(art, ...at, at[0] + Math.cos(t) * r8, at[1] + Math.sin(t) * r8, at[2], at[3]);
    }
    const ink = l.createLinearGradient(0, down(-style.tall), 0, down(14));
    ink.addColorStop(0.08, inkTop);
    if (style.sinks) {
      // (offsets along the gradient, from the top of the figure to 14 px under its foot)
      const at = (v: number) => Math.min(1, Math.max(0, (v + style.tall) / (style.tall + 14)));
      const full = at(-style.sinks - 20);
      ink.addColorStop(Math.min(0.84, full), inkFoot);
      ink.addColorStop(full, inkFoot);
      ink.addColorStop(at(-style.sinks), `${inkFoot}00`);
      ink.addColorStop(1, `${inkFoot}00`);
    } else {
      ink.addColorStop(0.84, inkFoot);
      ink.addColorStop(0.93, inkFoot);
      ink.addColorStop(1, style.melts ? `${inkFoot}00` : inkFoot);
    }
    l.globalCompositeOperation = 'source-in';
    l.fillStyle = ink;
    l.fillRect(c[0], c[1], c[2], c[3]);
    l.restore();
  }
  let merged: HTMLCanvasElement | null = null;
  const of = (layer: Layer) => {
    if (layer === 'line') return line;
    if (layer === 'art') return art;
    if (!merged) {
      merged = canvasOf(width, height);
      const m = merged.getContext('2d')!;
      m.drawImage(line, 0, 0);
      m.drawImage(art, 0, 0);
    }
    return merged;
  };

  const mix = canvasOf(1, 1);
  const mixCtx = mix.getContext('2d')!;
  return {
    scale,
    paint(g, layer, sprite) {
      const c = cells.get(sprite)!;
      g.drawImage(of(layer), c[0], c[1], c[2], c[3], c[4], c[5], c[6], c[7]);
    },
    slices(g, layer, sprite, n, bend) {
      const c = cells.get(sprite)!;
      const from = of(layer);
      for (let i = 0; i < n; i++) {
        const top = Math.round((i / n) * c[3]);
        const rows = Math.round(((i + 1) / n) * c[3]) - top;
        const [x0, y0] = bend(c[5] + top / res);
        const [x1, y1] = bend(c[5] + (top + rows) / res);
        const tall = Math.max(0.01, y1 - y0);
        // each slice leans towards the next, so the edges stay smooth; a hair taller, so no gap shows
        g.save();
        g.transform(1, 0, (x1 - x0) / tall, 1, c[4] + x0, y0);
        g.drawImage(from, c[0], c[1] + top, c[2], rows, 0, 0, c[6], tall + 0.4);
        g.restore();
      }
    },
    blend(g, first, second, f) {
      const p = cells.get(first)!;
      const q = cells.get(second)!;
      if (mix.width !== p[2] || mix.height !== p[3]) {
        mix.width = p[2];
        mix.height = p[3];
      }
      mixCtx.globalCompositeOperation = 'copy';
      mixCtx.globalAlpha = 1 - f;
      mixCtx.drawImage(art, p[0], p[1], p[2], p[3], 0, 0, p[2], p[3]);
      mixCtx.globalCompositeOperation = 'lighter';
      mixCtx.globalAlpha = f;
      mixCtx.drawImage(art, q[0], q[1], q[2], q[3], 0, 0, p[2], p[3]);
      g.drawImage(mix, p[4], p[5], p[6], p[7]);
    },
  };
}
