import { useEffect, useRef, type CSSProperties } from 'react';
import { FLOOR } from '@/features/hero/newyear';
import { partyFile } from './propsAtlas';
import { onVisitorRest } from './visitor';

/**
 * The party goes on below the stage (New Year, 2026-12-30): paper drifts down behind the machine — two
 * tiles of the stage's confetti (scrapCanvas.ts) slid by CSS, transform only; it rests with the stage
 * (visitor.ts) and stops off screen. Hidden until midnight has come on the stage (stage.css).
 * Decorative, under all the content (`.surface-light` is isolated for it).
 */
export function NewYearTrail() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let gone = false;
    void import('./scrapCanvas')
      .then(({ paperTiles }) => paperTiles())
      .then((t) => {
        if (gone) return;
        el.style.setProperty('--far', `url("${t.far}")`);
        el.style.setProperty('--near', `url("${t.near}")`);
        el.dataset.ready = '';
      })
      .catch(() => undefined); // no paper then
    const offRest = onVisitorRest((resting) => {
      if (resting) el.dataset.rest = '';
      else delete el.dataset.rest;
    });
    const io = new IntersectionObserver(([e]) => {
      el.dataset.offscreen = String(!e?.isIntersecting);
    });
    io.observe(el);
    return () => {
      gone = true;
      offRest();
      io.disconnect();
    };
  }, []);
  return (
    <div ref={ref} className="ny-trail" aria-hidden="true">
      <i data-depth="far" />
      <i data-depth="near" />
    </div>
  );
}

/**
 * The machine stands on the stage's own plaza, with paper round its foot, and has a bunch of balloons in
 * each team's colours tied to its sides where the screen has room for them. Decorative.
 */
export function NewYearPlaza() {
  return (
    <div
      className="ny-plaza"
      aria-hidden="true"
      style={
        { '--strip': `url("${partyFile('floor')}")`, '--period': FLOOR.period } as CSSProperties
      }
    >
      <i className="ny-plaza-floor" />
      {(['purple', 'orange'] as const).map((team) => (
        <img
          key={team}
          className="ny-bunch"
          data-team={team}
          src={partyFile(`bunch-${team}`)}
          alt=""
          width={280}
          height={444}
          loading="lazy"
          decoding="async"
          draggable={false}
        />
      ))}
    </div>
  );
}
