import { christmasOn } from '@/features/hero/xmas';

/**
 * When the Christmas card (XmasCard.tsx; owner, 2026-12-24: «un mensaje de Feliz Navidad cuando se
 * ingrese a la página») greets the visitor: once per visit, in season. A visit is a browser tab's
 * session: reloading or coming back from another page of the site does not repeat it, opening the
 * site again does. `?card=1` / `?card=0` force it / keep it away (previews, tests).
 */
const KEY = 'unitespin:v1:xmas-card';

const store = () => {
  try {
    return window.sessionStorage;
  } catch {
    return null; // storage blocked: it greets on every load
  }
};

export function greetingWanted(search: string, now: Date, seen: boolean): boolean {
  const q = new URLSearchParams(search).get('card');
  if (q === '0' || !christmasOn(search, now)) return false;
  return q === '1' || !seen;
}
export const wantsGreeting = () =>
  greetingWanted(window.location.search, new Date(), !!store()?.getItem(KEY));
export const markGreeted = () => {
  try {
    store()?.setItem(KEY, '1');
  } catch {
    /* full or blocked: nothing to remember */
  }
};

let pending = false;
/** The card is on its way: the winter waits for it (HeroStage.tsx), so its arrival is seen. */
export const greetingPending = () => pending;
export const setGreetingPending = (on: boolean) => {
  pending = on;
};
