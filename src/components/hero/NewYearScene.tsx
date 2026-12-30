import { useId, type CSSProperties } from 'react';
import { WHEEL, makeCity, type City } from '@/features/hero/city';
import { BALLOON, FLOOR, nightOf, type ArchSpot } from '@/features/hero/newyear';
import { seeded } from '@/features/hero/random';
import { stageColor } from '@/features/hero/stage';
import type { ModeId } from '@/features/team-generator/modes';
import { partyFile } from './propsAtlas';

/**
 * New Year's Eve behind the stage's own pieces (features/hero/newyear.ts): the night sky with its
 * stars, the canvas of the fireworks (party.ts draws them), the city on the horizon with its big wheel
 * and the plaza the podium stands on, with paper on its floor. And the golden balloon each Pokémon of
 * the arch hangs from. Decorative: aria-hidden.
 */
let city: City | null = null;
let stars: { x: number; y: number; r: number; o: number }[] | null = null;
const STARS = 58;
const makeStars = () => {
  const rnd = seeded(12);
  return Array.from({ length: STARS }, () => ({
    x: rnd() * 100,
    y: 4 + rnd() ** 1.3 * 92,
    r: 0.6 + rnd() * 1.1,
    o: 0.35 + rnd() * 0.5,
  }));
};

export function NightSky({ modeId }: { modeId: ModeId }) {
  const id = useId();
  const night = nightOf(modeId);
  const page = stageColor(modeId);
  city ??= makeCity();
  stars ??= makeStars();
  const [top, high, middle, low, glow] = night.sky;
  // the plaza's far edge: a calm curve across any screen, highest in the middle
  const { line } = FLOOR;
  const edge = `M-900 ${line + 60}Q720 ${line - 60} 2340 ${line + 60}`;
  return (
    <>
      <div
        className="ny-sky"
        style={
          {
            '--s0': top,
            '--s1': high,
            '--s2': middle,
            '--s3': low,
            '--s4': glow,
          } as CSSProperties
        }
      >
        <svg className="ny-stars" width="100%" height="46%" focusable="false">
          {stars.map((s, i) => (
            <circle key={i} cx={`${s.x}%`} cy={`${s.y}%`} r={s.r} opacity={s.o} fill="#fff" />
          ))}
        </svg>
      </div>
      <canvas className="ny-fireworks" width={1} height={1} />
      <div className="stage-frame">
        {/* (each its own element: they come in on the compositor, and the wheel turns without the city
            being painted again) */}
        <svg className="ny-city ny-skyline" viewBox="0 0 1440 900" focusable="false">
          <defs>
            <linearGradient
              id={`${id}far`}
              x1="0"
              y1="540"
              x2="0"
              y2="730"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0" stopColor={night.far} />
              <stop offset="1" stopColor={night.far} stopOpacity="0.45" />
            </linearGradient>
          </defs>
          <path d={city.far} fill={`url(#${id}far)`} />
        </svg>
        <div
          className="ny-fair ny-skyline"
          style={{ '--x': WHEEL.x, '--y': WHEEL.y, '--r': WHEEL.r } as CSSProperties}
        >
          <svg className="ny-wheel" viewBox="-66 -66 132 132" focusable="false">
            <g stroke={night.near} fill="none">
              <circle r={WHEEL.r} strokeWidth="3.4" />
              <circle r={WHEEL.r * 0.62} strokeWidth="1.6" />
              {Array.from({ length: WHEEL.cabins }, (_, i) => {
                const a = (i / WHEEL.cabins) * Math.PI * 2;
                const [x, y] = [Math.cos(a) * WHEEL.r, Math.sin(a) * WHEEL.r];
                return (
                  <g key={i}>
                    <path d={`M0 0L${x.toFixed(1)} ${y.toFixed(1)}`} strokeWidth="1.6" />
                    <circle cx={x} cy={y} r="4.6" fill="#ffd977" stroke="none" />
                  </g>
                );
              })}
            </g>
          </svg>
        </div>
        <svg className="ny-city ny-skyline" viewBox="0 0 1440 900" focusable="false">
          <path
            d={`M${WHEEL.x} ${WHEEL.y}l-26 100M${WHEEL.x} ${WHEEL.y}l26 100`}
            stroke={night.near}
            strokeWidth="4"
          />
          <path d={city.near} fill={night.near} />
          {city.lights.map((d, i) => (
            <path key={i} className="ny-windows" data-set={i} d={d} fill="#ffdf8a" />
          ))}
        </svg>
        {/* the floor with the artwork's finish: a thin deep outline and a cream light along its edge */}
        <svg className="ny-city ny-floor" viewBox="0 0 1440 900" focusable="false">
          <defs>
            <linearGradient
              id={`${id}floor`}
              x1="0"
              y1={line}
              x2="0"
              y2={line + 150}
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0" stopColor={night.floor} />
              <stop offset="1" stopColor={page} />
            </linearGradient>
          </defs>
          <path d={edge} fill="none" stroke={night.near} strokeWidth="5" />
          <path d={`${edge}V2400H-900Z`} fill={`url(#${id}floor)`} />
          <path
            d={edge}
            fill="none"
            stroke={night.edge}
            strokeWidth="5"
            transform="translate(0 5)"
          />
        </svg>
        <div
          className="ny-paper"
          style={
            {
              '--top': FLOOR.top,
              '--tall': FLOOR.tall,
              '--period': FLOOR.period,
              '--from': FLOOR.x,
              '--strip': `url("${partyFile('floor')}")`,
            } as CSSProperties
          }
        />
      </div>
    </>
  );
}

/** Where each digit's string is tied, in shares of its picture (scripts/sculpt/balloons.ts VALVES). */
const VALVE: Record<ArchSpot['digit'], number> = { 0: 0.5, 2: 0.5, 7: 0.413 };

/**
 * The golden balloon over a Pokémon of the arch, inside its piece: it goes wherever the Pokémon goes, and
 * stays when the idle shuffle brings another one. Its string ends behind the Pokémon. `grown`: how much
 * larger than its spot that Pokémon's box is (stage.ts ART_SCALE): the balloon keeps its size and place.
 */
export function Balloon({ digit, grown }: { digit: ArchSpot['digit']; grown: number }) {
  const knot = 50 - (BALLOON.w * 100) / 2 + VALVE[digit] * BALLOON.w * 100;
  const from = (BALLOON.top + BALLOON.h * 0.95) * 100;
  return (
    <span
      className="ny-balloon"
      style={
        {
          '--bw': BALLOON.w,
          '--bh': BALLOON.h,
          '--bt': BALLOON.top,
          '--grown': grown,
        } as CSSProperties
      }
    >
      <svg viewBox="0 0 100 100" focusable="false">
        <path
          d={`M${knot} ${from}C${knot + 3} ${from + 14} ${47} ${from + 22} 50 62`}
          fill="none"
          stroke="#fff1cf"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>
      <img src={partyFile(`digit-${digit}`)} alt="" draggable={false} decoding="async" />
    </span>
  );
}
