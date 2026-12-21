import {
  FRONT_DEPTH,
  burst,
  cleared,
  makeFlakes,
  seeded,
  step,
  streak,
  type Brush,
  type Flake,
  windAt,
} from '@/features/hero/blizzard';
import { ATLAS, imageOf } from './propsAtlas';
import { createPropsView, type PropsView } from './propsCanvas';
import { makeSheet, type Sheet } from './propsSheet';
import { onVisitorRest } from './visitor';

/**
 * Draws the Christmas blizzard (model: features/hero/blizzard.ts) on two canvases: one inside the
 * current slide, behind the giant word (far flakes), one over the stage in front of the Pokémon (near
 * flakes), so the snow falls through the scene's layers. The near flakes are sculpted like the figures
 * (tufts and plump crystals with their outline and shade, public/xmas/snow.webp), the far ones soft
 * dots with a cool edge that reads over the white word. Few on purpose: the Pokémon come first. The pointer
 * brushes the snow, a tap throws a puff of it, GENERAR stirs up a short blizzard (`swirl`). The same
 * loop animates the slide's winter props (propsCanvas.ts: snowman, reindeer, firs) with the same wind.
 *
 * Loaded lazily in the Christmas season only (HeroStage). One rAF loop that pauses while the stage
 * is off-screen or the tab hidden; with reduced motion it draws a single still frame and stays
 * still. Canvas 2D only: a few hundred `drawImage` calls a frame.
 */

export interface Blizzard {
  /** The current slide: the far snow lives inside it, behind its word. */
  mount(slide: HTMLElement): void;
  /** The mode's colour: the flakes' rim takes its deep tone. */
  setColor(slide: string): void;
  /** GENERAR: a short blizzard. */
  swirl(): void;
  /** The winter's arrival (winterArrival.ts): how much of the snow there is, 0–1, and extra wind. */
  weather(presence: number, gale: number): void;
  /** The props are happy: a hop, arms up. */
  cheer(): void;
  stop(): void;
}

/** Where the snowy floor is in the design frame (XmasScene.tsx XmasGround starts at y 700). */
const FLOOR_Y = 715;

type Sprite = HTMLCanvasElement;
const sprite = (size: number, draw: (g: CanvasRenderingContext2D, c: number) => void): Sprite => {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  const g = c.getContext('2d')!;
  draw(g, size / 2);
  return c;
};

/** The far flakes: a blurred dot and a round one with a cool, shaded edge. */
function makeSprites() {
  const round = sprite(64, (g, c) => {
    const grad = g.createRadialGradient(c * 0.8, c * 0.72, 0, c, c, c);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.5, '#f1f3fd');
    grad.addColorStop(0.85, '#b3bce9');
    grad.addColorStop(1, 'rgba(163,174,224,0)');
    g.fillStyle = grad;
    g.beginPath();
    g.arc(c, c, c, 0, Math.PI * 2);
    g.fill();
  });
  const soft = sprite(64, (g, c) => {
    const grad = g.createRadialGradient(c, c, 0, c, c, c);
    grad.addColorStop(0, 'rgba(255,255,255,0.95)');
    grad.addColorStop(0.45, 'rgba(255,255,255,0.6)');
    grad.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grad;
    g.fillRect(0, 0, c * 2, c * 2);
  });
  return { round, soft };
}

export function startBlizzard(
  stage: HTMLElement,
  opts: {
    reduced: boolean;
    lowPower: boolean;
    color: string;
    /** 0: no snow yet (the page opens without a trace of it). */
    presence?: number;
  },
): Blizzard {
  const back = document.createElement('canvas');
  const front = document.createElement('canvas');
  back.className = 'xmas-blizzard';
  back.dataset.depth = 'back';
  front.className = 'xmas-blizzard';
  front.dataset.depth = 'front';
  back.setAttribute('aria-hidden', 'true');
  front.setAttribute('aria-hidden', 'true');
  stage.querySelector('.stage-slides')?.after(front);
  const bctx = back.getContext('2d')!;
  const fctx = front.getContext('2d')!;
  const dpr = Math.min(window.devicePixelRatio || 1, opts.lowPower ? 1 : 1.5);

  let w = 1;
  let h = 1;
  let floor = 1;
  /** The design frame inside the stage box: its offset and its px per design px. */
  let fx = 0;
  let fy = 0;
  let fu = 1;
  let slide: HTMLElement | null = null;
  let props: PropsView | null = null;
  let color = opts.color;
  let presence = opts.presence ?? 1;
  let gale = 0;
  /** The visitor has been away a while: it stops snowing and the figures stand still. */
  let stopping = false;
  const narrowQuery = window.matchMedia('(max-width: 820px), (orientation: portrait)');
  const sprites = makeSprites();
  /** The sculpted flakes, once their image is in; until then every flake is a dot. */
  let shapes: Sheet | null = null;
  const rnd = seeded(77);
  let flakes: Flake[] = [];

  const measure = () => {
    const r = stage.getBoundingClientRect();
    const nw = Math.max(1, Math.round(r.width));
    const nh = Math.max(1, Math.round(r.height));
    if (flakes.length && (nw !== w || nh !== h)) {
      for (const f of flakes) {
        f.x *= nw / w;
        f.y *= nh / h;
      }
    }
    w = nw;
    h = nh;
    for (const c of [back, front]) {
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    const frame = slide?.querySelector<HTMLElement>(':scope > .stage-frame');
    const fr = frame?.getBoundingClientRect();
    floor = fr ? fr.top - r.top + (FLOOR_Y / 900) * fr.height : h * 0.8;
    if (fr) {
      fx = fr.left - r.left;
      fy = fr.top - r.top;
      fu = fr.width / 1440 || 1;
    }
    // (the figures are as sharp as the Pokémon next to them; the snow does not need it)
    props?.resize(fu, Math.min(window.devicePixelRatio || 1, opts.lowPower ? 1.5 : 2));
    if (!flakes.length) flakes = makeFlakes(opts.lowPower ? 46 : 90, w, h);
  };

  const draw = () => {
    for (const ctx of [bctx, fctx]) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
    }
    if (presence <= 0) return; // not a trace of snow yet
    for (const f of flakes) {
      if (f.alpha <= 0) continue; // landed (or out of the air while it is not snowing)
      const ctx = f.depth >= FRONT_DEPTH ? fctx : bctx;
      // (they come in under the header: nothing passes behind its links)
      const clear = Math.min(1, Math.max(0, (f.y - 56) / 60));
      const solid = f.crystal || f.size > 3.2 ? 1 : 0.5 + 0.5 * f.depth;
      ctx.globalAlpha = Math.max(0, f.alpha) * solid * clear * presence;
      const d = f.size * 2;
      ctx.save();
      ctx.translate(f.x, f.y);
      const { crystal, tuft } = ATLAS.snow.sprites;
      if (shapes && (f.crystal || f.size > 3.2)) {
        // (the sculptures are about 44 and 34 design px across)
        const k = f.crystal ? (d * 2) / 44 : (d * 1.3) / 34;
        const of = f.crystal ? crystal! : tuft!;
        ctx.rotate(f.crystal ? f.angle : f.angle * 0.35);
        ctx.scale(k, k);
        shapes.paint(ctx, 'both', of[f.phase > Math.PI ? 1 : 0]!);
      } else {
        const k = streak(f);
        if (k > 1.02) {
          ctx.rotate(Math.atan2(f.vy, f.vx));
          ctx.scale(k, 1 / Math.sqrt(k));
        }
        ctx.drawImage(f.depth < 0.25 ? sprites.soft : sprites.round, -d / 2, -d / 2, d, d);
      }
      ctx.restore();
    }
    bctx.globalAlpha = 1;
    fctx.globalAlpha = 1;
  };

  /* the pointer brushes the snow; a tap throws a puff of it */
  let brush: Brush | null = null;
  let brushUntil = 0;
  let last: { x: number; y: number; t: number } | null = null;
  const local = (e: PointerEvent) => {
    const r = stage.getBoundingClientRect();
    return {
      x: e.clientX - r.left,
      y: e.clientY - r.top,
      inside: e.clientY >= r.top && e.clientY <= r.bottom,
    };
  };
  const onMove = (e: PointerEvent) => {
    const p = local(e);
    if (!p.inside) return;
    const now = performance.now();
    if (last && now > last.t) {
      const dt = Math.max(0.008, (now - last.t) / 1000);
      const vx = (p.x - last.x) / dt;
      const vy = (p.y - last.y) / dt;
      const prev = brush ?? { vx: 0, vy: 0 };
      brush = {
        x: p.x,
        y: p.y,
        vx: prev.vx * 0.5 + Math.max(-1600, Math.min(1600, vx)) * 0.5,
        vy: prev.vy * 0.5 + Math.max(-1600, Math.min(1600, vy)) * 0.5,
        radius: e.pointerType === 'touch' ? 120 : 150,
      };
      brushUntil = now + 140;
    }
    last = { x: p.x, y: p.y, t: now };
    wake();
  };
  const onDown = (e: PointerEvent) => {
    const target = e.target as Element | null;
    if (target?.closest('button, a, input, select, [role="tab"], [role="button"]')) return;
    const p = local(e);
    burst(flakes, p.x, p.y);
    props?.tap((p.x - fx) / fu, (p.y - fy) / fu);
    wake();
  };
  /** The pointer in design px, while it has moved over the stage in the last 2 s. */
  const pointerDesign = (now: number) =>
    last && now - last.t < 2000 ? { x: (last.x - fx) / fu, y: (last.y - fy) / fu } : null;

  /* the loop: only while the stage is on screen and the tab visible */
  let visible = true;
  let raf = 0;
  let prev = 0;
  let t = 0;
  let swirlAt = -Infinity;
  const frame = (now: number) => {
    raf = 0;
    if (!visible || document.hidden) return;
    // nothing to draw before the winter arrives (weather() wakes the loop when it does)
    if (presence <= 0) return;
    const dt = prev ? Math.min(0.05, (now - prev) / 1000) : 1 / 60;
    prev = now;
    t += dt;
    if (brush && now > brushUntil) brush = null;
    step(flakes, dt, { w, h, floor, t, swirlAt, brush, gale, stopping }, rnd);
    draw();
    if (stopping && cleared(flakes)) {
      // it has stopped snowing: the figures stand still and the loop rests until the visitor is back
      props?.rest(true);
      return;
    }
    props?.update(t, dt, windAt(t, swirlAt) + gale * 0.3, pointerDesign(now));
    raf = requestAnimationFrame(frame);
  };
  const wake = () => {
    if (opts.reduced || raf || !visible || document.hidden) return;
    prev = 0;
    raf = requestAnimationFrame(frame);
  };
  const io = new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    wake();
  });
  const ro = new ResizeObserver(() => {
    measure();
    if (opts.reduced) draw();
  });
  const onVisibility = () => wake();
  const offRest = opts.reduced
    ? () => undefined
    : onVisitorRest((resting) => {
        stopping = resting;
        if (resting) return; // the snow already in the air lands; then the loop stops by itself
        props?.rest(false);
        wake();
      });

  const mount = (s: HTMLElement) => {
    slide = s;
    const frameEl = s.querySelector(':scope > .stage-frame');
    if (back.parentElement !== s) s.insertBefore(back, frameEl);
    const root = s.querySelector<HTMLElement>('.xmas-props');
    props = root ? createPropsView(root, () => narrowQuery.matches, color) : null;
    if (opts.reduced) props?.still();
    measure();
    if (opts.reduced) draw();
  };

  void imageOf('snow')
    .then((image) => {
      // (a cool outline: in ochre, things this small look like popcorn)
      shapes = makeSheet(ATLAS.snow, image, dpr * 0.8, {
        width: 1.7,
        tall: 26,
        melts: false,
        ink: ['#b3a6d4', '#8287c4'],
      });
      if (opts.reduced) draw();
    })
    .catch(() => undefined); // dots, then

  const current = stage.querySelector<HTMLElement>('.stage-slide[data-role="current"]');
  if (current) mount(current);
  else measure();
  io.observe(stage);
  ro.observe(stage);
  if (!opts.reduced) {
    window.addEventListener('pointermove', onMove, { passive: true });
    stage.addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    wake();
  } else draw();

  return {
    mount,
    setColor: (s) => {
      color = s;
      props?.setColor(s);
    },
    swirl: () => {
      swirlAt = t;
      props?.cheer();
      wake();
    },
    weather: (p, g) => {
      const gone = presence > 0 && p <= 0;
      presence = p;
      gale = g;
      if (opts.reduced || gone) draw();
      wake();
    },
    cheer: () => props?.cheer(),
    stop: () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      offRest();
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerdown', onDown);
      document.removeEventListener('visibilitychange', onVisibility);
      back.remove();
      front.remove();
    },
  };
}
