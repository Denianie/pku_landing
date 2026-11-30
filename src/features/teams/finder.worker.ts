/// <reference lib="webworker" />
import type { DraftData } from '@/features/draft/types';
import { prepare, search, type Prepared, type TeamQuery, type SearchOutput } from './finder';

/** The page hands over the (already loaded) draft data once; searches then run off the main thread. */
export type ToWorker =
  { type: 'init'; data: DraftData } | { type: 'search'; id: number; query: TeamQuery };
export type FromWorker =
  | { type: 'progress'; id: number; evaluated: number }
  | { type: 'done'; id: number; output: SearchOutput };

let prep: Prepared | null = null;
const post = (m: FromWorker) => (self as unknown as DedicatedWorkerGlobalScope).postMessage(m);

self.onmessage = (e: MessageEvent<ToWorker>) => {
  const m = e.data;
  if (m.type === 'init') {
    prep = prepare(m.data);
    return;
  }
  if (!prep) return;
  const output = search(m.query, prep, (evaluated) =>
    post({ type: 'progress', id: m.id, evaluated }),
  );
  post({ type: 'done', id: m.id, output });
};
