import { stageColor } from '@/features/hero/stage';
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
 *    is priority 1), the visitor active in the last 14 s (like the character rig).
 *
 * Without OffscreenCanvas / module workers / WebGL2 the stage simply stays 2D.
 */

const AWAKE_S = 14;
const MAX_RATIO = 1.5;
/** How long the live canvas waits on the outgoing slide for its still copy. */
const SNAPSHOT_WAIT_MS = 150;

export type SceneState = 'live' | 'paused' | 'asleep' | 'off';

export interface Stage3d {
  /** Shows the decor in this slide: the first slide, or a mode change without a wipe. */
  mount(slide: HTMLElement, modeId: ModeId): void;
  /** Mode change with the wipe; the new decor starts entering after `delay` s. */
  wipe(out: HTMLElement, inn: HTMLElement, modeId: ModeId, delay: number): void;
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
  const frame = slide.querySelector<HTMLElement>('.stage-frame');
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

  const holder = (s: HTMLElement) => s.querySelector<HTMLElement>(':scope > [data-layer="scene"]');
  const place = (s: HTMLElement) => {
    const h = holder(s);
    if (h && canvas.parentElement !== h) h.appendChild(canvas);
    current = s;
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

  const finishSwap = (bitmap: ImageBitmap | null) => {
    if (!swap) return;
    const s = swap;
    swap = null;
    window.clearTimeout(s.timer);
    if (bitmap) {
      const still = document.createElement('canvas');
      still.className = 'stage-scene-canvas';
      still.setAttribute('aria-hidden', 'true');
      still.width = bitmap.width;
      still.height = bitmap.height;
      const ctx = still.getContext('bitmaprenderer');
      if (ctx) {
        ctx.transferFromImageBitmap(bitmap);
        holder(s.out)?.appendChild(still);
      } else bitmap.close();
    }
    place(s.inn);
    mode = s.mode;
    const elapsed = (performance.now() - s.at) / 1000;
    send({ type: 'mode', mode, color: stageColor(mode), delay: Math.max(0, s.delay - elapsed) });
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
    if ((e.target as Element | null)?.closest?.('.stage-piece[data-kind="center"]'))
      send({ type: 'bounce' });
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
        send({ type: 'mode', mode, color: stageColor(mode), delay: null });
      }
      wake(4);
    },
    wipe(out, inn, id, delay) {
      if (off || !ready) return;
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
      window.removeEventListener('keydown', onActivity);
      unsubscribe();
      send({ type: 'dispose' });
      window.setTimeout(() => worker.terminate(), 200);
      canvas.remove();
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
        case 'snapshot':
          if (swap?.id === m.id) finishSwap(m.bitmap);
          else m.bitmap?.close();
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
      ratio,
      mode,
      color: stageColor(mode),
      canvasRect: rects.canvas,
      frameRect: rects.frame,
    },
    [offscreen],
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
  send({ type: 'mode', mode, color: stageColor(mode), delay: 0.05 });
  ready = true;
  io.observe(stage);
  ro.observe(stage);
  document.addEventListener('visibilitychange', onVisible);
  stage.addEventListener('pointermove', onActivity, { passive: true });
  stage.addEventListener('pointerdown', onDown, { passive: true });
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
    };
  }
  return handle;
}
