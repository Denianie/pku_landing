/**
 * Chooses the draft engine weights on a VALIDATION window only (never on the reported test window):
 *
 *   npx tsx --tsconfig tsconfig.node.json scripts/tune-draft-weights.ts
 *
 * Train < VALID_FROM, score the grid on [VALID_FROM, TEST_FROM); the winner is then measured once
 * on games ≥ TEST_FROM by `npm run build:draft`. Roles are re-learned from the training games.
 */
import data from '@/data/draft-data.json';
import { WEIGHTS } from '@/features/draft/engine';
import type { DraftData } from '@/features/draft/types';
import { backtest } from './build-draft-data';

const VALID_FROM = '2025-09-01';
const TEST_FROM = '2026-03-01';
const full = data as unknown as DraftData;
const W = WEIGHTS as unknown as Record<string, number>;
const original = { ...W };

const rows: {
  role: number;
  syn: number;
  answer: number;
  kit: number;
  top5: number;
  resp: number;
}[] = [];
for (const role of [1, 2, 3])
  for (const syn of [0.5, 1, 1.5])
    for (const answer of [0.25, 0.75])
      for (const kit of [0.3, 0.9]) {
        Object.assign(W, original, { role, syn, answer, kit });
        const b = backtest(full, VALID_FROM, TEST_FROM)!;
        rows.push({ role, syn, answer, kit, top5: b.completeTop5.model, resp: b.response.model });
        console.log(JSON.stringify(rows.at(-1)));
      }
Object.assign(W, original);
rows.sort((a, b) => b.top5 - a.top5);
console.log(
  'validation games',
  backtest(full, VALID_FROM, TEST_FROM)!.testGames,
  '| popularity top5',
  backtest(full, VALID_FROM, TEST_FROM)!.completeTop5.popularity,
);
for (const r of rows.slice(0, 8)) console.log(JSON.stringify(r));
const cur = rows.find(
  (r) =>
    r.role === original.role &&
    r.syn === original.syn &&
    r.answer === original.answer &&
    r.kit === original.kit,
);
console.log('current weights on validation:', JSON.stringify(cur));
