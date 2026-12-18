import type { CSSProperties } from 'react';
import { stageColor } from '@/features/hero/stage';
import { mixColor } from '@/features/hero/xmas';
import type { ModeId } from '@/features/team-generator/modes';

/**
 * The Christmas scene around the stage's own pieces (features/hero/xmas.ts): the winter evening light
 * with the snowy floor (XmasGround) and the garland of warm lights behind the word (XmasGarland). The
 * snowman, the reindeer and the firs are in XmasProps.tsx. Decorative: aria-hidden.
 */

const INK = '#2A1B44';
/** The mode's deep tone at some alpha (the shade side of the winter scene, never grey). */
const deepTone = (modeId: ModeId, alpha: number) => {
  const hex = mixColor(stageColor(modeId), INK, 0.55).slice(1);
  const n = parseInt(hex, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${alpha})`;
};

/** Snow drifts along the stage floor: rounded humps from far left to far right (design px). */
const DRIFT = (() => {
  const rnd = (i: number) => {
    const x = Math.sin(i * 12.9898 + 4.1) * 43758.5453;
    return x - Math.floor(x);
  };
  const pts: [number, number][] = [];
  for (let x = -1200, i = 0; x <= 2640; x += 170 + rnd(i) * 90, i++)
    pts.push([x, 14 + rnd(i + 50) * 38]);
  pts.push([2640, 40]);
  let d = `M ${pts[0]![0]} ${pts[0]![1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1]!;
    const [x1, y1] = pts[i]!;
    d += ` C ${(x0 + (x1 - x0) * 0.45).toFixed(0)} ${y0.toFixed(1)}, ${(x0 + (x1 - x0) * 0.55).toFixed(0)} ${y1.toFixed(1)}, ${x1.toFixed(0)} ${y1.toFixed(1)}`;
  }
  return `${d} L 2640 1200 L -1200 1200 Z`;
})();

/**
 * The winter scene behind everything (owner, 2026-12-18: «ambiente en toda la escena»): a winter
 * evening light from above in the mode's own deep tone, and snow drifts along the stage floor, under
 * the podium (this layer sits below the 3D decor's canvas). Decorative.
 */
export function XmasGround({ modeId }: { modeId: ModeId }) {
  const id = `xmas-ground-${modeId}`;
  const shade = deepTone(modeId, 0.22);
  return (
    <>
      <div
        className="xmas-dusk"
        style={
          {
            '--dusk-top': deepTone(modeId, 0.2),
            '--dusk-mid': deepTone(modeId, 0.05),
          } as CSSProperties
        }
      />
      <div className="stage-frame">
        <svg
          className="xmas-drift"
          viewBox="-1200 0 3840 1200"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <defs>
            <linearGradient id={`${id}-fill`} x1="0" y1="0" x2="0" y2="0.25">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="0.6" stopColor="#fbfaff" />
              <stop
                offset="1"
                stopColor={mixColor(mixColor(stageColor(modeId), INK, 0.08), '#ffffff', 0.7)}
              />
            </linearGradient>
            <filter id={`${id}-soft`}>
              <feGaussianBlur stdDeviation="7" />
            </filter>
          </defs>
          <path d={DRIFT} transform="translate(0 12)" fill={shade} filter={`url(#${id}-soft)`} />
          <path d={DRIFT} fill={`url(#${id}-fill)`} />
        </svg>
      </div>
    </>
  );
}

/** Three swags of warm lights across the scene, behind the giant word (design px). */
const SWAGS: [[number, number], [number, number]][] = [
  [
    [-20, 150],
    [420, 120],
  ],
  [
    [420, 120],
    [1020, 120],
  ],
  [
    [1020, 120],
    [1460, 150],
  ],
];
const GARLAND = SWAGS.map(([[x0, y0], [x1, y1]]) => {
  const at = (t: number) =>
    [x0 + (x1 - x0) * t, y0 + (y1 - y0) * t + 95 * 4 * t * (1 - t)] as const;
  let d = `M ${x0} ${y0}`;
  for (let k = 1; k <= 40; k++) {
    const [x, y] = at(k / 40);
    d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
  }
  const bulbs = Array.from({ length: 15 }, (_, k) => at((k + 1) / 16));
  return { d, bulbs };
});
const BULB_TINTS = ['#fff1c2', '#ffd977', '#fff6dc', '#ffcf6b'];

/**
 * A garland of warm lights strung across the scene behind the giant word: the scene's one warm
 * accent. They twinkle softly, and GENERAR's wave runs along them.
 */
export function XmasGarland({ modeId }: { modeId: ModeId }) {
  const cord = deepTone(modeId, 0.55);
  let n = 0;
  return (
    <svg className="xmas-garland" viewBox="0 0 1440 900" aria-hidden="true" focusable="false">
      {GARLAND.map((swag, i) => (
        <g key={i}>
          <path d={swag.d} fill="none" stroke={cord} strokeWidth="2" />
          {swag.bulbs.map(([x, y]) => {
            const k = n++;
            return (
              <g
                key={k}
                className="xmas-bulb"
                style={{ '--i': k, '--h': (x + 20) / 1480 } as CSSProperties}
              >
                <circle cx={x} cy={y + 7} r="15" fill="#ffd977" opacity="0.25" />
                <circle cx={x} cy={y + 7} r="5.5" fill={BULB_TINTS[k % 4]} />
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}
