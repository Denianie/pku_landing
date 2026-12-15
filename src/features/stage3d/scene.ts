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
  IcosahedronGeometry,
  Mesh,
  MeshToonMaterial,
  NearestFilter,
  OctahedronGeometry,
  PerspectiveCamera,
  RedFormat,
  Scene,
  SphereGeometry,
  TetrahedronGeometry,
  TorusGeometry,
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
  /** Rebuilds the decor for a mode; the entrance starts after `delay` s (null: appear at rest). */
  setMode(modeId: ModeId, slideColor: string, delay: number | null): void;
  /** Canvas and design-frame rectangles in CSS px (same origin). */
  fit(canvas: Rect, frame: Rect): void;
  /** Advances by dt seconds and draws. `mx`, `my`: the stage's pointer parallax (−1…1). */
  render(dt: number, mx: number, my: number): void;
  /** A squash-and-recover of the podium (the Pokémon on it was tapped). */
  bounce(strength?: number): void;
  /** Compiles the shaders without blocking (KHR_parallel_shader_compile where available). */
  prepare(): Promise<void>;
  /** Draws the current state again without advancing time (before copying the canvas). */
  drawNow(): void;
  setPixelRatio(ratio: number): void;
  readonly canvas: HTMLCanvasElement | OffscreenCanvas;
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

export function createStageScene(canvas: HTMLCanvasElement | OffscreenCanvas): StageScene | null {
  let renderer: WebGLRenderer;
  try {
    renderer = new WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'low-power',
      premultipliedAlpha: true,
    });
  } catch {
    return null; // no WebGL2: the stage stays 2D
  }
  renderer.setClearColor(0x000000, 0);

  const scene = new Scene();
  const camera = new PerspectiveCamera(30, 1, 50, 6000);
  scene.add(new AmbientLight(0xffffff, 1.15));
  const sun = new DirectionalLight(0xffffff, 2.1);
  sun.position.set(-0.45, 1, 0.85);
  scene.add(sun);

  const ramp = toonRamp();
  const geometries = new Map<ShapeKind | 'top' | 'base' | 'rim', BufferGeometry>();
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
  const stand = new Group();
  squashGroup.add(stand);
  scene.add(podium);

  const decor = new Group();
  scene.add(decor);
  let placed: Placed[] = [];

  let time = 0;
  let enterAt = 0;
  let entering = false;
  let landed = true;
  let squash = 0;
  let squashV = 0;
  const view = { w: 1, h: 1 };
  let canvasRect: Rect = { left: 0, top: 0, width: 1, height: 1 };
  let frameRect: Rect = { left: 0, top: 0, width: 1440, height: 900 };

  const setMode = (modeId: ModeId, slideColor: string, delay: number | null) => {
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
  };

  const draw = (mx: number, my: number) => {
    const cam = fitCamera(canvasRect, frameRect, { x: mx * 16, y: my * 16 * 0.6 });
    camera.position.set(cam.x, cam.y, cam.z);
    if (camera.fov !== cam.fov || camera.aspect !== cam.aspect) {
      camera.fov = cam.fov;
      camera.aspect = cam.aspect;
      camera.updateProjectionMatrix();
    }
    renderer.render(scene, camera);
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
    draw(mx, my);
  };

  const bounce = (strength = 1) => {
    squashV += 2.2 * strength;
  };

  const drawNow = () => renderer.render(scene, camera);

  const prepare = async () => {
    const cam = fitCamera(canvasRect, frameRect);
    camera.position.set(cam.x, cam.y, cam.z);
    camera.fov = cam.fov;
    camera.aspect = cam.aspect;
    camera.updateProjectionMatrix();
    await renderer.compileAsync(scene, camera);
  };

  return {
    canvas,
    stand,
    prepare,
    setMode,
    fit,
    render,
    bounce,
    drawNow,
    setPixelRatio: (ratio) => {
      renderer.setPixelRatio(ratio);
      renderer.setSize(Math.max(1, Math.round(view.w)), Math.max(1, Math.round(view.h)), false);
    },
    dispose: () => {
      for (const g of geometries.values()) g.dispose();
      for (const m of materials.values()) m.dispose();
      ramp.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
}
