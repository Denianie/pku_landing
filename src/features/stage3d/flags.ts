/**
 * Whether the 3D stage decor may load (no three.js here: this runs in the main bundle).
 * `?3d=0` turns it off (A/B measurements, bug reports); `?3d=1` forces it on phones and low-core
 * machines, which otherwise keep the 2D stage. Reduced motion is checked by the caller.
 */
export function scene3dAllowed(lowPower: boolean): boolean {
  if (typeof window === 'undefined') return false;
  const q = new URLSearchParams(window.location.search).get('3d');
  if (q === '0') return false;
  if (q === '1') return true;
  return !lowPower;
}
