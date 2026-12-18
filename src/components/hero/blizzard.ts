import {
  FRONT_DEPTH,
  burst,
  makeFlakes,
  seeded,
  step,
  streak,
  type Brush,
  type Flake,
  windAt,
} from '@/features/hero/blizzard';
import { mixColor } from '@/features/hero/xmas';
import { animateProps, type PropsAnimator } from './propsMotion';

/**
 * Draws the Christmas blizzard (model: features/hero/blizzard.ts) on two canvases: one inside the
 * current slide, behind the giant word (far flakes), one over the stage in front of the Pokémon (near
 * flakes), so the snow falls through the scene's layers. Cartoon sprites tinted with the mode's deep
 * tone (a soft rim, so the flakes also read over the white word and the snowy floor). The pointer
 * brushes the snow, a tap throws a puff of it, GENERAR stirs up a short blizzard (`swirl`). The same
 * loop animates the slide's winter props (propsMotion.ts: snowman, reindeer, firs) with the same wind.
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
  stop(): void;
}

const INK = '#2A1B44';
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

/** Cartoon flakes: a soft round one, a blurred far one and a rounded six-armed crystal. */
function makeSprites(slide: string) {
  const rim = mixColor(mixColor(slide, INK, 0.45), '#ffffff', 0.35);
  const round = sprite(64, (g, c) => {
    const grad = g.createRadialGradient(c * 0.85, c * 0.8, 0, c, c, c);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.62, '#ffffff');
    grad.addColorStop(0.86, rim);
    grad.addColorStop(1, 'rgba(255,255,255,0)');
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
  const crystal = sprite(96, (g, c) => {
    const arm = (width: number, color: string) => {
      g.strokeStyle = color;
      g.lineCap = 'round';
      g.lineWidth = width;
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const tip = c * 0.82;
        const ex = c + Math.cos(a) * tip;
        const ey = c + Math.sin(a) * tip;
        g.beginPath();
        g.moveTo(c, c);
        g.lineTo(ex, ey);
        // two rounded branches on each arm
        for (const at of [0.55, 0.78]) {
          const bx = c + Math.cos(a) * tip * at;
          const by = c + Math.sin(a) * tip * at;
          const len = c * (at > 0.6 ? 0.18 : 0.26);
          for (const side of [-1, 1]) {
            g.moveTo(bx, by);
            g.lineTo(bx + Math.cos(a + side * 0.75) * len, by + Math.sin(a + side * 0.75) * len);
          }
        }
        g.stroke();
      }
    };
    arm(c * 0.24, rim); // the outline
    arm(c * 0.14, '#ffffff');
    g.fillStyle = '#ffffff';
    g.beginPath();
    g.arc(c, c, c * 0.16, 0, Math.PI * 2);
    g.fill();
  });
  return { round, soft, crystal };
}

export function startBlizzard(
  stage: HTMLElement,
  opts: { reduced: boolean; lowPower: boolean; color: string },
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
  let props: PropsAnimator | null = null;
  const narrowQuery = window.matchMedia('(max-width: 820px), (orientation: portrait)');
  let sprites = makeSprites(opts.color);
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
    if (!flakes.length) flakes = makeFlakes(opts.lowPower ? 110 : 240, w, h);
  };

  const draw = () => {
    for (const ctx of [bctx, fctx]) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, w, h);
    }
    for (const f of flakes) {
      const ctx = f.depth >= FRONT_DEPTH ? fctx : bctx;
      ctx.globalAlpha = Math.max(0, f.alpha) * (0.5 + 0.5 * f.depth);
      const d = f.size * 2;
      ctx.save();
      ctx.translate(f.x, f.y);
      if (f.crystal) {
        ctx.rotate(f.angle);
        ctx.drawImage(sprites.crystal, -d * 0.95, -d * 0.95, d * 1.9, d * 1.9);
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
    const dt = prev ? Math.min(0.05, (now - prev) / 1000) : 1 / 60;
    prev = now;
    t += dt;
    if (brush && now > brushUntil) brush = null;
    step(flakes, dt, { w, h, floor, t, swirlAt, brush }, rnd);
    props?.update(t, dt, windAt(t, swirlAt), pointerDesign(now));
    draw();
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

  const mount = (s: HTMLElement) => {
    slide = s;
    const frameEl = s.querySelector(':scope > .stage-frame');
    if (back.parentElement !== s) s.insertBefore(back, frameEl);
    const root = s.querySelector<SVGSVGElement>('svg.xmas-props');
    props = root ? animateProps(root, () => narrowQuery.matches) : null;
    measure();
    if (opts.reduced) draw();
  };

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
      sprites = makeSprites(s);
      if (opts.reduced) draw();
    },
    swirl: () => {
      swirlAt = t;
      props?.cheer();
      wake();
    },
    stop: () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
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
