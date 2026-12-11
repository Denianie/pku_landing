import { renderToString } from 'react-dom/server';
import { App } from './App';
import { TeamsPage } from './pages/TeamsPage';
import { DraftPage } from './pages/DraftPage';
import type { PageId } from './pages/routes';

/** Static prerender of each page as it first looks (Spanish, no saved state): indexable, fast first paint. */
export function render(page: PageId): string {
  if (page === 'teams') return renderToString(<TeamsPage />);
  if (page === 'draft') return renderToString(<DraftPage />);
  return renderToString(<App />);
}
