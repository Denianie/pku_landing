import {
  BEATS,
  COMPLETE,
  END,
  archPose,
  digitPose,
  liftsAt,
  minutesLeft,
  startOf,
  subjectPose,
  type Pose,
} from '@/features/hero/countdown';
import { ARCH, archFit, archSpot } from '@/features/hero/newyear';
import { FLOATERS, spotFor } from '@/features/hero/stage';
import { audioEngine } from '@/services/engines';
import type { Party } from './party';
import { partyFile } from './propsAtlas';

/**
 * Plays midnight on the stage (timeline: features/hero/countdown.ts): the night falls through the
 * stylesheet (`data-dusk`, stage.css), the digits of the countdown are pictures over the slides (under
 * the header and the buttons), and the Pokémon move by their pieces, each arch one with its balloon
 * inside (NewYearScene.tsx Balloon). What the night adds is already in the page, hidden by
 * `data-party="before"`.
 *
 * All that motion is sampled from the timeline into Web Animations when it starts, so the compositor
 * runs it: moving a dozen elements by their inline style cost a slow phone 25 ms a frame. This side
 * only keeps the time (the first animation's) and says when each thing happens.
 *
 * It waits for a calm stage: loaded, on screen, no spin, no mode change, no card. Loaded lazily, in
 * season.
 */
export interface Countdown {
  /** The night has begun to fall. */
  readonly started: boolean;
  /** Jumps to the end: the visitor has something else to do. */
  finish(): void;
  stop(): void;
}

interface Options {
  slide(): HTMLElement | null;
  party(): Party | null;
  /** Nothing else is going on and the stage is complete. */
  calm(): boolean;
  narrow(): boolean;
  /** The night begins: change what the page draws itself (the 3D decor). */
  onDusk(): void;
  /** It is over: the page takes its festive state (in the same task, so nothing jumps). */
  onDone(): void;
}

/** How long the stage stays as it always was before the night falls. */
const CALM_MS = 700;

/** One Pokémon's part in it. */
interface Player {
  piece: HTMLElement;
  balloon: HTMLElement | null;
  /** Its place in the arch (left to right), or −1: the subject. */
  k: number;
  side: number;
  /** Box in design px now, and where it goes. */
  from: { cx: number; cy: number; w: number; rot: number };
  to: { cx: number; cy: number; w: number; rot: number };
}

export function startCountdown(stage: HTMLElement, o: Options): Countdown {
  const slides = stage.querySelector<HTMLElement>('.stage-slides')!;
  let state: 'waiting' | 'playing' | 'over' = 'waiting';
  let t = 0;
  let raf = 0;
  let held = false;
  let fu = 1;
  /** Everything that moves; the first one keeps the time of all. */
  const clips: Animation[] = [];
  let slide: HTMLElement | null = null;
  let players: Player[] = [];
  const happened = new Set<string>();
  const once = (name: string, at: number, f: () => void) => {
    if (t < at || happened.has(name)) return;
    happened.add(name);
    f();
  };

  /* the digits, over the slides */
  const board = document.createElement('div');
  board.className = 'ny-count';
  board.setAttribute('aria-hidden', 'true');
  const digits = ([3, 2, 1] as const).map((n) => {
    const img = document.createElement('img');
    img.alt = '';
    img.draggable = false;
    img.src = partyFile(`count-${n}`);
    img.style.opacity = '0'; // (until its animation)
    board.appendChild(img);
    return { n, img };
  });
  let ready = false;
  void Promise.all(digits.map(({ img }) => img.decode().catch(() => undefined))).then(
    () => (ready = true),
  );

  const measure = () => {
    const f = slide?.querySelector<HTMLElement>(':scope > .stage-frame')?.getBoundingClientRect();
    if (f) fu = f.width / 1440 || 1;
  };
  const cast = (s: HTMLElement): Player[] => {
    const narrow = o.narrow();
    // (as the page will lay them out: stage.css)
    const fit = narrow
      ? archFit(stage.clientWidth, stage.clientHeight, fu)
      : { spread: 1, drop: 0, push: 0 };
    const list: Player[] = [];
    const still = { cx: 0, cy: 0, w: 1, rot: 0 };
    const centre = s.querySelector<HTMLElement>('.stage-piece[data-kind="center"]');
    if (centre) list.push({ piece: centre, balloon: null, k: -1, side: 0, from: still, to: still });
    ARCH.forEach((arch, k) => {
      const piece = s.querySelector<HTMLElement>(
        `.stage-piece[data-kind="fruit"][data-slot="${arch.slot}"]`,
      );
      const id = piece?.dataset.id;
      if (!piece || !id) return;
      const middle = (b: { x: number; y: number; w: number; rot: number }) => ({
        cx: b.x + b.w / 2,
        cy: b.y + b.w / 2,
        w: b.w,
        rot: b.rot,
      });
      const to = middle(spotFor(archSpot(arch, narrow), id));
      list.push({
        piece,
        balloon: piece.querySelector<HTMLElement>('.ny-balloon'),
        k,
        side: k < 2 ? -1 : 1,
        from: middle(spotFor(FLOATERS[arch.slot]!, id)),
        to: {
          ...to,
          cx: 720 + (to.cx - 720) * fit.spread + fit.push * (k === 1 ? -1 : k === 2 ? 1 : 0),
          cy: to.cy + fit.drop,
        },
      });
    });
    return list;
  };

  let calmSince = 0;
  const wait = window.setInterval(() => {
    const now = performance.now();
    const s = o.slide();
    const seen =
      stage.dataset.offscreen !== 'true' &&
      !document.hidden &&
      window.scrollY < stage.offsetHeight * 0.5;
    if (!s || !seen || !o.calm() || !stage.hasAttribute('data-arrived')) {
      calmSince = 0;
      return;
    }
    if (!calmSince) calmSince = now;
    slide = s;
    if (!ready || !o.party() || now - calmSince < CALM_MS) return;
    window.clearInterval(wait);
    measure();
    players = cast(s);
    play();
  }, 60);

  /* ── the Pokémon ── */
  /** What moves with the subject: its piece and, when it is a 3D figure, that canvas. */
  const bodies = (p: Player): HTMLElement[] => {
    if (p.k >= 0) return [p.piece];
    const figure = slide?.querySelector<HTMLElement>('.stage-figure-canvas');
    return figure ? [p.piece, figure] : [p.piece];
  };
  const css = (p: Player, q: Pose) => {
    const rot = q.rot + (p.to.rot - p.from.rot) * Math.min(1, q.up);
    const dx = p.k < 0 ? 0 : (p.to.cx - p.from.cx) * q.across * fu;
    const dy = (p.k < 0 ? q.dy : (p.to.cy - p.from.cy) * q.up + q.dy) * fu;
    const grow = p.k < 0 ? 1 : 1 + (p.to.w / p.from.w - 1) * Math.min(1, q.up);
    return `translate(${dx.toFixed(2)}px, ${dy.toFixed(2)}px) rotate(${rot.toFixed(2)}deg) scale(${(q.sx * grow).toFixed(4)}, ${(q.sy * grow).toFixed(4)})`;
  };
  /** Samples the timeline from `from` to `to` (s) into an animation of `el`. */
  const clip = (el: HTMLElement, from: number, to: number, at: (t: number) => Keyframe) => {
    const n = Math.ceil((to - from) * 30);
    const frames = Array.from({ length: n + 1 }, (_, i) => at(from + ((to - from) * i) / n));
    const a = el.animate(frames, {
      delay: from * 1000,
      duration: (to - from) * 1000,
      fill: 'both',
    });
    a.pause();
    clips.push(a);
  };
  const film = () => {
    for (const p of players) {
      for (const el of bodies(p)) {
        // the subject stands on its feet
        if (p.k < 0) el.style.transformOrigin = el === p.piece ? '50% 98%' : '50% 75%';
        clip(el, BEATS.first, END, (at) => ({
          transform: css(p, p.k < 0 ? subjectPose(at) : archPose(at, p.k, p.side)),
        }));
      }
      if (p.balloon)
        // (at the size it will have up there, while its Pokémon's box is still changing)
        clip(p.balloon, startOf(p.k), END, (at) => {
          const q = archPose(at, p.k, p.side);
          const size = p.to.w / p.from.w;
          return {
            scale: ((q.balloon * size) / (1 + (size - 1) * Math.min(1, q.up))).toFixed(4),
          };
        });
    }
    for (const { n, img } of digits) {
      const from = BEATS.first + (3 - n) * BEATS.beat;
      clip(img, from, from + BEATS.beat, (at) => {
        const q = digitPose(Math.min(1, (at - from) / BEATS.beat));
        return {
          opacity: q.alpha,
          transform: `rotate(${q.rot.toFixed(2)}deg) scale(${q.scale.toFixed(4)})`,
        };
      });
    }
  };

  /** What happens on the way to the moment `to`. */
  const advance = (to: number) => {
    t = to;
    const party = o.party();
    once('dusk', 0, () => {
      stage.dataset.dusk = '';
      party?.show(true);
      party?.setTime(3);
      o.onDusk();
      audioEngine.play('dusk');
    });
    for (let i = 0; i < 3; i++)
      once(`beat${i}`, BEATS.first + i * BEATS.beat, () => {
        party?.beat();
        audioEngine.play('count');
      });
    party?.setTime(minutesLeft(t));
    // (they leave the city so as to burst on the stroke of twelve)
    once('rockets', BEATS.midnight - 0.85, () => party?.launch(0.85));
    once('midnight', BEATS.midnight, () => {
      stage.dataset.midnight = '';
      party?.midnight();
      audioEngine.play('midnight');
    });
    for (const p of players) {
      if (p.k < 0) continue;
      once(`swell${p.k}`, startOf(p.k), () => audioEngine.play('inflate'));
      once(`lift${p.k}`, liftsAt(p.k), () => audioEngine.play('hop'));
    }
    once('complete', COMPLETE, () => audioEngine.play('lights'));
  };

  /* ── playing it ── */
  const frame = () => {
    raf = 0;
    if (state !== 'playing' || held || document.hidden) return;
    advance(Number(clips[0]?.currentTime ?? END * 1000) / 1000);
    if (t >= END) end();
    else raf = requestAnimationFrame(frame);
  };
  const run = () => {
    if (state !== 'playing' || held || document.hidden) return;
    // (one that has ended stays where it ended: playing it would start it again)
    for (const a of clips)
      if (Number(a.currentTime) < Number(a.effect!.getComputedTiming().endTime)) a.play();
    if (!raf) raf = requestAnimationFrame(frame);
  };
  const onVisible = () => {
    if (state !== 'playing' || held) return;
    if (document.hidden) {
      for (const a of clips) if (a.playState === 'running') a.pause();
    } else run();
  };
  document.addEventListener('visibilitychange', onVisible);
  const play = () => {
    state = 'playing';
    slides.after(board);
    film();
    run();
  };
  // (a window that changes size in the middle of it: straight to midnight, laid out by the page)
  let size = 0;
  const ro = new ResizeObserver(() => {
    if (state === 'playing' && size && stage.clientWidth !== size) end();
    size = stage.clientWidth;
  });
  ro.observe(stage);

  const clear = () => {
    window.clearInterval(wait);
    cancelAnimationFrame(raf);
    ro.disconnect();
    document.removeEventListener('visibilitychange', onVisible);
    board.remove();
    for (const a of clips) a.cancel();
    for (const p of players) for (const el of bodies(p)) el.style.transformOrigin = '';
    delete stage.dataset.dusk;
    delete stage.dataset.midnight;
  };
  const end = () => {
    if (state === 'over') return;
    const before = !happened.has('midnight');
    if (!happened.has('dusk')) o.onDusk();
    state = 'over';
    o.onDone();
    clear();
    const party = o.party();
    party?.show(true);
    party?.setTime(0);
    // cut short: midnight comes at once
    if (before) party?.midnight();
  };

  if (new URLSearchParams(window.location.search).has('debug'))
    (window as unknown as { __COUNTDOWN__: unknown }).__COUNTDOWN__ = {
      get state() {
        return state;
      },
      get t() {
        return t;
      },
      END,
      BEATS,
      /** Stops the clock and shows the moment `to` (s); only forwards. */
      seek(to: number) {
        if (state !== 'playing' || to < t) return;
        held = true;
        cancelAnimationFrame(raf);
        raf = 0;
        for (const a of clips) {
          a.pause();
          a.currentTime = Math.min(to, END) * 1000;
        }
        advance(Math.min(to, END));
        if (t >= END) end();
      },
      resume() {
        held = false;
        run();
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
    },
  };
}
