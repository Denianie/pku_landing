/**
 * Kill switch for A/B measurements and bug reports: `?rig=0` loads the page with the static
 * artwork (the behaviour before the character rig). Reduced motion turns the rig off on its own.
 */
export function rigAllowed(): boolean {
  if (typeof window === 'undefined') return false;
  return new URLSearchParams(window.location.search).get('rig') !== '0';
}
