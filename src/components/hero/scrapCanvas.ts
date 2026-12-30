import { COLORS, type Scrap } from '@/features/hero/confetti';
import { seeded } from '@/features/hero/random';

/**
 * Draws a scrap of the confetti (features/hero/confetti.ts): paper with a light and a shaded side and a
 * thin outline in its deep colour, or a curl of streamer. `size` in CSS px; `dpr` canvas px per CSS px.
 */
export function drawScrap(
  g: CanvasRenderingContext2D,
  s: Pick<Scrap, 'x' | 'y' | 'angle' | 'flip' | 'curl' | 'color'>,
  size: number,
  dpr: number,
): void {
  const [light, deep] = COLORS[s.color]!;
  const c = Math.cos(s.angle) * dpr;
  const n = Math.sin(s.angle) * dpr;
  const face = Math.cos(s.flip);
  if (s.curl) {
    // a short wave that rolls as it turns
    g.setTransform(c, n, -n, c, s.x * dpr, s.y * dpr);
    const q = size * 1.5;
    const wave = size * 0.95 * (0.35 + 0.65 * Math.abs(face));
    g.beginPath();
    g.moveTo(-q, 0);
    g.bezierCurveTo(-q * 0.62, -wave * 1.5, -q * 0.38, -wave * 1.5, 0, 0);
    g.bezierCurveTo(q * 0.38, wave * 1.5, q * 0.62, wave * 1.5, q, 0);
    g.lineWidth = size * 0.62 + 1.6;
    g.strokeStyle = deep;
    g.stroke();
    g.lineWidth = size * 0.62;
    g.strokeStyle = light;
    g.stroke();
    return;
  }
  const tall = (Math.abs(face) * 0.92 + 0.08) * 0.62;
  g.setTransform(c, n, -n * tall, c * tall, s.x * dpr, s.y * dpr);
  g.beginPath();
  g.rect(-size, -size, 2 * size, 2 * size);
  g.fillStyle = face > 0 ? light : deep;
  g.fill();
  g.setTransform(dpr, 0, 0, dpr, 0, 0); // (an even line, whatever its tilt)
  g.lineWidth = 0.9;
  g.strokeStyle = deep;
  g.stroke();
}

/**
 * The paper that keeps drifting down behind the machine and on the card: two tiles drawn once, far and
 * small, nearer and bigger. CSS repeats them and slides them down (transform only): no canvas is
 * redrawn per frame.
 */
export interface PaperTiles {
  far: string;
  near: string;
}
/** Tile sizes in CSS px (styles/stage.css and newyear-card.css slide each by exactly one tile). */
const FAR = 300;
const NEAR = 440;

const toUrl = (c: HTMLCanvasElement) =>
  new Promise<string>((resolve, reject) =>
    c.toBlob((b) => (b ? resolve(URL.createObjectURL(b)) : reject(new Error('tile'))), 'image/png'),
  );

let made: Promise<PaperTiles> | null = null;
export function paperTiles(): Promise<PaperTiles> {
  const tile = (side: number, count: number, from: number, to: number, seed: number) => {
    const rnd = seeded(seed);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const c = document.createElement('canvas');
    c.width = c.height = Math.round(side * dpr);
    const g = c.getContext('2d')!;
    g.lineCap = 'round';
    g.lineJoin = 'round';
    for (let i = 0; i < count; i++) {
      const size = from + rnd() * (to - from);
      const s = {
        // (spread evenly: no clumps repeating down the page)
        x: ((i + 0.2 + 0.6 * rnd()) / count) * side,
        y: ((i * 0.618 + rnd() * 0.12) % 1) * side,
        angle: rnd() * Math.PI * 2,
        flip: rnd() * Math.PI * 2,
        curl: i % 6 === 4,
        color: i % COLORS.length,
      };
      // (each scrap also past the edges it crosses, so the tile repeats without seams)
      for (const dx of [-side, 0, side])
        for (const dy of [-side, 0, side]) {
          const [x, y] = [s.x + dx, s.y + dy];
          if (x < -20 || y < -20 || x > side + 20 || y > side + 20) continue;
          drawScrap(g, { ...s, x, y }, size, dpr);
        }
    }
    return toUrl(c);
  };
  made ??= Promise.all([tile(FAR, 7, 2.6, 3.6, 1231), tile(NEAR, 7, 4.8, 6.6, 101)]).then(
    ([far, near]) => ({ far, near }),
  );
  made.catch(() => (made = null));
  return made;
}
