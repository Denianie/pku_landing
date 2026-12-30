import { newYearOn } from '@/features/hero/newyear';

/**
 * When the New Year card (NewYearCard.tsx; the Christmas one before it was the owner's idea,
 * 2026-12-24: a message «cuando se ingrese a la página») greets the visitor: once per visit, in season. A visit is a browser tab's
 * session: reloading or coming back from another page of the site does not repeat it, opening the
 * site again does. `?card=1` / `?card=0` force it / keep it away (previews, tests).
 */
const KEY = 'unitespin:v1:newyear-card';

const store = () => {
  try {
    return window.sessionStorage;
  } catch {
    return null; // storage blocked: it greets on every load
  }
};

export function greetingWanted(search: string, now: Date, seen: boolean): boolean {
  const q = new URLSearchParams(search).get('card');
  if (q === '0' || !newYearOn(search, now)) return false;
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
/** The card is on its way: the countdown waits for it (HeroStage.tsx), so it is seen. */
export const greetingPending = () => pending;
export const setGreetingPending = (on: boolean) => {
  pending = on;
};
