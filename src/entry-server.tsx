import { renderToString } from 'react-dom/server';
import { App } from './App';

/** Static prerender of the idle landing (Spanish, no saved state): indexable, fast first paint. */
export function render(): string {
  return renderToString(<App />);
}
