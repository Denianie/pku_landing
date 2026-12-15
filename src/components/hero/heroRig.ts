import { rigDirector } from '@/features/character-rig/director';
import { MeshActor } from '@/features/character-rig/MeshActor';
import { hashString } from '@/features/team-generator/SeededRandomGenerator';
import { onSpinEvent } from '@/stores/spinStore';
import { lowPower } from '@/components/roulette/reelEffects';
import { artId, type FlexZoneData } from '@/features/character-rig/flex';
import flexData from '@/data/rig-flex.json';

/**
 * The stage's centre Pokémon as a living character (docs/design/CHARACTER-RIG.md):
 *  - idle: breathing, posture drift, glances, blink-dips; follows the visitor's pointer with its eyes
 *  - pointer on GENERATE: crouches and looks at the button (anticipation)
 *  - GENERATE pressed: jumps and looks down at the machine; cheers when the teams are complete
 *  - tap: squashed "boop"; arriving with a new mode: drops in and lands
 * The CSS float of the piece keeps running; the rig deforms the artwork inside it.
 */
const LATTICE = lowPower ? { cols: 2, rows: 3 } : { cols: 3, rows: 5 };
/** Finer lattice when the artwork has flexible zones (a tail needs vertices of its own). */
const FLEX_LATTICE = { cols: 4, rows: 6 };
const FLEX = (flexData as unknown as { zones: Record<string, FlexZoneData[]> }).zones;
const KEY = 'hero';
const dir = (d: number, scale: number) => d / (Math.abs(d) + scale);

export function startHeroRig(
  bob: HTMLElement,
  stage: HTMLElement,
  { entrance }: { entrance: boolean },
): () => void {
  const img = bob.querySelector<HTMLImageElement>('img');
  const piece = bob.closest<HTMLElement>('.stage-piece');
  if (!img || !piece) return () => undefined;
  const art = document.createElement('div');
  art.className = 'rig-art rig-hero';
  bob.appendChild(art);
  const zones = lowPower ? undefined : FLEX[artId(img.currentSrc || img.src) ?? ''];
  const mesh = new MeshActor(art, zones?.length ? FLEX_LATTICE : LATTICE);
  mesh.setFlex(zones);
  const actor = rigDirector.add(KEY, mesh, hashString(img.currentSrc || img.src));
  actor.onActive = (on) => {
    if (on) piece.dataset.rig = '';
    else delete piece.dataset.rig;
  };
  const rig = actor.rig;
  let disposed = false;
  let sized = false;

  const activate = () => {
    if (disposed || actor.active || !sized || !img.complete || !img.naturalWidth) return;
    mesh.setImage(img.currentSrc || img.src, { w: img.naturalWidth, h: img.naturalHeight });
    rigDirector.setActive(actor, true);
    if (entrance) rig.play('land');
  };
  // Measure the piece (always displayed); the art layer is display: none until it goes live.
  const ro = new ResizeObserver(([e]) => {
    if (!e) return;
    mesh.resize(e.contentRect.width, e.contentRect.height);
    sized = e.contentRect.width > 0;
    activate();
  });
  ro.observe(bob);
  if (!img.complete) img.addEventListener('load', activate, { once: true });

  /* gaze: the visitor's pointer, relative to the Pokémon */
  let frame = 0;
  let last: PointerEvent | null = null;
  let ready = false;
  const aim = () => {
    frame = 0;
    if (!last || ready) return;
    const r = bob.getBoundingClientRect();
    const cx = r.left + r.width / 2;
    const cy = r.top + r.height * 0.4;
    const s = r.width * 0.7;
    rig.look(dir(last.clientX - cx, s), dir(last.clientY - cy, s) * 0.8, 0.9);
  };
  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    last = e;
    rigDirector.wake();
    if (!frame) frame = requestAnimationFrame(aim);
  };
  const leave = () => {
    last = null;
    if (!ready) rig.lookAway();
  };
  stage.addEventListener('pointermove', move);
  stage.addEventListener('pointerleave', leave);

  /* GENERATE: crouch while the pointer (or focus) is on it */
  const cta = stage.querySelector<HTMLElement>('#cta-hero');
  const lookAtCta = () => {
    if (!cta) return;
    const a = cta.getBoundingClientRect();
    const r = bob.getBoundingClientRect();
    const s = r.width * 0.7;
    rig.look(
      dir(a.left + a.width / 2 - (r.left + r.width / 2), s),
      dir(a.top + a.height / 2 - (r.top + r.height * 0.4), s) * 0.8,
      1,
    );
  };
  const enterCta = () => {
    ready = true;
    rig.setState('ready');
    lookAtCta();
    rigDirector.wake();
  };
  const leaveCta = () => {
    ready = false;
    if (rig.state === 'ready') rig.setState('idle');
    rig.lookAway();
  };
  cta?.addEventListener('pointerenter', enterCta);
  cta?.addEventListener('pointerleave', leaveCta);
  cta?.addEventListener('focus', enterCta);
  cta?.addEventListener('blur', leaveCta);

  /* tap */
  const boop = () => {
    rig.play('boop');
    rigDirector.wake();
  };
  piece.addEventListener('pointerdown', boop);

  /* the machine */
  const offSpin = onSpinEvent((ev) => {
    if (!actor.active) return;
    if (ev.type === 'spin:start') {
      ready = false;
      rig.setState('watch');
      rig.play('hop');
      rig.look(0, 1, 1);
    } else if (ev.type === 'pokemon:accent' && !ev.skipped) {
      rig.play('startle', { gain: 0.6 });
    } else if (
      ev.type === 'spin:complete' ||
      ev.type === 'spin:skip' ||
      ev.type === 'spin:cancel'
    ) {
      rig.setState('idle');
      rig.lookAway();
      if (ev.type === 'spin:complete') rig.play('cheer', { delay: 0.2 });
    }
    rigDirector.wake();
  });

  const io = new IntersectionObserver(([e]) => {
    actor.onscreen = !!e?.isIntersecting;
    if (actor.onscreen) rigDirector.wake();
  });
  io.observe(stage);

  return () => {
    disposed = true;
    offSpin();
    ro.disconnect();
    io.disconnect();
    cancelAnimationFrame(frame);
    img.removeEventListener('load', activate);
    stage.removeEventListener('pointermove', move);
    stage.removeEventListener('pointerleave', leave);
    cta?.removeEventListener('pointerenter', enterCta);
    cta?.removeEventListener('pointerleave', leaveCta);
    cta?.removeEventListener('focus', enterCta);
    cta?.removeEventListener('blur', leaveCta);
    piece.removeEventListener('pointerdown', boop);
    if (rigDirector.get(KEY) === actor) rigDirector.remove(KEY);
    mesh.dispose();
    art.remove();
    delete piece.dataset.rig;
  };
}
