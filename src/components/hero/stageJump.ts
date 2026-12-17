import { audioEngine } from '@/services/engines';
import {
  JUMP_TIMING,
  arcRise,
  arcY,
  cameraProgress,
  jumpMarks,
  jumpPose,
  type JumpSpeed,
} from '@/features/hero/jump';

/**
 * The centre Pokémon's jump from its podium into the machine (features/hero/jump.ts has the
 * phases). A copy of the artwork already on screen flies in document space while the page scrolls
 * to the machine with it, then hands over to the machine's host (MachineHost.tsx) in the very
 * frame the host appears, in the same place, size and pose. The spin starts so that the host's
 * first strike comes right as it lands (`lead`). The podium stays empty until the host leaves the
 * machine; then the Pokémon is back on it.
 *
 * Transform-only: one fixed <img>, one rAF loop, nothing else on the page moves.
 */

let running = false;

/** True between the press and the hand-over (the stage ignores mode changes meanwhile). */
export const isJumping = () => running;

/** Feet (bottom centre) and width of an artwork box, in document coordinates. */
interface Box {
  cx: number;
  bottom: number;
  w: number;
}

function stageBox(bob: HTMLElement): Box {
  const r = bob.getBoundingClientRect();
  return { cx: r.left + r.width / 2 + scrollX, bottom: r.bottom + scrollY, w: r.width };
}

/** The host's box in the VS spot as it stands once shown (its hidden state is scaled down). */
function hostBox(host: HTMLElement): Box | null {
  const parent = host.offsetParent;
  if (!(parent instanceof HTMLElement)) return null;
  const pr = parent.getBoundingClientRect();
  const w = host.offsetWidth;
  // left / top 50 % + translate(-50 %, -50 %): offsetLeft / offsetTop are the box's centre
  const cx = pr.left + parent.clientLeft + host.offsetLeft + scrollX;
  const cy = pr.top + parent.clientTop + host.offsetTop + scrollY;
  const bob = host.querySelector<HTMLElement>('.machine-host-bob');
  const k = (bob && parseFloat(getComputedStyle(bob).scale)) || 1;
  return { cx, bottom: cy + w / 2, w: w * k };
}

function machineTop(machine: HTMLElement): number {
  const margin = parseFloat(getComputedStyle(machine).scrollMarginTop) || 0;
  const top = machine.getBoundingClientRect().top + scrollY - margin;
  const max = document.documentElement.scrollHeight - innerHeight;
  return Math.max(0, Math.min(max, top));
}

export interface JumpOptions {
  /** The stage slide showing now (its centre Pokémon jumps). */
  slide: HTMLElement;
  /** The machine (`.machine`, holding `.machine-host`). */
  machine: HTMLElement;
  speed: JumpSpeed;
  /** Seconds from the spin's start to the host's first appearance (timeline firstWindupAt). */
  lead: number;
  /** Starts the spin. */
  launch: () => void;
}

/** Starts the jump; false when it cannot (nothing to jump from or to): spin the usual way. */
export function jumpToMachine(o: JumpOptions): boolean {
  if (running) return true;
  const bob = o.slide.querySelector<HTMLElement>('.stage-piece[data-kind="center"] .stage-bob');
  const img = bob?.querySelector<HTMLImageElement>('img');
  const host = o.machine.querySelector<HTMLElement>('.machine-host');
  if (!bob || !img || !host || !img.complete || !img.naturalWidth) return false;
  const seen = bob.getBoundingClientRect();
  if (seen.width < 8 || seen.bottom < 0 || seen.top > innerHeight) return false;
  const from = stageBox(bob);
  const first = hostBox(host);
  if (!first) return false;

  running = true;
  const timing = JUMP_TIMING[o.speed];
  const { takeoff, touchdown, end } = jumpMarks(timing);
  const base = from.w;
  const scroll0 = scrollY;
  const scroll1 = machineTop(o.machine);

  const flier = document.createElement('img');
  flier.className = 'stage-jumper';
  flier.alt = '';
  flier.draggable = false;
  flier.setAttribute('aria-hidden', 'true');
  flier.src = img.currentSrc || img.src;
  flier.style.width = `${base}px`;
  flier.style.height = `${base}px`;

  // the visitor takes the scroll back with a wheel, a touch or a key: the jump goes on without it
  let camera = scroll1 > scroll0;
  const release = () => {
    camera = false;
  };
  const opts = { passive: true, capture: true } as const;
  addEventListener('wheel', release, opts);
  addEventListener('touchstart', release, opts);
  addEventListener('keydown', release, opts);

  // The arc is drawn on screen, from the podium as it is now to where the host stands once the
  // page has scrolled to the machine: the page moves under the jump like a camera following it.
  const x0 = from.cx - scrollX;
  const y0 = from.bottom - scroll0;
  let to = first;
  const place = (t: number) => {
    const end = camera ? scroll1 : scrollY;
    const x1 = to.cx - scrollX;
    const y1 = to.bottom - end;
    const rise = arcRise(from.w, to.w, y1 - y0);
    const p = jumpPose(t, timing, y1 - y0, rise);
    const x = x0 + (x1 - x0) * p.u;
    const y = arcY(y0, y1, rise, p.u);
    const s = (from.w + (to.w - from.w) * p.size) / base;
    flier.style.transform =
      `translate3d(${(x - base / 2).toFixed(2)}px, ${(y - base).toFixed(2)}px, 0)` +
      ` rotate(${p.rot.toFixed(2)}deg) scale(${(s * p.sx).toFixed(4)}, ${(s * p.sy).toFixed(4)})`;
  };

  let raf = 0;
  let t0 = -1;
  let hopped = false;
  let landed = false;
  let launched = false;
  let done = false;

  const comeBack = () => {
    delete o.slide.dataset.away;
    o.slide.dataset.back = '';
    window.setTimeout(() => delete o.slide.dataset.back, 700);
  };
  const finish = () => {
    if (done) return;
    done = true;
    cancelAnimationFrame(raf);
    handOver.disconnect();
    removeEventListener('wheel', release, opts);
    removeEventListener('touchstart', release, opts);
    removeEventListener('keydown', release, opts);
    flier.remove();
    running = false;
    if (!host.hasAttribute('data-show')) {
      // the spin never brought the host up (an error, or the rig switched off): back to the podium
      delete host.dataset.landed;
      comeBack();
      return;
    }
    const back = new MutationObserver(() => {
      if (host.hasAttribute('data-show')) return;
      back.disconnect();
      comeBack();
    });
    back.observe(host, { attributes: true, attributeFilter: ['data-show'] });
  };
  // the host appears (its first windup): the copy goes in that same frame
  const handOver = new MutationObserver(() => {
    if (landed && host.hasAttribute('data-show')) finish();
  });
  handOver.observe(host, { attributes: true, attributeFilter: ['data-show'] });

  const frame = (now: number) => {
    if (t0 < 0) t0 = now;
    const t = (now - t0) / 1000;
    if (!hopped && t >= takeoff) {
      hopped = true;
      audioEngine.play('hop');
    }
    if (camera && t >= takeoff) {
      const c = cameraProgress(t, timing);
      window.scrollTo({ top: scroll0 + (scroll1 - scroll0) * c, behavior: 'instant' });
    }
    if (!landed && t >= touchdown) {
      landed = true;
      // the host shows up already standing (no pop-in, no second landing)
      host.dataset.landed = '';
      audioEngine.play('land');
    }
    if (!launched && t >= end - o.lead) {
      launched = true;
      o.launch();
    }
    to = hostBox(host) ?? to;
    place(Math.min(t, end));
    if (done) return;
    if (t > end + 0.8) finish();
    else raf = requestAnimationFrame(frame);
  };

  const start = () => {
    if (done) return;
    place(0);
    document.body.appendChild(flier);
    o.slide.dataset.away = '';
    raf = requestAnimationFrame(frame);
  };
  flier.decode().then(start, start);
  return true;
}
