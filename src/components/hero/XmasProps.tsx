import type { CSSProperties } from 'react';
import { PROP_BOX, PROPS, type PropName, type PropSpot } from '@/features/hero/xmas';

/**
 * The winter scene's props on the snowy floor (owner, 2026-12-18 and 19): an original snowman, an
 * original reindeer and three small snowy firs. Sculpted in TypeScript (scripts/xmas-sculpt) with the
 * finish of the official UNITE artwork and animated with JavaScript: here are only their canvases, each
 * placed at its prop's foot; `propsCanvas.ts` draws them. Each prop has a narrow placement for portrait phones
 * (stage.css) or stays out of them. Decorative.
 */
const place = (name: PropName, s: PropSpot): CSSProperties => {
  const b = PROP_BOX[name];
  return {
    '--px': s.x,
    '--py': s.y,
    '--pk': s.k,
    '--nx': s.narrow?.x ?? s.x,
    '--ny': s.narrow?.y ?? s.y,
    '--nk': s.narrow?.k ?? s.k,
    '--bx': b.x,
    '--by': b.y,
    '--bw': b.w,
    '--bh': b.h,
  } as CSSProperties;
};

function Prop({ name, spot, index }: { name: PropName; spot: PropSpot; index?: number }) {
  return (
    <canvas
      className="xmas-prop"
      data-prop={name}
      data-index={index}
      data-wide-only={spot.narrow ? undefined : ''}
      width={1}
      height={1}
      style={place(name, spot)}
    />
  );
}

export function XmasProps() {
  return (
    <div className="xmas-props" aria-hidden="true">
      {PROPS.firs.map((spot, i) => (
        <Prop key={i} name="fir" spot={spot} index={i} />
      ))}
      <Prop name="reindeer" spot={PROPS.reindeer} />
      <Prop name="snowman" spot={PROPS.snowman} />
    </div>
  );
}
