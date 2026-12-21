import { useEffect, useRef, type CSSProperties } from 'react';
import { onVisitorRest } from './visitor';

const BASE_URL = import.meta.env?.BASE_URL ?? '/';

/**
 * The winter goes on below the stage (2026-12-21, owner: «que siga con el ambiente o esencia de la
 * parte superior»): the stage's snowy floor continues down the page and fades into the mode's
 * colour, and a light snowfall drifts down behind the machine — two tiles of the stage's sculpted
 * flakes (trailFlakes.ts) slid by CSS, transform only; it rests with the stage (visitor.ts) and
 * stops off screen. Hidden until the winter has arrived on the stage (stage.css). Decorative,
 * under all the content (`.surface-light` is isolated for it).
 */
export function XmasTrail() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let gone = false;
    void import('./trailFlakes')
      .then(({ flakeTiles }) => flakeTiles())
      .then((t) => {
        if (gone) return;
        el.style.setProperty('--far', `url("${t.far}")`);
        el.style.setProperty('--near', `url("${t.near}")`);
        el.style.setProperty('--far-size', `${t.farSize}px`);
        el.style.setProperty('--near-size', `${t.nearSize}px`);
        el.dataset.ready = '';
      })
      .catch(() => undefined); // no flakes then: the snow still continues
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
    <div ref={ref} className="xmas-trail" aria-hidden="true">
      <div className="xmas-trail-snow" />
      <div className="xmas-trail-flakes">
        <i data-depth="far" />
        <i data-depth="near" />
      </div>
    </div>
  );
}

/**
 * The machine stands on a snow bank, the stage's own drift strip (public/xmas/ground.webp, the
 * finish of the artwork): its crest just over the cabinet's bottom edge, flat snow under the
 * button that fades into the colour. Decorative.
 */
export function XmasBank() {
  return (
    <div
      className="xmas-bank"
      aria-hidden="true"
      style={{ '--strip': `url("${BASE_URL}xmas/ground.webp")` } as CSSProperties}
    >
      <i className="xmas-bank-crest" />
      <i className="xmas-bank-snow" />
    </div>
  );
}
