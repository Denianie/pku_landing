/**
 * Builds src/data/counters.json: how much each Pokémon counters each other one by kit mechanics,
 * for the team generator's «Enfrentamientos» balance criterion (docs/ALGORITHMS.md § Balance).
 *
 * The values are the tournament draft simulator's own kit rules (`kitCounter` in
 * src/features/draft/engine.ts) on each Pokémon's default unite-db build: reliable lockdown vs
 * mobile picks, aimed holds, anti-heal vs healing, dive vs immobile ranged carries, unstoppable vs
 * heavy CC, poke, lane bullies vs late scalers, peel and cleanse. Every rule there is backed by a
 * verbatim unite-db sentence (re-checked by build:draft). They describe mechanics, not results:
 * they cannot be validated against match outcomes with public data, and the UI never presents
 * them as a win prediction.
 *
 * Compact on purpose (it ships in the main data chunk): a dense n×n byte matrix, base64.
 *   value(i, j) = byte[i * n + j] / SCALE  =  how much ids[i] counters ids[j]
 *
 * Run: npm run build:counters (also part of npm run update:daily, after build:draft).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { kitCounter } from '@/features/draft/engine';
import type { DraftData } from '@/features/draft/types';

const SCALE = 50; // 0.02 resolution; 255 / 50 = 5.1 ≫ the largest pair value
const data = JSON.parse(readFileSync('src/data/draft-data.json', 'utf8')) as DraftData;
const ids = Object.keys(data.pokemon).sort();
const n = ids.length;
const bytes = new Uint8Array(n * n);
let max = 0;
let pairs = 0;
for (let i = 0; i < n; i++) {
  for (let j = 0; j < n; j++) {
    if (i === j) continue;
    const v = kitCounter(ids[i]!, [ids[j]!], data).value;
    if (v > 0) pairs++;
    max = Math.max(max, v);
    bytes[i * n + j] = Math.min(255, Math.round(v * SCALE));
  }
}

const out = {
  generatedAt: new Date().toISOString(),
  method:
    'kitCounter (src/features/draft/engine.ts) on default unite-db builds; value(i,j) = byte[i*n+j] / scale = how much ids[i] counters ids[j]. Kit mechanics, not a win prediction.',
  scale: SCALE,
  ids,
  value: Buffer.from(bytes).toString('base64'),
};
writeFileSync('src/data/counters.json', JSON.stringify(out) + '\n');
console.log(
  `counters.json: ${n} Pokémon, ${pairs} counter pairs of ${n * (n - 1)}, largest ${max.toFixed(2)}, ${JSON.stringify(out).length} bytes`,
);
