import { FLOOR } from './newyear';
import { seeded } from './random';

/**
 * The city on the horizon of the New Year's night (NewYearScene.tsx): two rows of buildings and the lit
 * windows, drawn from a seed; an original skyline, no real place. Low behind the podium, taller at
 * both sides, always under the giant word. Design px of the 1440 × 900 frame, wide enough for any screen.
 */
export interface City {
  far: string;
  near: string;
  /** The windows, in three sets that come on one after another. */
  lights: [string, string, string];
}
const LEFT = -900;
const RIGHT = 2340;
const BASE = FLOOR.line + 60;

export function makeCity(seed = 27): City {
  const rnd = seeded(seed);
  const n = (v: number) => String(Math.round(v * 10) / 10);
  const lights: [string, string, string] = ['', '', ''];
  const row = (low: number, high: number, wide: number, lit: number) => {
    let d = `M${LEFT} ${BASE}`;
    let x = LEFT;
    let last = 0;
    while (x < RIGHT) {
      const w = wide * (0.65 + rnd() * 0.8);
      const middle = x + w / 2;
      // a valley behind the subject
      const flank = Math.min(1, Math.abs(middle - 720) / 380);
      let h = (low + (high - low) * rnd() ** 1.4) * (0.5 + 0.5 * flank);
      if (Math.abs(h - last) < 9) h += 14;
      last = h;
      const top = FLOOR.line - h;
      const kind = Math.floor(rnd() * 7);
      d += `V${n(top)}`;
      if (kind === 1) {
        // a step back
        const s = w * 0.2;
        d += `H${n(x + s)}V${n(top - 11)}H${n(x + w - s)}V${n(top)}`;
      } else if (kind === 2) d += `L${n(middle)} ${n(top - w * 0.5)}L${n(x + w)} ${n(top)}`;
      else if (kind === 3) d += `Q${n(middle)} ${n(top - w * 0.85)} ${n(x + w)} ${n(top)}`;
      else if (kind === 4)
        // an aerial
        d += `H${n(middle - 1.2)}V${n(top - 26)}H${n(middle + 1.2)}V${n(top)}`;
      else if (kind === 5) d += `L${n(x + w)} ${n(top + 12)}`;
      d += `H${n(x + w)}`;
      if (lit) {
        const cols = Math.max(1, Math.floor((w - 10) / 9));
        const gap = (w - cols * 9 + 4.6) / 2;
        for (let r = 0; r < Math.floor((h - 18) / 12); r++)
          for (let c = 0; c < cols; c++)
            if (rnd() < lit)
              lights[Math.floor(rnd() * 3)] +=
                `M${n(x + gap + c * 9)} ${n(top + 16 + r * 12)}h4.4v5.6h-4.4z`;
      }
      x += w;
    }
    return `${d}V${BASE}Z`;
  };
  const far = row(64, 150, 52, 0);
  const near = row(26, 104, 64, 0.34);
  return { far, near, lights };
}

/** The big wheel of the fair: its hub, its radius and its cabins. */
export const WHEEL = { x: 1072, y: 622, r: 58, cabins: 10 } as const;
