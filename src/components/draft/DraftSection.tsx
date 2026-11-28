import { Component, Suspense, lazy, useEffect, useRef, useState, type ReactNode } from 'react';
import { Swords } from 'lucide-react';
import { useT } from '@/hooks/useT';

const loadLab = () => import('./DraftLab');
const DraftLab = lazy(loadLab);

/**
 * Tournament draft section. Only this shell is in the main bundle and the prerendered HTML; the
 * simulator, its engine and its data (≈ 75 KB gzipped) load when the section nears the viewport,
 * when #draft is opened, or on the button.
 */
export function DraftSection() {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const fromHash = () => {
      if (window.location.hash === '#draft') setOpen(true);
    };
    fromHash();
    window.addEventListener('hashchange', fromHash);
    const el = ref.current;
    let io: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver === 'function') {
      io = new IntersectionObserver(
        (entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            setOpen(true);
            io?.disconnect();
          }
        },
        { rootMargin: '300px 0px' },
      );
      io.observe(el);
    }
    return () => {
      window.removeEventListener('hashchange', fromHash);
      io?.disconnect();
    };
  }, []);

  return (
    <section
      id="draft"
      ref={ref}
      className="draft-section scroll-mt-4"
      aria-labelledby="draft-title"
    >
      <header className="draft-head">
        <p className="draft-eyebrow">
          <Swords size={16} aria-hidden="true" />
          {t.draft.eyebrow}
        </p>
        <h2 id="draft-title" className="draft-title">
          {t.draft.title}
        </h2>
        <p className="draft-lead">{t.draft.lead}</p>
      </header>
      {open ? (
        <LoadBoundary key={attempt} onRetry={() => setAttempt((n) => n + 1)}>
          <Suspense fallback={<p className="draft-loading">{t.draft.loading}</p>}>
            <DraftLab />
          </Suspense>
        </LoadBoundary>
      ) : (
        <button type="button" className="draft-open" onClick={() => setOpen(true)}>
          {t.draft.open}
        </button>
      )}
    </section>
  );
}

/** A failed chunk download (offline, new deploy) shows a retry instead of breaking the page. */
class LoadBoundary extends Component<
  { children: ReactNode; onRetry: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return <RetryNote onRetry={this.props.onRetry} />;
  }
}

function RetryNote({ onRetry }: { onRetry: () => void }) {
  const t = useT();
  return (
    <p className="draft-loading">
      {t.draft.loadError}{' '}
      <button type="button" className="draft-link" onClick={onRetry}>
        {t.draft.retry}
      </button>
    </p>
  );
}
