import { seeded } from '@/features/hero/blizzard';
import { ATLAS, imageOf } from './propsAtlas';
import { makeSheet } from './propsSheet';

/**
 * The snow that keeps falling behind the machine (XmasMachine.tsx, 2026-12-21): two tiles drawn
 * once with the stage's sculpted flakes (the same sprites and cool outline as the blizzard), far
 * and small, nearer and bigger. CSS repeats them and slides them down (transform only): no canvas
 * is redrawn per frame.
 */
export interface FlakeTiles {
  far: string;
  near: string;
  /** Tile sizes in CSS px. */
  farSize: number;
  nearSize: number;
}

const FAR = 300;
const NEAR = 440;

interface Flake {
  x: number;
  y: number;
  /** Radius in CSS px. */
  size: number;
  kind: 'dot' | 'tuft' | 'crystal';
  angle: number;
  alpha: number;
}

function layout(tile: number, count: number, near: boolean, seed: number): Flake[] {
  const rnd = seeded(seed);
  return Array.from({ length: count }, (_, i) => {
    const kind = near ? (i % 3 === 0 ? 'crystal' : 'tuft') : i % 5 === 0 ? 'tuft' : 'dot';
    return {
      x: rnd() * tile,
      y: rnd() * tile,
      size: near ? 3.6 + rnd() * 2.6 : kind === 'tuft' ? 3.2 : 1.3 + rnd() * 1.2,
      kind,
      angle: rnd() * Math.PI * 2,
      alpha: near ? 0.95 : 0.55 + rnd() * 0.3,
    };
  });
}

const toUrl = (c: HTMLCanvasElement) =>
  new Promise<string>((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(URL.createObjectURL(b)) : reject(new Error('tile'))), 'image/png'),
  );

let made: Promise<FlakeTiles> | null = null;

export function flakeTiles(): Promise<FlakeTiles> {
  made ??= imageOf('snow').then(async (image) => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const sheet = makeSheet(ATLAS.snow, image, dpr * 0.8, {
      width: 1.7,
      tall: 26,
      melts: false,
      ink: ['#b3a6d4', '#8287c4'],
    });
    const { crystal, tuft } = ATLAS.snow.sprites;
    const draw = (tile: number, flakes: Flake[]) => {
      const c = document.createElement('canvas');
      c.width = Math.round(tile * dpr);
      c.height = Math.round(tile * dpr);
      const g = c.getContext('2d')!;
      for (const f of flakes)
        // (each flake also past the edges it crosses, so the tile repeats without seams)
        for (const ox of [-tile, 0, tile])
          for (const oy of [-tile, 0, tile]) {
            const x = f.x + ox;
            const y = f.y + oy;
            const r = f.size * 2.4;
            if (x < -r || y < -r || x > tile + r || y > tile + r) continue;
            g.setTransform(dpr, 0, 0, dpr, 0, 0);
            g.globalAlpha = f.alpha;
            g.translate(x, y);
            if (f.kind === 'dot') {
              const grad = g.createRadialGradient(0, 0, 0, 0, 0, f.size);
              grad.addColorStop(0, 'rgba(255,255,255,0.95)');
              grad.addColorStop(0.55, 'rgba(255,255,255,0.7)');
              grad.addColorStop(1, 'rgba(255,255,255,0)');
              g.fillStyle = grad;
              g.beginPath();
              g.arc(0, 0, f.size, 0, Math.PI * 2);
              g.fill();
              continue;
            }
            // (the sculptures are about 44 and 34 design px across, as in the blizzard)
            const d = f.size * 2;
            const k = f.kind === 'crystal' ? (d * 2) / 44 : (d * 1.3) / 34;
            g.rotate(f.kind === 'crystal' ? f.angle : f.angle * 0.35);
            g.scale(k, k);
            const run = f.kind === 'crystal' ? crystal : tuft;
            sheet.paint(g, 'both', run![Math.floor(f.angle) % 2]!);
          }
      return toUrl(c);
    };
    const [far, near] = await Promise.all([
      draw(FAR, layout(FAR, 12, false, 1221)),
      draw(NEAR, layout(NEAR, 5, true, 2112)),
    ]);
    return { far, near, farSize: FAR, nearSize: NEAR };
  });
  made.catch(() => (made = null));
  return made;
}
