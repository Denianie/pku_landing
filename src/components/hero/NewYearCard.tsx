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
import { makeShell, isOver, type Bloom, type Shell } from '@/features/hero/fireworks';
import { seeded } from '@/features/hero/random';
import { art, CAST, YEAR_BALLOONS } from './cardArt';
import { drawShell } from './fireworksCanvas';
import { letteringOf } from './lettering';
import { partyFile } from './propsAtlas';
import { onVisitorRest } from './visitor';
import '@/styles/newyear-card.css';

const units = (v: Record<string, number>) =>
  Object.fromEntries(Object.entries(v).map(([k, n]) => [`--${k}`, n])) as CSSProperties;

/** «¡Feliz Año Nuevo!», hand-lettered for the site (scripts/lettering.ts); a brush writes it. */
function Lettering({ locale }: { locale: 'es' | 'en' }) {
  const id = useId();
  const { box, lines } = useMemo(() => letteringOf(locale), [locale]);
  const [x, y, w, h] = box;
  return (
    <svg
      className="ncard-letters"
      viewBox={`${x - 23} ${y - 23} ${w + 46} ${h + 59}`}
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`${id}ink`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff0ad" />
          <stop offset="0.5" stopColor="#ffc93a" />
          <stop offset="1" stopColor="#f29417" />
        </linearGradient>
        <mask
          id={`${id}pen`}
          maskUnits="userSpaceOnUse"
          x={x - 60}
          y={y - 60}
          width={w + 120}
          height={h + 130}
        >
          <g className="ncard-brush">
            {lines.map((l) =>
              l.pen.map((p) => (
                <path
                  key={p.at}
                  d={p.d}
                  transform={l.move}
                  className="ncard-pen"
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
            className={`ncard-${layer}`}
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

/**
 * The fireworks over the group: the stage's own (features/hero/fireworks.ts), small, on the card's sky.
 * They pause when nobody is there; with reduced motion, three in bloom, still.
 */
function useFireworks(ref: React.RefObject<HTMLCanvasElement | null>, reduced: boolean) {
  useEffect(() => {
    const canvas = ref.current;
    const g = canvas?.getContext('2d');
    if (!canvas || !g) return;
    /** Its space: the sky is 720 × 500 of the stage's design px. */
    const [W, H] = [720, 500];
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const rnd = seeded(365);
    let shells: Shell[] = [];
    let raf = 0;
    let prev = 0;
    let t = 0;
    let next = 0.55;
    let n = 0;
    let resting = false;
    const spots: [number, number, Bloom, number][] = [
      [118, 176, 'peony', 98],
      [606, 168, 'ring', 98],
      [366, 118, 'willow', 104],
      [64, 262, 'star', 74],
      [662, 268, 'peony', 80],
      [236, 110, 'ring', 84],
      [500, 108, 'star', 82],
    ];
    const send = (i: number) => {
      const [x, y, bloom, size] = spots[i % spots.length]!;
      shells.push(
        makeShell({ x, y, bloom, size, from: { x: x + 20, y: 440 }, rise: 0.6, density: 0.8 }, rnd),
      );
    };
    const draw = () => {
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) Object.assign(canvas, { width: w, height: h });
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, w, h);
      g.setTransform(Math.max(w / W, h / H), 0, 0, Math.max(w / W, h / H), 0, 0);
      for (const s of shells) drawShell(g, s);
    };
    if (reduced) {
      [0, 1, 2].forEach(send);
      shells.forEach((s) => (s.age = s.rise + 0.55));
      // (it has no size until the dialog opens)
      const ro = new ResizeObserver(draw);
      ro.observe(canvas);
      return () => ro.disconnect();
    }
    const frame = (now: number) => {
      raf = 0;
      const dt = prev ? Math.min(0.05, (now - prev) / 1000) : 1 / 60;
      prev = now;
      t += dt;
      for (const s of shells) s.age += dt;
      shells = shells.filter((s) => !isOver(s));
      if (!resting && t > next) {
        send(n++);
        next = t + (n < 3 ? 0.22 : 1.15);
      }
      draw();
      if (shells.length || !resting) raf = requestAnimationFrame(frame);
    };
    const wake = () => {
      if (raf) return;
      prev = 0;
      raf = requestAnimationFrame(frame);
    };
    const offRest = onVisitorRest((r) => {
      resting = r;
      if (!r) wake();
    });
    wake();
    return () => {
      cancelAnimationFrame(raf);
      offRest();
    };
  }, [ref, reduced]);
}

/** Marks the words between asterisks of a message. */
const marked = (text: string) =>
  text.split('*').map((part, i) => (i % 2 ? <strong key={i}>{part}</strong> : part));

/**
 * The New Year card (2026-12-30, after the Christmas one, the owner's idea): opens on entering the page
 * and closes with its button, the cross, Esc or a tap outside. A native modal dialog: it holds the
 * focus and the rest of the page is inert. All its motion is a few seconds of entrance, plus the
 * fireworks, which rest with the stage (visitor.ts); with reduced motion it is simply there.
 */
export function NewYearCard() {
  const t = useT().greeting;
  const locale = useLocale();
  const reduced = useReducedMotion();
  const open = useUi((s) => s.panel === 'greeting');
  const [gone, setGone] = useState(false);
  const ref = useRef<HTMLDialogElement>(null);
  const sky = useRef<HTMLCanvasElement>(null);
  useFireworks(sky, reduced);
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
    // leaves (newyear-card.css) and only then goes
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

  if (gone) return null;
  return (
    <dialog
      ref={ref}
      className="ncard"
      tabIndex={-1}
      aria-labelledby={titleId}
      aria-describedby={textId}
      data-still={reduced || undefined}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (!(e.target as HTMLElement).closest('.ncard-paper, .ncard-year')) close();
      }}
    >
      <div className="ncard-body">
        <div className="ncard-paper">
          <div className="ncard-scene" aria-hidden="true">
            <div className="ncard-sky">
              <canvas ref={sky} className="ncard-fireworks" />
              {/* the balloons' strings, held by the group */}
              <svg className="ncard-strings" viewBox="0 0 440 306">
                {YEAR_BALLOONS.map((b, i) => (
                  <path
                    key={i}
                    d={`M${b.x + b.turn * -1.2} ${b.y + 104}Q${(b.x + 222) / 2 - b.turn} ${b.y + 190} 224 300`}
                  />
                ))}
              </svg>
              <div className="ncard-cast">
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
            <svg className="ncard-hill" viewBox="0 0 440 92" preserveAspectRatio="none">
              <path
                d="M0 30C44 8 92 12 136 28s84 20 126 6 78-26 116-22 46 12 62 20v60H0Z"
                fill="#24125a"
              />
              <path
                className="ncard-ridge"
                d="M0 30C44 8 92 12 136 28s84 20 126 6 78-26 116-22 46 12 62 20"
              />
            </svg>
          </div>
          <h2 id={titleId} className="ncard-title">
            <span className="sr-only">{t.title}</span>
            <Lettering locale={locale} />
          </h2>
          <div id={textId} className="ncard-text">
            <p className="ncard-wish">{marked(t.wish)}</p>
            <p className="ncard-ribbon">
              <span>{t.ribbon}</span>
            </p>
          </div>
          <button type="button" className="ncard-play" onClick={close}>
            {t.play}
          </button>
        </div>
        <div className="ncard-year" aria-hidden="true">
          {YEAR_BALLOONS.map((b, i) => (
            <img
              key={i}
              src={partyFile(`digit-${b.digit}`)}
              alt=""
              draggable={false}
              style={units({ x: b.x, y: b.y, turn: b.turn, i })}
            />
          ))}
        </div>
      </div>
      <button type="button" className="ncard-close" onClick={close} aria-label={t.close}>
        <X size={22} aria-hidden="true" />
      </button>
    </dialog>
  );
}
