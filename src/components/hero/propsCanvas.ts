import { createPropsActor, type PropsPose } from '@/features/hero/propsPose';
import { mixColor, PROP_BOX, type PropName } from '@/features/hero/xmas';
import type { Point, SpriteRect } from '@/features/hero/xmasSprites';
import { ATLAS, imageOf } from './propsAtlas';
import { makeSheet, type Layer, type OutlineStyle, type Sheet } from './propsSheet';

/**
 * Draws the winter props of the current slide (canvases: XmasProps.tsx) from their sculpted sprites
 * (public/xmas, `npm run build:xmas-props`) in the pose that features/hero/propsPose.ts gives each
 * frame, driven by the blizzard's loop so the whole scene shares one clock and one wind. The head
 * turns are real 3D renders, blended between neighbours; the arms, ears and tail turn about their
 * joints; the scarf and the firs bend in thin slices, like cloth and wood. Each figure is drawn in
 * two passes, its outline and then itself (propsSheet.ts). The shadow on the snow takes the mode's
 * tone.
 */

export interface PropsView {
  /** Pixels per design px of the stage frame, and the device pixel ratio to draw at. */
  resize(unit: number, dpr: number): void;
  setColor(slide: string): void;
  update(t: number, dt: number, wind: number, pointer: { x: number; y: number } | null): void;
  /** Reduced motion: one calm pose, drawn as soon as the images are there. */
  still(): void;
  /** The visitor has been away (components/hero/visitor.ts): stand in the calm pose until `false`. */
  rest(on: boolean): void;
  tap(x: number, y: number): boolean;
  cheer(): void;
}

const INK = '#2A1B44';
const OUTLINE: Record<PropName, OutlineStyle> = {
  // its base is snow on the floor's snow: no outline there (propsSheet.ts `sinks`)
  snowman: { width: 1.25, tall: 205, melts: true, sinks: 12 },
  reindeer: { width: 1.2, tall: 172, melts: false },
  fir: { width: 1, tall: 155, melts: true },
};
/** An outline first, then what it surrounds. */
const PASSES = ['line', 'art'] as const satisfies readonly Layer[];

/** The last sheet made for each size, shared by the slides (a mode change makes none). */
const sheets = new Map<string, Sheet>();
const sheetOf = (name: PropName, image: ImageBitmap, scale: number) => {
  const key = `${name} ${scale.toFixed(3)}`;
  let s = sheets.get(key);
  if (!s) {
    if (sheets.size >= 8) sheets.delete(sheets.keys().next().value!); // sizes of old windows
    s = makeSheet(ATLAS[name], image, scale, OUTLINE[name]);
    sheets.set(key, s);
  }
  return s;
};

interface Stand {
  name: PropName;
  index: number;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  image: ImageBitmap | null;
  sheet: Sheet | null;
  shadow: HTMLCanvasElement | null;
  /** Canvas px per design px of the prop. */
  scale: number;
}

/** Draws `f` turned about a point of the prop. */
const joint = (g: CanvasRenderingContext2D, p: Point, angle: number, f: () => void) => {
  g.save();
  g.translate(p[0], p[1]);
  g.rotate(angle);
  g.translate(-p[0], -p[1]);
  f();
  g.restore();
};

/** A list of points at a fractional place. */
const between = (list: Point[], at: number): Point => {
  const i = Math.max(0, Math.min(list.length - 1, Math.floor(at)));
  const a = list[i]!;
  const b = list[Math.min(list.length - 1, i + 1)]!;
  const f = at - i;
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f];
};

/** Which head sprite (fractional) shows a turn. */
const turnOf = (yaws: number[], look: number) =>
  Math.max(0, Math.min(yaws.length - 1, (look - yaws[0]!) / (yaws[1]! - yaws[0]!)));

/** A run of poses at a fractional place: one sprite, or two blended on the way to the next. */
const pose = (
  g: CanvasRenderingContext2D,
  s: Sheet,
  layer: Layer,
  run: SpriteRect[],
  at: number,
) => {
  const i = Math.max(0, Math.min(run.length - 1, Math.floor(at)));
  const a = run[i]!;
  const b = run[Math.min(run.length - 1, i + 1)]!;
  // a short dissolve halfway: each pose stays sharp most of the way
  const d = Math.max(0, Math.min(1, (at - i - 0.34) / 0.32));
  const f = d * d * (3 - 2 * d);
  if (f < 0.02 || a === b) return s.paint(g, layer, a);
  if (f > 0.98) return s.paint(g, layer, b);
  if (layer === 'art') return s.blend(g, a, b, f);
  s.paint(g, layer, f < 0.5 ? a : b);
};

/** A soft round puff of breath. */
const makePuff = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  grad.addColorStop(0, 'rgba(255,255,255,0.9)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.45)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 32, 32);
  return c;
};

export function createPropsView(
  root: HTMLElement,
  narrow: () => boolean,
  color: string,
): PropsView {
  const actor = createPropsActor();
  const puff = makePuff();
  let slide = color;
  let calm = false;
  let unit = 1;
  let dpr = 1;
  let settling = 0;

  const stands: Stand[] = [...root.querySelectorAll<HTMLCanvasElement>('canvas[data-prop]')].map(
    (canvas) => ({
      name: canvas.dataset.prop as PropName,
      index: Number(canvas.dataset.index ?? 0),
      canvas,
      ctx: canvas.getContext('2d')!,
      image: null,
      sheet: null,
      shadow: null,
      scale: 1,
    }),
  );

  const tint = (s: Stand) => {
    const r = ATLAS[s.name].sprites.shadow?.[0];
    if (!s.image || !r) return;
    const c = document.createElement('canvas');
    c.width = r[2];
    c.height = r[3];
    const g = c.getContext('2d')!;
    g.drawImage(s.image, r[0], r[1], r[2], r[3], 0, 0, r[2], r[3]);
    g.globalCompositeOperation = 'source-in';
    g.fillStyle = mixColor(slide, INK, 0.5);
    g.fillRect(0, 0, r[2], r[3]);
    s.shadow = c;
  };

  const visible = (s: Stand) => !narrow() || s.canvas.dataset.wideOnly === undefined;
  const fit = (s: Stand) => {
    const b = PROP_BOX[s.name];
    const k = Number(s.canvas.style.getPropertyValue(narrow() ? '--nk' : '--pk')) || 1;
    s.scale = unit * dpr * k;
    const w = Math.max(1, Math.round(b.w * s.scale));
    const h = Math.max(1, Math.round(b.h * s.scale));
    if (s.canvas.width !== w || s.canvas.height !== h) {
      s.canvas.width = w;
      s.canvas.height = h;
    }
  };
  /** Sheets for the size shown now. A window being resized keeps the last ones until it rests. */
  const prepare = () => {
    for (const s of stands)
      if (s.image && visible(s) && s.sheet?.scale !== s.scale)
        s.sheet = sheetOf(s.name, s.image, s.scale);
    if (calm) drawAll(rest());
  };
  const rest = () => actor.update(0.6, 0, 40, null, narrow());
  const load = (s: Stand) => {
    if (s.image || !visible(s)) return;
    void imageOf(s.name)
      .then((image) => {
        s.image = image;
        s.sheet = sheetOf(s.name, image, s.scale);
        tint(s);
        s.canvas.dataset.ready = '';
        if (calm) drawOne(s, rest());
      })
      .catch(() => undefined); // the scene stays without that prop
  };

  /** Clears the prop and draws its shadow; from here on, design px from its foot. */
  const begin = (s: Stand, hop: number) => {
    const { ctx: g, scale } = s;
    const b = PROP_BOX[s.name];
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, s.canvas.width, s.canvas.height);
    g.setTransform(scale, 0, 0, scale, -b.x * scale, -b.y * scale);
    const r = ATLAS[s.name].sprites.shadow?.[0];
    if (s.shadow && r) {
      // higher up, the shadow shrinks and fades
      const far = Math.min(1, hop / 60);
      g.save();
      g.globalAlpha = 0.8 * (1 - 0.55 * far);
      g.scale(1 - 0.18 * far, 1 - 0.18 * far);
      g.drawImage(s.shadow, r[4], r[5], r[6], r[7]);
      g.restore();
    }
    return g;
  };
  const body = (
    g: CanvasRenderingContext2D,
    p: { hop: number; sx: number; sy: number; lean: number },
  ) => {
    g.translate(0, -p.hop);
    g.rotate(p.lean);
    g.scale(p.sx, p.sy);
  };

  const drawSnowman = (s: Stand, sheet: Sheet, p: PropsPose['snowman']) => {
    const { sprites: sp, points, yaws } = ATLAS.snowman;
    const g = begin(s, p.hop);
    body(g, p);
    // closed eyes exist for each turn, not in between
    let at = turnOf(yaws!, p.look);
    if (p.shut) at = Math.round(at);
    const home = points.bobble![(yaws!.length - 1) / 2]!;
    const top = between(points.bobble!, at);

    // the scarf's tail hangs as a chain, each link a little more lifted than the one above
    const r = sp.scarf![0]!;
    const knot = points.scarf![0]!;
    const links = 32;
    const from = r[5] - 4;
    const link = (r[7] + 8) / links;
    const chain: [number, number][] = [[0, from]];
    for (let i = 0; i < links; i++) {
      const down = Math.max(0, (from + i * link - knot[1]) / (r[5] + r[7] - knot[1]));
      const angle =
        p.scarf * (0.25 + 0.75 * down) * Math.min(1, down * 4) +
        Math.sin(down * 5.5 - p.ripple) * 0.28 * down;
      const [x, y] = chain[i]!;
      chain.push([x + Math.sin(angle) * link, y + Math.cos(angle) * link]);
    }
    const hang = (y: number) => between(chain, Math.max(0, (y - from) / link));

    for (const layer of PASSES) {
      const draw = (r: SpriteRect) => sheet.paint(g, layer, r);
      joint(g, points['arm-l']![0]!, p.armL, () => draw(sp['arm-l']![0]!));
      joint(g, points['arm-r']![0]!, -p.armR, () => draw(sp['arm-r']![0]!));
      draw(sp.body![0]!);
      pose(g, sheet, layer, sp.head!, at);
      if (p.shut && layer === 'art') draw(sp.blink![at]!);
      g.save();
      g.translate(top[0] - home[0], top[1] - home[1]);
      joint(g, [home[0] - 4, home[1] - 10], p.bobble, () => draw(sp.bobble![0]!));
      g.restore();
      sheet.slices(g, layer, r, 16, hang);
    }
  };

  const drawReindeer = (s: Stand, sheet: Sheet, p: PropsPose['reindeer']) => {
    const { sprites: sp, points, yaws } = ATLAS.reindeer;
    const turns = yaws!.length;
    const forward = yaws!.findIndex((y) => Math.abs(y) < 1e-6);
    const g = begin(s, p.hop);
    g.save();
    body(g, p);
    // the head's pose: a step of the way down to the snow, or a turn
    const dipping = p.dip > 0.005;
    const run = dipping ? [sp.head![forward]!, ...sp.dip!] : sp.head!;
    let at = dipping ? p.dip * sp.dip!.length : turnOf(yaws!, p.look);
    const shut = p.shut && !dipping;
    if (shut) at = Math.round(at);
    const anchor = (key: string): Point => {
      const list = points[key]!; // one per turn, then one per dip
      return between(dipping ? [list[forward]!, ...list.slice(turns)] : list.slice(0, turns), at);
    };
    const near = Math.round(at);
    const own = !dipping ? near : near === 0 ? forward : turns + near - 1;
    /** An ear: its sprite for the nearest pose, carried by the head in between and flicked. */
    const ear = (layer: Layer, key: 'ear-l' | 'ear-r', flick: number) => {
      const base = points[key]![own]!;
      const now = anchor(key);
      g.save();
      g.translate(now[0] - base[0], now[1] - base[1]);
      joint(g, base, flick, () => sheet.paint(g, layer, sp[key]![own]!));
      g.restore();
    };
    for (const layer of PASSES) {
      joint(g, points.tail![0]!, p.tail, () => sheet.paint(g, layer, sp.tail![0]!));
      sheet.paint(g, layer, sp.body![0]!);
      ear(layer, 'ear-r', p.earR);
      pose(g, sheet, layer, run, at);
      if (shut && layer === 'art') sheet.paint(g, layer, sp.blink![at]!);
      ear(layer, 'ear-l', p.earL);
    }
    g.restore();
    // its breath: two soft puffs that rise, grow and fade
    const nose = anchor('nose');
    for (const [delay, side] of [
      [0, 1],
      [0.16, 0.6],
    ] as const) {
      const b = p.breath - delay;
      if (b <= 0 || b >= 1.6 || p.hop > 1) continue;
      const k = b / 1.6;
      const size = 7 + 19 * Math.sqrt(k);
      g.globalAlpha = 0.62 * Math.min(1, b / 0.18) * (1 - k);
      g.drawImage(
        puff,
        nose[0] + 3 + 17 * k * side - size / 2,
        nose[1] - 11 * k * k - size / 2,
        size,
        size,
      );
    }
    g.globalAlpha = 1;
  };

  const drawFir = (s: Stand, sheet: Sheet, bend: number) => {
    const g = begin(s, 0);
    sheet.slices(g, 'both', ATLAS.fir.sprites.body![0]!, 14, (y) => [
      bend * Math.pow(Math.max(0, -y) / 160, 1.7),
      y,
    ]);
  };

  const drawOne = (s: Stand, p: PropsPose) => {
    if (!s.sheet || !visible(s)) return;
    if (s.name === 'snowman') drawSnowman(s, s.sheet, p.snowman);
    else if (s.name === 'reindeer') drawReindeer(s, s.sheet, p.reindeer);
    else drawFir(s, s.sheet, p.firs[s.index] ?? 0);
  };
  const drawAll = (p: PropsPose) => stands.forEach((s) => drawOne(s, p));

  return {
    resize(u, ratio) {
      unit = u;
      dpr = ratio;
      for (const s of stands) {
        fit(s);
        load(s);
      }
      window.clearTimeout(settling);
      if (stands.some((s) => s.sheet && s.sheet.scale !== s.scale))
        settling = window.setTimeout(prepare, 200);
      if (calm) drawAll(rest());
    },
    setColor(c) {
      slide = c;
      stands.forEach(tint);
      if (calm) drawAll(rest());
    },
    update(t, dt, wind, pointer) {
      drawAll(actor.update(t, dt, wind, pointer, narrow()));
    },
    still() {
      calm = true;
      drawAll(rest());
    },
    rest(on) {
      calm = on;
      if (on) drawAll(rest());
    },
    tap: (x, y) => actor.tap(x, y, narrow()),
    cheer: () => actor.cheer(),
  };
}
