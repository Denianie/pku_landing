/**
 * Builds a full 3D figure of a Pokémon for the mode stage (`public/pokemon/3d/<id>.fig`, format in
 * src/features/stage3d/characters/figure-format.ts) from:
 *  - a shape (GLB) generated from its official UNITE render (Psyduck, 2026-12-16: Hunyuan3D-2,
 *    Tencent's free demo on Hugging Face, shape only — its texture generator was down), and
 *  - the official render itself (assets-src/pokemon/<id>.png).
 *
 *   npm run build:figure3d -- --id psyduck
 *
 * Steps: weld + simplify the shape (meshoptimizer) → find the camera that took the render (pose
 * and field of view whose silhouette best matches the render's, by IoU on a CPU z-buffer) → project
 * the render onto the surface it sees (per-vertex UV on the site's <id>.webp + an "art weight":
 * seen, facing the camera, away from the render's outline) → name each vertex's part (yellow body,
 * cream bill/feet, black hair) from the render where it is seen, and spread the parts over the
 * hidden surface (harmonic: a hidden patch takes the colour of most of its border; hair only on
 * thin strands; feet cream only up to the feet; the bill is the biggest cream cluster) → add the
 * short stubby tail the shape lacks (Bulbapedia: "its legs and tail are stubby") → turn it so it
 * faces the viewer as the render does, feet on y = 0, height 1 → write.
 *
 * Build-time only (never imported at runtime). Psyduck-specific choices are marked PSYDUCK.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import sharp from 'sharp';
import { MeshoptSimplifier } from 'meshoptimizer';
import { Box3, Matrix4, Object3D, Quaternion, SphereGeometry, Vector3, type Mesh } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { encodeFigure } from '../src/features/stage3d/characters/figure-format.ts';

const arg = (name: string, fallback?: string) => {
  const i = process.argv.indexOf(`--${name}`);
  const v = i >= 0 ? process.argv[i + 1] : fallback;
  if (v === undefined) throw new Error(`missing --${name}`);
  return v;
};
const id = arg('id');
const modelPath = arg('model', `assets-src/pokemon/3d/${id}.glb`);
const artPath = arg('art', `assets-src/pokemon/${id}.png`);
const outPath = arg('out', `public/pokemon/3d/${id}.fig`);
const source = arg('source', 'Hunyuan3D-2 (Tencent, Hugging Face demo) from the official UNITE render');
/** The shape's licence. Anything but a permissive one marks the figure restricted (not deployed). */
const licence = arg('licence', 'tencent-hunyuan-community');
const restricted = !['mit', 'apache-2.0', 'cc0-1.0', 'cc-by-4.0', 'own'].includes(licence);
const TARGET_TRIS = Number(arg('tris', '24000'));

/* ---------- load + weld + simplify ---------- */
const glb = readFileSync(modelPath);
const gltf = await new Promise<{ scene: Object3D }>((res, rej) =>
  new GLTFLoader().parse(glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.byteLength) as ArrayBuffer, '', res, rej),
);
gltf.scene.updateMatrixWorld(true);
let srcPos: Float32Array | null = null;
let srcIdx: Uint32Array | null = null;
gltf.scene.traverse((o) => {
  const m = o as Mesh;
  if (!m.isMesh || srcPos) return;
  const g = m.geometry.clone().applyMatrix4(m.matrixWorld);
  srcPos = Float32Array.from(g.attributes.position!.array);
  srcIdx = g.index ? Uint32Array.from(g.index.array) : Uint32Array.from({ length: srcPos.length / 3 }, (_, i) => i);
});
if (!srcPos || !srcIdx) throw new Error(`${modelPath}: no mesh`);
const sp: Float32Array = srcPos;
const si: Uint32Array = srcIdx;
await MeshoptSimplifier.ready;
const weld = MeshoptSimplifier.generatePositionRemap(sp, 3);
for (let i = 0; i < si.length; i++) si[i] = weld[si[i]!]!;
const [I, simpErr] = MeshoptSimplifier.simplify(si, sp, 3, TARGET_TRIS * 3, 0.01);
const [remap, nvx] = MeshoptSimplifier.compactMesh(I);
const P = new Float32Array(nvx * 3);
for (let i = 0; i < remap.length; i++) if (remap[i] !== 0xffffffff) P.set(sp.subarray(i * 3, i * 3 + 3), remap[i]! * 3);
console.log(`${id}: ${sp.length / 3} vertices, ${si.length / 3} triangles → ${I.length / 3} triangles, ${nvx} vertices (error ${simpErr.toFixed(4)})`);

function vertexNormals(P: Float32Array, I: Uint32Array): Float32Array {
  const N = new Float32Array(P.length);
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t]! * 3, b = I[t + 1]! * 3, c = I[t + 2]! * 3;
    const ux = P[b]! - P[a]!, uy = P[b + 1]! - P[a + 1]!, uz = P[b + 2]! - P[a + 2]!;
    const vx = P[c]! - P[a]!, vy = P[c + 1]! - P[a + 1]!, vz = P[c + 2]! - P[a + 2]!;
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    for (const k of [a, b, c]) {
      N[k] = N[k]! + nx;
      N[k + 1] = N[k + 1]! + ny;
      N[k + 2] = N[k + 2]! + nz;
    }
  }
  for (let i = 0; i < N.length; i += 3) {
    const l = Math.hypot(N[i]!, N[i + 1]!, N[i + 2]!) || 1;
    N[i] = N[i]! / l;
    N[i + 1] = N[i + 1]! / l;
    N[i + 2] = N[i + 2]! / l;
  }
  return N;
}
const Nn = vertexNormals(P, I);
const at3 = (A: Float32Array, v: number) => new Vector3(A[v * 3]!, A[v * 3 + 1]!, A[v * 3 + 2]!);

/* ---------- the official render ---------- */
const { data: art, info: ai } = await sharp(artPath).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
const AW = ai.width, AH = ai.height;
// the site's <id>.webp is this render trimmed of its transparent padding (optimize-assets.ts)
const { info: trim } = await sharp(artPath).ensureAlpha().trim({ threshold: 1 }).toBuffer({ resolveWithObject: true });
const crop = { left: -(trim.trimOffsetLeft ?? 0), top: -(trim.trimOffsetTop ?? 0), w: trim.width, h: trim.height };
const artMask = new Uint8Array(AW * AH);
for (let i = 0; i < AW * AH; i++) artMask[i] = art[i * 4 + 3]! > 128 ? 1 : 0;
const ab = [AW, AH, -1, -1];
for (let y = 0; y < AH; y++)
  for (let x = 0; x < AW; x++)
    if (artMask[y * AW + x]) {
      ab[0] = Math.min(ab[0]!, x);
      ab[1] = Math.min(ab[1]!, y);
      ab[2] = Math.max(ab[2]!, x);
      ab[3] = Math.max(ab[3]!, y);
    }
/** Distance (px, chamfer) from every pixel to the nearest pixel where `inside` is false. */
function distanceOut(inside: (i: number) => boolean): Float32Array {
  const d = new Float32Array(AW * AH);
  for (let i = 0; i < d.length; i++) d[i] = inside(i) ? 1e9 : 0;
  const at = (x: number, y: number) => (x < 0 || y < 0 || x >= AW || y >= AH ? 0 : d[y * AW + x]!);
  for (let y = 0; y < AH; y++)
    for (let x = 0; x < AW; x++) {
      const i = y * AW + x;
      if (d[i]) d[i] = Math.min(d[i]!, at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.414, at(x + 1, y - 1) + 1.414);
    }
  for (let y = AH - 1; y >= 0; y--)
    for (let x = AW - 1; x >= 0; x--) {
      const i = y * AW + x;
      if (d[i]) d[i] = Math.min(d[i]!, at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.414, at(x - 1, y + 1) + 1.414);
    }
  return d;
}
// distance (px) to the render's transparent outside: its light outline rim is never projected
const edgeDist = distanceOut((i) => !!artMask[i]);
const artAt = (x: number, y: number): [number, number, number, number] => {
  const xi = Math.min(AW - 1, Math.max(0, Math.round(x)));
  const yi = Math.min(AH - 1, Math.max(0, Math.round(y)));
  const k = (yi * AW + xi) * 4;
  return [art[k]!, art[k + 1]!, art[k + 2]!, art[k + 3]!];
};

/* ---------- the render's camera ---------- */
interface Pose { yaw: number; pitch: number; roll: number; fov: number }
interface Corr { dx: number; dy: number; sx: number; sy: number }
const bb = new Box3().setFromArray(P);
const C = bb.getCenter(new Vector3());
const sz = bb.getSize(new Vector3());
const R = sz.length();
const deg = Math.PI / 180;
function rotation(p: Pose): number[] {
  const piv = new Object3D();
  piv.rotateZ(p.roll * deg);
  piv.rotateX(p.pitch * deg);
  piv.rotateY(p.yaw * deg);
  piv.updateMatrix();
  return piv.matrix.elements;
}
/** Per vertex: x, y (normalised screen, y down) and distance to a camera on +z. */
function project(p: Pose): Float32Array {
  const m = rotation(p);
  const d = (R * 0.6) / Math.tan((p.fov * deg) / 2);
  const f = 1 / Math.tan((p.fov * deg) / 2);
  const S = new Float32Array(nvx * 3);
  for (let i = 0; i < P.length; i += 3) {
    const x = P[i]! - C.x, y = P[i + 1]! - C.y, z = P[i + 2]! - C.z;
    const rx = m[0]! * x + m[4]! * y + m[8]! * z, ry = m[1]! * x + m[5]! * y + m[9]! * z, rz = m[2]! * x + m[6]! * y + m[10]! * z;
    const w = d - rz;
    S[i] = (rx / w) * f;
    S[i + 1] = -(ry / w) * f;
    S[i + 2] = w;
  }
  return S;
}
/** Screen → render pixels: the projected bounding box onto the render's, plus a small correction. */
function toArt(S: Float32Array, c: Corr): Float32Array {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < S.length; i += 3) {
    x0 = Math.min(x0, S[i]!); x1 = Math.max(x1, S[i]!);
    y0 = Math.min(y0, S[i + 1]!); y1 = Math.max(y1, S[i + 1]!);
  }
  const aw = ab[2]! - ab[0]! + 1, ah = ab[3]! - ab[1]! + 1;
  const acx = ab[0]! + aw / 2, acy = ab[1]! + ah / 2;
  const A = new Float32Array(nvx * 2);
  for (let i = 0, j = 0; i < S.length; i += 3, j += 2) {
    A[j] = acx + (ab[0]! + ((S[i]! - x0) / (x1 - x0)) * aw - acx) * c.sx + c.dx;
    A[j + 1] = acy + (ab[1]! + ((S[i + 1]! - y0) / (y1 - y0)) * ah - acy) * c.sy + c.dy;
  }
  return A;
}
/** CPU z-buffer of the triangles in render pixels (step 2 = half resolution, for the search). */
function zbuffer(A: Float32Array, S: Float32Array, step = 1): Float32Array {
  const W = Math.ceil(AW / step), H = Math.ceil(AH / step);
  const Z = new Float32Array(W * H).fill(Infinity);
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t]!, b = I[t + 1]!, c = I[t + 2]!;
    const ax = A[a * 2]! / step, ay = A[a * 2 + 1]! / step, bx = A[b * 2]! / step, by = A[b * 2 + 1]! / step;
    const cx = A[c * 2]! / step, cy = A[c * 2 + 1]! / step;
    const den = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (Math.abs(den) < 1e-9) continue;
    const minx = Math.max(0, Math.floor(Math.min(ax, bx, cx))), maxx = Math.min(W - 1, Math.ceil(Math.max(ax, bx, cx)));
    const miny = Math.max(0, Math.floor(Math.min(ay, by, cy))), maxy = Math.min(H - 1, Math.ceil(Math.max(ay, by, cy)));
    for (let y = miny; y <= maxy; y++)
      for (let x = minx; x <= maxx; x++) {
        const px = x + 0.5, py = y + 0.5;
        const l1 = ((by - cy) * (px - cx) + (cx - bx) * (py - cy)) / den;
        const l2 = ((cy - ay) * (px - cx) + (ax - cx) * (py - cy)) / den;
        const l3 = 1 - l1 - l2;
        if (l1 < 0 || l2 < 0 || l3 < 0) continue;
        const z = l1 * S[a * 3 + 2]! + l2 * S[b * 3 + 2]! + l3 * S[c * 3 + 2]!;
        const k = y * W + x;
        if (z < Z[k]!) Z[k] = z;
      }
  }
  return Z;
}
function iou(Z: Float32Array, step = 1): number {
  const W = Math.ceil(AW / step);
  let inter = 0, union = 0;
  for (let k = 0; k < Z.length; k++) {
    const x = (k % W) * step, y = Math.floor(k / W) * step;
    const a = artMask[Math.min(AH - 1, y) * AW + Math.min(AW - 1, x)], b = Z[k]! < Infinity;
    if (a && b) inter++;
    if (a || b) union++;
  }
  return inter / union;
}
const noCorr: Corr = { dx: 0, dy: 0, sx: 1, sy: 1 };
const score = (p: Pose, c: Corr, step = 1) => {
  const S = project(p);
  return iou(zbuffer(toArt(S, c), S, step), step);
};
// coarse search at half resolution, then coordinate descent at full resolution
let pose: Pose = { yaw: 0, pitch: 0, roll: 0, fov: 40 };
let best = -1;
for (let yaw = -180; yaw < 180; yaw += 15)
  for (const pitch of [0, 15, 30])
    for (const fov of [30, 50, 70]) {
      const s = score({ yaw, pitch, roll: 0, fov }, noCorr, 3);
      if (s > best) [best, pose] = [s, { yaw, pitch, roll: 0, fov }];
    }
let corr: Corr = { ...noCorr };
best = score(pose, corr);
const steps: [keyof Pose | keyof Corr, number[]][] = [
  ['yaw', [8, 4, 2, 1]], ['pitch', [8, 4, 2, 1]], ['fov', [10, 5, 2]], ['roll', [2, 1]],
  ['yaw', [1, 0.5]], ['pitch', [1, 0.5]], ['dx', [4, 2, 1]], ['dy', [4, 2, 1]],
  ['sx', [0.02, 0.01]], ['sy', [0.02, 0.01]], ['yaw', [0.5]], ['pitch', [0.5]],
];
for (const [key, list] of steps)
  for (const st of list) {
    let moved = true;
    while (moved) {
      moved = false;
      for (const sgn of [1, -1]) {
        const p2: Pose = { ...pose }, c2: Corr = { ...corr };
        if (key in p2) p2[key as keyof Pose] += sgn * st;
        else c2[key as keyof Corr] += sgn * st;
        if (p2.fov < 10 || p2.fov > 90) continue;
        const s = score(p2, c2);
        if (s > best + 1e-5) [best, pose, corr, moved] = [s, p2, c2, true];
      }
    }
  }
console.log(`render camera: yaw ${pose.yaw}°, pitch ${pose.pitch}°, roll ${pose.roll}°, fov ${pose.fov}° — silhouette IoU ${best.toFixed(4)}`);

/* ---------- projection, visibility, art weight ---------- */
const S = project(pose);
const A = toArt(S, corr);
const Z = zbuffer(A, S);
const rm = rotation(pose);
const camD = (R * 0.6) / Math.tan((pose.fov * deg) / 2);
const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** art weight (how much of the render is drawn) and recognition weight (to name the parts) */
const weight = new Float32Array(nvx);
const lw = new Float32Array(nvx);
for (let v = 0; v < nvx; v++) {
  const ax = A[v * 2]!, ay = A[v * 2 + 1]!;
  let zmin = Infinity;
  for (let dy = -1; dy <= 1; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      const x = Math.floor(ax) + dx, y = Math.floor(ay) + dy;
      if (x >= 0 && y >= 0 && x < AW && y < AH) zmin = Math.min(zmin, Z[y * AW + x]!);
    }
  if (S[v * 3 + 2]! > zmin + R * 0.006) continue; // hidden behind another part in the render
  const n = at3(Nn, v);
  const rn = new Vector3(rm[0]! * n.x + rm[4]! * n.y + rm[8]! * n.z, rm[1]! * n.x + rm[5]! * n.y + rm[9]! * n.z, rm[2]! * n.x + rm[6]! * n.y + rm[10]! * n.z);
  const p = at3(P, v).sub(C);
  const rp = new Vector3(rm[0]! * p.x + rm[4]! * p.y + rm[8]! * p.z, rm[1]! * p.x + rm[5]! * p.y + rm[9]! * p.z, rm[2]! * p.x + rm[6]! * p.y + rm[10]! * p.z);
  const facing = rn.dot(new Vector3(-rp.x, -rp.y, camD - rp.z).normalize());
  const e = edgeDist[Math.min(AH - 1, Math.max(0, Math.round(ay))) * AW + Math.min(AW - 1, Math.max(0, Math.round(ax)))]!;
  weight[v] = smooth(0.1, 0.45, facing) * smooth(8, 24, e);
  lw[v] = smooth(0.1, 0.45, facing) * smooth(2, 6, e);
}

/* ---------- parts ---------- */
// PSYDUCK: 0 yellow body, 1 cream bill and feet, 2 black hair; -1 anything else (eye whites, outlines)
function classify([r, g, b]: readonly number[]): number {
  const mx = Math.max(r!, g!, b!), mn = Math.min(r!, g!, b!), l = (mx + mn) / 2;
  const s = mx === mn ? 0 : (mx - mn) / (l > 127 ? 510 - mx - mn : mx + mn);
  if (mx < 70) return 2;
  if (r! > 150 && g! > 110 && b! < 0.55 * g! && s > 0.55) return 0;
  if (r! > 190 && g! > 0.85 * r! && b! > 0.76 * g! && b! < 0.9 * r! && s > 0.15 && s < 0.8) return 1;
  return -1;
}
const pixPart = new Int8Array(AW * AH);
for (let i = 0; i < AW * AH; i++) pixPart[i] = art[i * 4 + 3]! > 128 ? classify([art[i * 4]!, art[i * 4 + 1]!, art[i * 4 + 2]!]) : -1;
const toYellow = distanceOut((i) => pixPart[i] !== 0);
const toCream = distanceOut((i) => pixPart[i] !== 1);
for (let v = 0; v < nvx; v++) {
  if (!weight[v]) continue;
  const k = Math.min(AH - 1, Math.max(0, Math.round(A[v * 2 + 1]!))) * AW + Math.min(AW - 1, Math.max(0, Math.round(A[v * 2]!)));
  const other = pixPart[k] === 0 ? toCream[k]! : pixPart[k] === 1 ? toYellow[k]! : Infinity;
  weight[v] = weight[v]! * smooth(2, 9, other);
}
const label = new Int8Array(nvx).fill(-1);
const known: number[] = [];
for (let v = 0; v < nvx; v++)
  if (lw[v]! > 0.5) {
    const k = classify(artAt(A[v * 2]!, A[v * 2 + 1]!));
    if (k < 0) continue;
    label[v] = k;
    known.push(v);
  }
// each part's colour: a bright-ish percentile of its seen colours, inside the projected area
const canon = [0, 1, 2].map((k) => {
  const inner = known.filter((v) => label[v] === k && weight[v]! > 0.5);
  const cs = (inner.length > 20 ? inner : known.filter((v) => label[v] === k)).map((v) => artAt(A[v * 2]!, A[v * 2 + 1]!));
  cs.sort((a, b) => a[0] + a[1] + a[2] - (b[0] + b[1] + b[2]));
  return (cs[Math.floor(cs.length * (k === 2 ? 0.5 : 0.65))] ?? [255, 0, 255, 255]).slice(0, 3);
});
const nb: Int32Array[] = (() => {
  const adj = Array.from({ length: nvx }, () => new Set<number>());
  for (let t = 0; t < I.length; t += 3)
    for (const [a, b] of [[I[t]!, I[t + 1]!], [I[t + 1]!, I[t + 2]!], [I[t + 2]!, I[t]!]] as const) {
      adj[a]!.add(b);
      adj[b]!.add(a);
    }
  return adj.map((s) => Int32Array.from(s));
})();
// harmonic spread of each part's indicator (SOR) from seeds: seen vertices well inside their part.
// The band along a part boundary in the render (where a few pixels of misfit would paint one part's
// edge on the other) is decided by the spread too, so the boundary follows the shape smoothly.
const otherPartPx = (v: number) => {
  const k = Math.min(AH - 1, Math.max(0, Math.round(A[v * 2 + 1]!))) * AW + Math.min(AW - 1, Math.max(0, Math.round(A[v * 2]!)));
  return pixPart[k] === 0 ? toCream[k]! : pixPart[k] === 1 ? toYellow[k]! : Infinity;
};
const fixed = new Uint8Array(nvx);
for (const v of known) if (label[v] === 2 || otherPartPx(v) > 7) fixed[v] = 1;
const F = [0, 1, 2].map((k) => {
  const f = new Float32Array(nvx).fill(1 / 3);
  for (let v = 0; v < nvx; v++) if (fixed[v]) f[v] = label[v] === k ? 1 : 0;
  return f;
});
/** Vertices whose part a rule set (hair, no black cap, cream only on bill and feet): plain colour. */
const forced = new Uint8Array(nvx);
/** Seen vertices in the band along a yellow/cream boundary of the render (not seeds). */
const seenBand = new Uint8Array(nvx);
for (const v of known) if (!fixed[v]) seenBand[v] = 1;
for (let it = 0; it < 4000; it++) {
  let moved = 0;
  for (let v = 0; v < nvx; v++) {
    const n = nb[v]!;
    if (fixed[v] || !n.length) continue;
    for (const f of F) {
      let sum = 0;
      for (let j = 0; j < n.length; j++) sum += f[n[j]!]!;
      const st = sum / n.length - f[v]!;
      f[v] = f[v]! + 1.9 * st;
      moved = Math.max(moved, Math.abs(st));
    }
  }
  if (moved < 1e-5) break;
}
for (let v = 0; v < nvx; v++)
  if (!fixed[v]) {
    let k = 0;
    if (F[1]![v]! > F[k]![v]!) k = 1;
    if (F[2]![v]! > F[k]![v]!) k = 2;
    label[v] = k;
  }
/** Distance along the surface from a set of vertices (Dijkstra). */
function geodesic(sources: number[]): Float64Array {
  const dist = new Float64Array(nvx).fill(Infinity);
  const heap: [number, number][] = [];
  const push = (d: number, v: number) => {
    heap.push([d, v]);
    for (let i = heap.length - 1; i > 0; ) {
      const p = (i - 1) >> 1;
      if (heap[p]![0] <= heap[i]![0]) break;
      [heap[p], heap[i]] = [heap[i]!, heap[p]!];
      i = p;
    }
  };
  const pop = (): [number, number] => {
    const top = heap[0]!;
    const last = heap.pop()!;
    if (heap.length) {
      heap[0] = last;
      for (let i = 0; ; ) {
        const l = 2 * i + 1, r = l + 1;
        let m = i;
        if (l < heap.length && heap[l]![0] < heap[m]![0]) m = l;
        if (r < heap.length && heap[r]![0] < heap[m]![0]) m = r;
        if (m === i) break;
        [heap[m], heap[i]] = [heap[i]!, heap[m]!];
        i = m;
      }
    }
    return top;
  };
  for (const v of sources) {
    dist[v] = 0;
    push(0, v);
  }
  while (heap.length) {
    const [d, v] = pop();
    if (d > dist[v]!) continue;
    for (const w of nb[v]!) {
      const e = Math.hypot(P[v * 3]! - P[w * 3]!, P[v * 3 + 1]! - P[w * 3 + 1]!, P[v * 3 + 2]! - P[w * 3 + 2]!);
      if (d + e < dist[w]!) {
        dist[w] = d + e;
        push(d + e, w);
      }
    }
  }
  return dist;
}
const dBlack = geodesic(known.filter((v) => label[v] === 2));
const creamSeen = known.filter((v) => label[v] === 1);
const lowY = bb.min.y + sz.y * 0.2;
let feetTop = bb.min.y;
for (const v of creamSeen) if (P[v * 3 + 1]! < lowY) feetTop = Math.max(feetTop, P[v * 3 + 1]!);
// the bill: the biggest cluster of seen cream above the feet (small ones are highlights on yellow)
const upper = new Set(creamSeen.filter((v) => P[v * 3 + 1]! >= lowY));
const clusters: number[][] = [];
const visited = new Set<number>();
for (const v of upper) {
  if (visited.has(v)) continue;
  const comp: number[] = [];
  const stack = [v];
  visited.add(v);
  while (stack.length) {
    const a = stack.pop()!;
    comp.push(a);
    for (const w of nb[a]!) {
      if (!upper.has(w) || visited.has(w)) continue;
      visited.add(w);
      stack.push(w);
    }
  }
  clusters.push(comp);
}
clusters.sort((a, b) => b.length - a.length);
const dBill = geodesic(clusters[0] ?? []);
// thickness along −normal (ray cast over a uniform grid): the hair strands are the thin parts
const G = 48;
const cellSize = sz.clone().divideScalar(G);
const cells = new Map<number, number[]>();
const cellOf = (p: number, a: 0 | 1 | 2) => Math.max(0, Math.min(G - 1, Math.floor((p - bb.min.getComponent(a)) / cellSize.getComponent(a))));
for (let t = 0; t < I.length; t += 3) {
  const lo = [0, 1, 2].map((a) => Math.min(P[I[t]! * 3 + a]!, P[I[t + 1]! * 3 + a]!, P[I[t + 2]! * 3 + a]!));
  const hi = [0, 1, 2].map((a) => Math.max(P[I[t]! * 3 + a]!, P[I[t + 1]! * 3 + a]!, P[I[t + 2]! * 3 + a]!));
  for (let x = cellOf(lo[0]!, 0); x <= cellOf(hi[0]!, 0); x++)
    for (let y = cellOf(lo[1]!, 1); y <= cellOf(hi[1]!, 1); y++)
      for (let z = cellOf(lo[2]!, 2); z <= cellOf(hi[2]!, 2); z++) {
        const k = (x * G + y) * G + z;
        const list = cells.get(k) ?? [];
        list.push(t);
        cells.set(k, list);
      }
}
function thicknessAt(v: number): number {
  const o = at3(P, v), d = at3(Nn, v).negate();
  const tested = new Set<number>();
  const step = Math.min(cellSize.x, cellSize.y, cellSize.z) * 0.5;
  let hit = Infinity;
  for (let tt = 0; tt <= sz.y * 0.25 && hit > tt; tt += step) {
    const q = o.clone().addScaledVector(d, tt);
    const cx = Math.floor((q.x - bb.min.x) / cellSize.x), cy = Math.floor((q.y - bb.min.y) / cellSize.y), cz = Math.floor((q.z - bb.min.z) / cellSize.z);
    if (cx < 0 || cy < 0 || cz < 0 || cx >= G || cy >= G || cz >= G) break;
    for (const t of cells.get((cx * G + cy) * G + cz) ?? []) {
      if (tested.has(t)) continue;
      tested.add(t);
      const a = I[t]!, b = I[t + 1]!, c = I[t + 2]!;
      if (a === v || b === v || c === v) continue;
      const pa = at3(P, a), e1 = at3(P, b).sub(pa), e2 = at3(P, c).sub(pa);
      const h = d.clone().cross(e2);
      const det = e1.dot(h);
      if (Math.abs(det) < 1e-12) continue;
      const s = o.clone().sub(pa);
      const u = s.dot(h) / det;
      if (u < 0 || u > 1) continue;
      const qv = s.clone().cross(e1);
      const w = d.dot(qv) / det;
      if (w < 0 || u + w > 1) continue;
      const th = e2.dot(qv) / det;
      if (th > 1e-6 && th < hit) hit = th;
    }
  }
  return hit;
}
let hair = 0;
for (let v = 0; v < nvx; v++) {
  if (fixed[v]) continue;
  const y = P[v * 3 + 1]!;
  const thinHair = dBlack[v]! < sz.y * 0.15 && y > bb.min.y + sz.y * 0.7 && thicknessAt(v) < sz.y * 0.05;
  if (thinHair) {
    [label[v], forced[v]] = [2, 1];
    hair++;
  } else if (label[v] === 2 && dBlack[v]! > sz.y * 0.03) [label[v], forced[v]] = [0, 1]; // no black cap
  if (label[v] === 1) {
    const nearBill = dBill[v]! < sz.y * 0.12 && y > feetTop;
    if (!nearBill && y > feetTop + sz.y * 0.01) [label[v], forced[v]] = [0, 1]; // cream: bill, feet
  }
}
const isEyeWhite = ([r, g, b, a]: readonly number[]) =>
  a! > 200 && r! > 215 && g! > 205 && b! > 200 && Math.max(r!, g!, b!) - Math.min(r!, g!, b!) < 40;
const dEye = geodesic(Array.from({ length: nvx }, (_, v) => v).filter((v) => lw[v]! > 0.3 && isEyeWhite(artAt(A[v * 2]!, A[v * 2 + 1]!))));
// seen "cream" that is neither the bill, the feet nor an eye is a highlight on yellow: yellow, no art
const billSet = new Set(clusters[0] ?? []);
for (const v of creamSeen)
  if (!billSet.has(v) && P[v * 3 + 1]! > feetTop + sz.y * 0.01 && dEye[v]! > sz.y * 0.03) {
    [label[v], forced[v]] = [0, 1];
    weight[v] = 0;
  }
// render colours that are no part (eye whites, outlines, rims) are kept only on the eyes and bill
for (let v = 0; v < nvx; v++) {
  if (!weight[v]) continue;
  const c = artAt(A[v * 2]!, A[v * 2 + 1]!);
  if (classify(c) >= 0) continue;
  const luma = 0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2];
  if ((isEyeWhite(c) || luma < 130) && (dEye[v]! < sz.y * 0.03 || dBill[v]! < sz.y * 0.02)) continue;
  weight[v] = 0;
}
// the strip where yellow meets cream (two rings either side), seen or hidden, is blended too
{
  const edge = new Uint8Array(nvx);
  for (let v = 0; v < nvx; v++)
    if (label[v] === 0 || label[v] === 1)
      for (const w of nb[v]!) if ((label[w] === 0 || label[w] === 1) && label[w] !== label[v]) edge[v] = 1;
  for (let ring = 0; ring < 2; ring++) {
    const grow = edge.slice();
    for (let v = 0; v < nvx; v++) if (edge[v]) for (const w of nb[v]!) grow[w] = 1;
    edge.set(grow);
  }
  for (let v = 0; v < nvx; v++) if (edge[v] && !fixed[v]) seenBand[v] = 1;
}
const counts = [0, 0, 0];
for (let v = 0; v < nvx; v++) counts[label[v]!]!++;
console.log(`parts: yellow ${counts[0]}, cream ${counts[1]}, black ${counts[2]} (thin hair ${hair}); colours ${canon.map((c) => `rgb(${c.join(',')})`).join(' ')}`);

/* ---------- PSYDUCK: the short stubby tail on the lower back ---------- */
// towards the render's camera, in model space: the inverse (transpose) rotation of +z
const back = new Vector3(rm[2]!, 0, rm[10]!).normalize().negate();
const side = new Vector3(back.z, 0, -back.x);
const tailY = bb.min.y + sz.y * 0.27;
let base = new Vector3(C.x, tailY, C.z), far = -Infinity;
for (let v = 0; v < nvx; v++) {
  if (Math.abs(P[v * 3 + 1]! - tailY) > sz.y * 0.03) continue;
  const rel = at3(P, v).sub(C).setY(0);
  if (Math.abs(rel.dot(side)) > sz.x * 0.12) continue;
  if (rel.dot(back) > far) [far, base] = [rel.dot(back), at3(P, v)];
}
const tailLen = sz.y * 0.11, tailR = sz.y * 0.05;
const tail = new SphereGeometry(1, 20, 14);
const tp = tail.attributes.position!;
for (let i = 0; i < tp.count; i++) {
  const y = tp.getY(i), k = y > 0 ? 1 - 0.45 * y : 1;
  tp.setXYZ(i, tp.getX(i) * tailR * k, y * tailLen * 0.5, tp.getZ(i) * tailR * k * 0.85);
}
const axis = back.clone().multiplyScalar(Math.cos(0.5)).add(new Vector3(0, Math.sin(0.5), 0)).normalize();
tail.applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), axis));
tail.translate(base.x + axis.x * tailLen * 0.32, base.y + axis.y * tailLen * 0.32, base.z + axis.z * tailLen * 0.32);
const tpos = tail.attributes.position!.array as Float32Array;
const tidx = tail.index!.array;
const NV = nvx + tpos.length / 3;

/* ---------- assemble: faces the viewer as in the render, feet on y = 0, height 1 ---------- */
const pos = new Float32Array(NV * 3);
pos.set(P);
pos.set(tpos, P.length);
const idx = new Uint32Array(I.length + tidx.length);
idx.set(I);
for (let i = 0; i < tidx.length; i++) idx[I.length + i] = tidx[i]! + nvx;
const turn = new Matrix4().makeRotationY(pose.yaw * deg);
// centred on the lower body (the bill and tail would pull a plain bounding-box centre aside)
const low = new Box3();
for (let v = 0; v < nvx; v++) if (P[v * 3 + 1]! < bb.min.y + sz.y * 0.4) low.expandByPoint(at3(P, v));
const centre = low.getCenter(new Vector3());
// where that origin (centre of the lower body, at the feet) falls on the render
const anchor: [number, number] = (() => {
  const m = rotation(pose);
  const d = (R * 0.6) / Math.tan((pose.fov * deg) / 2);
  const f = 1 / Math.tan((pose.fov * deg) / 2);
  const x = centre.x - C.x, y = bb.min.y - C.y, z = centre.z - C.z;
  const rx = m[0]! * x + m[4]! * y + m[8]! * z, ry = m[1]! * x + m[5]! * y + m[9]! * z, rz = m[2]! * x + m[6]! * y + m[10]! * z;
  const sx = (rx / (d - rz)) * f, sy = -(ry / (d - rz)) * f;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < S.length; i += 3) {
    x0 = Math.min(x0, S[i]!); x1 = Math.max(x1, S[i]!);
    y0 = Math.min(y0, S[i + 1]!); y1 = Math.max(y1, S[i + 1]!);
  }
  const aw = ab[2]! - ab[0]! + 1, ah = ab[3]! - ab[1]! + 1;
  const acx = ab[0]! + aw / 2, acy = ab[1]! + ah / 2;
  const px = acx + (ab[0]! + ((sx - x0) / (x1 - x0)) * aw - acx) * corr.sx + corr.dx;
  const py = acy + (ab[1]! + ((sy - y0) / (y1 - y0)) * ah - acy) * corr.sy + corr.dy;
  return [+((px - crop.left) / crop.w).toFixed(4), +((py - crop.top) / crop.h).toFixed(4)];
})();
// for modelling by hand in Blender (tools/blender): the figure upright and facing front (no turn
// baked in), and the camera that took the render, in the same units (feet on y = 0, height 1)
const origin = new Vector3(centre.x, bb.min.y, centre.z);
const guidePos = new Float32Array(NV * 3);
for (let v = 0; v < NV; v++) {
  const p = new Vector3(pos[v * 3]!, pos[v * 3 + 1]!, pos[v * 3 + 2]!).sub(origin).divideScalar(sz.y);
  guidePos.set([p.x, p.y, p.z], v * 3);
}
const renderCamera = (() => {
  const m = rotation(pose);
  const d = (R * 0.6) / Math.tan((pose.fov * deg) / 2);
  const f = 1 / Math.tan((pose.fov * deg) / 2);
  const toGuide = (p: Vector3) => p.clone().sub(origin).divideScalar(sz.y);
  const position = toGuide(C.clone().add(new Vector3(m[2]!, m[6]!, m[10]!).multiplyScalar(d)));
  const target = toGuide(C);
  const up = new Vector3(m[1]!, m[5]!, m[9]!);
  // the fit maps the camera's view onto the render affinely (art px = a·f·X/Z + b): a camera with
  // this horizontal field of view and lens shift shows the model where the render shows it
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < S.length; i += 3) {
    x0 = Math.min(x0, S[i]!); x1 = Math.max(x1, S[i]!);
    y0 = Math.min(y0, S[i + 1]!); y1 = Math.max(y1, S[i + 1]!);
  }
  const aw = ab[2]! - ab[0]! + 1, ah = ab[3]! - ab[1]! + 1;
  const acx = ab[0]! + aw / 2, acy = ab[1]! + ah / 2;
  const ax = (aw * corr.sx) / (x1 - x0), ay = (ah * corr.sy) / (y1 - y0);
  const bx = acx + (ab[0]! - (x0 * aw) / (x1 - x0) - acx) * corr.sx + corr.dx;
  const by = acy + (ab[1]! - (y0 * ah) / (y1 - y0) - acy) * corr.sy + corr.dy;
  const half = AW / (((ax + ay) / 2) * f * 2); // tan of half the horizontal field of view
  // three.js (y up, +z to the viewer) → Blender (z up, −y to the viewer)
  const blender = (v: Vector3) => [+v.x.toFixed(5), +(-v.z).toFixed(5), +v.y.toFixed(5)];
  return {
    note: 'Camera of the official render, fitted by scripts/build-figure3d.ts (Blender coordinates, metres = figure heights).',
    image: artPath,
    resolution: [AW, AH],
    position: blender(position),
    target: blender(target),
    up: blender(up),
    fovDeg: +((2 * Math.atan(half) * 180) / Math.PI).toFixed(3),
    shiftX: +(0.5 - bx / AW).toFixed(5),
    shiftY: +(by / AH - 0.5).toFixed(5),
    iou: +best.toFixed(4),
    /** Each part's colour as the render shows it (sRGB), for the Blender materials. */
    palette: { body: canon[0], billAndFeet: canon[1], hair: canon[2] },
  };
})();
for (let v = 0; v < NV; v++) {
  const p = new Vector3(pos[v * 3]! - centre.x, pos[v * 3 + 1]! - bb.min.y, pos[v * 3 + 2]! - centre.z).applyMatrix4(turn).divideScalar(sz.y);
  pos.set([p.x, p.y, p.z], v * 3);
}
const color = new Uint8Array(NV * 4);
const uv = new Float32Array(NV * 2);
for (let v = 0; v < NV; v++) {
  if (v < nvx && seenBand[v] && !forced[v] && label[v] !== 2) {
    // in the seen band along a yellow/cream boundary: a sharpened mix of the two colours — crisp,
    // but without the vertex staircase. Elsewhere (hidden surface) each part keeps its plain colour.
    const w = [0, 1].map((k) => Math.max(0, F[k]![v]!) ** 4);
    const sum = w[0]! + w[1]! || 1;
    for (let c = 0; c < 3; c++) color[v * 4 + c] = Math.round((w[0]! * canon[0]![c]! + w[1]! * canon[1]![c]!) / sum);
  } else color.set(canon[v < nvx ? Math.max(0, label[v]!) : 0]!, v * 4);
  color[v * 4 + 3] = v < nvx ? Math.round(weight[v]! * 255) : 0;
  if (v < nvx) {
    uv[v * 2] = (A[v * 2]! - crop.left) / crop.w;
    uv[v * 2 + 1] = (A[v * 2 + 1]! - crop.top) / crop.h;
  }
}
const bytes = encodeFigure({ header: { id, yaw: pose.yaw, pitch: pose.pitch, roll: pose.roll, fov: pose.fov, anchor, source, licence, restricted, iou: +best.toFixed(4) }, position: pos, color, uv, index: idx });
mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(outPath, bytes);
/* ---------- the Blender kit's guide (local only: assets-src is not in git) ---------- */
/** A minimal glTF 2.0 binary: one mesh with positions, normals, vertex colours (COLOR_0), indices. */
function guideGlb(P: Float32Array, rgba: Uint8Array, I: Uint32Array): Buffer {
  const nv = P.length / 3;
  const N = vertexNormals(P, I);
  const lin = (c: number) => Math.round(((c / 255 + 0.055) / 1.055) ** 2.4 * 255); // sRGB → linear
  const col = new Uint8Array(nv * 4);
  for (let v = 0; v < nv; v++) {
    for (let c = 0; c < 3; c++) col[v * 4 + c] = lin(rgba[v * 4 + c]!);
    col[v * 4 + 3] = 255;
  }
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i < P.length; i++) {
    lo[i % 3] = Math.min(lo[i % 3]!, P[i]!);
    hi[i % 3] = Math.max(hi[i % 3]!, P[i]!);
  }
  const parts = [Buffer.from(P.buffer, P.byteOffset, P.byteLength), Buffer.from(N.buffer), Buffer.from(col.buffer), Buffer.from(I.buffer, I.byteOffset, I.byteLength)];
  const views: { buffer: 0; byteOffset: number; byteLength: number; target: number }[] = [];
  let off = 0;
  parts.forEach((p, k) => {
    views.push({ buffer: 0, byteOffset: off, byteLength: p.length, target: k === 3 ? 34963 : 34962 });
    off += p.length;
  });
  const json = {
    asset: { version: '2.0', generator: 'UNITE Spin build-figure3d (guide for hand modelling)' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, name: `${id}-guia` }],
    meshes: [{ name: `${id}-guia`, primitives: [{ attributes: { POSITION: 0, NORMAL: 1, COLOR_0: 2 }, indices: 3 }] }],
    buffers: [{ byteLength: off }],
    bufferViews: views,
    accessors: [
      { bufferView: 0, componentType: 5126, count: nv, type: 'VEC3', min: lo, max: hi },
      { bufferView: 1, componentType: 5126, count: nv, type: 'VEC3' },
      { bufferView: 2, componentType: 5121, normalized: true, count: nv, type: 'VEC4' },
      { bufferView: 3, componentType: 5125, count: I.length, type: 'SCALAR' },
    ],
  };
  const js = Buffer.from(JSON.stringify(json));
  const jsPad = Buffer.concat([js, Buffer.alloc((4 - (js.length % 4)) % 4, 0x20)]);
  const bin = Buffer.concat(parts);
  const binPad = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)]);
  const head = Buffer.alloc(12);
  head.writeUInt32LE(0x46546c67, 0); // 'glTF'
  head.writeUInt32LE(2, 4);
  head.writeUInt32LE(12 + 8 + jsPad.length + 8 + binPad.length, 8);
  const chunk = (len: number, type: number) => {
    const b = Buffer.alloc(8);
    b.writeUInt32LE(len, 0);
    b.writeUInt32LE(type, 4);
    return b;
  };
  return Buffer.concat([head, chunk(jsPad.length, 0x4e4f534a), jsPad, chunk(binPad.length, 0x004e4942), binPad]);
}
const kitDir = dirname(modelPath);
writeFileSync(join(kitDir, `${id}-guide.glb`), guideGlb(guidePos, color, idx));
writeFileSync(join(kitDir, `${id}-camera.json`), JSON.stringify(renderCamera, null, 2) + '\n');
console.log(`Blender kit: ${join(kitDir, `${id}-guide.glb`)} + ${id}-camera.json (fov ${renderCamera.fovDeg}°)`);
console.log(`origin on the render at u ${anchor[0]}, v ${anchor[1]}`);
if (restricted) console.log(`licence ${licence}: restricted — scripts/deploy-vps.sh will not publish it`);
console.log(`wrote ${join(outPath)}: ${(bytes.length / 1024).toFixed(0)} KB, ${NV} vertices, ${idx.length / 3} triangles`);
