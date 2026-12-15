import { buildFlexField, type FlexField, type FlexZoneData } from './flex';
import { squareToQuad, toMatrix3d } from './homography';
import { cellCorners, deformLattice, vertexCount, type LatticeSpec } from './lattice';
import { restPose, type Pose } from './pose';

/**
 * DOM renderer of one rigged character: the artwork cut into cols × rows tiles (each a clipped copy
 * of the same, already-decoded <img>), every tile mapped onto its deformed lattice quad with one
 * matrix3d. Per frame it only writes `transform` strings — no layout, no paint, no React.
 *
 * The art box is the host element (sized by CSS like the original image); the lattice covers the
 * image's real, object-fit: contain rectangle when its natural size is known, so the feet pivot sits
 * on the Pokémon's feet and "head" means the top of the Pokémon, not empty space above it.
 */
export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Extra pixels each tile overlaps its right/bottom neighbour, hiding anti-aliasing seams. */
const OVERLAP = 1;

export class MeshActor {
  readonly host: HTMLElement;
  readonly spec: LatticeSpec;
  private readonly tiles: HTMLDivElement[] = [];
  private readonly imgs: HTMLImageElement[] = [];
  private readonly verts: Float32Array;
  private readonly last: string[] = [];
  private art = { w: 0, h: 0 };
  private natural: { w: number; h: number } | null = null;
  private box: Rect = { x: 0, y: 0, w: 0, h: 0 };
  private url: string | null = null;
  private pose: Pose = restPose();
  private flexData: readonly FlexZoneData[] | null = null;
  private flex: FlexField | null = null;

  constructor(host: HTMLElement, spec: LatticeSpec) {
    this.host = host;
    this.spec = spec;
    this.verts = new Float32Array(vertexCount(spec) * 2);
    const frag = document.createDocumentFragment();
    for (let r = 0; r < spec.rows; r++) {
      for (let c = 0; c < spec.cols; c++) {
        const tile = document.createElement('div');
        tile.className = 'rig-tile';
        const img = document.createElement('img');
        img.alt = '';
        img.draggable = false;
        img.decoding = 'async';
        tile.appendChild(img);
        frag.appendChild(tile);
        this.tiles.push(tile);
        this.imgs.push(img);
        this.last.push('');
      }
    }
    host.appendChild(frag);
  }

  get image(): string | null {
    return this.url;
  }

  /** Sets the artwork (an URL that is already decoded elsewhere on the page). */
  setImage(url: string, natural?: { w: number; h: number } | null): void {
    if (natural && natural.w > 0 && natural.h > 0) this.natural = natural;
    else if (url !== this.url) this.natural = null;
    if (url !== this.url) {
      this.url = url;
      for (const img of this.imgs) img.src = url;
    }
    this.layout();
  }

  /** Flexible zones of this artwork (rig-flex.json), or null. Rebuilt with the image's aspect. */
  setFlex(zones: readonly FlexZoneData[] | null | undefined): void {
    this.flexData = zones?.length ? zones : null;
    this.layout();
  }

  /** Art box size in CSS px (from a ResizeObserver: layout size, unaffected by transforms). */
  resize(w: number, h: number): void {
    if (w === this.art.w && h === this.art.h) return;
    this.art = { w, h };
    this.layout();
  }

  /** The rectangle the lattice spans, inside the art box. */
  rect(): Rect {
    return this.box;
  }

  /** Deformed vertices of the last render, in art-box px ([x0, y0, …]). */
  vertices(): Float32Array {
    return this.verts;
  }

  ready(): boolean {
    return !!this.url && this.art.w > 0 && this.art.h > 0;
  }

  private layout() {
    const { w: W, h: H } = this.art;
    if (!W || !H) return;
    const n = this.natural;
    if (n) {
      const s = Math.min(W / n.w, H / n.h);
      const w = n.w * s;
      const h = n.h * s;
      this.box = { x: (W - w) / 2, y: H - h, w, h };
    } else {
      this.box = { x: 0, y: 0, w: W, h: H };
    }
    this.flex =
      this.flexData && this.box.h > 0
        ? buildFlexField(this.flexData, this.spec, this.box.w / this.box.h)
        : null;
    const { cols, rows } = this.spec;
    const tw = this.box.w / cols;
    const th = this.box.h / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const i = r * cols + c;
        const tile = this.tiles[i]!;
        tile.style.width = `${(tw + OVERLAP).toFixed(2)}px`;
        tile.style.height = `${(th + OVERLAP).toFixed(2)}px`;
        const img = this.imgs[i]!;
        img.style.width = `${W}px`;
        img.style.height = `${H}px`;
        img.style.left = `${(-(this.box.x + c * tw)).toFixed(2)}px`;
        img.style.top = `${(-(this.box.y + r * th)).toFixed(2)}px`;
        this.last[i] = '';
      }
    }
    this.render(this.pose, true);
  }

  render(pose: Pose, force = false): void {
    this.pose = pose;
    const { w, h, x: bx, y: by } = this.box;
    if (!w || !h) return;
    const spec = this.spec;
    const v = deformLattice(pose, spec, w, h, this.verts, this.flex);
    const tw = w / spec.cols;
    const th = h / spec.rows;
    for (let r = 0; r < spec.rows; r++) {
      for (let c = 0; c < spec.cols; c++) {
        const [a, b, d, e] = cellCorners(spec, c, r);
        const m = squareToQuad(
          v[a * 2]! + bx,
          v[a * 2 + 1]! + by,
          v[b * 2]! + bx,
          v[b * 2 + 1]! + by,
          v[d * 2]! + bx,
          v[d * 2 + 1]! + by,
          v[e * 2]! + bx,
          v[e * 2 + 1]! + by,
        );
        if (!m) continue;
        const i = r * spec.cols + c;
        const css = toMatrix3d(m, tw, th);
        if (!force && css === this.last[i]) continue;
        this.last[i] = css;
        this.tiles[i]!.style.transform = css;
      }
    }
  }

  dispose(): void {
    for (const t of this.tiles) t.remove();
    this.tiles.length = 0;
    this.imgs.length = 0;
  }
}
