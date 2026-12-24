import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
} from 'react';
import { X } from 'lucide-react';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useLocale, useT } from '@/hooks/useT';
import { useUi } from '@/stores/uiStore';
import { onVisitorRest } from './visitor';
import { art, CAST, piece } from './xmasCardArt';
import { letteringOf } from './xmasLettering';
import '@/styles/xmas-card.css';

const units = (v: Record<string, number>) =>
  Object.fromEntries(Object.entries(v).map(([k, n]) => [`--${k}`, n])) as CSSProperties;

/** «¡Feliz Navidad!», hand-lettered for the site (scripts/xmas-lettering.ts); a brush writes it. */
function Lettering({ locale }: { locale: 'es' | 'en' }) {
  const id = useId();
  const { box, lines } = useMemo(() => letteringOf(locale), [locale]);
  const [x, y, w, h] = box;
  return (
    <svg
      className="xcard-letters"
      viewBox={`${x - 23} ${y - 23} ${w + 46} ${h + 59}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${id}ink`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#f23a4e" />
          <stop offset="0.55" stopColor="#d71c39" />
          <stop offset="1" stopColor="#b10f31" />
        </linearGradient>
        <mask
          id={`${id}pen`}
          maskUnits="userSpaceOnUse"
          x={x - 60}
          y={y - 60}
          width={w + 120}
          height={h + 130}
        >
          <g className="xcard-brush">
            {lines.map((l) =>
              l.pen.map((p) => (
                <path
                  key={p.at}
                  d={p.d}
                  transform={l.move}
                  className="xcard-pen"
                  pathLength={1}
                  style={units({ at: p.at, len: p.len })}
                />
              )),
            )}
          </g>
        </mask>
      </defs>
      <g mask={`url(#${id}pen)`}>
        {(['shade', 'edge', 'ink'] as const).map((layer) => (
          <g
            key={layer}
            className={`xcard-${layer}`}
            fill={layer === 'ink' ? `url(#${id}ink)` : undefined}
          >
            {lines.map((l) => (
              <path key={l.move} d={l.d} transform={l.move} />
            ))}
          </g>
        ))}
      </g>
    </svg>
  );
}

/** Marks the words between asterisks of a message. */
const marked = (text: string) =>
  text.split('*').map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part));

/**
 * The Christmas card (owner, 2026-12-24): opens on entering the page and closes with its button, the
 * cross, Esc or a tap outside. A native modal dialog: it holds the focus and the rest of the page is
 * inert. All its motion is a few seconds of entrance, plus the snow and the baubles, which rest with
 * the stage (visitor.ts); with reduced motion it is simply there.
 */
export function XmasCard() {
  const t = useT().greeting;
  const locale = useLocale();
  const reduced = useReducedMotion();
  const open = useUi((s) => s.panel === 'greeting');
  const [gone, setGone] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const textId = useId();
  const close = useCallback(() => {
    if (useUi.getState().panel === 'greeting') useUi.getState().close();
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open) {
      if (!el.open) el.showModal();
      el.focus({ preventScroll: true });
      return;
    }
    // leaves (xmas-card.css) and only then goes
    el.dataset.leaving = '';
    const id = window.setTimeout(
      () => {
        el.close();
        setGone(true);
      },
      reduced ? 0 : 240,
    );
    return () => window.clearTimeout(id);
  }, [open, reduced]);

  // The page behind keeps still: what the card cannot scroll scrolls nothing.
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const hold = (e: Event) => {
      if (el.scrollHeight <= el.clientHeight + 1 && e.cancelable) e.preventDefault();
    };
    const keys = (e: KeyboardEvent) => {
      const onButton = (e.target as HTMLElement).closest('button');
      if (/^(Page|Arrow|Home|End)/.test(e.key) || (e.key === ' ' && !onButton)) hold(e);
    };
    el.addEventListener('wheel', hold, { passive: false });
    el.addEventListener('touchmove', hold, { passive: false });
    el.addEventListener('keydown', keys);
    return () => {
      el.removeEventListener('wheel', hold);
      el.removeEventListener('touchmove', hold);
      el.removeEventListener('keydown', keys);
    };
  }, []);

  // The stage's own flakes fall in the card's sky, and rest when nobody is there.
  useEffect(() => {
    const el = ref.current;
    if (!el || reduced) return;
    let off = false;
    void import('./trailFlakes')
      .then(({ flakeTiles }) => flakeTiles())
      .then((tiles) => {
        if (off) return;
        el.style.setProperty('--far', `url("${tiles.far}")`);
        el.style.setProperty('--near', `url("${tiles.near}")`);
      })
      .catch(() => undefined);
    const offRest = onVisitorRest((resting) => el.toggleAttribute('data-rest', resting));
    return () => {
      off = true;
      offRest();
    };
  }, [reduced]);

  if (gone) return null;
  return (
    <dialog
      ref={ref}
      className="xcard"
      tabIndex={-1}
      aria-labelledby={titleId}
      aria-describedby={textId}
      data-still={reduced || undefined}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest('.xcard-paper, .xcard-garland')) close();
      }}
    >
      <div className="xcard-body">
        <div className="xcard-paper">
          <div className="xcard-scene" aria-hidden="true">
            <div className="xcard-sky">
              <i className="xcard-flakes" data-depth="far" />
              <i className="xcard-flakes" data-depth="near" />
              <div className="xcard-cast">
                {CAST.map((c, i) => (
                  <img
                    key={c.id}
                    src={art(c.id)}
                    alt=""
                    draggable={false}
                    style={units({ x: c.x, foot: c.foot, w: c.w, from: c.from, turn: c.turn, i })}
                  />
                ))}
              </div>
            </div>
            <svg className="xcard-drift" viewBox="0 0 440 130" preserveAspectRatio="none">
              <path
                d="M0 46C38 22 84 20 128 38s84 26 128 10 76-32 118-26 50 18 66 26v32H0Z"
                fill="#cfd0ee"
              />
              <path
                d="M0 58c44-22 92-18 136-2s84 20 126 6 78-26 116-22 46 12 62 20v70H0Z"
                fill="#fdfcff"
              />
            </svg>
          </div>
          <h2 id={titleId} className="xcard-title">
            <span className="sr-only">{t.title}</span>
            <Lettering locale={locale} />
          </h2>
          <div id={textId} className="xcard-text">
            <p className="xcard-wish">{marked(t.wish)}</p>
            <p className="xcard-ribbon">
              <span>{t.ribbon}</span>
            </p>
          </div>
          <button type="button" className="xcard-play" onClick={close}>
            {t.play}
          </button>
        </div>
        <div className="xcard-garland" aria-hidden="true">
          <span className="xcard-bauble" style={units({ x: 52, y: 66, swing: 1 })}>
            <img src={piece('bauble-purple')} alt="" draggable={false} />
          </span>
          <span className="xcard-bauble" style={units({ x: 392, y: 48, swing: -1 })}>
            <img src={piece('bauble-orange')} alt="" draggable={false} />
          </span>
          <img className="xcard-boughs" src={piece('garland')} alt="" draggable={false} />
        </div>
      </div>
      <button type="button" className="xcard-close" onClick={close} aria-label={t.close}>
        <X size={22} aria-hidden="true" />
      </button>
    </dialog>
  );
}
