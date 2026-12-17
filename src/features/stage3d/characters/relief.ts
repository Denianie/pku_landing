import {
  BufferGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshStandardMaterial,
  SRGBColorSpace,
  Texture,
  type Object3D,
} from 'three';

/**
 * A 3D figure made from the Pokémon's own official UNITE render (2026-12-16, the owner's choice
 * after rejecting a hand-modelled Psyduck): the silhouette is "inflated" into a soft relief — each
 * point rises with its distance from the edge, like a balloon — and the render itself is its
 * surface. Seen from the front it is exactly the official art; it gains depth, light and parallax,
 * and it can lean, breathe, drop and hop. It has no back: it never turns more than ~25°.
 *
 * `inflate` and `reliefGeometry` are pure (unit-tested); `loadRelief` runs in the 3D worker.
 */

export interface ReliefSpec {
  id: string;
  /** Square box, design px, the art is contained in — the same as the 2D centre piece (CENTER.w). */
  box: number;
  /** Bulge of the thickest part, as a share of the figure's width. */
  depth: number;
}

/** What the puppet animates. Reliefs have no separate head or eyes: the optional parts stay empty. */
export interface CharacterRig {
  root: Group;
  body: Object3D;
  upper?: Object3D;
  eyes?: Object3D[];
  pupils?: Object3D[];
  /** A full figure (model.ts): it has a back, so the visitor can turn it all the way round. */
  turns?: boolean;
  /** What the visitor's turn rotates (about its own up axis); the root when absent. */
  turntable?: Object3D;
}

/**
 * Solves the Poisson equation ∇²u = −1 inside the silhouette with u = 0 outside it (successive
 * over-relaxation). u is smooth everywhere inside, and √u is a balloon: a disc of radius R becomes
 * a hemisphere of height R/2, a strip of half-width a a half-cylinder of height a/√2.
 */
function poisson(mask: Uint8Array, w: number, h: number): Float32Array {
  const u = new Float32Array(w * h);
  // optimal over-relaxation for a grid this size; the sweep stops once nothing moves
  const omega = 2 / (1 + Math.sin(Math.PI / Math.max(w, h)));
  for (let sweep = 0; sweep < 2000; sweep++) {
    let moved = 0;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (!mask[i]) continue;
        const around =
          (x > 0 ? u[i - 1]! : 0) +
          (x < w - 1 ? u[i + 1]! : 0) +
          (y > 0 ? u[i - w]! : 0) +
          (y < h - 1 ? u[i + w]! : 0);
        const step = (around + 1) / 4 - u[i]!;
        u[i] = u[i]! + omega * step;
        moved = Math.max(moved, Math.abs(step));
      }
    if (moved < 1e-2) break;
  }
  return u;
}

function blur(src: Float32Array, w: number, h: number, keep: Uint8Array): Float32Array {
  const out = new Float32Array(src.length);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!keep[i]) continue;
      let s = 0;
      let n = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue;
          s += src[yy * w + xx]!;
          n++;
        }
      out[i] = s / n;
    }
  return out;
}

/**
 * Height 0…1 for every cell of an alpha grid (row-major, top row first), as if the silhouette
 * were a balloon: √u, u the Poisson solution above. The belly is a dome, thin parts (arms, hair,
 * a tail) stay thin instead of puffing up like sausages, and where two parts meet (Psyduck's
 * bill and head) the height changes smoothly. 1 = the thickest part.
 *
 * (2026-12-16) It replaced a local-thickness profile (√(d·(2T − d)) with T stamped from the
 * medial axis): T jumped where the discs of two parts met, and that step became a steep wall
 * across the bill (67°) that the rim light paled and the lean squeezed: it looked see-through.
 */
export function inflate(alpha: ArrayLike<number>, w: number, h: number): Float32Array {
  const mask = new Uint8Array(w * h);
  for (let i = 0; i < mask.length; i++) mask[i] = alpha[i]! >= 128 ? 1 : 0;
  const u = poisson(mask, w, h);
  let hgt: Float32Array = new Float32Array(w * h);
  for (let i = 0; i < hgt.length; i++) if (mask[i]) hgt[i] = Math.sqrt(u[i]!);
  // soften the rim (smoother normals, no terracing)
  for (let k = 0; k < 3; k++) hgt = blur(hgt, w, h, mask);
  let top = 0;
  for (const v of hgt) top = Math.max(top, v);
  if (top > 0) for (let i = 0; i < hgt.length; i++) hgt[i] = hgt[i]! / top;
  return hgt;
}

/**
 * A grid mesh over the art (vertex grid = the alpha grid): x across, y up from the bottom edge,
 * z = height · depth. UVs map the whole image. Size in design px.
 */
export function reliefGeometry(
  alpha: ArrayLike<number>,
  w: number,
  h: number,
  width: number,
  height: number,
  depth: number,
): BufferGeometry {
  const z = inflate(alpha, w, h);
  const pos = new Float32Array(w * h * 3);
  const uv = new Float32Array(w * h * 2);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const u = x / (w - 1);
      const v = y / (h - 1);
      pos[i * 3] = (u - 0.5) * width;
      pos[i * 3 + 1] = (1 - v) * height;
      pos[i * 3 + 2] = z[i]! * depth;
      uv[i * 2] = u;
      uv[i * 2 + 1] = v; // the texture is not flipped (ImageBitmap): v = 0 is the top row
    }
  // keep every cell within one cell of the art: a thin tip (a toe, the tuft) can fall between grid
  // points and must not be cut along the grid's staircase. Empty cells cost nothing (discarded).
  const near = new Uint8Array(w * h);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let m = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          const yy = y + dy;
          if (xx >= 0 && yy >= 0 && xx < w && yy < h) m = Math.max(m, alpha[yy * w + xx]!);
        }
      near[y * w + x] = m;
    }
  const index: number[] = [];
  for (let y = 0; y < h - 1; y++)
    for (let x = 0; x < w - 1; x++) {
      const a = y * w + x;
      const b = a + 1;
      const c = a + w;
      const d = c + 1;
      if (!near[a] && !near[b] && !near[c] && !near[d]) continue;
      index.push(a, c, b, b, c, d);
    }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new Float32BufferAttribute(uv, 2));
  g.setIndex(index);
  g.computeVertexNormals();
  return g;
}

/**
 * Carries the colour of the art's edge into the fully transparent pixels around it, `passes`
 * pixels out (straight RGBA, in place; alpha untouched). The texture is filtered and mipmapped:
 * without this its soft edge would blend with whatever colour the empty pixels hold (black here)
 * and show a dark rim.
 */
export function bleed(rgba: Uint8ClampedArray | Uint8Array, w: number, h: number, passes: number) {
  const filled = new Uint8Array(w * h);
  for (let i = 0; i < filled.length; i++) filled[i] = rgba[i * 4 + 3]! > 0 ? 1 : 0;
  const next = new Uint8Array(filled.length);
  for (let p = 0; p < passes; p++) {
    next.set(filled);
    let grew = false;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        if (filled[i]) continue;
        let r = 0;
        let g = 0;
        let b = 0;
        let n = 0;
        for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
          if (j < 0 || j >= filled.length || !filled[j]) continue;
          r += rgba[j * 4]!;
          g += rgba[j * 4 + 1]!;
          b += rgba[j * 4 + 2]!;
          n++;
        }
        if (!n) continue;
        rgba[i * 4] = r / n;
        rgba[i * 4 + 1] = g / n;
        rgba[i * 4 + 2] = b / n;
        next[i] = 1;
        grew = true;
      }
    filled.set(next);
    if (!grew) break;
  }
}

/** Grid columns across the figure (rows follow the image's aspect). */
const GRID = 112;

export interface Relief {
  rig: CharacterRig;
  material: MeshStandardMaterial;
  dispose(): void;
}

/**
 * Loads `url` (a Pokémon's official render) and builds its relief, sized like the 2D centre piece.
 * Worker-side: fetch + createImageBitmap + OffscreenCanvas.
 */
export async function loadRelief(url: string, spec: ReliefSpec): Promise<Relief> {
  const blob = await (await fetch(url)).blob();
  const bitmap = await createImageBitmap(blob, { premultiplyAlpha: 'none' });
  const aspect = bitmap.width / bitmap.height;
  const width = aspect <= 1 ? spec.box * aspect : spec.box;
  const height = aspect <= 1 ? spec.box : spec.box / aspect;
  const gw = GRID;
  const gh = Math.max(8, Math.round(GRID / aspect));
  const small = new OffscreenCanvas(gw, gh);
  const ctx = small.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(bitmap, 0, 0, gw, gh);
  const data = ctx.getImageData(0, 0, gw, gh).data;
  const alpha = new Uint8Array(gw * gh);
  for (let i = 0; i < alpha.length; i++) alpha[i] = data[i * 4 + 3]!;

  const geometry = reliefGeometry(alpha, gw, gh, width, height, width * spec.depth);
  // the surface: the render with its edge colour carried into the empty pixels around it
  const full = new OffscreenCanvas(bitmap.width, bitmap.height);
  const fctx = full.getContext('2d', { willReadFrequently: true })!;
  fctx.drawImage(bitmap, 0, 0);
  const pixels = fctx.getImageData(0, 0, bitmap.width, bitmap.height);
  bleed(pixels.data, bitmap.width, bitmap.height, 8);
  const surface = await createImageBitmap(pixels, { premultiplyAlpha: 'none' });
  bitmap.close();
  const texture = new Texture(surface);
  texture.flipY = false;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  texture.needsUpdate = true;
  const material = new MeshStandardMaterial({
    map: texture,
    emissiveMap: texture,
    emissive: 0xffffff,
    // the render already carries its own light: it shines by itself at 0.8 and the figure lights
    // (scene.ts) add the rest on surfaces facing the viewer
    emissiveIntensity: 0.8,
    roughness: 0.62,
    metalness: 0,
    // (2026-12-16) the art's soft 2–3 px edge is blended, like the 2D image. An alpha cut
    // (alphaTest 0.04 + alpha-to-coverage) left the outline jagged: the owner saw it pixelated.
    // Only the empty fringe is discarded, so it writes no depth.
    transparent: true,
    alphaTest: 0.01,
  });
  const body = new Mesh(geometry, material);
  const root = new Group();
  root.add(body);
  return {
    rig: { root, body },
    material,
    dispose() {
      geometry.dispose();
      material.dispose();
      texture.dispose();
      surface.close();
    },
  };
}
