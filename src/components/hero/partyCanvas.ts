import { createPartyActor, type PartyPose } from '@/features/hero/partyPose';
import { DIAL, mixColor, PITCH, PROP_BOX, type PropName } from '@/features/hero/newyear';
import { seeded } from '@/features/hero/random';
import type { Point, SpriteRect } from '@/features/hero/sprites';
import { ATLAS, imageOf } from './propsAtlas';
import { makeSheet, type Layer, type OutlineStyle, type Sheet } from './propsSheet';

/**
 * Draws the New Year's props of the current slide (canvases: NewYearProps.tsx) from their sculpted
 * sprites (public/party, `npm run build:party`) in the pose that features/hero/partyPose.ts gives each
 * frame, driven by the party's loop so the whole scene shares one clock. The clock's turns are real 3D
 * renders, blended between neighbours, with its hands drawn on the dial wherever it faces; the
 * cannon's barrel slides and its wheels roll; the volcano's sparks are drawn here. Each figure is
 * drawn in two passes, its outline and then itself (propsSheet.ts). The shadow takes the mode's tone.
 */
export interface PropsView {
  /** Pixels per design px of the stage frame, and the device pixel ratio to draw at. */
  resize(unit: number, dpr: number): void;
  setColor(slide: string): void;
  update(t: number, dt: number, pointer: { x: number; y: number } | null): void;
  /** Reduced motion: one calm pose, drawn as soon as the images are there. */
  still(): void;
  /** The visitor has been away (components/hero/visitor.ts): stand in the calm pose until `false`. */
  rest(on: boolean): void;
  tap(x: number, y: number): PropName | null;
  fire(): void;
  cheer(): void;
  beat(): void;
  setTime(left: number): void;
}

const INK = '#2A1B44';
const OUTLINE: Record<PropName, OutlineStyle> = {
  clock: { width: 1.05, tall: 150, melts: false },
  cannon: { width: 1.05, tall: 110, melts: false },
  volcano: { width: 1.05, tall: 56, melts: false },
  suitcase: { width: 1.2, tall: 72, melts: false },
};
/** An outline first, then what it surrounds. */
const PASSES = ['line', 'art'] as const satisfies readonly Layer[];

/** The last sheet made for each size, shared by the slides (a mode change makes none). */
const sheets = new Map<string, Sheet>();
const sheetOf = (name: PropName, image: ImageBitmap, scale: number) => {
  const key = `${name} ${scale.toFixed(3)}`;
  let s = sheets.get(key);
  if (!s) {
    if (sheets.size >= 10) sheets.delete(sheets.keys().next().value!); // sizes of old windows
    s = makeSheet(ATLAS[name], image, scale, OUTLINE[name]);
    sheets.set(key, s);
  }
  return s;
};

interface Stand {
  name: PropName;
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

/** A spark of the volcano's fountain (design px from its foot, y down). */
interface Glint {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  tint: number;
}
const TINTS = ['#fff6d8', '#ffd457', '#ffab4a'];
const VENT = { x: 0, y: -50 };

export function createPropsView(
  root: HTMLElement,
  narrow: () => boolean,
  color: string,
): PropsView {
  const actor = createPartyActor();
  const rnd = seeded(531);
  let slide = color;
  let calm = false;
  let unit = 1;
  let dpr = 1;
  let settling = 0;
  let glints: Glint[] = [];

  const stands: Stand[] = [...root.querySelectorAll<HTMLCanvasElement>('canvas[data-prop]')].map(
    (canvas) => ({
      name: canvas.dataset.prop as PropName,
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
    g.fillStyle = mixColor(slide, INK, 0.55);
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
  const rest = () => actor.update(0.6, 0, null, narrow());
  /** Sheets for the size shown now. A window being resized keeps the last ones until it rests. */
  const prepare = () => {
    for (const s of stands)
      if (s.image && visible(s) && s.sheet?.scale !== s.scale)
        s.sheet = sheetOf(s.name, s.image, s.scale);
    if (calm) drawAll(rest());
  };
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
      g.globalAlpha = 0.72 * (1 - 0.55 * far);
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

  /** The clock's two hands on its dial, as the case faces `yaw`; `left`: minutes before twelve. */
  const hands = (g: CanvasRenderingContext2D, yaw: number, left: number) => {
    const [cy, sy] = [Math.cos(yaw), Math.sin(yaw)];
    const [cp, sp] = [Math.cos(PITCH), Math.sin(PITCH)];
    /** From the dial's plane (x across, y up from its centre) to the canvas. */
    g.save();
    g.transform(cy, -sy * sp, 0, -cp, DIAL.z * sy, -(DIAL.y * cp - DIAL.z * cy * sp));
    const minute = (-left / 60) * Math.PI * 2;
    const hand = (angle: number, long: number, wide: number, fill: string) => {
      g.save();
      g.rotate(-angle);
      g.beginPath();
      g.moveTo(-wide * 0.55, -4);
      g.lineTo(-wide, long * 0.62);
      g.quadraticCurveTo(0, long + 3, wide, long * 0.62);
      g.lineTo(wide * 0.55, -4);
      g.closePath();
      g.fillStyle = fill;
      g.fill();
      g.restore();
    };
    hand(minute / 12, 19, 2.9, '#f0641e');
    hand(minute, 28, 2, '#4a2a86');
    g.beginPath();
    g.arc(0, 0, 3.5, 0, Math.PI * 2);
    g.fillStyle = '#ffc93a';
    g.fill();
    g.lineWidth = 1;
    g.strokeStyle = '#a8620f';
    g.stroke();
    g.restore();
  };

  const drawClock = (s: Stand, sheet: Sheet, p: PartyPose['clock']) => {
    const { sprites: sp, points, yaws } = ATLAS.clock;
    const g = begin(s, p.hop);
    body(g, p);
    // closed eyes exist for each turn, not in between
    let at = Math.max(
      0,
      Math.min(yaws!.length - 1, (p.look - yaws![0]!) / (yaws![1]! - yaws![0]!)),
    );
    if (p.shut) at = Math.round(at);
    for (const layer of PASSES) {
      const draw = (r: SpriteRect) => sheet.paint(g, layer, r);
      joint(g, points['arm-l']![0]!, p.armL, () => draw(sp['arm-l']![0]!));
      joint(g, points['arm-r']![0]!, -p.armR, () => draw(sp['arm-r']![0]!));
      draw(sp.legs![0]!);
      pose(g, sheet, layer, sp.body!, at);
      if (p.shut && layer === 'art') draw(sp.blink![at]!);
    }
    hands(g, p.look, p.left);
    if (p.ring > 0.05) {
      // the bells' sound, drawn: three short lines at each side, trembling
      g.lineCap = 'round';
      g.lineWidth = 2.6;
      g.strokeStyle = '#ffd457';
      g.globalAlpha = p.ring;
      const beat = 3 * Math.abs(Math.sin(performance.now() / 45));
      for (const side of [-1, 1])
        for (const [a, r] of [
          [-0.2, 58],
          [-0.55, 60],
          [-0.9, 58],
        ] as const) {
          const [c, d] = [Math.cos(a) * side, Math.sin(a)];
          g.beginPath();
          g.moveTo(c * (r + beat), -104 + d * (r + beat));
          g.lineTo(c * (r + 9 + beat), -104 + d * (r + 9 + beat));
          g.stroke();
        }
      g.globalAlpha = 1;
    }
  };

  const drawCannon = (s: Stand, sheet: Sheet, p: PartyPose['cannon']) => {
    const { sprites: sp, points } = ATLAS.cannon;
    const g = begin(s, 0);
    g.translate(p.roll * 20, 0);
    const [ax, ay] = points.axle![0]!;
    const aim = -(56 * Math.PI) / 180;
    const barrel = (layer: Layer) => {
      g.save();
      g.translate(ax - Math.cos(aim) * p.recoil, ay - Math.sin(aim) * p.recoil);
      g.rotate(aim);
      g.scale(1 - p.swell * 0.6, 1 + p.swell);
      g.rotate(-aim);
      g.translate(-ax, -ay);
      sheet.paint(g, layer, sp.barrel![0]!);
      g.restore();
    };
    for (const layer of PASSES) {
      joint(g, points.hub![1]!, p.roll, () => sheet.paint(g, layer, sp.back![0]!));
      barrel(layer);
    }
    for (const layer of PASSES)
      joint(g, points.hub![0]!, p.roll, () => sheet.paint(g, layer, sp.wheel![0]!));
  };

  const drawVolcano = (s: Stand, sheet: Sheet) => {
    const g = begin(s, 0);
    sheet.paint(g, 'both', ATLAS.volcano.sprites.body![0]!);
    if (!glints.length) return;
    g.lineCap = 'round';
    for (let tone = 0; tone < TINTS.length; tone++) {
      g.beginPath();
      for (const q of glints) {
        if (q.tint !== tone) continue;
        const k = 0.045 * Math.min(1, (q.life - q.age) / 0.25);
        g.moveTo(q.x - q.vx * k, q.y - q.vy * k);
        g.lineTo(q.x, q.y);
      }
      g.strokeStyle = TINTS[tone]!;
      g.lineWidth = tone ? 2.3 : 1.7;
      g.stroke();
    }
  };
  /** The fountain: sparks leave the cone's mouth, slow down, fall and go out. */
  const spray = (strength: number, dt: number) => {
    for (let n = strength * 95 * dt + rnd(); n >= 1; n--) {
      const a = -Math.PI / 2 + (rnd() + rnd() - 1) * 0.42;
      const v = (250 + rnd() * 150) * (0.55 + 0.45 * strength);
      glints.push({
        ...VENT,
        vx: Math.cos(a) * v,
        vy: Math.sin(a) * v,
        age: 0,
        life: 0.55 + rnd() * 0.55,
        tint: Math.floor(rnd() * 3),
      });
    }
    for (const q of glints) {
      q.age += dt;
      q.vy += 430 * dt;
      q.vx *= Math.exp(-0.9 * dt);
      q.x += q.vx * dt;
      q.y += q.vy * dt;
    }
    glints = glints.filter((q) => q.age < q.life && q.y < 4);
  };

  const drawOne = (s: Stand, p: PartyPose) => {
    if (!s.sheet || !visible(s)) return;
    if (s.name === 'clock') drawClock(s, s.sheet, p.clock);
    else if (s.name === 'cannon') drawCannon(s, s.sheet, p.cannon);
    else if (s.name === 'volcano') drawVolcano(s, s.sheet);
    else {
      const g = begin(s, p.suitcase.hop);
      body(g, p.suitcase);
      s.sheet.paint(g, 'both', ATLAS.suitcase.sprites.body![0]!);
    }
  };
  const drawAll = (p: PartyPose) => stands.forEach((s) => drawOne(s, p));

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
    update(t, dt, pointer) {
      const p = actor.update(t, dt, pointer, narrow());
      spray(p.volcano, dt);
      drawAll(p);
    },
    still() {
      calm = true;
      drawAll(rest());
    },
    rest(on) {
      calm = on;
      glints = [];
      if (on) drawAll(rest());
    },
    tap: (x, y) => actor.tap(x, y, narrow()),
    fire: () => actor.fire(),
    cheer: () => actor.cheer(),
    beat: () => actor.beat(),
    setTime: (left) => actor.setTime(left),
  };
}
