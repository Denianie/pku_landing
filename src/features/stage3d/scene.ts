import {
  AmbientLight,
  BoxGeometry,
  CapsuleGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DataTexture,
  DirectionalLight,
  DodecahedronGeometry,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshToonMaterial,
  NearestFilter,
  OctahedronGeometry,
  PerspectiveCamera,
  Quaternion,
  RedFormat,
  Scene,
  SphereGeometry,
  TetrahedronGeometry,
  TorusGeometry,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
} from 'three';
import type { ModeId } from '@/features/team-generator/modes';
import {
  STAND,
  entrance,
  fitCamera,
  motif,
  palette,
  tintColor,
  type Rect,
  type Shape,
  type ShapeKind,
} from './layout';
import { MODELS, RELIEFS } from './characters';
import { loadModel, type Model } from './characters/model';
import { Puppet } from './characters/puppet';
import { loadRelief, type Relief } from './characters/relief';

/**
 * The 3D decor of the mode stage (layout.ts explains the idea and the coordinates). One WebGL
 * canvas for the whole stage, toon-shaded so it reads like the flat pastel slides: a two-tier podium
 * under the centre Pokémon and the mode's floating shapes. Geometry is generated here (no model
 * files, nothing to license). The podium's `stand` group is where a 3D character would go.
 */

/** Podium tilt towards the viewer (radians): its top reads as a flat ellipse, like the shadow. */
const TILT = 0.12;
const TOP_R = 205;
const TOP_H = 13;
const BASE_R = 202;
const BASE_H = 6;
/** Hex columns are this wide (design px); their `size` is the height. */
const HEX_W = 62;

export interface StageScene {
  /**
   * Rebuilds the decor for a mode; the entrance starts after `delay` s (null: appear at rest).
   * `character`: the centre Pokémon; when its figure is loaded (loadFigure) it stands on the
   * podium. Returns whether a figure is shown (the page then hides the 2D artwork).
   */
  setMode(
    modeId: ModeId,
    slideColor: string,
    delay: number | null,
    character?: string | null,
  ): boolean;
  /**
   * Canvas and design-frame rectangles in CSS px (same origin). The figure canvas covers the frame
   * exactly (it sits in a layer of the frame, above the giant word).
   */
  fit(canvas: Rect, frame: Rect): void;
  /** Advances by dt seconds and draws. `mx`, `my`: the stage's pointer parallax (−1…1). */
  render(dt: number, mx: number, my: number): void;
  /** A squash-and-recover of the podium and a hop of the figure on it (it was tapped). */
  bounce(strength?: number): void;
  /** Compiles the shaders without blocking (KHR_parallel_shader_compile where available). */
  prepare(): Promise<void>;
  /**
   * Loads a Pokémon's 3D figure: its full figure (`artBase`3d/<id>.fig, painted with its official
   * render) when it has one, else — or if that fails — a relief of the official render.
   */
  loadFigure(id: string, artBase: string): Promise<boolean>;
  /** The visitor turns the figure (full figures only): take hold, drag by `dx` CSS px, let go. */
  spin(phase: 'start' | 'move' | 'end', dx: number): void;
  /** Whether the figure on the podium is a full figure that turns. */
  readonly turns: boolean;
  /** The visitor's current turn of the figure (radians; 0 when none). */
  readonly spinAngle: number;
  /** Draws the current state again without advancing time (before copying the canvas). */
  drawNow(): void;
  setPixelRatio(ratio: number): void;
  readonly canvas: HTMLCanvasElement | OffscreenCanvas;
  readonly figureCanvas: HTMLCanvasElement | OffscreenCanvas | null;
  readonly stand: Group;
  dispose(): void;
}

function toonRamp(): DataTexture {
  // three light bands: shadow side, mid, lit — the flat "cel" look of the slides
  const t = new DataTexture(new Uint8Array([110, 190, 255]), 3, 1, RedFormat);
  t.minFilter = NearestFilter;
  t.magFilter = NearestFilter;
  t.generateMipmaps = false;
  t.needsUpdate = true;
  return t;
}

function geometryFor(kind: ShapeKind): BufferGeometry {
  switch (kind) {
    case 'sphere':
      return new SphereGeometry(0.5, 28, 18);
    case 'capsule':
      return new CapsuleGeometry(0.28, 0.44, 8, 20);
    case 'tetra':
      return new TetrahedronGeometry(0.6);
    case 'octa':
      return new OctahedronGeometry(0.55);
    case 'icosa':
      return new IcosahedronGeometry(0.52);
    case 'dodeca':
      return new DodecahedronGeometry(0.52);
    case 'torus':
      return new TorusGeometry(0.36, 0.14, 14, 36);
    case 'cone':
      return new ConeGeometry(0.42, 0.9, 28);
    case 'cube':
      return new BoxGeometry(0.72, 0.72, 0.72);
    case 'hex':
      return new CylinderGeometry(0.5, 0.5, 1, 6);
  }
}

interface Placed {
  mesh: Mesh;
  shape: Shape;
  index: number;
}

type AnyCanvas = HTMLCanvasElement | OffscreenCanvas;

const makeRenderer = (canvas: AnyCanvas) => {
  const r = new WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
    premultipliedAlpha: true,
  });
  r.setClearColor(0x000000, 0);
  return r;
};

/**
 * `canvas`: the decor, under the giant word. `figureCanvas`: the 3D figures, in a layer of the
 * design frame above the word (where the 2D centre Pokémon is); without it there are no figures.
 */
export function createStageScene(
  canvas: AnyCanvas,
  figureCanvas: AnyCanvas | null = null,
  /** `xmas`: Christmas season, snow on the podium's rim. */
  options: { xmas?: boolean } = {},
): StageScene | null {
  let renderer: WebGLRenderer;
  let figRenderer: WebGLRenderer | null = null;
  try {
    renderer = makeRenderer(canvas);
    if (figureCanvas) figRenderer = makeRenderer(figureCanvas);
  } catch {
    return null; // no WebGL2: the stage stays 2D
  }
  const figCamera = new PerspectiveCamera(30, 1, 50, 6000);
  let figureDrawn = false;

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 50, 6000);
  scene.add(new AmbientLight(0xffffff, 1.15));
  const sun = new DirectionalLight(0xffffff, 2.1);
  sun.position.set(-0.45, 1, 0.85);
  scene.add(sun);

  const ramp = toonRamp();
  const geometries = new Map<ShapeKind | 'top' | 'base' | 'rim' | 'snowcap', BufferGeometry>();
  const geo = (k: ShapeKind) => {
    let g = geometries.get(k);
    if (!g) geometries.set(k, (g = geometryFor(k)));
    return g;
  };
  const materials = new Map<string, MeshToonMaterial>();
  const mat = (hex: string) => {
    let m = materials.get(hex);
    if (!m)
      materials.set(hex, (m = new MeshToonMaterial({ color: new Color(hex), gradientMap: ramp })));
    return m;
  };

  /* podium: a thin disc with a darker underside band and a white rim (thin, so it never reaches the
     text under the stage at 1280 × 720 or in portrait windows); `stand` sits on the top surface */
  const podium = new Group();
  podium.position.set(STAND.x, -STAND.y, 0);
  podium.rotation.x = TILT;
  const squashGroup = new Group();
  podium.add(squashGroup);
  geometries.set('top', new CylinderGeometry(TOP_R, TOP_R, TOP_H, 64));
  geometries.set('base', new CylinderGeometry(BASE_R, BASE_R * 0.97, BASE_H, 64));
  geometries.set('rim', new TorusGeometry(TOP_R, 4, 8, 72));
  const top = new Mesh(geometries.get('top'), mat('#ffffff'));
  top.position.y = -TOP_H / 2;
  const base = new Mesh(geometries.get('base'), mat('#ffffff'));
  base.position.y = -TOP_H - BASE_H / 2 + 2;
  const rim = new Mesh(geometries.get('rim'), mat('#ffffff'));
  rim.rotation.x = Math.PI / 2;
  rim.position.y = 0.5;
  squashGroup.add(base, top, rim);
  /* Christmas: snow resting on the podium's rim — soft cushions of the decor's own white toon, of
     uneven sizes with a few gaps, carried by the podium (they squash and land with it) */
  if (options.xmas) {
    const cushions: Matrix4[] = [];
    let seed = 1225;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const up = new Vector3(0, 1, 0);
    for (let a = 0; a < Math.PI * 2; a += 0.1 + rnd() * 0.14) {
      if (rnd() < 0.16) continue;
      const r = 7 + rnd() * 9;
      cushions.push(
        new Matrix4().compose(
          new Vector3(Math.cos(a) * (TOP_R - 3), 2 + r * 0.25, Math.sin(a) * (TOP_R - 3)),
          new Quaternion().setFromAxisAngle(up, -(a + Math.PI / 2)),
          new Vector3(r * 1.8, r * 0.75, r * 1.25),
        ),
      );
    }
    geometries.set('snowcap', new SphereGeometry(1, 14, 10));
    const snowCap = new InstancedMesh(geometries.get('snowcap'), mat('#ffffff'), cushions.length);
    cushions.forEach((m, i) => snowCap.setMatrixAt(i, m));
    squashGroup.add(snowCap);
  }
  const stand = new Group();
  squashGroup.add(stand);
  scene.add(podium);

  const decor = new Group();
  scene.add(decor);
  let placed: Placed[] = [];

  /* 3D figures: their own scene and lights (soft renders, like the official artwork), drawn in a
     second pass on top of the decor and carried by the podium's `stand` every frame */
  const charScene = new Scene();
  // Figures are reliefs of renders that already carry their own light (relief.ts): the render
  // shines by itself at 0.8 and these lights add the last ~0.2 on surfaces facing the viewer, so
  // the front matches the official art, while the sides and anything that leans away get a touch
  // darker and the right edge a soft rim — the shading that changes as it moves. (Light
  // intensities here: 1 → albedo/π.)
  const sky = new HemisphereLight(0xffffff, 0xfff1d6, 0.28);
  charScene.add(sky);
  const key = new DirectionalLight(0xfff6ea, 0.62);
  key.position.set(-0.6, 0.9, 1);
  const rimLight = new DirectionalLight(0xffffff, 0.9);
  rimLight.position.set(0.8, 0.5, -0.9);
  charScene.add(key, rimLight);
  const anchor = new Group();
  charScene.add(anchor);
  interface Figure {
    holder: Group;
    puppet: Puppet;
    pieces: (Relief | Model)[];
    turns: boolean;
    /** A full figure with its exact front: the relief at rest, the full figure while turned. */
    pair: { model: Model; front: Relief; frontSpin: Group } | null;
  }
  interface Loaded {
    rig: Relief['rig'];
    pieces: (Relief | Model)[];
    pair: Figure['pair'];
  }
  /**
   * The full figure and the relief of the render in one rig: both lean, breathe, drop and hop
   * together; the full figure turns on its turntable. At rest the relief shows (exactly the official
   * render); turning, the full figure fades in (only one official image exists, so the full
   * figure's sides and back are an approximation: they show only while the visitor plays with it).
   */
  const pairUp = (model: Model, front: Relief | null): Loaded => {
    if (!front) return { rig: model.rig, pieces: [model], pair: null };
    const root = new Group();
    const body = new Group();
    // the relief turns with the visitor too (upright, about its own axis) while it fades out
    const frontSpin = new Group();
    frontSpin.add(front.rig.body);
    body.add(frontSpin, ...model.rig.root.children);
    root.add(body);
    model.rig.body.visible = false;
    // line the figure up with the relief: its origin goes where the render shows it
    const g = (front.rig.body as Mesh).geometry;
    g.computeBoundingBox();
    const box = g.boundingBox!;
    const [u] = model.anchor;
    for (const child of body.children) if (child !== frontSpin) child.position.x += box.min.x + u * (box.max.x - box.min.x);
    return {
      rig: { root, body, turns: true, turntable: model.rig.turntable },
      pieces: [model, front],
      pair: { model, front, frontSpin },
    };
  };
  const figures = new Map<string, Figure>();
  const loading = new Map<string, Promise<boolean>>();
  let figure: Figure | null = null;
  /** Loads a Pokémon's figure once (full figure, else relief); false if it cannot. */
  const loadFigure = (id: string, artBase: string): Promise<boolean> => {
    if (figures.has(id)) return Promise.resolve(true);
    const relief = RELIEFS[id];
    const model = MODELS[id];
    if ((!relief && !model) || !figRenderer) return Promise.resolve(false);
    let p = loading.get(id);
    if (!p) {
      const art = `${artBase}${id}.webp`;
      const asRelief = (): Promise<Loaded> =>
        relief
          ? loadRelief(art, relief).then((r) => ({ rig: r.rig, pieces: [r], pair: null }))
          : Promise.reject(new Error(id));
      const loaded: Promise<Loaded> = model
        ? Promise.all([
            loadModel(`${artBase}3d/${id}.fig`, art, model),
            relief ? loadRelief(art, relief).catch(() => null) : Promise.resolve(null),
          ])
            .then(([m, r]) => pairUp(m, r))
            .catch(asRelief)
        : asRelief();
      p = loaded.then(
        (got) => {
          const holder = new Group();
          // upright to the viewer although the podium under it is tilted towards them
          holder.rotation.x = -TILT;
          holder.add(got.rig.root);
          figures.set(id, {
            holder,
            puppet: new Puppet(got.rig, id.length * 31),
            pieces: got.pieces,
            turns: !!got.rig.turns,
            pair: got.pair,
          });
          return true;
        },
        () => false,
      );
      loading.set(id, p);
    }
    return p;
  };

  let time = 0;
  let enterAt = 0;
  let entering = false;
  let landed = true;
  let squash = 0;
  let squashV = 0;
  const view = { w: 1, h: 1 };
  let canvasRect: Rect = { left: 0, top: 0, width: 1, height: 1 };
  let frameRect: Rect = { left: 0, top: 0, width: 1440, height: 900 };

  const setMode = (
    modeId: ModeId,
    slideColor: string,
    delay: number | null,
    character: string | null = null,
  ): boolean => {
    const p = palette(slideColor);
    top.material = mat(p.podiumTop);
    base.material = mat(p.podiumBase);
    rim.material = mat(p.rim);
    for (const { mesh } of placed) decor.remove(mesh);
    placed = motif(modeId).map((shape, i) => {
      const mesh = new Mesh(geo(shape.kind), mat(tintColor(shape.tint, p)));
      mesh.position.set(shape.x, -shape.y, shape.z);
      mesh.rotation.set(shape.phase, shape.phase * 1.7, shape.phase * 0.6);
      decor.add(mesh);
      return { mesh, shape, index: i + 1 };
    });
    entering = delay !== null;
    landed = !entering;
    enterAt = time + (delay ?? 0);

    // the figure, if this Pokémon has one: it drops onto the podium as the podium lands
    const next = character ? (figures.get(character) ?? null) : null;
    if (figure && figure !== next) anchor.remove(figure.holder);
    figure = next;
    if (!figure) return false;
    anchor.add(figure.holder);
    if (delay === null) figure.puppet.stand();
    else figure.puppet.drop(delay + 0.12);
    return true;
  };

  const scaleOf = (shape: Shape, k: number) => {
    const s = Math.max(0.001, shape.size * k);
    return shape.kind === 'hex'
      ? ([Math.max(0.001, HEX_W * k), s, Math.max(0.001, HEX_W * k)] as const)
      : ([s, s, s] as const);
  };

  const fit = (c: Rect, f: Rect) => {
    canvasRect = c;
    frameRect = f;
    if (c.width !== view.w || c.height !== view.h) {
      view.w = c.width;
      view.h = c.height;
      renderer.setSize(Math.max(1, Math.round(c.width)), Math.max(1, Math.round(c.height)), false);
    }
    if (figRenderer) {
      figRenderer.setSize(
        Math.max(1, Math.round(f.width)),
        Math.max(1, Math.round(f.height)),
        false,
      );
      // the figure canvas is the frame itself, and its layer already moves with the pointer (CSS)
      const cam = fitCamera(f, f);
      figCamera.position.set(cam.x, cam.y, cam.z);
      figCamera.fov = cam.fov;
      figCamera.aspect = cam.aspect;
      figCamera.updateProjectionMatrix();
    }
  };

  const draw = (mx: number, my: number) => {
    const cam = fitCamera(canvasRect, frameRect, { x: mx * 16, y: my * 16 * 0.6 });
    camera.position.set(cam.x, cam.y, cam.z);
    if (camera.fov !== cam.fov || camera.aspect !== cam.aspect) {
      camera.fov = cam.fov;
      camera.aspect = cam.aspect;
      camera.updateProjectionMatrix();
    }
    passes();
  };

  /** The decor on its canvas; the figure, carried by the podium, on the figure canvas. */
  const passes = () => {
    renderer.render(scene, camera);
    if (!figRenderer) return;
    if (figure) {
      stand.updateWorldMatrix(true, false);
      stand.matrixWorld.decompose(anchor.position, anchor.quaternion, anchor.scale);
      figRenderer.render(charScene, figCamera);
      figureDrawn = true;
    } else if (figureDrawn) {
      figRenderer.clear();
      figureDrawn = false;
    }
  };

  const render = (dt: number, mx: number, my: number) => {
    time += dt;
    const since = time - enterAt;
    const settled = !entering || since > 1.4;
    if (settled) entering = false;

    // podium: rises in (overshoots a little), lands with a squash, then a damped spring (taps)
    const pe = entering ? entrance(Math.max(0, since), 0, 0, 0.7) : 1;
    podium.visible = !entering || since >= 0;
    podium.position.y = -STAND.y - (1 - pe) * 90;
    podium.scale.setScalar(0.7 + 0.3 * Math.min(1, pe));
    if (entering && !landed && since > 0.62) {
      landed = true;
      squashV += 1.6;
    }
    squashV += (-170 * squash - 9 * squashV) * dt;
    squash += squashV * dt;
    if (Math.abs(squash) < 1e-4 && Math.abs(squashV) < 1e-3) squash = squashV = 0;
    squashGroup.scale.set(1 + squash * 0.45, 1 - squash, 1 + squash * 0.45);

    for (const { mesh, shape, index } of placed) {
      const e = entering ? entrance(since, index) : 1;
      const [sx, sy, sz] = scaleOf(shape, e);
      mesh.scale.set(sx, sy, sz);
      mesh.rotation.x += shape.spin[0] * dt;
      mesh.rotation.y += shape.spin[1] * dt;
      mesh.rotation.z += shape.spin[2] * dt;
      mesh.position.y = -shape.y + Math.sin(time * 1.15 + shape.phase) * shape.bob;
    }
    if (figure) {
      figure.puppet.update(dt, mx, my);
      if (figure.pair) {
        // the exact front at rest, the full figure while turned. Cross-fade without seeing through:
        // the full figure is drawn solid, and the relief (transparent pass, so after it) fades out
        // over it as a layer — no depth test against the figure while both show
        const b = figure.puppet.turnBlend;
        figure.pair.front.material.opacity = 1 - b;
        figure.pair.front.material.depthTest = b === 0;
        figure.pair.front.rig.body.visible = b < 1;
        figure.pair.model.rig.body.visible = b > 0;
        figure.pair.frontSpin.rotation.y = figure.puppet.spin;
      }
    }
    draw(mx, my);
  };

  const bounce = (strength = 1) => {
    squashV += 2.2 * strength;
    figure?.puppet.boop();
  };

  const drawNow = () => passes();

  const spin = (phase: 'start' | 'move' | 'end', dx: number) => {
    if (!figure?.turns) return;
    if (phase === 'start') figure.puppet.grab();
    // about 0.6° per CSS px: dragging across the figure (≈ 300 px) turns it half way round
    else if (phase === 'move') figure.puppet.turn(dx * 0.0105);
    else figure.puppet.release();
  };

  const prepare = async () => {
    const cam = fitCamera(canvasRect, frameRect);
    camera.position.set(cam.x, cam.y, cam.z);
    camera.fov = cam.fov;
    camera.aspect = cam.aspect;
    camera.updateProjectionMatrix();
    await renderer.compileAsync(scene, camera);
    if (figure && figRenderer) await figRenderer.compileAsync(charScene, figCamera);
  };

  return {
    canvas,
    figureCanvas,
    stand,
    prepare,
    loadFigure,
    setMode,
    fit,
    render,
    bounce,
    drawNow,
    spin,
    get turns() {
      return !!figure?.turns;
    },
    get spinAngle() {
      return figure?.puppet.spin ?? 0;
    },
    setPixelRatio: (ratio) => {
      renderer.setPixelRatio(ratio);
      renderer.setSize(Math.max(1, Math.round(view.w)), Math.max(1, Math.round(view.h)), false);
      if (figRenderer) {
        figRenderer.setPixelRatio(ratio);
        figRenderer.setSize(
          Math.max(1, Math.round(frameRect.width)),
          Math.max(1, Math.round(frameRect.height)),
          false,
        );
      }
    },
    dispose: () => {
      for (const g of geometries.values()) g.dispose();
      for (const m of materials.values()) m.dispose();
      for (const f of figures.values()) for (const piece of f.pieces) piece.dispose();
      ramp.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
      figRenderer?.dispose();
      figRenderer?.forceContextLoss();
    },
  };
}
