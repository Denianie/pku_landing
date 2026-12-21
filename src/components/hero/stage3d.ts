import { castOf } from '@/features/hero/castCache';
import { stageColor } from '@/features/hero/stage';
import { hasCharacter, turnsFigure } from '@/features/stage3d/characters/ids';
import type { Rect } from '@/features/stage3d/layout';
import type { FromStage3d, ToStage3d } from '@/features/stage3d/stage3d.worker';
import Stage3dWorker from '@/features/stage3d/stage3d.worker?worker';
import type { ModeId } from '@/features/team-generator/modes';
import { useSpin } from '@/stores/spinStore';

/**
 * Wires the 3D stage decor into the mode stage. All the 3D work (three.js, the WebGL context,
 * shader compilation, every frame) happens in a worker on an OffscreenCanvas
 * (features/stage3d/stage3d.worker.ts): the page's main thread — the machine, the rig, input —
 * never waits for it. This side only:
 *
 *  - puts the <canvas> in the current slide's `scene` layer (under the giant word and the Pokémon);
 *  - sends sizes (read through an IntersectionObserver: no forced layout), the pointer parallax and
 *    the mode;
 *  - mode change with the panel wipe: the outgoing slide keeps a still copy of its decor and the
 *    canvas moves to the incoming slide, whose decor enters as the new slide arrives;
 *  - decides when frames are worth drawing: stage on screen, tab visible, no spin running (the spin
 *    is priority 1), the visitor active in the last 14 s (like the character rig);
 *  - a full 3D figure (`data-char3d="turn"`) turns when the visitor drags it (HeroStage then does not
 *    swipe the mode); a tap still makes it hop.
 *
 * Without OffscreenCanvas / module workers / WebGL2 the stage simply stays 2D.
 */

const AWAKE_S = 14;
const MAX_RATIO = 1.5;
/** How long the live canvas waits on the outgoing slide for its still copy. */
const SNAPSHOT_WAIT_MS = 150;
/** Below this much pointer travel (CSS px) a press on a turning figure is a tap: it hops. */
const TAP_PX = 6;

export type SceneState = 'live' | 'paused' | 'asleep' | 'off';

export interface Stage3d {
  /** Shows the decor in this slide: the first slide, or a mode change without a wipe. */
  mount(slide: HTMLElement, modeId: ModeId): void;
  /** Mode change with the wipe; the new decor starts entering after `delay` s. */
  wipe(out: HTMLElement, inn: HTMLElement, modeId: ModeId, delay: number): void;
  /** Christmas: the snow has arrived (or not yet). */
  snow(on: boolean): void;
  stop(): void;
}

const trail = (step: string) => {
  const w = window as unknown as { __STAGE3D_BOOT__?: string[] };
  if (location.search.includes('debug'))
    (w.__STAGE3D_BOOT__ ??= []).push(`${Math.round(performance.now())} ${step}`);
};

const plain = (r: DOMRectReadOnly): Rect => ({
  left: r.left,
  top: r.top,
  width: r.width,
  height: r.height,
});

/** The slide's and its design frame's rectangles, read without forcing a layout. */
function readRects(slide: HTMLElement): Promise<{ canvas: Rect; frame: Rect } | null> {
  const frame = slide.querySelector<HTMLElement>(':scope > .stage-frame');
  if (!frame) return Promise.resolve(null);
  return new Promise((resolve) => {
    const got = new Map<Element, DOMRectReadOnly>();
    const io = new IntersectionObserver((entries) => {
      for (const e of entries) got.set(e.target, e.boundingClientRect);
      if (got.size < 2) return;
      io.disconnect();
      const c = got.get(slide)!;
      const f = got.get(frame)!;
      resolve(c.width > 0 && f.width > 0 ? { canvas: plain(c), frame: plain(f) } : null);
    });
    io.observe(slide);
    io.observe(frame);
  });
}

export function supports3d(): boolean {
  return (
    typeof Worker !== 'undefined' &&
    typeof HTMLCanvasElement !== 'undefined' &&
    'transferControlToOffscreen' in HTMLCanvasElement.prototype
  );
}

/**
 * Starts the decor. `at()` says which slide and mode are current (the visitor may change the mode
 * while the worker starts); `cancelled()` aborts. Resolves to null when 3D is not available.
 */
export async function startStage3d(
  stage: HTMLElement,
  at: () => { slide: HTMLElement; mode: ModeId } | null,
  cancelled: () => boolean,
  /** Christmas season (features/hero/xmas.ts): snow on the podium's rim, if it has arrived. */
  { xmas = false, snowed = false }: { xmas?: boolean; snowed?: boolean } = {},
): Promise<Stage3d | null> {
  if (!supports3d()) {
    stage.dataset.scene = 'off';
    return null;
  }
  const first = at();
  const rects = first ? await readRects(first.slide) : null;
  if (!first || !rects || cancelled()) return null;

  const canvas = document.createElement('canvas');
  canvas.className = 'stage-scene-canvas';
  canvas.setAttribute('aria-hidden', 'true');
  const offscreen = canvas.transferControlToOffscreen();
  // the 3D figures get a canvas of their own, above the giant word (layer `figure` of the frame)
  const figureCanvas = document.createElement('canvas');
  figureCanvas.className = 'stage-figure-canvas';
  figureCanvas.setAttribute('aria-hidden', 'true');
  const figureOffscreen = figureCanvas.transferControlToOffscreen();
  const worker = new Stage3dWorker();
  const send = (m: ToStage3d, transfer: Transferable[] = []) => worker.postMessage(m, transfer);

  let mode = first.mode;
  let ratio = Math.min(window.devicePixelRatio || 1, MAX_RATIO);
  let frames = 0;
  let current: HTMLElement | null = null;
  let off = false;
  let ready = false;
  let running = false;
  let awakeUntil = 0;
  let inView = true;
  let busy = useSpin.getState().busy;
  let pointerRaf = 0;
  let sentMx = NaN;
  let sentMy = NaN;
  let snapSeq = 0;
  let sleepTimer = 0;
  let swap: {
    id: number;
    out: HTMLElement;
    inn: HTMLElement;
    mode: ModeId;
    delay: number;
    at: number;
    timer: number;
  } | null = null;
  let boot: { contextMs: number; compileMs: number } | null = null;
  let spinAngle = 0;
  /** The visitor's drag on a turning figure. */
  let drag: { pointer: number; x: number; travel: number } | null = null;

  const holder = (s: HTMLElement) => s.querySelector<HTMLElement>(':scope > [data-layer="scene"]');
  const figureHolder = (s: HTMLElement) =>
    s.querySelector<HTMLElement>(':scope > .stage-frame > [data-layer="figure"]');
  const place = (s: HTMLElement) => {
    const fh = figureHolder(s);
    if (fh && figureCanvas.parentElement !== fh) fh.appendChild(figureCanvas);
    const h = holder(s);
    if (h && canvas.parentElement !== h) h.appendChild(canvas);
    current = s;
  };
  /** The mode's centre Pokémon, when it has a 3D figure (features/stage3d/characters). */
  const figureOf = (m: ModeId) => {
    const id = castOf(m).center;
    return hasCharacter(id) ? id : null;
  };
  /** `turns`: a full figure the visitor can turn (`data-char3d="turn"`); else a relief (''). */
  const showFigure = (s: HTMLElement, on: boolean, turns = false) => {
    if (on) s.dataset.char3d = turns ? 'turn' : '';
    else delete s.dataset.char3d;
  };
  const setState = (s: SceneState) => {
    if (stage.dataset.scene !== s) stage.dataset.scene = s;
  };
  const shouldRun = () =>
    ready && !off && inView && !document.hidden && !busy && performance.now() < awakeUntil;
  const restingState = (): SceneState =>
    off ? 'off' : busy || !inView || document.hidden ? 'paused' : 'asleep';

  /* the pointer parallax: the same smoothed values the DOM layers use (HeroStage sets them) */
  const pointerLoop = () => {
    pointerRaf = 0;
    if (!running) return;
    const mx = parseFloat(stage.style.getPropertyValue('--mx')) || 0;
    const my = parseFloat(stage.style.getPropertyValue('--my')) || 0;
    if (Math.abs(mx - sentMx) > 1e-4 || Math.abs(my - sentMy) > 1e-4) {
      sentMx = mx;
      sentMy = my;
      send({ type: 'pointer', mx, my });
    }
    pointerRaf = requestAnimationFrame(pointerLoop);
  };

  const update = () => {
    const run = shouldRun();
    if (run && !running) {
      running = true;
      send({ type: 'run' });
      if (!pointerRaf) pointerRaf = requestAnimationFrame(pointerLoop);
    } else if (!run && running) {
      running = false;
      send({ type: 'stop' });
      cancelAnimationFrame(pointerRaf);
      pointerRaf = 0;
    }
    setState(running ? 'live' : restingState());
    window.clearTimeout(sleepTimer);
    if (running) sleepTimer = window.setTimeout(update, awakeUntil - performance.now() + 20);
  };
  const wake = (seconds = AWAKE_S) => {
    if (off) return;
    awakeUntil = Math.max(awakeUntil, performance.now() + seconds * 1000);
    update();
  };
  const refit = async () => {
    if (!current) return;
    const r = await readRects(current);
    if (r && !off) send({ type: 'fit', canvasRect: r.canvas, frameRect: r.frame });
  };

  /** A still copy of a canvas, left in the outgoing slide while it is wiped away. */
  const leaveStill = (bitmap: ImageBitmap | null, className: string, into: HTMLElement | null) => {
    if (!bitmap) return;
    const still = document.createElement('canvas');
    still.className = className;
    still.setAttribute('aria-hidden', 'true');
    still.width = bitmap.width;
    still.height = bitmap.height;
    const ctx = still.getContext('bitmaprenderer');
    if (ctx && into) {
      ctx.transferFromImageBitmap(bitmap);
      into.appendChild(still);
    } else bitmap.close();
  };
  const finishSwap = (bitmap: ImageBitmap | null, figure: ImageBitmap | null = null) => {
    if (!swap) return;
    const s = swap;
    swap = null;
    window.clearTimeout(s.timer);
    leaveStill(bitmap, 'stage-scene-canvas', holder(s.out));
    // the outgoing slide's figure: its still copy (its 2D artwork stays hidden there)
    leaveStill(figure, 'stage-figure-canvas', figureHolder(s.out));
    place(s.inn);
    mode = s.mode;
    const elapsed = (performance.now() - s.at) / 1000;
    send({
      type: 'mode',
      mode,
      color: stageColor(mode),
      delay: Math.max(0, s.delay - elapsed),
      character: figureOf(mode),
    });
    wake();
  };

  /* observers and signs of life (attached once the worker is ready) */
  const io = new IntersectionObserver(([e]) => {
    inView = !!e?.isIntersecting;
    if (inView) wake();
    else update();
  });
  const ro = new ResizeObserver(() => {
    void refit();
    wake(1);
  });
  const onVisible = () => (document.hidden ? update() : wake());
  const onActivity = () => wake();
  const onDown = (e: PointerEvent) => {
    const piece = (e.target as Element | null)?.closest?.('.stage-piece[data-kind="center"]');
    if (piece && piece.closest('.stage-slide')?.getAttribute('data-char3d') === 'turn') {
      // a full figure: take hold of it (a tap — no travel — makes it hop when let go)
      if (e.pointerType !== 'mouse' || e.button === 0) {
        drag = { pointer: e.pointerId, x: e.clientX, travel: 0 };
        send({ type: 'spin', phase: 'start', dx: 0 });
      }
    } else if (piece) send({ type: 'bounce' });
    wake();
  };
  const onDragMove = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.pointer) return;
    const dx = e.clientX - drag.x;
    if (!dx) return;
    drag.x = e.clientX;
    drag.travel += Math.abs(dx);
    send({ type: 'spin', phase: 'move', dx });
    wake();
  };
  const onDragEnd = (e: PointerEvent) => {
    if (!drag || e.pointerId !== drag.pointer) return;
    const tap = drag.travel < TAP_PX;
    drag = null;
    send({ type: 'spin', phase: 'end', dx: 0 });
    if (tap) send({ type: 'bounce' });
    wake();
  };
  let unsubscribe: () => void = () => undefined;

  const handle: Stage3d = {
    mount(s, id) {
      if (off || !ready) return;
      if (swap) finishSwap(null);
      place(s);
      void refit();
      if (id !== mode) {
        mode = id;
        send({
          type: 'mode',
          mode,
          color: stageColor(mode),
          delay: null,
          character: figureOf(mode),
        });
      }
      wake(4);
    },
    wipe(out, inn, id, delay) {
      if (off || !ready) return;
      showFigure(inn, !!figureOf(id), turnsFigure(figureOf(id)));
      if (swap) finishSwap(null);
      const snapId = ++snapSeq;
      swap = {
        id: snapId,
        out,
        inn,
        mode: id,
        delay,
        at: performance.now(),
        timer: window.setTimeout(() => finishSwap(null), SNAPSHOT_WAIT_MS),
      };
      // the live canvas stays on the outgoing slide until its still copy arrives
      send({ type: 'snapshot', id: snapId });
    },
    snow(on) {
      if (off) return;
      send({ type: 'snow', on });
      wake();
    },
    stop() {
      off = true;
      ready = false;
      running = false;
      window.clearTimeout(sleepTimer);
      cancelAnimationFrame(pointerRaf);
      if (swap) window.clearTimeout(swap.timer);
      io.disconnect();
      ro.disconnect();
      document.removeEventListener('visibilitychange', onVisible);
      stage.removeEventListener('pointermove', onActivity);
      stage.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointermove', onDragMove);
      window.removeEventListener('pointerup', onDragEnd);
      window.removeEventListener('pointercancel', onDragEnd);
      window.removeEventListener('keydown', onActivity);
      unsubscribe();
      send({ type: 'dispose' });
      window.setTimeout(() => worker.terminate(), 200);
      canvas.remove();
      figureCanvas.remove();
      for (const el of stage.querySelectorAll<HTMLElement>('[data-char3d]'))
        delete el.dataset.char3d;
      delete stage.dataset.scene;
    },
  };

  /* the worker: three.js, context, shaders — all off this thread */
  const started = new Promise<boolean>((resolve) => {
    worker.onmessage = (e: MessageEvent<FromStage3d>) => {
      const m = e.data;
      switch (m.type) {
        case 'ready':
          boot = { contextMs: m.contextMs, compileMs: m.compileMs };
          trail(
            `worker ready: context ${Math.round(m.contextMs)} ms, compile ${Math.round(m.compileMs)} ms`,
          );
          resolve(true);
          break;
        case 'failed':
          resolve(false);
          break;
        case 'frames':
          frames = m.frames;
          break;
        case 'ratio':
          ratio = m.ratio;
          break;
        case 'off':
          off = true;
          running = false;
          setState('off');
          window.setTimeout(() => handle.stop(), 500);
          break;
        case 'figure':
          // the 3D figure stands in for the centre Pokémon's 2D artwork on this slide
          if (current && m.mode === mode) showFigure(current, m.shown, m.turns);
          break;
        case 'spun':
          spinAngle = m.angle;
          break;
        case 'snapshot':
          if (swap?.id === m.id) finishSwap(m.bitmap, m.figure);
          else {
            m.bitmap?.close();
            m.figure?.close();
          }
          break;
      }
    };
    worker.onerror = () => resolve(false);
  });
  trail('worker created');
  send(
    {
      type: 'init',
      canvas: offscreen,
      figureCanvas: figureOffscreen,
      artBase: (import.meta.env?.BASE_URL ?? '/') + 'pokemon/',
      ratio,
      mode,
      color: stageColor(mode),
      character: figureOf(mode),
      canvasRect: rects.canvas,
      frameRect: rects.frame,
      xmas,
      snowed,
    },
    [offscreen, figureOffscreen],
  );

  const ok = await started;
  if (!ok || cancelled()) {
    if (!ok) {
      worker.terminate();
      stage.dataset.scene = 'off';
    } else handle.stop();
    return null;
  }

  /* the diorama assembles behind the 2D stage */
  const now = at() ?? first;
  place(now.slide);
  mode = now.mode;
  send({ type: 'mode', mode, color: stageColor(mode), delay: 0.05, character: figureOf(mode) });
  ready = true;
  io.observe(stage);
  ro.observe(stage);
  document.addEventListener('visibilitychange', onVisible);
  stage.addEventListener('pointermove', onActivity, { passive: true });
  stage.addEventListener('pointerdown', onDown, { passive: true });
  window.addEventListener('pointermove', onDragMove, { passive: true });
  window.addEventListener('pointerup', onDragEnd, { passive: true });
  window.addEventListener('pointercancel', onDragEnd, { passive: true });
  window.addEventListener('keydown', onActivity);
  unsubscribe = useSpin.subscribe((s) => {
    if (s.busy === busy) return;
    busy = s.busy;
    if (busy) update();
    else wake();
  });
  trail('live');
  wake();

  if (new URLSearchParams(window.location.search).has('debug')) {
    (window as unknown as { __STAGE3D__: unknown }).__STAGE3D__ = {
      get state() {
        return stage.dataset.scene;
      },
      get frames() {
        return frames;
      },
      get ratio() {
        return ratio;
      },
      get mode() {
        return mode;
      },
      get boot() {
        return boot;
      },
      /** The figure's turn after the last drag step (radians). */
      get spin() {
        return spinAngle;
      },
    };
  }
  return handle;
}
