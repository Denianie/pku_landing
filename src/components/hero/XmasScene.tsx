import type { CSSProperties } from 'react';
import { stageColor } from '@/features/hero/stage';
import { ARCH, GROUND, archSpot, mixColor } from '@/features/hero/xmas';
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

const BASE_URL = import.meta.env?.BASE_URL ?? '/';

/**
 * The winter scene behind everything (owner, 2026-12-18: «ambiente en toda la escena»): a winter
 * evening light from above in the mode's own deep tone, and the snowy floor, under the podium (this
 * layer sits below the 3D decor's canvas). The floor is one strip of drifts drawn with the finish of
 * the official artwork (scripts/xmas-sculpt/ground.ts) that repeats to both sides, then flat snow.
 * Decorative.
 */
export function XmasGround({ modeId }: { modeId: ModeId }) {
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
        <div
          className="xmas-drift"
          style={
            {
              '--top': GROUND.line - GROUND.above,
              '--tall': GROUND.above + GROUND.below,
              '--period': GROUND.period,
              '--from': GROUND.x,
              '--snow': GROUND.flat,
              '--strip': `url("${BASE_URL}xmas/ground.webp")`,
            } as CSSProperties
          }
        />
      </div>
    </>
  );
}

/** The garland hangs from the four Pokémon of the arch: five swags, and how many lights on each. */
const swags = (narrow: boolean) => {
  const hooks = ARCH.map((spot) => {
    const { x, y, w } = archSpot(spot, narrow);
    return [x + w / 2, y + w * 0.42] as const;
  });
  const [first, , , last] = hooks as [Hook, Hook, Hook, Hook];
  const out = narrow ? 90 : 290;
  const ends: Hook[] = [[first[0] - out, first[1] - 70], ...hooks, [last[0] + out, last[1] - 70]];
  return ends.slice(1).map((to, i) => {
    const from = ends[i]!;
    const middle = i === 2;
    const sag = narrow ? 34 : middle ? 46 : 52;
    const at = (t: number) =>
      [
        from[0] + (to[0] - from[0]) * t,
        from[1] + (to[1] - from[1]) * t + sag * 4 * t * (1 - t),
      ] as const;
    let d = `M ${from[0].toFixed(1)} ${from[1].toFixed(1)}`;
    for (let k = 1; k <= 24; k++) {
      const [x, y] = at(k / 24);
      d += ` L ${x.toFixed(1)} ${y.toFixed(1)}`;
    }
    // (none behind the Pokémon at its ends)
    const n = narrow ? [1, 2, 3, 2, 1][i]! : [4, 3, 6, 3, 4][i]!;
    const bulbs = Array.from({ length: n }, (_, k) => at(0.2 + (0.6 * (k + 0.5)) / n));
    return { d, bulbs };
  });
};
type Hook = readonly [number, number];
const GARLANDS = [
  { wide: true, swags: swags(false) },
  { wide: false, swags: swags(true) },
];
const BULB_TINTS = ['#ffd05a', '#ffe08a'];

/**
 * A garland of a few warm lights behind the giant word, hanging from the Pokémon of the arch: the
 * scene's one warm accent. Little bulbs with the finish of the figures (outline, highlight, shade).
 * They twinkle softly, GENERAR's wave runs along them, and they light up one after another when the
 * winter arrives (stage.css, `data-lit`).
 */
export function XmasGarland({ modeId }: { modeId: ModeId }) {
  const cord = deepTone(modeId, 0.55);
  return GARLANDS.map(({ wide, swags: list }) => {
    let n = 0;
    return (
      <svg
        key={String(wide)}
        className="xmas-garland"
        data-fit={wide ? 'wide' : 'narrow'}
        viewBox="0 0 1440 900"
        aria-hidden="true"
        focusable="false"
      >
        {list.map((swag, i) => (
          <g key={i}>
            <path
              className="xmas-cord"
              d={swag.d}
              pathLength={1}
              fill="none"
              stroke={cord}
              strokeWidth="2"
              style={{ '--h': i / 5 } as CSSProperties}
            />
            {swag.bulbs.map(([x, y]) => {
              const k = n++;
              const along = wide ? x / 1440 : (x - 420) / 600;
              return (
                <g
                  key={k}
                  className="xmas-bulb"
                  style={{ '--i': k, '--h': Math.min(1, Math.max(0, along)) } as CSSProperties}
                >
                  <circle cx={x} cy={y + 13} r="17" fill="#ffd977" opacity="0.2" />
                  <g transform={`translate(${x.toFixed(1)} ${y.toFixed(1)})`}>
                    <path
                      d="M -3.2 4 C -8.6 8.6 -8 19 0 22 C 8 19 8.6 8.6 3.2 4 Z"
                      fill={BULB_TINTS[k % 2]}
                      stroke="#a8743a"
                      strokeWidth="1.2"
                    />
                    <path
                      d="M 3 7 C 6 11 5 17 0.5 19.8 C 6.6 17.6 6.8 10.6 3 7 Z"
                      fill="#e08a2c"
                      opacity="0.65"
                    />
                    <ellipse
                      cx="-2.7"
                      cy="11"
                      rx="1.6"
                      ry="3"
                      fill="#fffbe8"
                      transform="rotate(14 -2.7 11)"
                    />
                    <rect x="-3.6" y="-1.6" width="7.2" height="6" rx="1.8" fill="#6a4a8c" />
                  </g>
                </g>
              );
            })}
          </g>
        ))}
      </svg>
    );
  });
}
