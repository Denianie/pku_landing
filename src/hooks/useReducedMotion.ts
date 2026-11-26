import { useSyncExternalStore } from 'react';
import { useSettings } from '@/stores/settingsStore';

const QUERY = '(prefers-reduced-motion: reduce)';

function subscribe(cb: () => void) {
  if (typeof window === 'undefined' || !window.matchMedia) return () => undefined;
  const mql = window.matchMedia(QUERY);
  mql.addEventListener('change', cb);
  return () => mql.removeEventListener('change', cb);
}

export function systemPrefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && !!window.matchMedia?.(QUERY).matches;
}

/** User preference wins; 'system' follows prefers-reduced-motion. */
export function useReducedMotion(): boolean {
  const pref = useSettings((s) => s.motion);
  const system = useSyncExternalStore(subscribe, systemPrefersReducedMotion, () => false);
  return pref === 'reduce' || (pref === 'system' && system);
}

export function isReducedMotion(): boolean {
  const pref = useSettings.getState().motion;
  return pref === 'reduce' || (pref === 'system' && systemPrefersReducedMotion());
}
