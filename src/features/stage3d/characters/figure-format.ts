/**
 * The file of a full 3D figure (`public/pokemon/3d/<id>.fig`, written by
 * `scripts/build-figure3d.ts`, read in the 3D worker). Little-endian:
 *
 *   u32 header length · header JSON (padded to 4 bytes)
 *   positions  u16 × 3 per vertex, quantised inside `bounds` (padded to 4)
 *   colours    u8 × 4 per vertex: the part's colour (sRGB) + how much of the official art covers it
 *   uvs        u16 × 2 per vertex: where the vertex falls on the official render (`<id>.webp`)
 *   indices    u16 (or u32 when there are 65 536 vertices or more) × 3 per triangle (padded to 4)
 *
 * Pure: no three.js, no DOM (unit-tested, and imported by the build script).
 */

export interface FigureHeader {
  v: 2;
  id: string;
  vertices: number;
  indices: number;
  /** min x, y, z, max x, y, z of the positions (feet on y = 0, design-independent units). */
  bounds: [number, number, number, number, number, number];
  /** Turn (degrees, about y) that shows the model as the official render shows it (baked in). */
  yaw: number;
  /**
   * The rest of the render's camera (degrees), not baked in: the render looks from `pitch` above
   * and `roll` aside; the stage stands the figure at that angle so its front matches the render.
   * `fov` is the render's field of view (for the record).
   */
  pitch: number;
  roll: number;
  fov: number;
  /**
   * Where the model's origin (feet, centre of the lower body) falls on the render (`<id>.webp` UV):
   * lines the figure up with the relief of the render it cross-fades with.
   */
  anchor: [number, number];
  /** Provenance and fit, for the record (ASSET_LICENSES.md). */
  source: string;
  /** Licence of the shape (e.g. `mit`, `tencent-hunyuan-community`). */
  licence: string;
  /** Its licence limits where it may be shown: scripts/deploy-vps.sh refuses to publish it. */
  restricted: boolean;
  iou: number;
}

export interface FigureData {
  header: FigureHeader;
  position: Float32Array;
  color: Uint8Array;
  uv: Uint16Array;
  index: Uint16Array | Uint32Array;
}

const pad4 = (n: number) => (n + 3) & ~3;

export function encodeFigure(d: {
  header: Omit<FigureHeader, 'v' | 'vertices' | 'indices' | 'bounds'>;
  position: Float32Array;
  color: Uint8Array;
  uv: Float32Array;
  index: Uint32Array;
}): Uint8Array {
  const nv = d.position.length / 3;
  const b: FigureHeader['bounds'] = [Infinity, Infinity, Infinity, -Infinity, -Infinity, -Infinity];
  for (let i = 0; i < d.position.length; i += 3)
    for (let k = 0; k < 3; k++) {
      b[k] = Math.min(b[k]!, d.position[i + k]!);
      b[k + 3] = Math.max(b[k + 3]!, d.position[i + k]!);
    }
  const header: FigureHeader = {
    v: 2,
    ...d.header,
    vertices: nv,
    indices: d.index.length,
    bounds: b.map((x) => +x.toFixed(6)) as FigureHeader['bounds'],
  };
  const json = new TextEncoder().encode(JSON.stringify(header));
  const wide = nv >= 65536;
  const sizes = [4 + pad4(json.length), pad4(nv * 6), nv * 4, nv * 4, pad4(d.index.length * (wide ? 4 : 2))];
  const out = new Uint8Array(sizes.reduce((a, s) => a + s, 0));
  const dv = new DataView(out.buffer);
  dv.setUint32(0, json.length, true);
  out.set(json, 4);
  let o = sizes[0]!;
  for (let i = 0; i < nv * 3; i++) {
    const k = i % 3;
    const lo = header.bounds[k]!;
    const span = header.bounds[k + 3]! - lo || 1;
    const q = Math.round(((d.position[i]! - lo) / span) * 65535);
    dv.setUint16(o + i * 2, Math.min(65535, Math.max(0, q)), true);
  }
  o += sizes[1]!;
  out.set(d.color.subarray(0, nv * 4), o);
  o += sizes[2]!;
  for (let i = 0; i < nv * 2; i++)
    dv.setUint16(o + i * 2, Math.round(Math.min(1, Math.max(0, d.uv[i]!)) * 65535), true);
  o += sizes[3]!;
  for (let i = 0; i < d.index.length; i++)
    if (wide) dv.setUint32(o + i * 4, d.index[i]!, true);
    else dv.setUint16(o + i * 2, d.index[i]!, true);
  return out;
}

export function decodeFigure(buf: ArrayBuffer): FigureData {
  const dv = new DataView(buf);
  const hl = dv.getUint32(0, true);
  const header = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, hl))) as FigureHeader;
  if (header.v !== 2) throw new Error(`figure format ${String(header.v)} is not supported`);
  const nv = header.vertices;
  let o = 4 + pad4(hl);
  const position = new Float32Array(nv * 3);
  for (let i = 0; i < nv * 3; i++) {
    const k = i % 3;
    const lo = header.bounds[k]!;
    position[i] = lo + (dv.getUint16(o + i * 2, true) / 65535) * (header.bounds[k + 3]! - lo);
  }
  o += pad4(nv * 6);
  const color = new Uint8Array(buf.slice(o, o + nv * 4));
  o += nv * 4;
  const uv = new Uint16Array(buf.slice(o, o + nv * 4));
  o += nv * 4;
  const wide = nv >= 65536;
  const index = wide
    ? new Uint32Array(buf.slice(o, o + header.indices * 4))
    : new Uint16Array(buf.slice(o, o + header.indices * 2));
  return { header, position, color, uv, index };
}
