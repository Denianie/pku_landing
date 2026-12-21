/**
 * Is the visitor still around? (2026-12-21, audit: at rest the December stage kept ~35 things
 * moving forever and cost 0.2–0.35 s of main thread per second, with nobody looking.)
 *
 * Any pointer movement, touch, key, wheel or scroll counts as a sign of the visitor. After
 * `REST_AFTER_MS` without one, the stage's ambient motion comes to rest: the snow stops falling,
 * the figures stand still, the floating Pokémon stop bobbing and swapping (WCAG 2.2.2: moving
 * content that runs on its own does not run forever). The first sign brings it all back.
 * The characters' rig keeps its own, shorter clock (character-rig/director.ts, AWAKE = 14 s).
 */

/** Without a sign of the visitor for this long, the ambient motion rests. */
export const REST_AFTER_MS = 45_000;

type Listener = (resting: boolean) => void;

const EVENTS = ['pointermove', 'pointerdown', 'keydown', 'wheel', 'scroll', 'touchstart'] as const;
const listeners = new Set<Listener>();
let lastSeen = 0;
let resting = false;
let timer = 0;
let bound = false;

const set = (next: boolean) => {
  if (next === resting) return;
  resting = next;
  for (const l of listeners) l(next);
};

// One timer, re-armed only when it fires early: a sign of the visitor just moves `lastSeen`.
const check = () => {
  const left = REST_AFTER_MS - (performance.now() - lastSeen);
  if (left > 0) timer = window.setTimeout(check, left + 50);
  else {
    timer = 0;
    set(true);
  }
};

const seen = () => {
  lastSeen = performance.now();
  if (!timer) timer = window.setTimeout(check, REST_AFTER_MS + 50);
  set(false);
};

const bind = () => {
  if (bound) return;
  bound = true;
  lastSeen = performance.now();
  timer = window.setTimeout(check, REST_AFTER_MS + 50);
  for (const type of EVENTS) window.addEventListener(type, seen, { passive: true, capture: true });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) seen();
  });
};

/** Calls back with `true` when the ambient motion should rest and `false` when the visitor is back. */
export function onVisitorRest(cb: Listener): () => void {
  bind();
  listeners.add(cb);
  if (resting) cb(true);
  return () => {
    listeners.delete(cb);
  };
}
