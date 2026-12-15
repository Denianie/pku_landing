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
