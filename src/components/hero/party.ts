import {
  blast,
  cleared,
  makeScraps,
  puff,
  scatter,
  stepScraps,
  type Air,
  type Scrap,
} from '@/features/hero/confetti';
import {
  isOver,
  makeShell,
  skySpot,
  type Bloom,
  type Shell,
  type ShellSpec,
} from '@/features/hero/fireworks';
import { FLOOR, HEADER_NARROW, MUZZLE, PROPS, untilMidnight } from '@/features/hero/newyear';
import { seeded } from '@/features/hero/random';
import { audioEngine } from '@/services/engines';
import { drawShell } from './fireworksCanvas';
import { createPropsView, type PropsView } from './partyCanvas';
import { drawScrap } from './scrapCanvas';
import { onVisitorRest } from './visitor';

/**
 * The New Year's party on the stage: the fireworks on the sky's canvas, behind the city and the giant
 * word (NewYearScene.tsx), and the confetti on a canvas of its own in front of the Pokémon (models:
 * features/hero/fireworks.ts, confetti.ts). The same loop animates the slide's props (partyCanvas.ts).
 *
 * One firework now and then, a few scraps of paper drifting down. A tap on the sky sends one up to that
 * point; a tap on the cannon fires it; the pointer brushes the paper; GENERAR sets everything off
 * (`cheer`), and so does the visitor's real midnight of December 31 if the page is open.
 *
 * Loaded lazily in the season only (HeroStage). One rAF loop that pauses while the stage is off-screen
 * or the tab hidden and ends when the visitor has been away a while; with reduced motion it draws a
 * single still frame, fireworks in bloom. Canvas 2D only.
 */
export interface Party {
  /** The current slide: the fireworks live in its sky. */
  mount(slide: HTMLElement): void;
  /** The mode's colour: the props' shadows take its deep tone. */
  setColor(slide: string): void;
  /** GENERAR: a volley, the cannon, everybody happy. */
  cheer(): void;
  /** The countdown (countdown.ts): the scene is there or not yet; a beat; the clock's time; zero. */
  show(on: boolean): void;
  beat(): void;
  setTime(left: number): void;
  /** Sends up the shells that will burst in `rise` seconds. */
  launch(rise: number): void;
  midnight(): void;
  stop(): void;
}

/** Seconds from one firework to the next while nothing else happens. */
const PAUSE = [1.7, 3.6] as const;

export function startParty(
  stage: HTMLElement,
  opts: { reduced: boolean; lowPower: boolean; color: string; shown?: boolean },
): Party {
  const front = document.createElement('canvas');
  front.className = 'ny-confetti';
  front.setAttribute('aria-hidden', 'true');
  stage.querySelector('.stage-slides')?.after(front);
  const fctx = front.getContext('2d')!;
  let sky: HTMLCanvasElement | null = null;
  let sctx: CanvasRenderingContext2D | null = null;
  const dpr = Math.min(window.devicePixelRatio || 1, opts.lowPower ? 1 : 1.5);
  const density = opts.lowPower ? 0.55 : 1;

  let w = 1;
  let h = 1;
  /** The design frame inside the stage box: its offset and its px per design px. */
  let fx = 0;
  let fy = 0;
  let fu = 1;
  let slide: HTMLElement | null = null;
  let props: PropsView | null = null;
  let color = opts.color;
  let shown = opts.shown ?? true;
  let time = 0;
  /** The visitor has been away a while: no more fireworks, the figures stand still. */
  let stopping = false;
  const narrowQuery = window.matchMedia('(max-width: 820px), (orientation: portrait)');
  const narrow = () => narrowQuery.matches;
  const rnd = seeded(20270101);
  const scraps: Scrap[] = makeScraps(opts.lowPower ? 80 : 170, rnd);
  let shells: Shell[] = [];
  let lastX: number | undefined;
  let next = 1.2;

  const floorY = () => fy + (FLOOR.line + 34) * fu;
  const drifting = () => (opts.lowPower ? 9 : narrow() ? 12 : 20);
  const measure = () => {
    const r = stage.getBoundingClientRect();
    const nw = Math.max(1, Math.round(r.width));
    const nh = Math.max(1, Math.round(r.height));
    for (const s of scraps) {
      s.x *= nw / w;
      s.y *= nh / h;
    }
    w = nw;
    h = nh;
    for (const c of [front, sky]) {
      if (!c) continue;
      c.width = Math.round(w * dpr);
      c.height = Math.round(h * dpr);
    }
    const fr = slide?.querySelector<HTMLElement>(':scope > .stage-frame')?.getBoundingClientRect();
    if (fr) {
      fx = fr.left - r.left;
      fy = fr.top - r.top;
      fu = fr.width / 1440 || 1;
    }
    // (the figures are as sharp as the Pokémon next to them; the rest does not need it)
    props?.resize(fu, Math.min(window.devicePixelRatio || 1, opts.lowPower ? 1.5 : 2));
  };

  const drawSky = () => {
    if (!sky || !sctx) return;
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.clearRect(0, 0, sky.width, sky.height);
    if (!shown) return;
    sctx.setTransform(dpr * fu, 0, 0, dpr * fu, dpr * fx, dpr * fy);
    for (const s of shells) drawShell(sctx, s);
    if (!shells.length) return;
    // (dimmed behind the header, whose links are read over the sky)
    const tall = narrow() ? HEADER_NARROW : 66;
    sctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const veil = sctx.createLinearGradient(0, tall - 26, 0, tall + 14);
    veil.addColorStop(0, 'rgba(0,0,0,0.78)');
    veil.addColorStop(1, 'rgba(0,0,0,0)');
    sctx.globalCompositeOperation = 'destination-out';
    sctx.fillStyle = veil;
    sctx.fillRect(0, 0, w, tall + 14);
    sctx.globalCompositeOperation = 'source-over';
  };
  const drawScraps = () => {
    fctx.setTransform(1, 0, 0, 1, 0, 0);
    fctx.clearRect(0, 0, front.width, front.height);
    if (!shown) return;
    fctx.lineJoin = 'round';
    fctx.lineCap = 'round';
    for (const s of scraps) {
      if (s.idle) continue;
      // (they come in under the header: nothing passes behind its links)
      const clear = Math.min(1, Math.max(0, (s.y - 56) / 50));
      if (clear <= 0) continue;
      fctx.globalAlpha = Math.min(1, s.alpha * 1.6) * clear;
      drawScrap(fctx, s, s.size * Math.max(0.72, Math.min(1.1, fu)), dpr);
    }
    fctx.globalAlpha = 1;
  };

  /* what goes off */
  const send = (spec: Partial<ShellSpec> & { x: number; y: number }) => {
    if (shells.length < (opts.lowPower ? 6 : 12)) shells.push(makeShell({ density, ...spec }, rnd));
  };
  const throwPaper = (
    n: number,
    x: number,
    y: number,
    aim: number,
    spread: number,
    speed: number,
  ) => blast(scraps, { x, y, aim, spread, speed: speed * fu, n }, rnd);
  /** The cannon's confetti (its kick is the props'). */
  const shoot = (n: number) => {
    const p = narrow() ? PROPS.cannon.narrow : PROPS.cannon;
    const x = fx + (p.x + MUZZLE.x * p.k) * fu;
    const y = fy + (p.y + MUZZLE.y * p.k) * fu;
    throwPaper(n, x, y, MUZZLE.aim, 0.34, 1750);
  };
  /** A bouquet across the sky: five shells that burst `rise` seconds from now, one after another. */
  const volley = (rise: number, apart: number) => {
    const spots: [number, number, Bloom, number][] = narrow()
      ? [
          [550, 110, 'peony', 116],
          [890, 120, 'ring', 120],
          [720, 60, 'willow', 134],
          [490, 240, 'star', 92],
          [950, 260, 'peony', 96],
        ]
      : [
          [320, 210, 'peony', 178],
          [1120, 200, 'ring', 184],
          [720, 140, 'willow', 200],
          [84, 290, 'star', 140],
          [1360, 290, 'peony', 150],
        ];
    spots.forEach(([x, y, bloom, size], i) => send({ x, y, bloom, size, rise: rise + i * apart }));
  };
  const cheer = () => {
    volley(0.55, 0.16);
    shoot(opts.lowPower ? 26 : 54);
    props?.cheer();
    wake();
  };

  /* the pointer brushes the paper; a tap sends a firework up, or sets a prop off */
  let brush: Air['brush'] = null;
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
      const cap = (v: number) => Math.max(-1600, Math.min(1600, v));
      const prev = brush ?? { vx: 0, vy: 0 };
      brush = {
        x: p.x,
        y: p.y,
        vx: prev.vx * 0.5 + cap((p.x - last.x) / dt) * 0.5,
        vy: prev.vy * 0.5 + cap((p.y - last.y) / dt) * 0.5,
        radius: e.pointerType === 'touch' ? 110 : 140,
      };
      brushUntil = now + 140;
    }
    last = { x: p.x, y: p.y, t: now };
    wake();
  };
  const onDown = (e: PointerEvent) => {
    if (!shown) return;
    const target = e.target as Element | null;
    if (target?.closest('button, a, input, select, [role="tab"], [role="button"]')) return;
    const p = local(e);
    const at = { x: (p.x - fx) / fu, y: (p.y - fy) / fu };
    puff(scraps, p.x, p.y);
    const hit = props?.tap(at.x, at.y);
    if (hit === 'cannon') {
      shoot(opts.lowPower ? 24 : 48);
      audioEngine.play('popper');
    } else if (hit === 'clock') audioEngine.play('ring');
    else if (hit === 'volcano') audioEngine.play('fizz');
    else if (!hit && !target?.closest('.stage-piece') && at.y < FLOOR.line - 60) {
      // the open sky: one goes up from the city to where they pointed
      send({ x: at.x, y: Math.max(narrow() ? 20 : 90, at.y), rise: 0.5 });
      audioEngine.play('firework');
    }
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
  const frame = (now: number) => {
    raf = 0;
    if (!visible || document.hidden || !shown) return;
    const dt = prev ? Math.min(0.05, (now - prev) / 1000) : 1 / 60;
    prev = now;
    t += dt;
    if (brush && now > brushUntil) brush = null;
    for (const s of shells) s.age += dt;
    shells = shells.filter((s) => !isOver(s));
    if (!stopping && t > next && !counting) {
      const p = skySpot(rnd, narrow(), lastX);
      lastX = p.x;
      send(p);
      next = t + PAUSE[0] + rnd() * (PAUSE[1] - PAUSE[0]);
    }
    const air: Air = {
      w,
      h,
      floor: floorY(),
      t,
      drifting: stopping || counting ? 0 : drifting(),
      brush,
    };
    stepScraps(scraps, dt, air, rnd);
    drawSky();
    drawScraps();
    if (stopping && !shells.length && cleared(scraps)) {
      // all quiet: the figures stand still and the loop rests until the visitor is back
      props?.rest(true);
      return;
    }
    props?.update(t, dt, pointerDesign(now));
    raf = requestAnimationFrame(frame);
  };
  /** The countdown is running: the sky waits for midnight. */
  let counting = false;
  const wake = () => {
    if (opts.reduced || raf || !visible || !shown || document.hidden) return;
    prev = 0;
    raf = requestAnimationFrame(frame);
  };
  /** Reduced motion: four fireworks in full bloom and a few scraps in the air, all still. */
  const still = () => {
    const spots: [number, number, Bloom, number, number][] = narrow()
      ? [
          [530, 70, 'peony', 74, 0.55],
          [900, 60, 'ring', 78, 0.6],
          [720, 30, 'willow', 84, 0.8],
        ]
      : [
          [348, 176, 'peony', 128, 0.6],
          [1092, 166, 'ring', 136, 0.6],
          [720, 124, 'willow', 116, 0.85],
          [96, 210, 'star', 92, 0.7],
          [1356, 200, 'peony', 100, 0.7],
        ];
    const same = seeded(7);
    shells = spots.map(([x, y, bloom, size, age]) => {
      const s = makeShell({ x, y, bloom, size, rise: 0.5, density }, same);
      s.age = 0.5 + age;
      return s;
    });
    for (const s of scraps) s.idle = true;
    scatter(scraps, 14, { w, floor: floorY() }, same);
    drawSky();
    drawScraps();
  };

  const io = new IntersectionObserver((entries) => {
    visible = entries.some((e) => e.isIntersecting);
    wake();
  });
  const ro = new ResizeObserver(() => {
    measure();
    if (opts.reduced) still();
  });
  const onVisibility = () => wake();
  const offRest = opts.reduced
    ? () => undefined
    : onVisitorRest((resting) => {
        stopping = resting;
        if (resting) return; // what is in the air comes down; then the loop stops by itself
        props?.rest(false);
        wake();
      });

  const mount = (s: HTMLElement) => {
    slide = s;
    sky = s.querySelector<HTMLCanvasElement>('.ny-fireworks');
    sctx = sky?.getContext('2d') ?? null;
    const root = s.querySelector<HTMLElement>('.ny-props');
    props = root ? createPropsView(root, narrow, color) : null;
    props?.setTime(time);
    if (opts.reduced) props?.still();
    measure();
    if (opts.reduced) still();
  };

  const current = stage.querySelector<HTMLElement>('.stage-slide[data-role="current"]');
  if (current) mount(current);
  else measure();
  io.observe(stage);
  ro.observe(stage);
  let bells = 0;
  if (!opts.reduced) {
    window.addEventListener('pointermove', onMove, { passive: true });
    stage.addEventListener('pointerdown', onDown, { passive: true });
    document.addEventListener('visibilitychange', onVisibility);
    if (shown) scatter(scraps, drifting(), { w, floor: floorY() }, rnd);
    wake();
    // the real thing, if the page is open at midnight on December 31
    const left = untilMidnight(new Date());
    if (left !== null)
      bells = window.setTimeout(() => {
        cheer();
        audioEngine.play('midnight');
      }, left);
  }

  return {
    mount,
    setColor: (s) => {
      color = s;
      props?.setColor(s);
    },
    cheer,
    show: (on) => {
      shown = on;
      counting = on && !opts.reduced && stage.dataset.party === 'before';
      if (opts.reduced) still();
      else {
        drawSky();
        drawScraps();
      }
      wake();
    },
    beat: () => props?.beat(),
    setTime: (left) => {
      time = left;
      props?.setTime(left);
    },
    launch: (rise) => volley(rise, 0.13),
    midnight: () => {
      counting = false;
      next = t + 1.6;
      props?.cheer();
      // the cannon, and paper from both bottom corners
      const n = opts.lowPower ? 18 : 44;
      shoot(n);
      throwPaper(n, 0, h * 0.8, -1.05, 0.4, 2100);
      throwPaper(n, w, h * 0.8, -Math.PI + 1.05, 0.4, 2100);
      wake();
    },
    stop: () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      window.clearTimeout(bells);
      offRest();
      io.disconnect();
      ro.disconnect();
      window.removeEventListener('pointermove', onMove);
      stage.removeEventListener('pointerdown', onDown);
      document.removeEventListener('visibilitychange', onVisibility);
      front.remove();
    },
  };
}
