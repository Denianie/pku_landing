/**
 * Downloads unite-db's public Pokémon dataset (moves, unlock/evolution levels, move types, build
 * lane labels) into assets-src/unitedb/pokemon.json (gitignored cache).
 *
 *   npm run fetch:unitedb
 *
 * One polite request with an identifying User-Agent. The previous cache is kept when the response
 * is not a plausible roster (network error, site change), so a bad day never wipes the kit data.
 * Source: https://unite-db.com (community site) — attribution in DATA_SOURCES.md.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const URL = 'https://unite-db.com/pokemon.json';
const UA = 'UNITE-Spin/0.1 (community fan tool; kit data)';
const dir = resolve('assets-src/unitedb');
const file = join(dir, 'pokemon.json');

async function main() {
  mkdirSync(dir, { recursive: true });
  let data: unknown;
  try {
    const res = await fetch(URL, { headers: { 'User-Agent': UA } });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    data = await res.json();
  } catch (e) {
    console.warn(`! unite-db fetch failed (${(e as Error).message}); keeping the cached copy.`);
    return;
  }
  const list = Array.isArray(data) ? data : [];
  const plausible =
    list.length >= 90 && list.every((x) => typeof x?.name === 'string' && Array.isArray(x?.skills));
  if (!plausible) {
    console.warn('! unite-db returned an unexpected shape; keeping the cached copy.');
    return;
  }
  const before = existsSync(file) ? readFileSync(file, 'utf8') : '';
  const after = JSON.stringify(list);
  if (before === after) {
    console.log(`✓ unite-db unchanged (${list.length} entries)`);
    return;
  }
  writeFileSync(file, after);
  console.log(`✓ unite-db updated: ${list.length} entries → ${file}`);
}

await main();
