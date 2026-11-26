/**
 * Optional PWA: a tiny hand-written service worker (public/sw.js) caches the app shell and
 * hashed assets. No install prompts are shown; browsers offer installation on their own.
 * Disabled in development so it never serves stale code while iterating.
 */
export function registerServiceWorker(): void {
  if (import.meta.env.DEV || typeof navigator === 'undefined' || !('serviceWorker' in navigator))
    return;
  if (new URLSearchParams(window.location.search).has('no-sw')) return;
  window.addEventListener('load', () => {
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`).catch(() => undefined);
  });
}
