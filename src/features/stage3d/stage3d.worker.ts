import type { ModeId } from '@/features/team-generator/modes';
import type { Rect } from './layout';
import { createStageScene, type StageScene } from './scene';

/**
 * The 3D stage decor runs here, off the page's main thread: three.js is parsed here, the WebGL
 * context is created here (the first one in a page costs ~100–400 ms while the GPU process starts),
 * the shaders compile here and every frame is drawn here on an OffscreenCanvas whose frames show
 * in the stage's <canvas>. The page only sends sizes, the pointer parallax, the mode and run/stop
 * (components/hero/stage3d.ts). It also keeps its own frame-time governor.
 */

export type ToStage3d =
  | {
      type: 'init';
      canvas: OffscreenCanvas;
      figureCanvas: OffscreenCanvas;
      ratio: number;
      mode: ModeId;
      color: string;
      character: string | null;
      /** URL prefix of the Pokémon renders (`/pokemon/`): reliefs are made from them. */
      artBase: string;
      canvasRect: Rect;
      frameRect: Rect;
      /** Christmas season: snow on the podium's rim, once the winter is here (`snowed`). */
      xmas: boolean;
      snowed: boolean;
    }
  | { type: 'fit'; canvasRect: Rect; frameRect: Rect }
  | { type: 'mode'; mode: ModeId; color: string; delay: number | null; character: string | null }
  | { type: 'pointer'; mx: number; my: number }
  | { type: 'run' }
  | { type: 'stop' }
  | { type: 'bounce' }
  /** Christmas: the snow has arrived. */
  | { type: 'snow'; on: boolean }
  /** The visitor turns a full figure by dragging it: take hold, drag by dx CSS px, let go. */
  | { type: 'spin'; phase: 'start' | 'move' | 'end'; dx: number }
  | { type: 'snapshot'; id: number }
  | { type: 'dispose' };

export type FromStage3d =
  | { type: 'ready'; contextMs: number; compileMs: number }
  | { type: 'failed' }
  | { type: 'frames'; frames: number }
  | { type: 'ratio'; ratio: number }
  | { type: 'off' }
  /** `turns`: a full figure stands there (dragging it turns it, instead of swiping the stage). */
  | { type: 'figure'; mode: ModeId; shown: boolean; turns: boolean }
  /** The figure's turn after a drag step (radians), for the page's debug handle. */
  | { type: 'spun'; angle: number }
  | { type: 'snapshot'; id: number; bitmap: ImageBitmap | null; figure: ImageBitmap | null };

const scope = self as unknown as DedicatedWorkerGlobalScope;
const post = (m: FromStage3d, transfer: Transferable[] = []) => scope.postMessage(m, transfer);

const rafFn: (cb: (t: number) => void) => number =
  typeof scope.requestAnimationFrame === 'function'
    ? (cb) => scope.requestAnimationFrame(cb)
    : (cb) => setTimeout(() => cb(performance.now()), 16) as unknown as number;
const cafFn: (id: number) => void =
  typeof scope.cancelAnimationFrame === 'function'
    ? (id) => scope.cancelAnimationFrame(id)
    : (id) => clearTimeout(id);

const SLOW_MS = 26;
const SETTLE_MS = 1200;

let scene: StageScene | null = null;
let canvas: OffscreenCanvas | null = null;
let figureCanvas: OffscreenCanvas | null = null;
let running = false;
let raf = 0;
let last = 0;
let frames = 0;
let mx = 0;
let my = 0;
let ratio = 1;
let artBase = '/pokemon/';
/** Mode changes run one after another (a figure may have to load first). */
let queue: Promise<void> = Promise.resolve();
let startedAt = 0;
const recent: number[] = [];
let slowFor = 0;

const median = (a: number[]) => {
  const s = [...a].sort((x, y) => x - y);
  return s[s.length >> 1] ?? 0;
};

function govern(now: number, interval: number) {
  if (now - startedAt < SETTLE_MS || interval > 250) return;
  recent.push(interval);
  if (recent.length > 30) recent.shift();
  if (recent.length < 30) return;
  if (median(recent) > SLOW_MS) slowFor += interval / 1000;
  else slowFor = Math.max(0, slowFor - interval / 2000);
  if (slowFor < 1.5) return;
  slowFor = 0;
  recent.length = 0;
  if (ratio > 1 && scene) {
    ratio = 1;
    scene.setPixelRatio(1);
    post({ type: 'ratio', ratio });
  } else {
    stop();
    post({ type: 'off' });
  }
}

function tick(now: number) {
  raf = 0;
  if (!running || !scene) return;
  const interval = last ? now - last : 1000 / 60;
  last = now;
  scene.render(Math.min(0.05, interval / 1000), mx, my);
  frames++;
  if (frames % 30 === 0) post({ type: 'frames', frames });
  govern(now, interval);
  if (running) raf = rafFn(tick);
}

function stop() {
  running = false;
  if (raf) cafFn(raf);
  raf = 0;
  last = 0;
  post({ type: 'frames', frames });
}

scope.onmessage = async (e: MessageEvent<ToStage3d>) => {
  const m = e.data;
  switch (m.type) {
    case 'init': {
      canvas = m.canvas;
      figureCanvas = m.figureCanvas;
      let t = performance.now();
      scene = createStageScene(canvas, figureCanvas, {
        xmas: m.xmas,
        snowed: m.snowed,
      });
      const contextMs = performance.now() - t;
      if (!scene) {
        post({ type: 'failed' });
        return;
      }
      ratio = m.ratio;
      artBase = m.artBase;
      scene.setPixelRatio(ratio);
      scene.fit(m.canvasRect, m.frameRect);
      if (m.character) await scene.loadFigure(m.character, artBase);
      scene.setMode(m.mode, m.color, null, m.character);
      t = performance.now();
      await scene.prepare();
      startedAt = performance.now();
      post({ type: 'ready', contextMs, compileMs: performance.now() - t });
      break;
    }
    case 'fit':
      scene?.fit(m.canvasRect, m.frameRect);
      if (!running) scene?.drawNow();
      break;
    case 'mode': {
      const at = performance.now();
      queue = queue.then(async () => {
        if (!scene) return;
        if (m.character) await scene.loadFigure(m.character, artBase);
        // the entrance keeps its moment even if the figure took a while to load
        const late = (performance.now() - at) / 1000;
        const delay = m.delay === null ? null : Math.max(0, m.delay - late);
        const shown = scene.setMode(m.mode, m.color, delay, m.character);
        post({ type: 'figure', mode: m.mode, shown, turns: shown && scene.turns });
      });
      break;
    }
    case 'pointer':
      mx = m.mx;
      my = m.my;
      break;
    case 'run':
      if (!running && scene) {
        running = true;
        last = 0;
        raf = rafFn(tick);
      }
      break;
    case 'stop':
      if (running) stop();
      break;
    case 'bounce':
      scene?.bounce();
      break;
    case 'snow':
      scene?.setSnow(m.on);
      if (!running) scene?.drawNow();
      break;
    case 'spin':
      if (!scene) break;
      scene.spin(m.phase, m.dx);
      if (m.phase !== 'start') post({ type: 'spun', angle: scene.spinAngle });
      break;
    case 'snapshot': {
      let bitmap: ImageBitmap | null = null;
      let figure: ImageBitmap | null = null;
      if (scene && canvas) {
        // draw and copy in the same task, while the drawing buffers are intact
        scene.drawNow();
        const copy = (c: OffscreenCanvas | null) =>
          c ? createImageBitmap(c).catch(() => null) : Promise.resolve(null);
        [bitmap, figure] = await Promise.all([copy(canvas), copy(figureCanvas)]);
      }
      const transfer = [bitmap, figure].filter((b): b is ImageBitmap => !!b);
      post({ type: 'snapshot', id: m.id, bitmap, figure }, transfer);
      break;
    }
    case 'dispose':
      stop();
      scene?.dispose();
      scene = null;
      scope.close();
      break;
  }
};
