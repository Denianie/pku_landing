import {
  BEATS,
  END,
  LIGHTS,
  archPose,
  bracePose,
  frontX,
  gale,
  leapsAt,
  presence,
  snowLevel,
  startOf,
  subjectPose,
  tremor,
  type Pose,
} from '@/features/hero/winterArrival';
import { seeded } from '@/features/hero/blizzard';
import { FLOATERS, spotFor } from '@/features/hero/stage';
import { ARCH, GROUND, archSpot } from '@/features/hero/xmas';
import type { SpriteRect } from '@/features/hero/xmasSprites';
import { audioEngine } from '@/services/engines';
import type { Blizzard } from './blizzard';
import { ATLAS, imageOf } from './propsAtlas';
import { makeSheet, type Sheet } from './propsSheet';
import { SPILL, makeSnowCap, type Lump, type SnowCap } from './snowCap';

/**
 * Plays the winter's arrival on the stage (timeline: features/hero/winterArrival.ts): the avalanche
 * and the settling snow on a canvas of its own over the slides (under the header and the buttons),
 * the Pokémon by moving their pieces, the snow on them as canvases inside those pieces (snowCap.ts).
 * What the winter adds (floor, props, garland) is already in the page, hidden by
 * `data-winter="before"` (stage.css); this shows it while everything is white.
 *
 * It waits for a calm stage: loaded, on screen, no spin, no mode change. Loaded lazily, in season.
 */
export interface Arrival {
  /** The snow has begun. */
  readonly started: boolean;
  /** Jumps to the end: the visitor has something else to do. */
  finish(): void;
  stop(): void;
}

interface Options {
  slide(): HTMLElement | null;
  blizzard(): Blizzard | null;
  /** Nothing else is going on and the stage is complete. */
  calm(): boolean;
  narrow(): boolean;
  lowPower: boolean;
  /** Everything is white: change what lies behind. */
  onCover(): void;
  /** It is over: the page takes its winter state (in the same task, so nothing jumps). */
  onDone(): void;
}

/** How long the stage stays as it always was before the snow comes. */
const CALM_MS = 900;

interface Flying {
  kind: 'tuft' | 'mist';
  which: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  angle: number;
  spin: number;
  age: number;
  life: number;
}

/** One Pokémon's part in it. */
interface Player {
  piece: HTMLElement;
  /** Its place in the arch (left to right), or −1: the subject. */
  k: number;
  side: number;
  cap: SnowCap | null;
  phase: number;
  /** Box in design px now, and where it goes. */
  from: { cx: number; cy: number; w: number; rot: number };
  to: { cx: number; cy: number; w: number; rot: number };
  shown: Pose;
  done: Set<string>;
}

const TUFTS = ATLAS.snow.sprites.tuft!;
const PUFFS = ATLAS.puffs.sprites.puff!;
/** A puff's radius in its own units. */
const PUFF_R = 96;

const mistSprite = () => {
  const c = document.createElement('canvas');
  c.width = c.height = 96;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(48, 48, 0, 48, 48, 48);
  grad.addColorStop(0, 'rgba(255,255,255,0.85)');
  grad.addColorStop(0.5, 'rgba(247,249,255,0.4)');
  grad.addColorStop(1, 'rgba(240,244,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 96, 96);
  return c;
};
/** The puffs of the masses behind: further away, in the shade. */
const shaded = (image: ImageBitmap) => {
  const c = document.createElement('canvas');
  c.width = image.width;
  c.height = image.height;
  const g = c.getContext('2d')!;
  g.drawImage(image, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = 'rgba(150,160,226,0.42)';
  g.fillRect(0, 0, c.width, c.height);
  return c;
};

export function startArrival(stage: HTMLElement, o: Options): Arrival {
  const slides = stage.querySelector<HTMLElement>('.stage-slides')!;
  const rnd = seeded(20261219);
  const dpr = Math.min(window.devicePixelRatio || 1, o.lowPower ? 1 : 1.5);
  const canvas = document.createElement('canvas');
  canvas.className = 'xmas-avalanche';
  canvas.setAttribute('aria-hidden', 'true');
  const g = canvas.getContext('2d')!;

  let state: 'waiting' | 'playing' | 'over' = 'waiting';
  let t = 0;
  let raf = 0;
  let prev = 0;
  let held = false;
  let w = 1;
  let h = 1;
  let fx = 0;
  let fy = 0;
  let fu = 1;
  let slide: HTMLElement | null = null;
  let players: Player[] = [];
  let images: { puffs: ImageBitmap; snow: ImageBitmap } | null = null;
  let near: Sheet | null = null;
  let far: Sheet | null = null;
  let bits: Sheet | null = null;
  const mist = mistSprite();
  const flying: Flying[] = [];
  const happened = new Set<string>();
  const once = (name: string, at: number, f: () => void) => {
    if (t < at || happened.has(name)) return;
    happened.add(name);
    f();
  };

  /* ── getting ready ── */
  const measure = () => {
    const r = stage.getBoundingClientRect();
    w = Math.max(1, Math.round(r.width));
    h = Math.max(1, Math.round(r.height));
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    const f = slide?.querySelector<HTMLElement>(':scope > .stage-frame')?.getBoundingClientRect();
    if (f) {
      fx = f.left - r.left;
      fy = f.top - r.top;
      fu = f.width / 1440 || 1;
    }
  };
  const pieceOf = (s: HTMLElement, slot: number) =>
    s.querySelector<HTMLElement>(`.stage-piece[data-kind="fruit"][data-slot="${slot}"]`);
  const cast = (s: HTMLElement): Player[] => {
    const narrow = o.narrow();
    const list: Player[] = [];
    const centre = s.querySelector<HTMLElement>('.stage-piece[data-kind="center"]');
    const still = { cx: 0, cy: 0, w: 1, rot: 0 };
    const shown: Pose = { across: 0, up: 0, dy: 0, rot: 0, sx: 1, sy: 1, bare: 0 };
    if (centre) {
      const at = (name: string) => Number(centre.style.getPropertyValue(name));
      const box = {
        cx: at('--x') + at('--w') / 2,
        cy: at('--y') + at('--w') / 2,
        w: at('--w'),
        rot: 0,
      };
      list.push({
        piece: centre,
        k: -1,
        side: 0,
        cap: null,
        phase: 0.7,
        from: box,
        to: still,
        shown,
        done: new Set(),
      });
    }
    ARCH.forEach((arch, k) => {
      const piece = pieceOf(s, arch.slot);
      const id = piece?.dataset.id;
      if (!piece || !id) return;
      const middle = (b: { x: number; y: number; w: number; rot: number }) => ({
        cx: b.x + b.w / 2,
        cy: b.y + b.w / 2,
        w: b.w,
        rot: b.rot,
      });
      list.push({
        piece,
        k,
        side: k < 2 ? -1 : 1,
        cap: null,
        phase: 1.7 * k + 2,
        from: middle(spotFor(FLOATERS[arch.slot]!, id)),
        to: middle(spotFor(archSpot(arch, narrow), id)),
        shown,
        done: new Set(),
      });
    });
    return list;
  };
  /** The snow that will lie on each one, one at a time: each takes a few milliseconds. */
  const prepareCap = (): boolean => {
    for (const p of players) {
      if (p.cap) continue;
      const img = p.piece.querySelector<HTMLImageElement>('img');
      if (!img?.complete || !img.naturalWidth) continue;
      const shown = p.from.w * fu;
      const px = Math.min(p.k < 0 ? 440 : 250, shown * Math.min(window.devicePixelRatio || 1, 1.5));
      const line = Math.max(0.9, (1.4 * px) / shown);
      p.cap = makeSnowCap(img, px, p.k < 0 ? 0.07 : 0.115, line, p.k + 3);
      return true;
    }
    return false;
  };
  void Promise.all([imageOf('puffs'), imageOf('snow')])
    .then(([puffs, snow]) => {
      images = { puffs, snow };
    })
    .catch(() => {
      if (state !== 'over') end(); // without its images: straight to winter
    });

  let calmSince = 0;
  const wait = window.setInterval(() => {
    const now = performance.now();
    const s = o.slide();
    const seen = stage.dataset.offscreen !== 'true' && !document.hidden && window.scrollY < h * 0.5;
    if (!s || !seen || !o.calm() || !stage.hasAttribute('data-arrived')) {
      calmSince = 0;
      return;
    }
    if (!calmSince) calmSince = now;
    if (s !== slide) {
      slide = s;
      measure();
      players = cast(s);
      return;
    }
    if (!images || !o.blizzard()) return;
    if (!near) {
      const style = { width: 1.9, tall: 100, melts: false } as const;
      near = makeSheet(ATLAS.puffs, images.puffs, o.lowPower ? 1 : 1.6, style);
      far = makeSheet(ATLAS.puffs, shaded(images.puffs), 1, {
        ...style,
        ink: ['#a58bc4', '#7a6cb4'],
      });
      bits = makeSheet(ATLAS.snow, images.snow, dpr * 0.9, {
        width: 1.6,
        tall: 26,
        melts: false,
        ink: ['#b3a6d4', '#8287c4'], // (as the flakes: in ochre, small things look like popcorn)
      });
      return;
    }
    if (prepareCap()) return;
    if (now - calmSince < CALM_MS) return;
    window.clearInterval(wait);
    play();
  }, 60);

  /* ── the Pokémon ── */
  /** What moves with the subject: its piece and, when it is a 3D figure, that canvas. */
  const bodies = (p: Player): HTMLElement[] => {
    if (p.k >= 0) return [p.piece];
    const figure = slide?.querySelector<HTMLElement>('.stage-figure-canvas');
    return figure ? [p.piece, figure] : [p.piece];
  };
  const place = (p: Player, q: Pose) => {
    p.shown = q;
    const dx = (p.to.cx - p.from.cx) * q.across * fu;
    const dy = ((p.to.cy - p.from.cy) * q.up + q.dy) * fu;
    const grow = 1 + (p.to.w / p.from.w - 1) * Math.min(1, q.up);
    const rot = q.rot + (p.to.rot - p.from.rot) * Math.min(1, q.up);
    const css =
      p.k < 0
        ? `translate(0px, ${(q.dy * fu).toFixed(2)}px) rotate(${q.rot.toFixed(2)}deg) scale(${q.sx.toFixed(4)}, ${q.sy.toFixed(4)})`
        : `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) rotate(${rot.toFixed(2)}deg) scale(${(q.sx * grow).toFixed(4)}, ${(q.sy * grow).toFixed(4)})`;
    for (const el of bodies(p)) {
      // the subject stands on its feet
      el.style.transformOrigin = p.k >= 0 ? '' : el === p.piece ? '50% 98%' : '50% 75%';
      el.style.transform = css;
    }
  };
  /** A point of a Pokémon's artwork (shares of its box) on the canvas (px), as it is placed now. */
  const onStage = (p: Player, x: number, y: number) => {
    const q = p.shown;
    const a = (q.rot * Math.PI) / 180;
    const lx = (x - 0.5) * p.from.w * q.sx;
    const ly = (y - 0.5) * p.from.w * q.sy;
    return {
      x:
        fx +
        fu * (p.from.cx + (p.to.cx - p.from.cx) * q.across + lx * Math.cos(a) - ly * Math.sin(a)),
      y:
        fy +
        fu *
          (p.from.cy + (p.to.cy - p.from.cy) * q.up + q.dy + lx * Math.sin(a) + ly * Math.cos(a)),
    };
  };
  const coverThem = () => {
    for (const p of players) {
      if (!p.cap) continue;
      const c = p.cap.canvas;
      c.className = 'snow-cap';
      c.style.setProperty('--spill', String(SPILL));
      // over the artwork, moving with it; over the 3D figure when there is one
      const art = p.piece.querySelector('.stage-bob');
      (slide?.hasAttribute('data-char3d') && p.k < 0 ? p.piece : (art ?? p.piece)).appendChild(c);
    }
  };
  const throwLump = (p: Player, l: Lump) => {
    const from = onStage(p, l.x, l.y);
    const r = l.r * p.from.w;
    const swing = Math.sign(p.shown.rot) || 1;
    const n = r > 16 ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const a = -Math.PI / 2 + swing * (0.25 + rnd() * 1.25);
      const v = (330 + rnd() * 520) * (p.k < 0 ? 1.15 : 1);
      flying.push({
        kind: 'tuft',
        which: rnd() < 0.5 ? 0 : 1,
        x: from.x + (rnd() - 0.5) * r * fu,
        y: from.y + (rnd() - 0.5) * r * fu,
        vx: Math.cos(a) * v * fu + (l.x - 0.5) * 260 * fu,
        vy: Math.sin(a) * v * fu,
        size: r * (0.38 + rnd() * 0.5) * fu,
        angle: rnd() * 6.3,
        spin: (rnd() - 0.5) * 9,
        age: 0,
        life: 1.5,
      });
    }
    flying.push({
      kind: 'mist',
      which: 0,
      x: from.x,
      y: from.y,
      vx: swing * 60 * fu,
      vy: -50 * fu,
      size: r * 1.5 * fu,
      angle: 0,
      spin: 0,
      age: 0,
      life: 0.5,
    });
  };
  const act = (p: Player) => {
    const tell = (name: string, at: number, f: () => void) => {
      if (t < at || p.done.has(name)) return;
      p.done.add(name);
      f();
    };
    if (t < BEATS.covered) {
      place(p, bracePose(t, p.phase));
      return;
    }
    const start = p.k < 0 ? BEATS.shake : startOf(p.k);
    const s = t - start;
    place(p, p.k < 0 ? subjectPose(s) : archPose(s, p.side));
    if (s < 0) return;
    tell('shake', start + 0.12, () => audioEngine.play('shake'));
    if (p.cap) for (const l of p.cap.loosen(p.shown.bare)) throwLump(p, l);
    if (p.k >= 0)
      tell('leap', leapsAt(p.k), () => {
        audioEngine.play('hop');
        for (let i = 0; i < 9; i++) {
          const at = onStage(p, 0.2 + rnd() * 0.6, 0.95);
          flying.push({
            kind: i % 3 ? 'tuft' : 'mist',
            which: i % 2,
            x: at.x,
            y: at.y,
            vx: (rnd() - 0.5) * 320 * fu,
            vy: (60 + rnd() * 160) * fu,
            size: (i % 3 ? 4 + rnd() * 6 : 26) * fu,
            angle: rnd() * 6,
            spin: (rnd() - 0.5) * 8,
            age: 0,
            life: i % 3 ? 0.9 : 0.45,
          });
        }
      });
  };

  /* ── the snow ── */
  const advance = (dt: number) => {
    t += dt;
    once('gust', 0, () => {
      stage.dataset.gust = '';
      audioEngine.play('avalanche');
    });
    once('cover', BEATS.covered, cover);
    const shook = tremor(t);
    slides.style.transform =
      shook.x || shook.y
        ? // (a hair larger, so no edge shows)
          `translate(${(shook.x * fu).toFixed(2)}px, ${(shook.y * fu).toFixed(2)}px) scale(${t < BEATS.covered ? 1 + presence(t) * 0.016 : 1})`
        : '';
    o.blizzard()?.weather(presence(t), gale(t));
    for (const p of players) act(p);
    // spray thrown ahead of the avalanche
    if (t > BEATS.front && t < BEATS.covered && flying.length < 90) {
      const x = frontX(t) * w + 0.42 * h;
      for (let i = 0; i < 2; i++)
        flying.push({
          kind: rnd() < 0.35 ? 'mist' : 'tuft',
          which: rnd() < 0.5 ? 0 : 1,
          x: x + rnd() * 0.06 * w,
          y: h * (0.15 + rnd() * 0.8),
          vx: w * (2 + rnd() * 1.3),
          vy: (-260 + rnd() * 360) * fu,
          size: (7 + rnd() * 15) * fu,
          angle: rnd() * 6,
          spin: (rnd() - 0.5) * 10,
          age: 0,
          life: 0.8,
        });
    }
    // the weight of it reaches the floor
    once('floor', BEATS.floor, () => {
      audioEngine.play('snow-land');
      const line = fy + GROUND.line * fu;
      for (let i = 0; i < (o.lowPower ? 16 : 30); i++)
        flying.push({
          kind: i % 4 ? 'tuft' : 'mist',
          which: i % 2,
          x: rnd() * w,
          y: line - rnd() * 40 * fu,
          vx: (rnd() - 0.5) * 260 * fu,
          vy: -(180 + rnd() * 420) * fu,
          size: (i % 4 ? 5 + rnd() * 8 : 60) * fu,
          angle: rnd() * 6,
          spin: (rnd() - 0.5) * 8,
          age: 0,
          life: i % 4 ? 1.1 : 0.7,
        });
    });
    once('lights', LIGHTS, () => {
      stage.dataset.lit = '';
      audioEngine.play('lights');
      o.blizzard()?.cheer();
    });
    for (let i = flying.length - 1; i >= 0; i--) {
      const f = flying[i]!;
      f.age += dt;
      if (f.age > f.life || f.y > h + 60) {
        flying.splice(i, 1);
        continue;
      }
      const drag = Math.exp(-dt * (f.kind === 'mist' ? 2.5 : 0.9));
      f.vx *= drag;
      f.vy = f.vy * drag + (f.kind === 'mist' ? 0 : 1500 * fu * dt);
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      f.angle += f.spin * dt;
    }
  };
  const cover = () => {
    stage.dataset.snowed = '';
    coverThem();
    o.onCover();
  };

  const puff = (
    sheet: Sheet,
    layer: 'line' | 'art',
    which: number,
    x: number,
    y: number,
    r: number,
    turn: number,
  ) => {
    const k = r / PUFF_R;
    g.setTransform(dpr * k, 0, 0, dpr * k, dpr * x, dpr * y);
    // (it only rocks: the light comes from one side)
    g.rotate(turn);
    sheet.paint(g, layer, PUFFS[which % PUFFS.length]! as SpriteRect);
  };
  const flat = () => {
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = GROUND.flat;
  };
  /** How far each height of the avalanche's face runs ahead of its slowest part (× stage height). */
  const bulge = (y: number) => 0.34 * Math.max(0, Math.sin(Math.PI * (0.1 + 0.82 * y))) ** 1.3;

  const drawFront = () => {
    const X = frontX(t) * w;
    const lanes = o.lowPower ? 7 : 9;
    const ring = (
      ahead: number,
      size: number,
      speed: number,
      f: (x: number, y: number, r: number, i: number) => void,
    ) => {
      for (let i = 0; i < lanes; i++) {
        // the masses roll: each climbs the face from the floor to the top, swelling on the way
        const s = (((i / lanes + t * speed + (ahead ? 0.06 : 0)) % 1) + 1) % 1;
        const y = 1.14 - 1.28 * s;
        const r =
          h * size * (0.72 + 0.42 * Math.sin(Math.PI * s)) * (0.85 + 0.3 * ((i * 0.618) % 1));
        f(X + (bulge(y) + ahead) * h + 0.02 * h * Math.sin(i * 2.4 + t * 6), y * h, r, i);
      }
    };
    const face = (ahead: number) => {
      flat();
      g.beginPath();
      g.moveTo(-60, -60);
      for (let i = 0; i <= 14; i++) {
        const y = -0.08 + (1.16 * i) / 14;
        g.lineTo(X + (bulge(y) + ahead) * h, y * h);
      }
      g.lineTo(-60, h + 60);
      g.fill();
    };
    if (far) {
      ring(0.16, 0.19, 0.62, (x, y, r, i) =>
        puff(far!, 'line', i, x, y, r, 0.3 * Math.sin(t * 5 + i)),
      );
      ring(0.16, 0.19, 0.62, (x, y, r, i) =>
        puff(far!, 'art', i, x, y, r, 0.3 * Math.sin(t * 5 + i)),
      );
    }
    ring(0, 0.2, 0.8, (x, y, r, i) =>
      puff(near!, 'line', i + 1, x, y, r, 0.3 * Math.sin(t * 6 + i * 2)),
    );
    face(-0.06);
    ring(0, 0.2, 0.8, (x, y, r, i) =>
      puff(near!, 'art', i + 1, x, y, r, 0.3 * Math.sin(t * 6 + i * 2)),
    );
    // a second row inside, catching up
    ring(-0.26, 0.17, 0.7, (x, y, r, i) =>
      puff(near!, 'art', i + 2, x, y + 0.05 * h, r, 0.25 * Math.sin(t * 5 + i)),
    );
    drawInside(0);
  };
  /** Masses inside the white, so it keeps moving while it covers everything. */
  const drawInside = (down: number) => {
    const past = Math.max(0, t - BEATS.covered);
    const drift = frontX(t) * w + 0.16 * w * (1 - Math.exp(-past / 0.3));
    const n = o.lowPower ? 9 : 18;
    for (let i = 0; i < n; i++) {
      const x = drift - (0.3 + 1.2 * ((i * 0.7549) % 1)) * w;
      const y =
        h * (0.04 + 0.96 * ((i * 0.5698 + 0.3) % 1)) + down * (0.8 + 0.4 * ((i * 0.27) % 1));
      puff(near!, 'art', i, x, y, h * (0.19 + 0.1 * ((i * 0.77) % 1)), 0.2 * Math.sin(t * 3 + i));
    }
  };
  const drawSettling = () => {
    const level = snowLevel(t) * h;
    const n = o.lowPower ? 8 : 12;
    const bank = (
      lag: number,
      size: number,
      f: (x: number, y: number, r: number, i: number) => void,
    ) => {
      for (let i = 0; i < n; i++) {
        const own = (i * 0.618) % 1;
        const x =
          ((i + 0.5 + (lag ? 0.5 : 0)) / n) * 1.08 * w - 0.04 * w + 10 * Math.sin(t * 4 + i * 2);
        f(
          x,
          level + lag * h + (own - 0.5) * 0.1 * h,
          h * size * (0.75 + 0.5 * ((i * 0.382) % 1)),
          i,
        );
      }
    };
    if (far) {
      bank(-0.07, 0.12, (x, y, r, i) => puff(far!, 'line', i, x, y, r, 0.2 * Math.sin(t * 3 + i)));
      bank(-0.07, 0.12, (x, y, r, i) => puff(far!, 'art', i, x, y, r, 0.2 * Math.sin(t * 3 + i)));
    }
    bank(0, 0.14, (x, y, r, i) =>
      puff(near!, 'line', i + 1, x, y, r, 0.22 * Math.sin(t * 4 + i * 2)),
    );
    flat();
    g.fillRect(-10, level + 0.03 * h, w + 20, h * 2);
    bank(0, 0.14, (x, y, r, i) =>
      puff(near!, 'art', i + 1, x, y, r, 0.22 * Math.sin(t * 4 + i * 2)),
    );
    g.save();
    flat();
    g.beginPath();
    g.rect(0, Math.max(0, level), w, h * 2);
    g.clip();
    drawInside(level + 0.22 * h);
    g.restore();
  };
  const draw = () => {
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.clearRect(0, 0, canvas.width, canvas.height);
    if (!near || !bits) return;
    const before = t < BEATS.sink; // the spray flies ahead of the avalanche, which runs over it
    if (before) drawFlying();
    if (t >= BEATS.front && before) drawFront();
    else if (t >= BEATS.sink && t < BEATS.clear) drawSettling();
    if (!before) drawFlying();
    g.setTransform(1, 0, 0, 1, 0, 0);
  };
  const drawFlying = () => {
    for (const f of flying) {
      const left = 1 - f.age / f.life;
      if (f.kind === 'mist') {
        const r = f.size * (1 + 1.4 * (1 - left));
        g.setTransform(dpr, 0, 0, dpr, 0, 0);
        g.globalAlpha = 0.75 * left;
        g.drawImage(mist, f.x - r, f.y - r, 2 * r, 2 * r);
        g.globalAlpha = 1;
        continue;
      }
      // (a tuft is about 34 units across); it shrinks away at the end
      const k = ((f.size * 2) / 34) * Math.min(1, left / 0.25);
      g.setTransform(dpr * k, 0, 0, dpr * k, dpr * f.x, dpr * f.y);
      g.rotate(f.angle);
      bits!.paint(g, 'both', TUFTS[f.which]!);
    }
  };

  /* ── playing it ── */
  const frame = (now: number) => {
    raf = 0;
    if (state !== 'playing' || held) return;
    if (document.hidden) return; // resumes below
    const dt = prev ? Math.min(0.05, (now - prev) / 1000) : 1 / 60;
    prev = now;
    advance(dt);
    draw();
    if (t >= END) end();
    else raf = requestAnimationFrame(frame);
  };
  const onVisible = () => {
    if (state !== 'playing' || held || raf || document.hidden) return;
    prev = 0;
    raf = requestAnimationFrame(frame);
  };
  document.addEventListener('visibilitychange', onVisible);
  const play = () => {
    state = 'playing';
    measure();
    stage.appendChild(canvas);
    raf = requestAnimationFrame(frame);
  };
  const ro = new ResizeObserver(() => {
    if (state === 'playing') measure();
  });
  ro.observe(stage);

  const clear = () => {
    window.clearInterval(wait);
    cancelAnimationFrame(raf);
    ro.disconnect();
    document.removeEventListener('visibilitychange', onVisible);
    canvas.remove();
    slides.style.transform = '';
    for (const p of players) {
      for (const el of bodies(p)) {
        el.style.transform = '';
        el.style.transformOrigin = '';
      }
      p.cap?.canvas.remove();
    }
    delete stage.dataset.gust;
    delete stage.dataset.snowed;
  };
  const end = () => {
    if (state === 'over') return;
    state = 'over';
    if (!happened.has('cover')) o.onCover();
    o.blizzard()?.weather(1, 0);
    o.onDone();
    clear();
    // (the lights keep their entrance until it is over)
    window.setTimeout(() => delete stage.dataset.lit, 1500);
  };

  if (new URLSearchParams(window.location.search).has('debug'))
    (window as unknown as { __ARRIVAL__: unknown }).__ARRIVAL__ = {
      get state() {
        return state;
      },
      get t() {
        return t;
      },
      END,
      /** Stops the clock and shows the moment `to` (s); only forwards. */
      seek(to: number) {
        if (state !== 'playing') return;
        held = true;
        cancelAnimationFrame(raf);
        raf = 0;
        while (t < to - 1e-6) advance(Math.min(1 / 60, to - t));
        draw();
        if (t >= END) end();
      },
      resume() {
        held = false;
        onVisible();
      },
    };

  return {
    get started() {
      return state === 'playing';
    },
    finish: end,
    stop() {
      if (state === 'over') return;
      state = 'over';
      clear();
      delete stage.dataset.lit;
    },
  };
}
