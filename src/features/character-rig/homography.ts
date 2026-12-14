/**
 * Maps a rectangle onto any convex quad with one CSS `matrix3d` (a projective transform). This is
 * what lets a plain <img> be mesh-deformed with transforms only: each lattice cell is a clipped
 * copy of the image whose matrix sends its rectangle to the deformed quad. Neighbouring cells share
 * corners, so their edges meet exactly. No WebGL context, no shader compile, compositor-friendly.
 *
 * Square → quad after Heckbert, "Fundamentals of Texture Mapping and Image Warping" (1989), § 2.2.3.
 */

/** 3 × 3 projective matrix [a b c; d e f; g h 1], stored as [a, b, c, d, e, f, g, h]. */
export type Homography = [number, number, number, number, number, number, number, number];

/**
 * Unit square (0,0)(1,0)(1,1)(0,1) → quad p0 p1 p2 p3 (top-left, top-right, bottom-right,
 * bottom-left). Returns null for a degenerate quad.
 */
export function squareToQuad(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  x3: number,
  y3: number,
): Homography | null {
  const dx3 = x0 - x1 + x2 - x3;
  const dy3 = y0 - y1 + y2 - y3;
  if (Math.abs(dx3) < 1e-9 && Math.abs(dy3) < 1e-9) {
    // Parallelogram: affine.
    return [x1 - x0, x2 - x1, x0, y1 - y0, y2 - y1, y0, 0, 0];
  }
  const dx1 = x1 - x2;
  const dx2 = x3 - x2;
  const dy1 = y1 - y2;
  const dy2 = y3 - y2;
  const det = dx1 * dy2 - dx2 * dy1;
  if (Math.abs(det) < 1e-12) return null;
  const g = (dx3 * dy2 - dx2 * dy3) / det;
  const h = (dx1 * dy3 - dx3 * dy1) / det;
  return [x1 - x0 + g * x1, x3 - x0 + h * x3, x0, y1 - y0 + g * y1, y3 - y0 + h * y3, y0, g, h];
}

/** Applies H to (u, v) in the unit square. */
export function project(m: Homography, u: number, v: number): [number, number] {
  const w = m[6] * u + m[7] * v + 1;
  return [(m[0] * u + m[1] * v + m[2]) / w, (m[3] * u + m[4] * v + m[5]) / w];
}

const n = (x: number) => (Math.abs(x) < 1e-10 ? '0' : x.toFixed(6));

/**
 * CSS matrix3d (column-major) that maps an element's local box [0,w]×[0,h] onto the quad given by H
 * (use with transform-origin: 0 0).
 */
export function toMatrix3d(m: Homography, w: number, h: number): string {
  const [a, b, c, d, e, f, g, k] = m;
  return (
    `matrix3d(${n(a / w)},${n(d / w)},0,${n(g / w)},` +
    `${n(b / h)},${n(e / h)},0,${n(k / h)},` +
    `0,0,1,0,${n(c)},${n(f)},0,1)`
  );
}
