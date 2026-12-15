import { median, rigDirector, type Actor } from '@/features/character-rig/director';
import { MeshActor } from '@/features/character-rig/MeshActor';
import { ReelChoreographer, type Cast } from '@/features/character-rig/choreography';
import {
  SETTLED_VARIANT,
  artUrl,
  isArtReady,
  onArtReady,
} from '@/features/asset-manager/AssetManager';
import { hashString } from '@/features/team-generator/SeededRandomGenerator';
import { catalog, compositionModel } from '@/services/data';
import { animationEngine } from '@/services/engines';
import { onSpinEvent, slotRef, useSpin } from '@/stores/spinStore';
import { useSeries } from '@/stores/seriesStore';
import { SLOT_COUNT } from '@/types/domain';
import { lowPower } from './reelEffects';

/**
 * Brings the Pokémon on the machine's reels to life (character rig, docs/design/CHARACTER-RIG.md).
 *
 * Each reel window holds an empty `.reel-actor` layer (ReelSlot). Whenever a reel shows a settled
 * Pokémon with decoded artwork, that layer gets a mesh-deformed copy of it and the static image is
 * hidden underneath (the emblem badges and the floor shadow stay). The reel's own strip keeps doing
 * the spinning: the character disappears on the frame the reel starts moving (reel:accelerate) and
 * comes back on the frame it is revealed — both decided by the machine's timeline events.
 *
 * Never started with reduced motion. The result is untouched: this only reads the store.
 */
const LATTICE = lowPower ? { cols: 2, rows: 2 } : { cols: 2, rows: 3 };
/** .art-img / .rig-art box inside the reel window (machine.css: width 88 %, height 80 %). */
const ART_W = 0.88;
const ART_H = 0.8;
/** Machine frame interval (ms, median over the spin so far) above which the rig halves / leaves. */
const MACHINE_HALF_MS = 26;
const MACHINE_OFF_MS = 34;
/** The window clips at its top edge (14 % above the art box): hops and stretch stay inside it. */
const REACH = 0.55;

interface Slot {
  slot: number;
  win: HTMLElement;
  art: HTMLElement;
  actor: Actor;
}

const naturals = new Map<string, { w: number; h: number }>();

function naturalSize(url: string, win: HTMLElement): { w: number; h: number } | null {
  const known = naturals.get(url);
  if (known) return known;
  for (const img of win.querySelectorAll<HTMLImageElement>('.art-img')) {
    if (img.src === url && img.complete && img.naturalWidth > 0) {
      const n = { w: img.naturalWidth, h: img.naturalHeight };
      naturals.set(url, n);
      return n;
    }
  }
  return null;
}

/**
 * The artwork URL a reel's character should show right now (null: no character).
 * `landed`: reels that have stopped on their target but are still under the shot glass. Their
 * character is set up there, hidden by the glass, so the reveal frame only has to start the pop
 * (the tiles' first raster happens during the stop cascade, not in the busier reveal window).
 */
function shownUrl(
  slot: number,
  moving: ReadonlySet<number>,
  landed: ReadonlySet<number>,
): string | null {
  if (moving.has(slot)) return null;
  const s = useSpin.getState();
  const ref = slotRef(slot);
  // Before it lands a reel still shows the previous lineup, never the pending result.
  const lineup = s.revealed[slot] || landed.has(slot) ? (s.pending ?? s.result) : s.result;
  const id = lineup?.[ref.team][ref.index];
  const p = id ? catalog.get(id) : undefined;
  if (!p) return null;
  if (isArtReady(p, SETTLED_VARIANT)) return artUrl(p, SETTLED_VARIANT);
  const other = SETTLED_VARIANT === 'spin' ? 'thumb' : 'spin';
  return isArtReady(p, other) ? artUrl(p, other) : null;
}

export function startReelRig(machine: HTMLElement): () => void {
  const slots: Slot[] = [];
  for (const host of machine.querySelectorAll<HTMLElement>('.reel-actor[data-slot]')) {
    const slot = Number(host.dataset.slot);
    const win = host.closest<HTMLElement>('.reel-window');
    if (!win || !(slot >= 0 && slot < SLOT_COUNT)) continue;
    const art = document.createElement('div');
    art.className = 'rig-art';
    host.appendChild(art);
    const mesh = new MeshActor(art, LATTICE);
    const actor = rigDirector.add(`reel:${slot}`, mesh, hashString(`reel:${slot}`));
    actor.rig.reach = REACH;
    actor.onActive = (on) => {
      if (on) win.dataset.actor = '';
      else delete win.dataset.actor;
    };
    slots.push({ slot, win, art, actor });
  }
  const bySlot = new Map(slots.map((s) => [s.slot, s]));
  const moving = new Set<number>();
  const landed = new Set<number>();

  // Reel centres relative to the machine: gaze between reels does not change when the page scrolls.
  let centres: ({ x: number; y: number } | null)[] = [];
  let origin = { x: 0, y: 0 };
  const measure = () => {
    const m = machine.getBoundingClientRect();
    origin = { x: m.left, y: m.top };
    centres = Array.from({ length: SLOT_COUNT }, (_, i) => {
      const s = bySlot.get(i);
      if (!s) return null;
      const r = s.win.getBoundingClientRect();
      return { x: r.left - m.left + r.width / 2, y: r.top - m.top + r.height / 2 };
    });
  };
  let dirty = true;
  const cast: Cast = {
    slots: SLOT_COUNT,
    rig: (slot) => {
      const s = bySlot.get(slot);
      return s?.actor.active ? s.actor.rig : null;
    },
    centre: (slot) => {
      if (dirty) {
        measure();
        dirty = false;
      }
      return centres[slot] ?? null;
    },
  };
  // The lineup a reel shows (same rule as shownUrl): its role in that lineup and its strength.
  const shownLineup = (slot: number) => {
    const st = useSpin.getState();
    return st.revealed[slot] || landed.has(slot) ? (st.pending ?? st.result) : st.result;
  };
  cast.role = (slot) => {
    const ref = slotRef(slot);
    return shownLineup(slot)?.balance.composition?.[ref.team].assignment[ref.index] ?? null;
  };
  cast.power = (slot) => {
    const ref = slotRef(slot);
    const id = shownLineup(slot)?.[ref.team][ref.index];
    return id ? (compositionModel?.profile(id)?.power ?? null) : null;
  };
  const choreo = new ReelChoreographer(cast);

  const reconcile = (only?: number) => {
    for (const s of slots) {
      if (only !== undefined && s.slot !== only) continue;
      const url = shownUrl(s.slot, moving, landed);
      if (!url) {
        rigDirector.setActive(s.actor, false);
        continue;
      }
      const changed = s.actor.mesh.image !== url;
      if (changed) s.actor.mesh.setImage(url, naturalSize(url, s.win));
      if (!s.actor.active && s.actor.mesh.ready()) {
        rigDirector.setActive(s.actor, true);
        choreo.refreshGaze();
      }
    }
  };

  // Measure the reel window (always displayed; the actor layer is display: none while idle). The
  // art box is the same 88 % × 80 % rectangle as the static .art-img (machine.css).
  const ro = new ResizeObserver((entries) => {
    for (const e of entries) {
      const s = slots.find((x) => x.win === e.target);
      if (s) s.actor.mesh.resize(e.contentRect.width * ART_W, e.contentRect.height * ART_H);
    }
    dirty = true;
    reconcile();
  });
  for (const s of slots) ro.observe(s.win);

  // The machine comes first: it measures its own frames every spin (AnimationEngine). The rig reads
  // them at start-up, before the first reel stops (characters appear from then on) and at the end
  // of each spin, and steps aside if the machine is struggling.
  let checked = false;
  const checkMachine = () => {
    checked = true;
    const f = animationEngine.lastFrameTimes();
    // a struggling machine has drawn very few frames by now: four are enough for a median
    if (f.length < 4) return;
    // median, not mean: the spin's first frames always carry a few one-off hitches
    const typical = median(f.slice(1).map((t, i) => t - f[i]!));
    if (typical > MACHINE_OFF_MS) rigDirector.limit('off');
    else if (typical > MACHINE_HALF_MS) rigDirector.limit('half');
  };

  const offSpin = onSpinEvent((ev) => {
    const r = ev.reel;
    if (ev.type === 'spin:start') {
      dirty = true;
      checked = false;
    }
    if (ev.type === 'reel:stop' && !checked && !ev.skipped) checkMachine();
    if (ev.type === 'reel:accelerate' && r !== undefined) {
      moving.add(r);
      landed.delete(r);
      reconcile(r);
    } else if ((ev.type === 'reel:stop' || ev.type === 'pokemon:reveal') && r !== undefined) {
      moving.delete(r);
      landed.add(r);
      reconcile(r);
      const a = bySlot.get(r)?.actor;
      // Under the glass the character is drawn once (its first raster happens during the stop
      // cascade, not in the busier reveal window) and then not simulated until the reveal.
      if (a?.active) a.covered = ev.type === 'reel:stop' && !ev.skipped;
    } else if (
      ev.type === 'spin:complete' ||
      ev.type === 'spin:skip' ||
      ev.type === 'spin:cancel'
    ) {
      moving.clear();
      landed.clear();
      for (const x of slots) x.actor.covered = false;
      // the whole spin's frames: a slow machine keeps the static artwork from now on
      if (ev.type === 'spin:complete') checkMachine();
      reconcile();
    }
    choreo.onEvent(ev);
    rigDirector.wake();
  });
  const offStore = useSpin.subscribe(() => reconcile());
  // A reel showing the emblem fallback gets its character as soon as the artwork is decoded.
  const offArt = onArtReady(() => reconcile());

  // The visitor's pointer over the machine: idle characters look at it.
  let pending: PointerEvent | null = null;
  let frame = 0;
  const flushPointer = () => {
    frame = 0;
    const e = pending;
    pending = null;
    if (!e) return;
    const m = machine.getBoundingClientRect();
    if (Math.abs(m.left - origin.x) > 0.5 || Math.abs(m.top - origin.y) > 0.5) dirty = true;
    choreo.setPointer({ x: e.clientX - m.left, y: e.clientY - m.top });
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    pending = e;
    rigDirector.wake();
    if (!frame) frame = requestAnimationFrame(flushPointer);
  };
  const leave = () => choreo.setPointer(null);
  const touch = () => rigDirector.wake();
  machine.addEventListener('pointermove', move);
  machine.addEventListener('pointerleave', leave);
  machine.addEventListener('pointerdown', touch);
  const onResize = () => {
    dirty = true;
  };
  window.addEventListener('resize', onResize);

  const io = new IntersectionObserver(([entry]) => {
    const on = !!entry?.isIntersecting;
    for (const s of slots) s.actor.onscreen = on;
    if (on) rigDirector.wake();
  });
  io.observe(machine);

  // Started after a spin (phones wait for the first lineup): judge that spin's frames first, so a
  // struggling machine never gets characters at all.
  checkMachine();
  reconcile();

  // Idle warm-up before the first spin (desktop only, like prewarmGpu): run every character once,
  // invisible, so the first reveal does not pay for the first tile layers, style matching and JIT.
  let warmId = 0;
  const warmUp = () => {
    warmId = 0;
    const s = useSpin.getState();
    const url = document.querySelector<HTMLImageElement>('.stage-piece img')?.currentSrc;
    if (lowPower || s.result || s.busy || !url) return;
    const cold = slots.filter((x) => !x.actor.active && x.actor.mesh.ready() === false);
    for (const x of cold) {
      x.win.dataset.actorWarm = '';
      x.actor.mesh.setImage(url, null);
      rigDirector.setActive(x.actor, true);
      rigDirector.step(1 / 60);
    }
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        for (const x of cold) {
          if (useSpin.getState().result) break;
          rigDirector.setActive(x.actor, false);
          delete x.win.dataset.actorWarm;
        }
        reconcile();
      }),
    );
  };
  const w: Window = window;
  if (typeof w.requestIdleCallback === 'function')
    warmId = w.requestIdleCallback(warmUp, { timeout: 4000 });

  /* series: the visitor reports who won this game → the winners celebrate (🏆 over their row) */
  let games = useSeries.getState().games.length;
  const offSeries = useSeries.subscribe((st) => {
    const n = st.games.length;
    const last = st.games[n - 1];
    if (n > games && last) {
      choreo.celebrate(last.winner);
      rigDirector.wake();
      const panel = machine.querySelector<HTMLElement>(`.team-panel[data-team="${last.winner}"]`);
      if (panel) {
        delete panel.dataset.won;
        void panel.offsetWidth; // replay on a quick second report
        panel.dataset.won = '';
        window.setTimeout(() => delete panel.dataset.won, 2200);
      }
    }
    games = n;
  });

  return () => {
    if (warmId) w.cancelIdleCallback(warmId);
    offSpin();
    offSeries();
    offStore();
    offArt();
    ro.disconnect();
    io.disconnect();
    cancelAnimationFrame(frame);
    machine.removeEventListener('pointermove', move);
    machine.removeEventListener('pointerleave', leave);
    machine.removeEventListener('pointerdown', touch);
    window.removeEventListener('resize', onResize);
    for (const s of slots) {
      rigDirector.remove(s.actor.key);
      s.actor.mesh.dispose();
      s.art.remove();
      delete s.win.dataset.actor;
    }
  };
}
