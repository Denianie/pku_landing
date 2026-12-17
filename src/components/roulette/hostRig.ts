import { rigDirector, type Actor } from '@/features/character-rig/director';
import { MeshActor } from '@/features/character-rig/MeshActor';
import { onSpinEvent, useSpin } from '@/stores/spinStore';
import type { TeamId } from '@/types/domain';
import { lowPower } from './reelEffects';

/**
 * The host Pokémon in the VS spot (MachineHost.tsx), driven by the machine's own timeline:
 *
 *   team:windup     shows up (first strike of the spin); 👊 punches up (purple) / down (orange)
 *   team:launch     the strike lands: 💥, that team's panel jolts (its reels start that frame)
 *   reel:decelerate eyes on the reel that is slowing down
 *   spin:heartbeat  holds its breath, 🤔
 *   pokemon:reveal  glances at each result; the strongest pick: 🖐️ 🖐️ (surprise)
 *   spin:complete   👉 / 👈 at the strongest pick with ✨, then 😬 (very even) or 😮 (lopsided),
 *                   cheers, then leaves; skip / cancel →
 *                   leaves at once
 *
 * The emoji props are CSS animations on system emoji (MachineHost.tsx), so they also play on
 * phones and when the rig has stepped aside.
 *
 * Desktop: the character rig (mesh deformation, like the reels). Phones / low-core machines and
 * a governor that stepped the rig aside: CSS keyframes on the plain image (one transform).
 */
const LATTICE = { cols: 2, rows: 3 };
const LEAVE_AFTER = 2.2;
const KEY = 'host';
const dir = (d: number, scale: number) => d / (Math.abs(d) + scale);

export function startHostRig(machine: HTMLElement): () => void {
  const host = machine.querySelector<HTMLElement>('.machine-host');
  const bob = host?.querySelector<HTMLElement>('.machine-host-bob');
  const img = bob?.querySelector<HTMLImageElement>('img');
  if (!host || !bob || !img) return () => undefined;

  let actor: Actor | null = null;
  let art: HTMLElement | null = null;
  if (!lowPower) {
    art = document.createElement('div');
    art.className = 'rig-art rig-host';
    bob.appendChild(art);
    const mesh = new MeshActor(art, LATTICE);
    actor = rigDirector.add(KEY, mesh, 4242);
    actor.rig.reach = 1;
    actor.onActive = (on) => {
      if (on) host.dataset.rig = '';
      else delete host.dataset.rig;
    };
  }
  const ro = new ResizeObserver(([e]) => {
    if (e && actor) actor.mesh.resize(e.contentRect.width, e.contentRect.height);
  });
  ro.observe(bob);

  let leaveTimer = 0;
  let verdictTimer = 0;
  let hitTimer = 0;
  let shown = false;
  const show = () => {
    window.clearTimeout(leaveTimer);
    if (shown) return;
    shown = true;
    host.dataset.show = '';
    if (actor && img.complete && img.naturalWidth) {
      actor.mesh.setImage(img.currentSrc || img.src, { w: img.naturalWidth, h: img.naturalHeight });
      rigDirector.setActive(actor, true);
      actor.rig.setState('watch');
      // after the stage's jump it is already standing here: no second landing
      if (!('landed' in host.dataset)) actor.rig.play('land');
    }
  };
  const hide = () => {
    window.clearTimeout(leaveTimer);
    window.clearTimeout(verdictTimer);
    shown = false;
    delete host.dataset.show;
    delete host.dataset.strike;
    delete host.dataset.landed;
    if (actor) rigDirector.setActive(actor, false);
  };
  const restart = (el: HTMLElement, attr: string, value = '') => {
    delete el.dataset[attr];
    void el.offsetWidth; // restart the CSS animation on rapid repeats
    el.dataset[attr] = value;
  };

  /** Gaze towards an element, from the host's head. */
  const lookAt = (el: Element | null, weight = 1) => {
    if (!actor || !el) return;
    const h = bob.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    const s = Math.max(80, h.width * 1.5);
    actor.rig.look(
      dir(r.left + r.width / 2 - (h.left + h.width / 2), s),
      dir(r.top + r.height / 2 - (h.top + h.height * 0.4), s) * 0.8,
      weight,
    );
  };
  /** Plays one emoji prop (MachineHost PROPS): `variant` picks the CSS animation. */
  const prop = (name: string, variant = 'on') => {
    const el = host.querySelector<HTMLElement>(`.host-prop[data-prop="${name}"]`);
    if (el) restart(el, 'go', variant);
  };
  /** Which side of the host an element is on. */
  const sideOf = (el: Element | null): 'left' | 'right' => {
    if (!el) return 'right';
    const h = bob.getBoundingClientRect();
    const r = el.getBoundingClientRect();
    return r.left + r.width / 2 < h.left + h.width / 2 ? 'left' : 'right';
  };
  let strongest: number | null = null;

  const reelEl = (reel: number | undefined) =>
    reel === undefined ? null : (machine.querySelectorAll('.reel-window')[reel] ?? null);

  const off = onSpinEvent((ev) => {
    const live = rigDirector.enabled && !!actor;
    switch (ev.type) {
      case 'team:windup': {
        if (!shown) strongest = null;
        show();
        // purple is the row above the VS spot, orange the one below: the 👊 goes that way
        const up = ev.team === 'purple';
        if (live) actor!.rig.play(up ? 'strikeUp' : 'strike');
        else restart(host, 'strike', ev.team ?? '');
        prop(up ? 'fist-up' : 'fist-down');
        lookAt(machine.querySelector(`.team-panel[data-team="${ev.team}"]`));
        break;
      }
      case 'team:launch': {
        const panel = machine.querySelector<HTMLElement>(`.team-panel[data-team="${ev.team}"]`);
        if (panel) restart(panel, 'launch', ev.team as TeamId);
        // the rest of the machine shakes with the hit (CSS: the other row and the VS spot)
        restart(machine, 'hit', ev.team ?? '');
        window.clearTimeout(hitTimer);
        hitTimer = window.setTimeout(() => delete machine.dataset.hit, 400);
        prop(ev.team === 'purple' ? 'burst-up' : 'burst-down');
        break;
      }
      case 'reel:decelerate':
        lookAt(reelEl(ev.reel));
        break;
      case 'spin:heartbeat':
        if (ev.order === 0) {
          // the final tension: 🤔 while it holds its breath
          if (live) {
            actor!.rig.setState('hold');
            actor!.rig.play('think');
          }
          prop('think');
        }
        break;
      case 'pokemon:reveal':
        if (!ev.skipped) {
          if (live) actor!.rig.setState('watch');
          lookAt(reelEl(ev.reel), 0.7);
        }
        break;
      case 'pokemon:accent':
        if (ev.skipped) break;
        strongest = ev.reel ?? null;
        // the strongest pick appears: 🖐️ 🖐️ in surprise
        if (live) actor!.rig.play('startle', { gain: 0.9 });
        prop('hand-l');
        prop('hand-r');
        break;
      case 'spin:complete': {
        if (!shown) break;
        // points at the strongest pick (👉 / 👈) with a ✨, then cheers and leaves
        const target = strongest === null ? null : reelEl(strongest);
        const side = sideOf(target);
        if (target) prop('point', side);
        prop('sparkle');
        // then its verdict on how even the match looks (the balance label of the result)
        // (at spin:complete the new lineup is still `pending`; `result` is the previous one)
        const st = useSpin.getState();
        const label = (st.pending ?? st.result)?.balance.label;
        const verdict =
          label === 'very-balanced' ? 'close' : label === 'asymmetric' ? 'lopsided' : null;
        if (verdict) verdictTimer = window.setTimeout(() => prop(verdict), 950);
        if (live) {
          actor!.rig.setState('idle');
          if (target) {
            lookAt(target);
            actor!.rig.play('point', { dir: side === 'left' ? -1 : 1 });
          } else actor!.rig.lookAway();
          actor!.rig.play('cheer', { delay: 0.75 });
        } else restart(host, 'strike', 'cheer');
        leaveTimer = window.setTimeout(hide, LEAVE_AFTER * 1000);
        break;
      }
      case 'spin:skip':
      case 'spin:cancel':
        hide();
        break;
      default:
        break;
    }
    if (shown) rigDirector.wake();
  });

  return () => {
    off();
    ro.disconnect();
    hide();
    window.clearTimeout(hitTimer);
    delete machine.dataset.hit;
    if (actor) {
      rigDirector.remove(KEY);
      actor.mesh.dispose();
    }
    art?.remove();
  };
}
