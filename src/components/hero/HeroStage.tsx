import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { flushSync } from 'react-dom';
import { ArrowLeft, ArrowRight, Shuffle } from 'lucide-react';
import { useSettings } from '@/stores/settingsStore';
import { useSpin } from '@/stores/spinStore';
import { useUi } from '@/stores/uiStore';
import { useT } from '@/hooks/useT';
import { useCtaLabel } from '@/hooks/useCtaLabel';
import { useReducedMotion, isReducedMotion } from '@/hooks/useReducedMotion';
import { selectMode, useModeAvailability } from '@/hooks/useModeAvailability';
import { FEATURED_MODES, type ModeId } from '@/features/team-generator/modes';
import { audioEngine } from '@/services/engines';
import { format } from '@/i18n';
import {
  CENTER,
  CORNERS,
  FLOATERS,
  LAYER_DEPTH,
  LAYER_TRAVEL,
  SHADOWS,
  WIPE_DRIFT,
  WIPE_MS,
  WORD_CAP_Y,
  WORD_MAX,
  WORD_MAX_INK,
  arrive,
  bobTiming,
  cover,
  estimateInkRatio,
  spotFor,
  stageColor,
  type PieceSpot,
  type StageLayer,
} from '@/features/hero/stage';
import type { StageCast } from '@/features/hero/cast';
import { castOf } from '@/features/hero/castCache';
import { rigAllowed } from '@/features/character-rig/flags';
import { firstWindupAt } from '@/features/animation-engine/timeline';
import { isJumping, jumpToMachine } from './stageJump';
import {
  archOf,
  archSpot,
  newYearOn,
  nightOf,
  PARTY_FLOATERS,
  type ArchSpot,
} from '@/features/hero/newyear';
import { freshVisit } from '@/features/hero/countdown';
import { greetingPending } from './greeting';
import type { Party } from './party';
import type { Countdown } from './countdown';
import { NewYearProps } from './NewYearProps';
import { Balloon, NightSky } from './NewYearScene';
import { onVisitorRest } from './visitor';
import { scene3dAllowed } from '@/features/stage3d/flags';
import type { Stage3d } from './stage3d';
import { lowPower } from '@/components/roulette/reelEffects';
import { Header } from '@/components/layout/Header';

/* ───────────────────────── data ───────────────────────── */

const ART_BASE = (import.meta.env?.BASE_URL ?? '/') + 'pokemon/';
/** The centre Pokémon when it is a full 3D figure the visitor turns by dragging (stage3d.ts). */
const TURNING_FIGURE = '.stage-slide[data-char3d="turn"] .stage-piece[data-kind="center"]';

function srcSet(id: string): string {
  return `${ART_BASE}${id}-spin.webp 200w, ${ART_BASE}${id}-thumb.webp 384w, ${ART_BASE}${id}.webp 640w`;
}
function sizes(w: number): string {
  return `(max-width: 820px) ${((w / 640) * 100).toFixed(1)}vw, ${((w / 1440) * 100).toFixed(1)}vw`;
}

const preloaded = new Set<string>();
/** Warms the exact srcset candidate the stage will pick, so swaps and wipes never pop. */
function preloadArt(id: string, w: number): Promise<void> {
  const key = `${id}@${w}`;
  if (preloaded.has(key) || typeof Image === 'undefined') return Promise.resolve();
  preloaded.add(key);
  const img = new Image();
  img.decoding = 'async';
  img.sizes = sizes(w);
  img.srcset = srcSet(id);
  return img.decode().catch(() => undefined);
}
/**
 * New Year on the stage: none out of season; `before`, the season's page as it opens, as always, with
 * what the night will bring hidden; `in`, once it is midnight (countdown.ts).
 */
type Fiesta = 'none' | 'before' | 'in';
/** The floating Pokémon on stage: all of them, or the four of the New Year's arch. */
const slotsOf = (fiesta: Fiesta) => (fiesta === 'in' ? PARTY_FLOATERS : FLOATERS.map((_, i) => i));
/** `?countdown=0` / `1`: never / always play the countdown (tests, previews). */
function countdownWanted(): boolean {
  const q = new URLSearchParams(window.location.search).get('countdown');
  if (isReducedMotion() || q === '0') return false;
  if (q === '1') return true;
  const nav = performance.getEntriesByType?.('navigation')[0] as
    PerformanceNavigationTiming | undefined;
  return freshVisit(nav?.type, document.referrer, window.location.origin);
}
function preloadCast(cast: StageCast, fiesta: Fiesta) {
  void preloadArt(cast.center, spotFor(CENTER, cast.center).w);
  for (const i of slotsOf(fiesta)) {
    const id = cast.floaters[i]!;
    void preloadArt(id, spotFor(FLOATERS[i]!, id).w);
  }
  if (fiesta === 'in') return; // no corner pieces
  cast.corners.forEach((id) => {
    if (typeof Image !== 'undefined') new Image().src = `${ART_BASE}${id}-spin.webp`;
  });
}

/* ───────────────────────── state ───────────────────────── */

interface StageState {
  shown: ModeId;
  leaving: { id: ModeId; dir: 1 | -1; key: number } | null;
  /** Last non-featured mode chosen this session: it keeps its own slide. */
  extra: ModeId | null;
}
type StageAction =
  | { type: 'show'; id: ModeId; animate: boolean; dir: 1 | -1 | null }
  | { type: 'settled'; key: number };

function slideList(extra: ModeId | null): ModeId[] {
  return extra && !FEATURED_MODES.includes(extra) ? [...FEATURED_MODES, extra] : FEATURED_MODES;
}

let wipeKey = 0;
function reducer(s: StageState, a: StageAction): StageState {
  if (a.type === 'settled') return s.leaving?.key === a.key ? { ...s, leaving: null } : s;
  const extra = FEATURED_MODES.includes(a.id) ? s.extra : a.id;
  if (a.id === s.shown) return extra === s.extra ? s : { ...s, extra };
  if (!a.animate) return { shown: a.id, leaving: null, extra };
  const list = slideList(extra);
  const dir = a.dir ?? (list.indexOf(a.id) >= list.indexOf(s.shown) ? 1 : -1);
  return { shown: a.id, leaving: { id: s.shown, dir, key: ++wipeKey }, extra };
}

/* ───────────────────────── view ───────────────────────── */

function Piece({
  id,
  spot,
  index,
  kind,
  pop,
  narrow,
  slot,
  digit,
}: {
  id: string;
  spot: PieceSpot;
  index: number;
  kind: 'center' | 'fruit' | 'corner';
  pop?: 'out' | 'in';
  /** Its place on portrait phones, when it has one of its own (the New Year's arch). */
  narrow?: PieceSpot;
  slot?: number;
  /** The New Year's balloon it hangs from (hidden until midnight). */
  digit?: ArchSpot['digit'];
}) {
  const box = spotFor(spot, id);
  const small = narrow && spotFor(narrow, id);
  const bob = bobTiming(index);
  const style: Record<`--${string}`, string | number> = {
    '--arrive': `${index * 70}ms`,
    '--rot': `${box.rot}deg`,
    '--dur': `${bob.duration.toFixed(2)}s`,
    '--delay': `${bob.delay.toFixed(2)}s`,
  };
  // (an arch piece takes --x, --y and --w from one pair of places or the other: stage.css)
  const [x, y, w] = small ? (['--wx', '--wy', '--ww'] as const) : (['--x', '--y', '--w'] as const);
  Object.assign(style, { [x]: box.x, [y]: box.y, [w]: box.w });
  if (small)
    Object.assign(style, { '--nc': small.x + small.w / 2, '--ny': small.y, '--nw': small.w });
  const boop = (e: React.PointerEvent<HTMLDivElement>) => {
    if (kind === 'corner' || isReducedMotion()) return;
    const el = e.currentTarget;
    delete el.dataset.boop;
    void el.offsetWidth; // restart the keyframes on rapid taps
    el.dataset.boop = '';
    audioEngine.play('pop');
    window.setTimeout(() => delete el.dataset.boop, 650);
  };
  return (
    <div
      className="stage-piece"
      data-kind={kind}
      data-pop={pop}
      data-id={id}
      data-slot={slot}
      data-arch={small ? '' : undefined}
      style={style as CSSProperties}
      onPointerDown={boop}
    >
      <div className="stage-bob">
        {digit !== undefined && <Balloon digit={digit} grown={box.w / spot.w} />}
        {kind === 'corner' ? (
          <img
            src={`${ART_BASE}${id}-spin.webp`}
            alt=""
            draggable={false}
            decoding="async"
            fetchPriority="low"
          />
        ) : (
          <img
            srcSet={srcSet(id)}
            sizes={sizes(box.w)}
            src={`${ART_BASE}${id}-thumb.webp`}
            alt=""
            draggable={false}
            // The subject is the LCP element: decode it with the first paint, not a frame later
            // (that frame would wait behind hydration on slow phones).
            decoding={kind === 'center' ? 'sync' : 'async'}
            fetchPriority={kind === 'center' ? 'high' : 'low'}
          />
        )}
      </div>
    </div>
  );
}

function Slide({
  modeId,
  word,
  role,
  floaters,
  full,
  pop,
  register,
  fiesta,
}: {
  modeId: ModeId;
  word: string;
  role: 'current' | 'leaving';
  floaters: string[];
  /** false in the prerendered HTML: only the subject competes for LCP bandwidth. */
  full: boolean;
  pop: { slot: number; phase: 'out' | 'in' } | null;
  register: (id: ModeId, el: HTMLDivElement | null) => void;
  /** New Year season: the night, the props and the balloons (NewYearScene.tsx, NewYearProps.tsx). */
  fiesta: Fiesta;
}) {
  const newYear = fiesta !== 'none';
  const cast = castOf(modeId);
  const ratio = estimateInkRatio(word);
  const layer = (name: StageLayer) =>
    ({ '--travel': LAYER_TRAVEL[name], '--depth': LAYER_DEPTH[name] }) as CSSProperties;
  return (
    <div
      className="stage-slide"
      data-role={role}
      ref={(el) => register(modeId, el)}
      style={{ '--slide': stageColor(modeId) } as CSSProperties}
    >
      {/* New Year: the night sky, the fireworks, the city and the plaza, under the 3D decor */}
      {newYear && (
        <div className="stage-layer" data-layer="ground" style={layer('scene')}>
          <NightSky modeId={modeId} />
        </div>
      )}
      {/* 3D decor (stage3d.ts): an imperative WebGL canvas lands here once loaded; React keeps it empty */}
      <div className="stage-layer" data-layer="scene" style={layer('scene')} />
      <div className="stage-frame">
        <div className="stage-layer" data-layer="word" style={layer('word')}>
          <span
            className="stage-word"
            data-word={word}
            style={
              {
                '--cap': WORD_CAP_Y,
                '--r': ratio.toFixed(3),
                '--fs': Math.min(WORD_MAX, WORD_MAX_INK / ratio).toFixed(1),
              } as CSSProperties
            }
          >
            {word}
          </span>
        </div>
        <div className="stage-layer" data-layer="shadow" style={layer('shadow')}>
          {(fiesta === 'in' ? SHADOWS.slice(0, 1) : SHADOWS).map(([cx, cy, w, h], i) => (
            <span
              key={i}
              className="stage-shadow"
              style={{ '--cx': cx, '--cy': cy, '--sw': w, '--sh': h } as CSSProperties}
            />
          ))}
        </div>
        {/* New Year: the clock, the cannon, the volcano and the suitcase (NewYearProps.tsx) */}
        {newYear && (
          <div className="stage-layer" data-layer="props" style={layer('shadow')}>
            <NewYearProps />
          </div>
        )}
        {/* 3D figures (stage3d.ts): an imperative canvas lands here, above the word */}
        <div className="stage-layer" data-layer="figure" style={layer('figure')} />
        <div className="stage-layer" data-layer="center" style={layer('center')}>
          <Piece id={cast.center} spot={CENTER} index={0} kind="center" />
        </div>
        <div className="stage-layer" data-layer="fruit" style={layer('fruit')}>
          {full &&
            slotsOf(fiesta).map((i) => {
              const arch = newYear ? archOf(i) : undefined;
              const up = fiesta === 'in' && arch;
              return (
                <Piece
                  key={i}
                  id={floaters[i] ?? cast.floaters[i]!}
                  spot={up ? archSpot(up, false) : FLOATERS[i]!}
                  narrow={up ? archSpot(up, true) : undefined}
                  index={i + 1}
                  kind="fruit"
                  slot={i}
                  digit={arch?.digit}
                  pop={pop?.slot === i ? pop.phase : undefined}
                />
              );
            })}
        </div>
        <div className="stage-layer" data-layer="corner" style={layer('corner')}>
          {full &&
            fiesta !== 'in' &&
            CORNERS.map((spot, i) => (
              <Piece key={i} id={cast.corners[i]!} spot={spot} index={i + 6} kind="corner" />
            ))}
        </div>
      </div>
    </div>
  );
}

/**
 * Full-screen mode stage: each featured mode is a flat pastel "flavour" with its name as a giant
 * word behind a real Pokémon cast. Changing mode plays the measured panel wipe with parallax and
 * a synced sweep sound; GENERAR EQUIPOS starts the spin and brings the machine into view.
 * The DOM is prerendered (rest state visible); motion is CSS + one rAF loop per wipe.
 */
export function HeroStage() {
  const t = useT();
  const ctaLabel = useCtaLabel();
  const modeId = useSettings((s) => s.modeId);
  const busy = useSpin((s) => s.busy);
  const spin = useSpin((s) => s.spin);
  const reduced = useReducedMotion();
  const availability = useModeAvailability();

  const [state, dispatch] = useReducer(reducer, null, () => ({
    shown: modeId,
    leaving: null,
    extra: FEATURED_MODES.includes(modeId) ? null : modeId,
  }));
  const slides = slideList(state.extra);
  const [overrides, setOverrides] = useState<Partial<Record<ModeId, string[]>>>({});
  const overridesRef = useRef(overrides);
  const [pop, setPop] = useState<{ mode: ModeId; slot: number; phase: 'out' | 'in' } | null>(null);
  const [pulse, setPulse] = useState(false);
  /* New Year season (features/hero/newyear.ts): client-only, after hydration (the prerender is not
     dated). */
  const [fiesta, setFiesta] = useState<Fiesta>('none');
  const newYear = fiesta !== 'none';
  const fiestaRef = useRef(fiesta);
  fiestaRef.current = fiesta;
  useEffect(() => {
    if (!newYearOn(window.location.search, new Date())) return;
    setFiesta(countdownWanted() ? 'before' : 'in');
  }, []);
  /** Floaters + corners join after load (or on the first interaction): LCP stays one image. */
  const [full, setFull] = useState(false);
  /** The visitor has interacted: only then warm the other modes' artwork. */
  const [engaged, setEngaged] = useState(false);

  const stageRef = useRef<HTMLElement>(null);
  const slideEls = useRef(new Map<ModeId, HTMLDivElement>());
  const interacted = useRef(false);
  const pendingDir = useRef<1 | -1 | null>(null);
  const inView = useRef(true);
  /** The visitor has been away a while (visitor.ts): the ambient motion rests. */
  const resting = useRef(false);
  const live = useRef({ busy, state, reduced });
  live.current = { busy, state, reduced };

  const register = useCallback((id: ModeId, el: HTMLDivElement | null) => {
    if (el) slideEls.current.set(id, el);
    else slideEls.current.delete(id);
  }, []);

  /* first real interaction: from then on, mode changes animate (saved settings apply instantly) */
  useEffect(() => {
    const mark = () => {
      interacted.current = true;
      setFull(true);
      setEngaged(true);
    };
    window.addEventListener('pointerdown', mark, { capture: true, once: true });
    window.addEventListener('keydown', mark, { capture: true, once: true });
    const id = window.setTimeout(() => stageRef.current?.removeAttribute('data-intro'), 1700);
    return () => {
      window.removeEventListener('pointerdown', mark, { capture: true });
      window.removeEventListener('keydown', mark, { capture: true });
      window.clearTimeout(id);
    };
  }, []);

  /* the rest of the cast arrives once the page has loaded and the main thread is idle */
  useEffect(() => {
    if (full) return;
    let idle = 0;
    let timer = 0;
    const w: Window = window;
    const go = () => {
      if (typeof w.requestIdleCallback === 'function')
        idle = w.requestIdleCallback(() => setFull(true), { timeout: 1500 });
      else timer = window.setTimeout(() => setFull(true), 300);
    };
    if (document.readyState === 'complete') timer = window.setTimeout(go, 150);
    else window.addEventListener('load', go, { once: true });
    return () => {
      window.removeEventListener('load', go);
      window.clearTimeout(timer);
      // an idle-callback handle is not a timeout id: clearTimeout(idle) cancelled unrelated timers
      // that happened to share the number (it stopped the 3D decor's start, 15 dec 2026)
      if (idle) w.cancelIdleCallback(idle);
    };
  }, [full]);

  useEffect(() => {
    if (!full) return;
    const id = window.setTimeout(() => stageRef.current?.setAttribute('data-arrived', ''), 1400);
    return () => window.clearTimeout(id);
  }, [full]);

  /* follow the selected mode (tabs, arrows, keys, swipes, the modes panel, saved settings) */
  useEffect(() => {
    const dir = pendingDir.current;
    pendingDir.current = null;
    dispatch({ type: 'show', id: modeId, animate: interacted.current && !reduced, dir });
  }, [modeId, reduced]);

  /* page colour follows the stage (the machine section sits on the same flat colour) */
  useEffect(() => {
    const color = stageColor(state.shown);
    document.documentElement.style.setProperty('--page', color);
    // (the browser's own bar goes with what is at the top of the page: the night, once it is here)
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', fiesta === 'in' ? nightOf(state.shown).sky[0] : color);
  }, [state.shown, fiesta]);

  /* the panel wipe: one rAF loop drives clip + parallax of both slides */
  const leaving = state.leaving;
  useLayoutEffect(() => {
    if (!leaving) return;
    const out = slideEls.current.get(leaving.id);
    const inn = slideEls.current.get(state.shown);
    const settle = () => dispatch({ type: 'settled', key: leaving.key });
    if (!out || !inn) {
      settle();
      return;
    }
    stageRef.current?.removeAttribute('data-intro');
    // the 3D decor: a still copy stays on the outgoing slide, the live one enters with the new
    scene3d.current?.wipe(out, inn, state.shown, (WIPE_MS * 0.45) / 1000);
    const frameW = inn.querySelector<HTMLElement>(':scope > .stage-frame')?.offsetWidth ?? 1440;
    const outLayers = [...out.querySelectorAll<HTMLElement>('[data-layer]')];
    const inLayers = [...inn.querySelectorAll<HTMLElement>('[data-layer]')];
    const travel = (el: HTMLElement) => LAYER_TRAVEL[el.dataset.layer as StageLayer] ?? 0.3;
    const dir = leaving.dir;
    const paint = (t: number) => {
      const c = cover(t);
      out.style.clipPath = dir > 0 ? `inset(0 ${c * 100}% 0 0)` : `inset(0 0 0 ${c * 100}%)`;
      const drift = -dir * c * WIPE_DRIFT * frameW;
      for (const l of outLayers) l.style.transform = `translate3d(${drift.toFixed(1)}px,0,0)`;
      const k = arrive(t);
      for (const l of inLayers)
        l.style.transform = `translate3d(${(dir * (1 - k) * travel(l) * frameW).toFixed(1)}px,0,0)`;
    };
    paint(0);
    const start = performance.now();
    let raf = requestAnimationFrame(function step(now) {
      const t = (now - start) / WIPE_MS;
      paint(Math.min(1, t));
      if (t < 1) raf = requestAnimationFrame(step);
      else settle();
    });
    return () => {
      cancelAnimationFrame(raf);
      for (const l of inLayers) l.style.transform = '';
    };
  }, [leaving, state.shown]);

  /* slide changes from the stage's own controls */
  const choose = useCallback(
    (id: ModeId, dir: 1 | -1) => {
      if (live.current.busy || isJumping() || live.current.state.leaving || id === modeId) return;
      // the countdown was running: it is midnight (if not yet, it waits for the new slide)
      if (countdown.current?.started) countdown.current.finish();
      interacted.current = true;
      pendingDir.current = dir;
      selectMode(id, dir > 0 ? 'swipe' : 'swipe-back');
    },
    [modeId],
  );
  const go = useCallback(
    (dir: 1 | -1) => {
      const list = slideList(live.current.state.extra);
      const from = list.indexOf(live.current.state.shown);
      for (let k = 1; k < list.length; k++) {
        const id = list[(((from + dir * k) % list.length) + list.length) % list.length]!;
        if (availability(id).available) return choose(id, dir);
      }
    },
    [availability, choose],
  );

  /* keyboard ← → while the stage is on screen and nothing else has focus semantics for arrows */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest('input, textarea, select, [contenteditable], [role="slider"], dialog'))
        return;
      const ui = useUi.getState();
      if (ui.panel !== null || ui.cardActions !== null || !inView.current) return;
      e.preventDefault();
      go(e.key === 'ArrowRight' ? 1 : -1);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  /* swipe / drag on the stage */
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    let start: { x: number; y: number } | null = null;
    const down = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      // dragging a full 3D figure turns it (stage3d.ts), it does not change the mode
      if ((e.target as Element | null)?.closest?.(TURNING_FIGURE)) return;
      start = { x: e.clientX, y: e.clientY };
    };
    const up = (e: PointerEvent) => {
      if (!start) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      start = null;
      if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
    };
    const cancel = () => {
      start = null;
    };
    el.addEventListener('pointerdown', down);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', cancel);
    return () => {
      el.removeEventListener('pointerdown', down);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', cancel);
    };
  }, [go]);

  /* is the stage on screen? (keys, idle motion) */
  useEffect(() => {
    const el = stageRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      ([entry]) => {
        inView.current = !!entry && entry.intersectionRatio > 0.35;
        el.dataset.offscreen = String(!entry?.isIntersecting);
      },
      { threshold: [0, 0.35] },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  /* nobody around for a while: the floaters stop bobbing and swapping, the city holds still (stage.css
     [data-rest]); the fireworks and the props rest on their own (party.ts). Any sign wakes it all. */
  useEffect(() => {
    const el = stageRef.current;
    if (reduced || !el) return;
    const off = onVisitorRest((r) => {
      resting.current = r;
      if (r) el.setAttribute('data-rest', '');
      else el.removeAttribute('data-rest');
    });
    return () => {
      off();
      resting.current = false;
      el.removeAttribute('data-rest');
    };
  }, [reduced]);

  /* pointer parallax (fine pointers only) */
  useEffect(() => {
    const el = stageRef.current;
    if (!el || reduced || !window.matchMedia?.('(hover: hover) and (pointer: fine)').matches)
      return;
    let tx = 0;
    let ty = 0;
    let x = 0;
    let y = 0;
    let raf = 0;
    const loop = () => {
      x += (tx - x) * 0.08;
      y += (ty - y) * 0.08;
      el.style.setProperty('--mx', x.toFixed(4));
      el.style.setProperty('--my', y.toFixed(4));
      raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.002 ? requestAnimationFrame(loop) : 0;
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      tx = ((e.clientX - r.left) / r.width - 0.5) * 2;
      ty = ((e.clientY - r.top) / r.height - 0.5) * 2;
      kick();
    };
    const leave = () => {
      tx = 0;
      ty = 0;
      kick();
    };
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      cancelAnimationFrame(raf);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      el.style.removeProperty('--mx');
      el.style.removeProperty('--my');
    };
  }, [reduced]);

  /* 3D decor (stage3d.ts, features/stage3d): capable devices only, once the page is idle and never
     while a spin runs (parsing three.js and compiling shaders would cost the spin frames). */
  const scene3d = useRef<Stage3d | null>(null);
  /** When the decor was up, and whether the New Year's night has reached it. */
  const scene3dAt = useRef(0);
  const dusk = useRef(false);
  useEffect(() => {
    const trail = (step: string) => {
      const w = window as unknown as { __STAGE3D_BOOT__?: string[] };
      if (location.search.includes('debug'))
        (w.__STAGE3D_BOOT__ ??= []).push(`${Math.round(performance.now())} ${step}`);
    };
    trail(
      `effect reduced=${reduced} allowed=${scene3dAllowed(lowPower)} ready=${document.readyState}`,
    );
    if (reduced || !scene3dAllowed(lowPower)) return;
    let cancelled = false;
    let timer = 0;
    let idle = 0;
    let unsub: (() => void) | null = null;
    const w: Window = window;
    const schedule = (delay: number) => {
      trail(`schedule ${delay}`);
      timer = window.setTimeout(() => {
        trail('timer');
        if (typeof w.requestIdleCallback === 'function')
          idle = w.requestIdleCallback(load, { timeout: 3000 });
        else timer = window.setTimeout(load, 200);
      }, delay);
    };
    const whenCalm = () => {
      unsub = useSpin.subscribe((s) => {
        if (s.busy) return;
        unsub?.();
        unsub = null;
        schedule(1500);
      });
    };
    function load() {
      trail(`load cancelled=${cancelled} busy=${useSpin.getState().busy}`);
      if (cancelled) return;
      if (useSpin.getState().busy) return whenCalm();
      void import('./stage3d').then(async ({ startStage3d }) => {
        trail('imported');
        if (cancelled) return;
        if (useSpin.getState().busy) return whenCalm();
        const stage = stageRef.current;
        if (!stage) return;
        const handle = await startStage3d(
          stage,
          () => {
            const mode = live.current.state.shown;
            const slide = slideEls.current.get(mode);
            return slide ? { slide, mode } : null;
          },
          () => cancelled,
          fiestaRef.current === 'in' || dusk.current,
        );
        if (cancelled) handle?.stop();
        else {
          scene3d.current = handle;
          scene3dAt.current = performance.now();
          if (fiestaRef.current === 'in' || dusk.current) handle?.festive();
        }
      });
    }
    const onLoad = () => schedule(1200);
    if (document.readyState === 'complete') schedule(1200);
    else window.addEventListener('load', onLoad, { once: true });
    return () => {
      trail('cleanup');
      cancelled = true;
      window.removeEventListener('load', onLoad);
      window.clearTimeout(timer);
      if (idle) w.cancelIdleCallback(idle);
      unsub?.();
      scene3d.current?.stop();
      scene3d.current = null;
    };
  }, [reduced]);

  /* New Year: the fireworks, the confetti and the props' animation (party.ts, partyCanvas.ts), loaded
     on its own chunk in the season only; it follows the current slide and its colour */
  const party = useRef<Party | null>(null);
  const shownRef = useRef(state.shown);
  shownRef.current = state.shown;
  useEffect(() => {
    const stage = stageRef.current;
    if (!newYear || !stage) return;
    let cancelled = false;
    void import('./party').then(({ startParty }) => {
      if (cancelled) return;
      party.current = startParty(stage, {
        reduced,
        lowPower,
        color: stageColor(shownRef.current),
        shown: fiestaRef.current !== 'before',
      });
    });
    return () => {
      cancelled = true;
      party.current?.stop();
      party.current = null;
    };
  }, [newYear, reduced]);
  useEffect(() => {
    const slide = slideEls.current.get(state.shown);
    if (!slide || !party.current) return;
    party.current.mount(slide);
    party.current.setColor(stageColor(state.shown));
  }, [state.shown, state.leaving]);

  /* New Year: the countdown runs a moment after the page opens (countdown.ts). Never in the way:
     GENERAR and a mode change jump to its end. */
  const countdown = useRef<Countdown | null>(null);
  useEffect(() => {
    const stage = stageRef.current;
    if (fiesta !== 'before' || !stage) return;
    if (reduced) {
      party.current?.show(true);
      setFiesta('in');
      return;
    }
    if (!full) return;
    const since = performance.now();
    let cancelled = false;
    void import('./countdown').then(({ startCountdown }) => {
      if (cancelled) return;
      countdown.current = startCountdown(stage, {
        slide: () => slideEls.current.get(live.current.state.shown) ?? null,
        party: () => party.current,
        calm: () => {
          const now = performance.now();
          const slide = slideEls.current.get(live.current.state.shown);
          // the 3D decor has landed, or is not coming (or takes too long: it will arrive festive)
          const decor =
            !scene3dAllowed(lowPower) ||
            stage.dataset.scene === 'off' ||
            (!!scene3d.current && now - scene3dAt.current > 1500) ||
            now - since > 6500;
          return (
            decor &&
            !live.current.busy &&
            !live.current.state.leaving &&
            !isJumping() &&
            slide?.dataset.away === undefined &&
            // (the New Year card first: the countdown starts once it is closed)
            !greetingPending() &&
            useUi.getState().panel === null
          );
        },
        narrow: () => window.matchMedia('(max-width: 820px), (orientation: portrait)').matches,
        onDusk: () => {
          dusk.current = true;
          scene3d.current?.festive();
        },
        onDone: () => flushSync(() => setFiesta('in')),
      });
    });
    return () => {
      cancelled = true;
      countdown.current?.stop();
      countdown.current = null;
    };
  }, [fiesta, full, reduced]);

  /* a mode change without a wipe (saved settings, reduced paths): the decor follows the slide */
  useEffect(() => {
    if (state.leaving) return;
    const slide = slideEls.current.get(state.shown);
    if (slide) scene3d.current?.mount(slide, state.shown);
  }, [state.shown, state.leaving]);

  /* the centre Pokémon comes alive (character rig, heroRig.ts). The first time only after the page
     has gone idle, so it never competes with the LCP image; later modes drop in with a landing. */
  const rigStarted = useRef(false);
  useEffect(() => {
    const stage = stageRef.current;
    const bob = slideEls.current
      .get(state.shown)
      ?.querySelector<HTMLElement>('.stage-piece[data-kind="center"] .stage-bob');
    if (reduced || !stage || !bob || !rigAllowed()) return;
    const entrance = rigStarted.current;
    let stop: (() => void) | null = null;
    let cancelled = false;
    const go = () => {
      rigStarted.current = true;
      void import('./heroRig').then(({ startHeroRig }) => {
        if (!cancelled) stop = startHeroRig(bob, stage, { entrance });
      });
    };
    const w: Window = window;
    let idle = 0;
    let timer = 0;
    if (entrance) go();
    // phones / low-core machines: later, so it does not compete with an early first spin
    else if (typeof w.requestIdleCallback === 'function')
      idle = w.requestIdleCallback(go, { timeout: lowPower ? 6000 : 2500 });
    else timer = window.setTimeout(go, lowPower ? 4000 : 1200);
    return () => {
      cancelled = true;
      if (idle) w.cancelIdleCallback(idle);
      window.clearTimeout(timer);
      stop?.();
    };
  }, [state.shown, reduced]);

  /* idle shuffle: one floating Pokémon at a time is swapped for another from the same pool —
     the randomness the tool is about. Calm cadence, only while visible and idle. */
  useEffect(() => {
    if (reduced || !full || fiesta === 'before') return;
    let alive = true;
    const timers: number[] = [];
    const tick = () => {
      const { busy: b, state: s } = live.current;
      if (document.hidden || b || s.leaving || !inView.current || resting.current) return;
      const mode = s.shown;
      const cast = castOf(mode);
      const current = overridesRef.current[mode] ?? cast.floaters;
      const slots = slotsOf(fiesta);
      const slot = slots[Math.floor(Math.random() * slots.length)]!;
      const onStage = new Set([cast.center, ...current, ...cast.corners]);
      const options = (cast.pools[slot] ?? []).filter((x) => !onStage.has(x));
      const next = options[Math.floor(Math.random() * options.length)];
      if (!next) return;
      void preloadArt(next, FLOATERS[slot]!.w).then(() => {
        if (!alive || live.current.state.shown !== mode || live.current.state.leaving) return;
        setPop({ mode, slot, phase: 'out' });
        timers.push(
          window.setTimeout(() => {
            const list = [...(overridesRef.current[mode] ?? cast.floaters)];
            list[slot] = next;
            overridesRef.current = { ...overridesRef.current, [mode]: list };
            setOverrides(overridesRef.current);
            setPop({ mode, slot, phase: 'in' });
            timers.push(window.setTimeout(() => setPop(null), 650));
          }, 240),
        );
      });
    };
    const id = window.setInterval(tick, 2900);
    return () => {
      alive = false;
      window.clearInterval(id);
      timers.forEach((x) => window.clearTimeout(x));
    };
  }, [reduced, full, fiesta]);

  /* fit each giant word to its real ink width once the display font is ready */
  useEffect(() => {
    let cancelled = false;
    const fit = () => {
      if (cancelled) return;
      const ctx = document.createElement('canvas').getContext('2d');
      if (!ctx) return;
      const family = getComputedStyle(document.documentElement)
        .getPropertyValue('--font-display')
        .trim();
      ctx.font = `700 100px ${family || 'sans-serif'}`;
      stageRef.current?.querySelectorAll<HTMLElement>('.stage-word').forEach((el) => {
        const m = ctx.measureText(el.dataset.word ?? '');
        const ink = (m.actualBoundingBoxLeft + m.actualBoundingBoxRight || m.width) / 100;
        if (!(ink > 0)) return;
        el.style.setProperty('--r', ink.toFixed(3));
        el.style.setProperty('--fs', Math.min(WORD_MAX, WORD_MAX_INK / ink).toFixed(1));
        el.style.setProperty('--ls', WORD_MAX_INK / ink < WORD_MAX ? '-0.03em' : '0.005em');
      });
    };
    void document.fonts?.ready.then(fit);
    fit();
    return () => {
      cancelled = true;
    };
  }, [state.shown, state.leaving]);

  /* warm the other slides' artwork once the visitor engages (never competes with the load) */
  useEffect(() => {
    if (!engaged) return;
    const run = () => slides.forEach((id) => preloadCast(castOf(id), fiesta));
    const w: Window = window;
    if (typeof w.requestIdleCallback === 'function') {
      const id = w.requestIdleCallback(run, { timeout: 4000 });
      return () => w.cancelIdleCallback(id);
    }
    const id = window.setTimeout(run, 2500);
    return () => window.clearTimeout(id);
  }, [slides, engaged, fiesta]);

  useEffect(() => {
    if (!pulse) return;
    const id = window.setTimeout(() => setPulse(false), 450);
    return () => window.clearTimeout(id);
  }, [pulse]);

  const generate = () => {
    if (busy || isJumping()) return;
    setPulse(true);
    // New Year: a volley of fireworks, the cannon fires and the clock rings (in the middle of the
    // countdown, its end brings them)
    if (countdown.current?.started) countdown.current.finish();
    else party.current?.cheer();
    const machine = document.querySelector<HTMLElement>('#machine .machine');
    // The centre Pokémon jumps from its podium into the machine (stageJump.ts) and the spin starts
    // as it lands; the page scrolls with it. Only where the machine has its host Pokémon.
    const speed = useSettings.getState().speed;
    const slide = stageRef.current?.querySelector<HTMLElement>('.stage-slide[data-role="current"]');
    if (
      !reduced &&
      speed !== 'instant' &&
      rigAllowed() &&
      slide &&
      machine &&
      jumpToMachine({
        slide,
        machine,
        speed,
        lead: firstWindupAt(speed),
        launch: () => void spin(),
      })
    )
      return;
    void spin();
    // Bring the reels to the top of the viewport (CTA + skip fit below them on laptops).
    machine?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  };

  const word = (id: ModeId) => t.hero.words[id] ?? t.modes.items[id].name;
  const current = availability(state.shown);
  const index = slides.indexOf(state.shown);
  const pad = (n: number) => String(n).padStart(2, '0');
  const rendered: { id: ModeId; role: 'current' | 'leaving' }[] = [
    { id: state.shown, role: 'current' },
  ];
  if (state.leaving && state.leaving.id !== state.shown)
    rendered.push({ id: state.leaving.id, role: 'leaving' });

  return (
    <section
      ref={stageRef}
      className="stage"
      data-intro=""
      data-party={newYear ? fiesta : undefined}
      aria-labelledby="hero-title"
    >
      <div className="stage-slides" aria-hidden="true">
        {rendered.map(({ id, role }) => (
          <Slide
            key={id}
            modeId={id}
            word={word(id)}
            role={role}
            floaters={overrides[id] ?? castOf(id).floaters}
            full={full}
            pop={pop?.mode === id ? pop : null}
            register={register}
            fiesta={fiesta}
          />
        ))}
      </div>

      <Header
        variant="stage"
        center={
          <ModeTabs
            slides={slides}
            modeId={modeId}
            busy={busy}
            onPick={(id) => {
              const list = slides;
              choose(id, list.indexOf(id) >= list.indexOf(state.shown) ? 1 : -1);
            }}
          />
        }
      />

      <div className="stage-bottom">
        <h1
          id="hero-title"
          className="stage-title"
          data-rise=""
          style={{ '--rise': 250 } as CSSProperties}
        >
          <span className="stage-title-1">{t.hero.line1}</span>
          <span className="stage-title-2">{t.hero.line2}</span>
        </h1>
        <div className="stage-center" data-rise="" style={{ '--rise': 200 } as CSSProperties}>
          {/* (announced by the mode bar's live region, ModeBar.tsx: once, not twice) */}
          <p className="stage-desc">
            {current.available
              ? t.modes.items[state.shown].short
              : t.modes.reasons[current.reason ?? 'insufficient-pool']}
          </p>
          <button
            type="button"
            id="cta-hero"
            className="cta stage-cta"
            data-busy={busy}
            data-pulse={pulse}
            disabled={!current.available && !busy}
            aria-disabled={busy || !current.available}
            onClick={generate}
          >
            <Shuffle className="cta-icon" aria-hidden="true" />
            <span>{ctaLabel}</span>
          </button>
        </div>
        <div className="stage-nav" data-rise="" style={{ '--rise': 570 } as CSSProperties}>
          <button
            type="button"
            className="stage-arrow"
            aria-label={t.hero.prev}
            title={t.hero.prev}
            disabled={busy}
            onClick={() => go(-1)}
          >
            <ArrowLeft aria-hidden="true" />
          </button>
          <span className="stage-index">
            <span aria-hidden="true">
              {pad(index + 1)} <i>/</i> {pad(slides.length)}
            </span>
            <span className="sr-only">
              {format(t.hero.position, { i: index + 1, n: slides.length })}
            </span>
          </span>
          <button
            type="button"
            className="stage-arrow"
            aria-label={t.hero.next}
            title={t.hero.next}
            disabled={busy}
            onClick={() => go(1)}
          >
            <ArrowRight aria-hidden="true" />
          </button>
        </div>
      </div>
    </section>
  );
}

function ModeTabs({
  slides,
  modeId,
  busy,
  onPick,
}: {
  slides: ModeId[];
  modeId: ModeId;
  busy: boolean;
  onPick: (id: ModeId) => void;
}) {
  const t = useT();
  const availability = useModeAvailability();
  const rowRef = useRef<HTMLDivElement>(null);
  const [bar, setBar] = useState<{ x: number; w: number; instant: boolean } | null>(null);
  const measured = useRef(false);

  useLayoutEffect(() => {
    const row = rowRef.current;
    if (!row) return;
    const measure = () => {
      const el = row.querySelector<HTMLElement>('.stage-tab[aria-pressed="true"]');
      if (!el) return setBar(null);
      // the first placement jumps; later changes glide
      setBar({ x: el.offsetLeft, w: el.offsetWidth, instant: !measured.current });
      measured.current = true;
    };
    measure();
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(measure) : null;
    ro?.observe(row);
    void document.fonts?.ready.then(measure);
    return () => ro?.disconnect();
  }, [modeId, slides, t]);

  return (
    <div
      className="stage-tabs"
      ref={rowRef}
      role="group"
      aria-label={t.modes.label}
      data-measured={!!bar}
    >
      {slides.map((id) => {
        const a = availability(id);
        return (
          <button
            key={id}
            type="button"
            className="stage-tab"
            aria-pressed={modeId === id}
            disabled={busy || !a.available}
            title={a.reason ? t.modes.reasons[a.reason] : t.modes.items[id].short}
            onClick={() => onPick(id)}
          >
            {t.modes.items[id].name}
          </button>
        );
      })}
      <span
        className="stage-tab-bar"
        aria-hidden="true"
        style={
          bar
            ? {
                width: bar.w,
                transform: `translateX(${bar.x}px)`,
                transition: bar.instant ? 'none' : undefined,
              }
            : undefined
        }
      />
    </div>
  );
}
