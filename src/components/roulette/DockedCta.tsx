import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Shuffle } from 'lucide-react';
import { useSpin } from '@/stores/spinStore';
import { useT } from '@/hooks/useT';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useUi } from '@/stores/uiStore';

/**
 * When the in-flow CTA is below the fold (first load on laptops/phones), a docked copy sits at the
 * bottom of the viewport — thumb-reachable on mobile. Pressing it scrolls the full machine + CTA
 * into view and starts the spin; it disappears as soon as the real CTA is visible.
 */
export function DockedCta() {
  const t = useT();
  const reduced = useReducedMotion();
  const busy = useSpin((s) => s.busy);
  const hasResult = useSpin((s) => !!s.result);
  const spin = useSpin((s) => s.spin);
  const panelOpen = useUi((s) => s.panel !== null || s.cardActions !== null);
  const [below, setBelow] = useState(false);

  useEffect(() => {
    const anchor = document.getElementById('cta-anchor');
    if (!anchor || typeof IntersectionObserver === 'undefined') return;
    // The stage CTA counts as "in view" too: no docked copy while either real CTA is visible.
    const hero = document.getElementById('cta-hero');
    const seen = new Map<Element, { visible: boolean; below: boolean }>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries)
          seen.set(e.target, {
            visible: e.isIntersecting,
            below: e.boundingClientRect.top > 0,
          });
        const a = seen.get(anchor);
        const h = hero ? seen.get(hero) : undefined;
        setBelow(!!a && !a.visible && a.below && !h?.visible);
      },
      { threshold: 0.6 },
    );
    io.observe(anchor);
    if (hero) io.observe(hero);
    return () => io.disconnect();
  }, []);

  if (!below || panelOpen) return null;
  return createPortal(
    <div className="surface-light dock-wrap pointer-events-none fixed inset-x-0 bottom-0 z-30 flex justify-center px-4 pb-4 pt-8">
      <button
        type="button"
        className="cta cta-dock pointer-events-auto w-full max-w-[380px]"
        data-busy={busy}
        aria-disabled={busy}
        onClick={() => {
          document
            .getElementById('cta-anchor')
            ?.scrollIntoView({ block: 'end', behavior: reduced ? 'auto' : 'smooth' });
          if (!busy) void spin();
        }}
      >
        <Shuffle className="cta-icon" aria-hidden="true" />
        <span>{busy ? t.cta.generating : hasResult ? t.cta.again : t.cta.generate}</span>
      </button>
    </div>,
    document.body,
  );
}
