import {
  Component,
  Suspense,
  lazy,
  useEffect,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from 'react';

/**
 * A prerendered section header whose heavy body (a lazy chunk) loads when the section nears the
 * viewport, when its hash is opened, or on the button. On its own page (`page`) it is the page's
 * h1 and starts loading right away. Failed downloads offer a retry.
 */
export function LazySection({
  id,
  titleId,
  labels,
  icon,
  load,
  page = false,
}: {
  id: string;
  titleId: string;
  labels: {
    eyebrow: string;
    title: string;
    lead: string;
    openLabel: string;
    loading: string;
    loadError: string;
    retry: string;
  };
  icon: ReactNode;
  load: () => Promise<{ default: ComponentType }>;
  page?: boolean;
}) {
  // Closed on the server even on its own page: a lazy body cannot be prerendered (React would
  // switch that boundary to client rendering and report it). The page opens it on hydration.
  const [open, setOpen] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const ref = useRef<HTMLElement>(null);
  const Title = page ? 'h1' : 'h2';
  // A rejected lazy() stays rejected, so every retry gets a fresh one.
  const [Body, setBody] = useState(() => lazy(load));

  useEffect(() => {
    const fromHash = () => {
      if (page || window.location.hash === `#${id}`) setOpen(true);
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
  }, [id, page]);

  return (
    <section
      id={id}
      ref={ref}
      className="draft-section scroll-mt-4"
      data-page={page || undefined}
      aria-labelledby={titleId}
    >
      <header className="draft-head">
        <p className="draft-eyebrow">
          {icon}
          {labels.eyebrow}
        </p>
        <Title id={titleId} className="draft-title">
          {labels.title}
        </Title>
        <p className="draft-lead">{labels.lead}</p>
      </header>
      {open ? (
        <LoadBoundary
          key={attempt}
          message={labels.loadError}
          retry={labels.retry}
          onRetry={() => {
            setBody(() => lazy(load));
            setAttempt((n) => n + 1);
          }}
        >
          <Suspense fallback={<p className="draft-loading">{labels.loading}</p>}>
            <Body />
          </Suspense>
        </LoadBoundary>
      ) : page ? (
        <p className="draft-loading">{labels.loading}</p>
      ) : (
        <button type="button" className="draft-open" onClick={() => setOpen(true)}>
          {labels.openLabel}
        </button>
      )}
    </section>
  );
}

class LoadBoundary extends Component<
  { children: ReactNode; message: string; retry: string; onRetry: () => void },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <p className="draft-loading">
        {this.props.message}{' '}
        <button type="button" className="draft-link" onClick={this.props.onRetry}>
          {this.props.retry}
        </button>
      </p>
    );
  }
}
