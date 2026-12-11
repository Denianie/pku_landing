import { memo, useEffect, useLayoutEffect, useRef } from 'react';
import { reelPosition, type ReelPlan, type Timeline } from '@/features/animation-engine/timeline';
import type { ReelView } from '@/features/animation-engine/AnimationEngine';
import {
  createCell,
  onArtReady,
  paintCell,
  artUrl,
  type CellRefs,
} from '@/features/asset-manager/AssetManager';
import { hashString } from '@/features/team-generator/SeededRandomGenerator';
import { animationEngine, reelContent } from '@/services/engines';
import { catalog } from '@/services/data';
import { BLUR_LEVELS, lowPower } from './reelEffects';
import type { TeamId } from '@/types/domain';

const CELLS = 3;
/**
 * The glass comes down over the reel shortly before it lands (at most 0.32 s, or 40 % of the
 * slow-down), so the slow-down stays visible and the landing itself stays hidden.
 */
const CAP_LEAD = 0.32;
const capDropAt = (p: ReelPlan) =>
  reelPosition(p, p.stopAt - Math.min(CAP_LEAD, 0.4 * (p.stopAt - p.decelStart)));
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

interface Props {
  reel: number;
  team: TeamId;
  /** Shown when not spinning. */
  displayId: string | null;
  emptyGlyph: string;
}

/**
 * One vertical reel. A virtual infinite strip: cell index i sits at y = (position − i) · H.
 * Only 3 DOM cells exist; they're recycled (index mod 3) and repainted only when their index
 * changes. Every frame touches transform only (+ a quantised blur level), never React state.
 */
export const PokemonReel = memo(function PokemonReel({ reel, team, displayId, emptyGlyph }: Props) {
  const stripRef = useRef<HTMLDivElement>(null);
  const cellRefs = useRef<(HTMLDivElement | null)[]>([]);
  const cells = useRef<CellRefs[]>([]);
  const indexOf = useRef<number[]>(Array(CELLS).fill(Number.NaN));
  const plan = useRef<ReelPlan | null>(null);
  const spinning = useRef(false);
  const landed = useRef(false);
  const capped = useRef(false);
  const dropAt = useRef(Infinity);
  const blurLevel = useRef(0);
  const height = useRef(0);
  const displayRef = useRef(displayId);
  displayRef.current = displayId;

  useIsoLayoutEffect(() => {
    cells.current = cellRefs.current.map((el) => createCell(el!));
    const strip = stripRef.current!;
    // Height comes from ResizeObserver (async, no forced layout during hydration); begin() reads it
    // synchronously only if a spin starts before the first observation.
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(([entry]) => {
            if (entry) height.current = entry.contentRect.height;
          })
        : null;
    ro?.observe(strip);
    // Sibling inside the reel window (rendered by ReelSlot); driven here, without React state.
    const cap = strip.parentElement?.querySelector<HTMLElement>('.reel-cap') ?? null;
    const setCap = (phase: 'lift' | 'drop' | null, delay = 0) => {
      if (!cap) return;
      if (phase) cap.dataset.phase = phase;
      else delete cap.dataset.phase;
      cap.style.setProperty('--cap-delay', `${delay.toFixed(3)}s`);
    };

    const contentAt = (i: number): string | null => {
      const p = plan.current;
      if (i === 0) return reelContent.previous[reel] ?? null;
      if (p && i === p.distance) return reelContent.targets[reel] ?? null;
      const pool = reelContent.filler[team];
      if (!pool.length) return null;
      // Deterministic, varied filler — and never the target right next to the landing cell.
      let id = pool[hashString(`${reel}:${i}`) % pool.length]!;
      if (
        p &&
        Math.abs(i - p.distance) === 1 &&
        id === reelContent.targets[reel] &&
        pool.length > 1
      ) {
        id = pool[(pool.indexOf(id) + 1) % pool.length]!;
      }
      return id;
    };

    const place = (position: number) => {
      const base = Math.floor(position);
      const frac = position - base;
      const h = height.current;
      for (let k = 0; k < CELLS; k++) {
        const i = base + k;
        const slotNo = ((i % CELLS) + CELLS) % CELLS;
        const el = cellRefs.current[slotNo]!;
        if (indexOf.current[slotNo] !== i) {
          indexOf.current[slotNo] = i;
          const id = contentAt(i);
          // Light spin variant while moving; the landed cell sharpens on stop (see frame()).
          paintCell(cells.current[slotNo]!, id ? catalog.get(id) : null, emptyGlyph, {
            variant: 'spin',
          });
        }
        el.style.transform = `translate3d(0, ${((frac - k) * h).toFixed(2)}px, 0)`;
      }
    };

    const setBlur = (velocity: number) => {
      // Moderate motion blur, quantised to a few levels so the filter rarely changes.
      const max = lowPower ? 1 : 3;
      const level = Math.min(max, Math.floor(Math.abs(velocity) / 5));
      if (level === blurLevel.current) return;
      blurLevel.current = level;
      stripRef.current!.style.filter = BLUR_LEVELS[level] ?? '';
    };

    const showStatic = (id: string | null) => {
      indexOf.current = Array(CELLS).fill(Number.NaN);
      for (let k = 0; k < CELLS; k++) {
        const el = cellRefs.current[k]!;
        el.hidden = k !== 0;
        el.style.transform = 'translate3d(0,0,0)';
      }
      paintCell(cells.current[0]!, id ? catalog.get(id) : null, emptyGlyph);
      setBlur(0);
    };

    const view: ReelView = {
      begin(p: ReelPlan | null, style: Timeline['style']) {
        plan.current = p;
        if (!p || style !== 'motion') {
          spinning.current = false;
          setCap(null);
          return;
        }
        spinning.current = true;
        landed.current = false;
        capped.current = false;
        dropAt.current = capDropAt(p);
        // The glasses go up as each reel starts (the cascade of the timeline).
        setCap('lift', p.startAt);
        if (!height.current) height.current = stripRef.current!.clientHeight;
        for (const el of cellRefs.current) el!.hidden = false;
        indexOf.current = Array(CELLS).fill(Number.NaN);
        place(0);
      },
      frame(position, velocity) {
        if (!spinning.current) return;
        place(position);
        setBlur(velocity);
        const p = plan.current;
        if (p && !capped.current && position >= dropAt.current) {
          capped.current = true;
          setCap('drop');
        }
        if (p && !landed.current && position === p.distance) {
          // The reel has stopped on its target: swap to the crisp artwork ("recover sharpness").
          landed.current = true;
          const id = reelContent.targets[reel];
          const slotNo = p.distance % CELLS;
          paintCell(cells.current[slotNo]!, id ? catalog.get(id) : null, emptyGlyph);
          // The two off-window cells are no longer needed: drop their composited layers now so the
          // reveal that follows re-rasters one image per reel, not three.
          for (let k = 0; k < CELLS; k++) if (k !== slotNo) cellRefs.current[k]!.hidden = true;
        }
      },
      settle() {
        spinning.current = false;
        plan.current = null;
        setCap(null);
        showStatic(reelContent.targets[reel] ?? displayRef.current);
      },
      reset() {
        spinning.current = false;
        plan.current = null;
        setCap(null);
        showStatic(displayRef.current);
      },
      warm() {
        if (spinning.current) return;
        // Paint the two off-window cells with filler content (clipped by the window, so invisible),
        // force style/layout once, then restore. Exercises the same code + style paths as a spin.
        const pool = reelContent.filler[team].length
          ? reelContent.filler[team]
          : catalog.enabled().map((p) => p.id);
        for (let k = 1; k < CELLS; k++) {
          const el = cellRefs.current[k]!;
          el.hidden = false;
          el.style.transform = `translate3d(0, ${-k * 100}%, 0)`;
          const id = pool[hashString(`warm:${reel}:${k}`) % Math.max(1, pool.length)];
          paintCell(cells.current[k]!, id ? catalog.get(id) : null, emptyGlyph, {
            load: false,
            variant: 'spin',
          });
        }
        stripRef.current!.getBoundingClientRect();
        requestAnimationFrame(() => {
          if (spinning.current) return;
          for (let k = 1; k < CELLS; k++) cellRefs.current[k]!.hidden = true;
          indexOf.current = Array(CELLS).fill(Number.NaN);
        });
      },
    };
    showStatic(displayRef.current);
    const detach = animationEngine.attach(reel, view);
    return () => {
      detach();
      ro?.disconnect();
    };
  }, [reel, team, emptyGlyph]);

  // Outside of spins (swap, restore, idle), repaint whenever the displayed Pokémon changes.
  useEffect(() => {
    if (spinning.current) return;
    const c = cells.current[0];
    if (!c) return;
    for (let k = 0; k < CELLS; k++) {
      const el = cellRefs.current[k];
      if (!el) continue;
      el.hidden = k !== 0;
      el.style.transform = 'translate3d(0,0,0)';
    }
    indexOf.current = Array(CELLS).fill(Number.NaN);
    paintCell(c, displayId ? catalog.get(displayId) : null, emptyGlyph);
  }, [displayId, emptyGlyph]);

  // A settled card showing the emblem fallback switches to the artwork as soon as it is decoded.
  useEffect(
    () =>
      onArtReady((url) => {
        if (spinning.current || !displayRef.current) return;
        const p = catalog.get(displayRef.current);
        if (p && (artUrl(p, 'thumb') === url || artUrl(p, 'spin') === url) && cells.current[0])
          paintCell(cells.current[0], p, emptyGlyph);
      }),
    [emptyGlyph],
  );

  return (
    <div className="reel-strip" ref={stripRef} aria-hidden="true">
      {Array.from({ length: CELLS }, (_, k) => (
        <div
          key={k}
          className="reel-cell"
          ref={(el) => {
            cellRefs.current[k] = el;
          }}
          hidden={k !== 0}
        />
      ))}
    </div>
  );
});
