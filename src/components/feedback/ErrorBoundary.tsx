import { Component, type ErrorInfo, type ReactNode } from 'react';

interface State {
  error: Error | null;
}

/** Last-resort boundary. Text is bilingual because i18n state may be what failed. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[UNITE Spin] render error', error, info.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div
        role="alert"
        className="surface-light mx-auto flex min-h-[60svh] max-w-md flex-col items-center justify-center gap-4 px-6 text-center"
      >
        <p className="font-display text-xl font-semibold text-ink">
          La aplicación encontró un error inesperado.
        </p>
        <p className="text-sm text-ink-2">The app hit an unexpected error.</p>
        <button
          type="button"
          className="cta !min-h-[48px] !min-w-0 !px-6 !text-[14px]"
          onClick={() => window.location.reload()}
        >
          Recargar · Reload
        </button>
      </div>
    );
  }
}
