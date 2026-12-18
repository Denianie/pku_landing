import type { CSSProperties } from 'react';
import { stageColor } from '@/features/hero/stage';
import { PROPS, firColors, mixColor, type PropSpot } from '@/features/hero/xmas';
import type { ModeId } from '@/features/team-generator/modes';

/**
 * The winter scene's props on the snowy floor (owner, 2026-12-18): an original snowman, an original
 * cartoon reindeer and small snowy firs. Our own drawings, shaded softly in the mode's tones, the
 * snowman's knit cap and scarf in the two UNITE team colours (orange and purple). Static markup:
 * `components/hero/propsMotion.ts` animates the parts marked `data-part` with JavaScript (breathing,
 * blinking, waving, the wind on the firs and the scarf, looking at the pointer, hops on a tap,
 * cheering on GENERAR). Each prop has a narrow placement for portrait phones (stage.css). Decorative.
 */

const INK = '#2A1B44';
const TEAM = { purple: '#8b5cf6', orange: '#f59e0b' } as const;

const place = (s: PropSpot): CSSProperties =>
  ({
    '--px': s.x,
    '--py': s.y,
    '--pk': s.k,
    '--nx': s.narrow?.x ?? s.x,
    '--ny': s.narrow?.y ?? s.y,
    '--nk': s.narrow?.k ?? s.k,
  }) as CSSProperties;

function Snowman({ id, shade }: { id: string; shade: string }) {
  const ball = `url(#${id}-ball)`;
  return (
    <g className="xmas-prop" data-prop="snowman" style={place(PROPS.snowman)}>
      <ellipse cx="0" cy="2" rx="54" ry="9" fill={shade} opacity="0.5" />
      <g data-part="body">
        <circle cx="0" cy="-40" r="42" fill={ball} />
        <circle cx="0" cy="-102" r="31" fill={ball} />
        <circle cx="0" cy="-112" r="2.8" fill="#3a2f4a" />
        <circle cx="0" cy="-96" r="2.8" fill="#3a2f4a" />
        <g data-part="arm-l">
          <path
            d="M -26 -104 L -66 -128 M -50 -118 L -56 -135 M -52 -119 L -68 -114"
            stroke="#6b4a35"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
        </g>
        <g data-part="arm-r">
          <path
            d="M 26 -104 L 66 -128 M 50 -118 L 56 -135 M 52 -119 L 68 -114"
            stroke="#6b4a35"
            strokeWidth="4"
            strokeLinecap="round"
            fill="none"
          />
        </g>
        {/* scarf: the wrap, then its tail, which the wind lifts */}
        <path d="M -23 -129 Q 0 -120 23 -129 L 23 -120 Q 0 -111 -23 -120 Z" fill={TEAM.purple} />
        <g data-part="scarf">
          <path d="M 11 -124 L 22 -95 L 10 -93 L 3 -121 Z" fill={TEAM.purple} />
          <path d="M 16 -110 L 19 -103 L 8 -101 L 6 -108 Z" fill={TEAM.orange} />
        </g>
        <g data-part="head">
          <circle cx="0" cy="-152" r="23" fill={ball} />
          <g data-part="eyes">
            <circle cx="-8" cy="-156" r="2.9" fill="#2a2238" />
            <circle cx="8" cy="-156" r="2.9" fill="#2a2238" />
          </g>
          <path d="M 0 -150 Q 10 -149 21 -146 Q 10 -143 0 -144 Z" fill="#f28c28" />
          {[-8, -4, 0, 4, 8].map((x) => (
            <circle key={x} cx={x} cy={-139 + Math.abs(x) * -0.25} r="1.5" fill="#3a2f4a" />
          ))}
          {/* knit cap with a bobble */}
          <path d="M -21 -165 Q -18 -192 0 -194 Q 18 -192 21 -165 Z" fill={TEAM.orange} />
          <rect
            x="-24"
            y="-169"
            width="48"
            height="8"
            rx="4"
            fill={mixColor(TEAM.orange, INK, 0.15)}
          />
          <g data-part="bobble">
            <circle cx="0" cy="-196" r="7" fill={ball} />
          </g>
        </g>
      </g>
    </g>
  );
}

function Reindeer({ id, shade, fur }: { id: string; shade: string; fur: string }) {
  const dark = mixColor(fur, INK, 0.3);
  const light = mixColor(fur, '#ffffff', 0.5);
  const antler = '#f1e3c8';
  return (
    <g className="xmas-prop" data-prop="reindeer" data-wide-only="" style={place(PROPS.reindeer)}>
      <ellipse cx="0" cy="2" rx="56" ry="8" fill={shade} opacity="0.5" />
      <g data-part="body">
        {[-27, -13, 13, 27].map((x, i) => (
          <g key={x}>
            <rect x={x - 4} y="-50" width="8" height="50" rx="4" fill={i % 3 ? fur : dark} />
            <rect x={x - 4.5} y="-8" width="9" height="8" rx="3" fill="#3b2a2a" />
          </g>
        ))}
        <ellipse cx="0" cy="-62" rx="42" ry="23" fill={`url(#${id}-fur)`} />
        <ellipse cx="2" cy="-52" rx="26" ry="10" fill={light} opacity="0.8" />
        <g data-part="tail">
          <circle cx="-41" cy="-72" r="7" fill="#ffffff" />
        </g>
        <g data-part="head">
          <path d="M 20 -68 Q 30 -92 36 -104 L 48 -98 Q 40 -84 36 -64 Z" fill={fur} />
          {/* antlers: rounded, branching */}
          <path
            d="M 40 -124 Q 36 -142 28 -152 M 35 -137 Q 26 -140 22 -136 M 52 -124 Q 58 -144 68 -152 M 57 -138 Q 66 -138 70 -132"
            stroke={antler}
            strokeWidth="4.5"
            strokeLinecap="round"
            fill="none"
          />
          <g data-part="ear">
            <ellipse
              cx="34"
              cy="-119"
              rx="8"
              ry="3.6"
              fill={dark}
              transform="rotate(-28 34 -119)"
            />
          </g>
          <ellipse cx="47" cy="-112" rx="17" ry="14" fill={`url(#${id}-fur)`} />
          <ellipse cx="61" cy="-106" rx="10" ry="8" fill={light} />
          <circle cx="70" cy="-108" r="4.2" fill="#3b2a2a" />
          <circle cx="49" cy="-116" r="2.7" fill="#241b2e" />
          <circle cx="50" cy="-117" r="0.9" fill="#ffffff" />
          {/* a little collar with a gold bell: the scene's warm accent */}
          <path
            d="M 30 -82 Q 38 -78 46 -88"
            stroke={TEAM.purple}
            strokeWidth="5"
            strokeLinecap="round"
            fill="none"
          />
          <circle cx="38" cy="-76" r="4" fill="#f4c54a" />
        </g>
      </g>
    </g>
  );
}

function Fir({
  spot,
  colors,
  shade,
  index,
}: {
  spot: PropSpot;
  colors: ReturnType<typeof firColors>;
  shade: string;
  index: number;
}) {
  const tiers: [number, number, number][] = [
    [-36, 46, -66],
    [-72, 38, -104],
    [-104, 28, -140],
  ];
  return (
    <g
      className="xmas-prop"
      data-prop="fir"
      data-index={index}
      data-wide-only={spot.narrow ? undefined : ''}
      style={place(spot)}
    >
      <ellipse cx="0" cy="2" rx="46" ry="8" fill={shade} opacity="0.45" />
      <g data-part="sway">
        <rect x="-6" y="-24" width="12" height="26" rx="3" fill={colors.trunk} />
        {tiers.map(([base, half, top], i) => (
          <g key={i}>
            <path
              d={`M ${-half} ${base} Q 0 ${base + 10} ${half} ${base} L 4 ${top} Q 0 ${top - 4} -4 ${top} Z`}
              fill={i === 0 ? colors.mid : i === 1 ? colors.hem : colors.hem}
            />
            <path
              d={`M ${-half} ${base} Q ${-half / 2} ${base - 9} 0 ${base - 4} Q ${half / 2} ${base - 9} ${half} ${base} Q 0 ${base + 10} ${-half} ${base} Z`}
              fill="#ffffff"
            />
          </g>
        ))}
        <circle cx="0" cy="-144" r="5" fill="#ffffff" />
      </g>
    </g>
  );
}

export function XmasProps({ modeId }: { modeId: ModeId }) {
  const slide = stageColor(modeId);
  const id = `xmas-props-${modeId}`;
  const shade = mixColor(slide, INK, 0.5);
  const fur = mixColor('#a3734e', slide, 0.22);
  const colors = firColors(slide);
  return (
    <svg className="xmas-props" viewBox="0 0 1440 900" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={`${id}-ball`} cx="0.38" cy="0.32" r="0.75">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="0.6" stopColor="#fbfaff" />
          <stop offset="1" stopColor={mixColor(mixColor(slide, INK, 0.2), '#ffffff', 0.55)} />
        </radialGradient>
        <radialGradient id={`${id}-fur`} cx="0.4" cy="0.3" r="0.8">
          <stop offset="0" stopColor={mixColor(fur, '#ffffff', 0.18)} />
          <stop offset="1" stopColor={mixColor(fur, INK, 0.22)} />
        </radialGradient>
      </defs>
      {PROPS.firs.map((spot, i) => (
        <Fir key={i} spot={spot} colors={colors} shade={shade} index={i} />
      ))}
      <Reindeer id={id} shade={shade} fur={fur} />
      <Snowman id={id} shade={shade} />
    </svg>
  );
}
