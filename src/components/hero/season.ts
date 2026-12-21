import { useSyncExternalStore } from 'react';
import { christmasOn } from '@/features/hero/xmas';

/**
 * Christmas season (features/hero/xmas.ts: Dec 1 – Jan 6, `?xmas=1|0`) for the parts of the home
 * page outside the stage (2026-12-21: the machine dresses for winter too). False on the server and
 * while hydrating (the prerendered HTML is not dated), then the client's answer.
 */
const never = () => () => undefined;
export function useChristmas(): boolean {
  return useSyncExternalStore(
    never,
    () => christmasOn(window.location.search, new Date()),
    () => false,
  );
}
