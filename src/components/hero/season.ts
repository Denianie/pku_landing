import { useSyncExternalStore } from 'react';
import { newYearOn } from '@/features/hero/newyear';

/**
 * New Year season (features/hero/newyear.ts: Dec 26 – Jan 6, `?newyear=1|0`) for the parts of the home
 * page outside the stage. False on the server and while hydrating (the prerendered HTML is not dated),
 * then the client's answer.
 */
const never = () => () => undefined;
export function useNewYear(): boolean {
  return useSyncExternalStore(
    never,
    () => newYearOn(window.location.search, new Date()),
    () => false,
  );
}
