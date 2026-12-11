import { StrictMode, type ReactNode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource-variable/space-grotesk';
import './styles/index.css';
import { ErrorBoundary } from './components/feedback/ErrorBoundary';
import { registerServiceWorker } from './services/pwa';

/**
 * Starts one page. Production HTML is prerendered (scripts/prerender.ts): hydrate it instead of
 * rebuilding the DOM, which would force a second full style/layout pass on slow phones. The first
 * client render is deterministic (Spanish, default settings); saved state and language are applied
 * in effects. (dev serves the `<!--app-html-->` placeholder comment only: render instead.)
 */
export function mount(page: ReactNode): void {
  const root = document.getElementById('root')!;
  const tree = (
    <StrictMode>
      <ErrorBoundary>{page}</ErrorBoundary>
    </StrictMode>
  );
  if (root.firstElementChild) hydrateRoot(root, tree);
  else createRoot(root).render(tree);
  registerServiceWorker();
}
