import type { CSSProperties } from 'react';
import { PROP_BOX, PROPS, type PropName, type PropSpot } from '@/features/hero/newyear';

/**
 * The New Year's props on the plaza: the clock, the confetti cannon, the volcano and the suitcase.
 * Sculpted in TypeScript (scripts/sculpt) with the finish of the official UNITE artwork and animated
 * with JavaScript: here are only their canvases, each placed at its prop's foot; `partyCanvas.ts` draws
 * them. Each has a narrow placement for portrait phones (stage.css) or stays out of them. Decorative.
 */
const place = (name: PropName, s: PropSpot, index: number): CSSProperties => {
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
    '--i': index,
  } as CSSProperties;
};

export function NewYearProps() {
  return (
    <div className="ny-props" aria-hidden="true">
      {(['volcano', 'suitcase', 'cannon', 'clock'] as const).map((name, i) => (
        <canvas
          key={name}
          className="ny-prop"
          data-prop={name}
          data-wide-only={PROPS[name].narrow ? undefined : ''}
          width={1}
          height={1}
          style={place(name, PROPS[name], i)}
        />
      ))}
    </div>
  );
}
