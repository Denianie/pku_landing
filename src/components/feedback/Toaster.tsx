import { useUi } from '@/stores/uiStore';
import { useSpin } from '@/stores/spinStore';

/** Visual + screen-reader feedback (also the visual alternative to UI sounds). CSS-only motion. */
export function Toaster() {
  const toasts = useUi((s) => s.toasts);
  const announce = useSpin((s) => s.announce);
  return (
    <>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {announce}
      </div>
      <div
        className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] flex flex-col items-center gap-2 px-4"
        aria-live="polite"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`toast pointer-events-auto rounded-[12px] border px-4 py-2.5 text-[13px] font-medium shadow-lg ${
              toast.tone === 'error'
                ? 'border-error/50 bg-[#2a1215] text-[#fecaca]'
                : toast.tone === 'success'
                  ? 'border-success/40 bg-[#0f2418] text-[#bbf7d0]'
                  : 'border-line bg-surface text-ink'
            }`}
            role="status"
          >
            {toast.message}
          </div>
        ))}
      </div>
    </>
  );
}
