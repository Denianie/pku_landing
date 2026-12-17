import { describe, expect, it, vi } from 'vitest';
import {
  CAMERA_D,
  FRAME_W,
  STAND,
  backOut,
  entrance,
  fitCamera,
  mix,
  motif,
  palette,
  project,
} from '@/features/stage3d/layout';
import { CENTER, SHADOWS } from '@/features/hero/stage';
import { MODE_IDS } from '@/features/team-generator/modes';
import { scene3dAllowed } from '@/features/stage3d/flags';

const luminance = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return 0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255);
};

describe('3D stage decor: camera', () => {
  // a canvas larger than the design frame (the decor bleeds to the stage edges), frame centred
  const canvas = { left: 0, top: 0, width: 1700, height: 1000 };
  const s = 0.9;
  const frame = {
    left: (1700 - FRAME_W * s) / 2,
    top: (1000 - 900 * s) / 2,
    width: FRAME_W * s,
    height: 900 * s,
  };

  it('maps the z = 0 plane exactly onto the design frame', () => {
    const fit = fitCamera(canvas, frame);
    for (const [x, y] of [
      [0, 0],
      [720, 450],
      [1440, 900],
      [STAND.x, STAND.y],
    ] as const) {
      const p = project(fit, canvas, { x, y: -y, z: 0 });
      expect(p.x).toBeCloseTo(frame.left + x * s, 6);
      expect(p.y).toBeCloseTo(frame.top + y * s, 6);
    }
  });

  it('pointer parallax moves the podium plane exactly like the centre layer, farther shapes less', () => {
    const rest = fitCamera(canvas, frame);
    const moved = fitCamera(canvas, frame, { x: 16, y: 9.6 });
    const at = (fit: typeof rest, z: number) => project(fit, canvas, { x: 300, y: -200, z });
    const plane = at(moved, 0).x - at(rest, 0).x;
    expect(plane).toBeCloseTo(16 * s, 6);
    expect(at(moved, 0).y - at(rest, 0).y).toBeCloseTo(9.6 * s, 6);
    const far = at(moved, -600).x - at(rest, -600).x;
    expect(far).toBeGreaterThan(0);
    expect(far).toBeLessThan(plane);
    expect(far).toBeCloseTo((plane * CAMERA_D) / (CAMERA_D + 600), 6);
  });

  it('the podium stands where the centre Pokémon’s floor shadow is', () => {
    const [cx, cy] = SHADOWS[0]!;
    expect(STAND).toEqual({ x: cx, y: cy });
    expect(STAND.x).toBe(CENTER.x + CENTER.w / 2);
  });
});

describe('3D stage decor: motifs', () => {
  it.each(MODE_IDS)(
    '%s has its own shapes, clear of the centre Pokémon and the giant word',
    (id) => {
      const shapes = motif(id);
      expect(shapes.length).toBeGreaterThanOrEqual(6);
      for (const sh of shapes) {
        // behind the stage plane or barely in front: never between the viewer and the UI
        expect(sh.z).toBeLessThanOrEqual(0);
        // outside the centre Pokémon's box
        const inCentre =
          sh.x > CENTER.x &&
          sh.x < CENTER.x + CENTER.w &&
          sh.y > CENTER.y &&
          sh.y < CENTER.y + CENTER.w;
        expect(inCentre).toBe(false);
        // outside the band the giant word fills (it is drawn above the canvas)
        expect(Math.abs(sh.y - 410)).toBeGreaterThan(150);
      }
    },
  );

  it('balanced is mirror-symmetric; meta has the five role colours', () => {
    const b = motif('balanced');
    for (const sh of b) {
      expect(b.some((o) => o.kind === sh.kind && o.x === FRAME_W - sh.x && o.y === sh.y)).toBe(
        true,
      );
    }
    const roles = motif('meta').filter((sh) => sh.kind === 'hex');
    expect(roles).toHaveLength(5);
    const heights = roles.map((r) => r.size);
    expect([...heights].sort((x, y) => y - x)).toEqual(heights);
  });
});

describe('3D stage decor: colour and motion', () => {
  it('derives the podium from the slide colour: lighter top, darker underside', () => {
    for (const slide of ['#C2B0DC', '#F2AFC0', '#F3DA8A']) {
      const p = palette(slide);
      for (const c of Object.values(p)) expect(c).toMatch(/^#[0-9a-f]{6}$/i);
      expect(luminance(p.podiumTop)).toBeGreaterThan(luminance(slide));
      expect(luminance(p.podiumBase)).toBeLessThan(luminance(slide));
    }
    expect(mix('#000000', '#ffffff', 0.5)).toBe('#808080');
  });

  it('entrances are staggered, start at zero and overshoot a little before settling at one', () => {
    expect(entrance(-0.1, 0)).toBe(0);
    expect(entrance(0.02, 3)).toBe(0);
    expect(entrance(2, 5)).toBe(1);
    const peak = Math.max(...Array.from({ length: 60 }, (_, i) => backOut(i / 60)));
    expect(peak).toBeGreaterThan(1.05);
    expect(peak).toBeLessThan(1.15);
  });

  it('can be switched off with ?3d=0 and forced with ?3d=1', () => {
    const at = (search: string, low: boolean) => {
      vi.stubGlobal('window', { location: { search } });
      return scene3dAllowed(low);
    };
    try {
      expect(at('', false)).toBe(true);
      expect(at('', true)).toBe(false);
      expect(at('?3d=0', false)).toBe(false);
      expect(at('?3d=1', true)).toBe(true);
    } finally {
      vi.unstubAllGlobals();
    }
    expect(scene3dAllowed(false)).toBe(false); // no window (prerender): never
  });
});

describe('3D figures: reliefs of the official render', () => {
  it('every listed figure has a relief spec and a catalogue Pokémon', async () => {
    const { RELIEFS } = await import('@/features/stage3d/characters');
    const { CHARACTER_IDS, hasCharacter } = await import('@/features/stage3d/characters/ids');
    const catalog = (await import('@/data/pokemon.json')).default as { pokemon: { id: string }[] };
    expect(Object.keys(RELIEFS).sort()).toEqual([...CHARACTER_IDS].sort());
    for (const id of CHARACTER_IDS) {
      expect(catalog.pokemon.some((p) => p.id === id)).toBe(true);
      expect(RELIEFS[id]!.box).toBe(CENTER.w); // the size of the 2D centre piece it replaces
    }
    expect(hasCharacter('psyduck')).toBe(true);
    expect(hasCharacter('mew')).toBe(false);
    expect(hasCharacter(null)).toBe(false);
  });

  // a round body (disc) with a thin stalk to the right, like a tail
  const W = 64;
  const H = 64;
  const alpha = new Uint8Array(W * H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const body = (x - 26) ** 2 + (y - 36) ** 2 < 20 ** 2;
      const stalk = x >= 44 && x <= 62 && Math.abs(y - 24) <= 2;
      alpha[y * W + x] = body || stalk ? 255 : 0;
    }

  it('inflates like a balloon: flat outside, highest in the thick middle, thin parts stay low', async () => {
    const { inflate } = await import('@/features/stage3d/characters/relief');
    const z = inflate(alpha, W, H);
    const at = (x: number, y: number) => z[y * W + x]!;
    expect(at(2, 2)).toBe(0);
    expect(at(26, 36)).toBeGreaterThan(0.95);
    expect(at(55, 24)).toBeGreaterThan(0);
    expect(at(55, 24)).toBeLessThan(0.45);
    // round: symmetric across the disc's centre, rising towards it
    expect(at(16, 36)).toBeCloseTo(at(36, 36), 1);
    expect(at(12, 36)).toBeLessThan(at(20, 36));
  });

  it('has no crease where a wide part meets the body (the see-through band on the bill)', async () => {
    // a round head with a wide bill sticking out to the right, like Psyduck's
    const bill = new Uint8Array(W * H);
    for (let y = 0; y < H; y++)
      for (let x = 0; x < W; x++) {
        const head = (x - 24) ** 2 + (y - 34) ** 2 < 20 ** 2;
        const lobe = x >= 28 && x <= 60 && Math.abs(y - 30) <= 8;
        bill[y * W + x] = head || lobe ? 255 : 0;
      }
    const { inflate } = await import('@/features/stage3d/characters/relief');
    const z = inflate(bill, W, H);
    const row = (x: number) => z[30 * W + x]!;
    // along the bill's middle, from the head towards the tip (stopping short of its rounded rim at
    // x = 60): always falling, with no step on the way (the old local-thickness profile dropped
    // 0.80 → 0.45 in a few cells: curvature 0.017 at x = 46)
    for (let x = 28; x < 55; x++) {
      expect(row(x + 1)).toBeLessThan(row(x));
      expect(Math.abs(row(x + 1) - 2 * row(x) + row(x - 1))).toBeLessThan(0.01);
    }
  });

  it('carries the edge colour into the empty pixels around the art, without touching alpha', async () => {
    const { bleed } = await import('@/features/stage3d/characters/relief');
    // one row: an opaque yellow pixel, a soft edge pixel, then three empty (black) pixels
    const px = new Uint8ClampedArray([
      250, 220, 40, 255, 240, 200, 60, 90, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
    ]);
    bleed(px, 5, 1, 2);
    // the edge pixel keeps its own colour; two empty pixels take it; the last one is out of reach
    expect(Array.from(px.slice(4, 8))).toEqual([240, 200, 60, 90]);
    expect(Array.from(px.slice(8, 12))).toEqual([240, 200, 60, 0]);
    expect(Array.from(px.slice(12, 16))).toEqual([240, 200, 60, 0]);
    expect(Array.from(px.slice(16, 20))).toEqual([0, 0, 0, 0]);
  });

  it('builds a mesh standing on y = 0, the size asked, bulging forward only', async () => {
    const { reliefGeometry } = await import('@/features/stage3d/characters/relief');
    const g = reliefGeometry(alpha, W, H, 300, 300, 72);
    g.computeBoundingBox();
    const b = g.boundingBox!;
    expect(b.min.y).toBeCloseTo(0, 6);
    expect(b.max.y).toBeCloseTo(300, 6);
    expect(b.min.x).toBeCloseTo(-150, 6);
    expect(b.min.z).toBeGreaterThanOrEqual(0);
    expect(b.max.z).toBeCloseTo(72, 0);
    // cells fully outside the silhouette are dropped
    expect(g.index!.count).toBeLessThan((W - 1) * (H - 1) * 6);
    expect(g.index!.count).toBeGreaterThan(0);
  });

  it('the puppet drops the figure onto the podium, lands, and leans towards the pointer', async () => {
    const { Group } = await import('three');
    const { Puppet } = await import('@/features/stage3d/characters/puppet');
    const root = new Group();
    const body = new Group();
    root.add(body);
    const puppet = new Puppet({ root, body }, 7);
    puppet.drop(0.1);
    puppet.update(0.05, 0, 0);
    expect(root.visible).toBe(false);
    let highest = 0;
    for (let i = 0; i < 40; i++) {
      puppet.update(1 / 60, 0, 0);
      highest = Math.max(highest, root.position.y);
    }
    expect(highest).toBeGreaterThan(200);
    for (let i = 0; i < 240; i++) puppet.update(1 / 60, 0.8, 0);
    expect(root.visible).toBe(true);
    expect(root.position.y).toBe(0);
    expect(Math.abs(root.scale.y - 1)).toBeLessThan(0.01);
    // a relief has no back: the lean stays small
    expect(root.rotation.y).toBeGreaterThan(0.15);
    expect(root.rotation.y).toBeLessThan(0.45);
  });
});

describe('3D figures: full figures that turn', () => {
  it('lists full figures only for Pokémon that also have a relief (its fallback)', async () => {
    const { MODELS, RELIEFS } = await import('@/features/stage3d/characters');
    const { CHARACTER_IDS, TURNING_IDS, turnsFigure } = await import(
      '@/features/stage3d/characters/ids'
    );
    expect(Object.keys(MODELS).sort()).toEqual([...TURNING_IDS].sort());
    for (const id of TURNING_IDS) {
      expect(CHARACTER_IDS).toContain(id);
      expect(RELIEFS[id]).toBeDefined();
      expect(MODELS[id]!.box).toBe(CENTER.w);
      expect(turnsFigure(id)).toBe(true);
    }
    expect(turnsFigure('pikachu')).toBe(false);
  });

  it('encodes and decodes a figure file (quantised positions, colours, UVs, indices)', async () => {
    const { encodeFigure, decodeFigure } = await import(
      '@/features/stage3d/characters/figure-format'
    );
    const position = new Float32Array([0, 0, 0, 0.5, 1, -0.25, -0.5, 0.25, 0.3]);
    const color = new Uint8Array([239, 206, 41, 255, 247, 238, 199, 0, 33, 17, 14, 128]);
    const uv = new Float32Array([0, 0, 1, 1, 0.25, 0.75]);
    const index = new Uint32Array([0, 1, 2]);
    const bytes = encodeFigure({
      header: {
        id: 'test',
        yaw: 25,
        pitch: 14,
        roll: 1,
        fov: 58,
        anchor: [0.5, 0.9],
        source: 'unit test',
        licence: 'mit',
        restricted: false,
        iou: 0.97,
      },
      position,
      color,
      uv,
      index,
    });
    const d = decodeFigure(bytes.buffer as ArrayBuffer);
    expect(d.header).toMatchObject({ v: 2, id: 'test', vertices: 3, indices: 3, yaw: 25 });
    expect(d.header.bounds).toEqual([-0.5, 0, -0.25, 0.5, 1, 0.3]);
    for (let i = 0; i < position.length; i++) expect(d.position[i]).toBeCloseTo(position[i]!, 4);
    expect(Array.from(d.color)).toEqual(Array.from(color));
    expect(Array.from(d.uv)).toEqual([0, 0, 65535, 65535, 16384, 49151]);
    expect(Array.from(d.index)).toEqual([0, 1, 2]);
  });

  it('every full figure in MODELS has its file: feet on y = 0, height 1, painted with the render, publishable', async () => {
    const { existsSync, readFileSync } = await import('node:fs');
    const { MODELS } = await import('@/features/stage3d/characters');
    const { decodeFigure } = await import('@/features/stage3d/characters/figure-format');
    for (const id of Object.keys(MODELS)) {
      const path = `public/pokemon/3d/${id}.fig`;
      expect(existsSync(path)).toBe(true);
      const buf = readFileSync(path);
      const d = decodeFigure(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
      expect(d.header.id).toBe(id);
      // scripts/deploy-vps.sh refuses restricted figures: the page must never ask for one
      expect(d.header.restricted).toBe(false);
      expect(d.header.iou).toBeGreaterThan(0.9);
      expect(d.header.bounds[1]).toBeCloseTo(0, 5);
      expect(d.header.bounds[4]).toBeCloseTo(1, 5);
      // a light model for the web, with part of it covered by the official render
      expect(d.header.indices / 3).toBeLessThan(40000);
      let painted = 0;
      for (let v = 0; v < d.header.vertices; v++) if (d.color[v * 4 + 3]! > 128) painted++;
      expect(painted / d.header.vertices).toBeGreaterThan(0.1);
      expect(painted / d.header.vertices).toBeLessThan(0.6);
    }
  });

  it('turns when dragged, coasts, and comes back to face the visitor when left alone', async () => {
    const { Group } = await import('three');
    const { Puppet } = await import('@/features/stage3d/characters/puppet');
    const root = new Group();
    const body = new Group();
    root.add(body);
    const puppet = new Puppet({ root, body, turns: true }, 3);
    puppet.stand();
    puppet.update(1 / 60, 0, 0);
    expect(puppet.turnBlend).toBe(0);
    puppet.grab();
    for (let i = 0; i < 10; i++) {
      puppet.turn(0.15);
      puppet.update(1 / 60, 0, 0);
    }
    expect(puppet.spin).toBeCloseTo(1.5, 5);
    expect(root.rotation.y).toBeGreaterThan(1.4);
    // turned: the full figure shows (blend → 1); at rest the exact front shows (blend 0)
    expect(puppet.turnBlend).toBeGreaterThan(0.85);
    puppet.release();
    puppet.update(1 / 60, 0, 0);
    expect(puppet.spin).toBeGreaterThan(1.5); // it coasts with the drag's speed
    for (let i = 0; i < 60 * 8; i++) puppet.update(1 / 60, 0, 0);
    // back to facing the visitor by the shortest way (here: unwinding to 0, not on to 2π)
    expect(puppet.spin).toBe(0);
    expect(Math.abs(root.rotation.y)).toBeLessThan(0.05);
    expect(puppet.turnBlend).toBe(0);
  });

  it('a relief cannot be turned (it has no back)', async () => {
    const { Group } = await import('three');
    const { Puppet } = await import('@/features/stage3d/characters/puppet');
    const root = new Group();
    const puppet = new Puppet({ root, body: new Group() }, 3);
    puppet.grab();
    puppet.turn(2);
    puppet.update(1 / 60, 0, 0);
    expect(puppet.spin).toBe(0);
  });
});
