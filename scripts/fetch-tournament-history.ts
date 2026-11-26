/**
 * Downloads the raw tournament match data (every pick, ban and winner) recorded on Liquipedia's
 * Pokémon wiki since Pokémon UNITE launched, into a local cache: assets-src/liquipedia/ (gitignored).
 *
 *   npm run fetch:tournaments            # incremental: only pages edited since the last run
 *   npm run fetch:tournaments -- --force # refetch everything
 *
 * Source: every page that embeds {{Map}} (one Map = one game) plus the tournament root pages that
 * carry the {{Infobox league}} (tier, dates, region). The wiki also hosts VGC/TCG events; those are
 * filtered out later by scripts/build-tournament-history.ts (only games with 5+5 UNITE picks count).
 *
 * Liquipedia API terms: ≤ 1 request every 2 s, gzip, identifying User-Agent. We wait 2.5 s and
 * batch 50 pages per request. Content is CC-BY-SA 3.0 — attribution in DATA_SOURCES.md.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const API = 'https://liquipedia.net/pokemon/api.php';
const UA = 'UNITE-Spin/0.1 (community fan tool; tournament statistics)';
const DELAY_MS = 2500;
const BATCH = 50;
const dir = resolve('assets-src/liquipedia');
const pagesDir = join(dir, 'pages');
const indexPath = join(dir, 'index.json');

export interface CachedPage {
  pageid: number;
  title: string;
  revid: number;
  timestamp: string;
  content: string;
}
interface IndexEntry {
  pageid: number;
  title: string;
  revid: number;
  kind: 'map' | 'root';
}

const force = process.argv.includes('--force');
let last = 0;
async function api(params: Record<string, string>): Promise<Record<string, unknown>> {
  const url = `${API}?${new URLSearchParams({ format: 'json', formatversion: '2', ...params })}`;
  for (let attempt = 0; attempt < 5; attempt++) {
    const wait = last + DELAY_MS - Date.now();
    if (wait > 0) await new Promise((r) => setTimeout(r, wait));
    last = Date.now();
    const res = await fetch(url, { headers: { 'User-Agent': UA, 'Accept-Encoding': 'gzip' } });
    if (res.status === 429 || res.status >= 500) {
      const backoff = 15_000 * (attempt + 1);
      console.warn(`! HTTP ${res.status}; retrying in ${backoff / 1000}s`);
      await new Promise((r) => setTimeout(r, backoff));
      continue;
    }
    if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);
    return (await res.json()) as Record<string, unknown>;
  }
  throw new Error(`Gave up after retries: ${url}`);
}

interface ApiPage {
  pageid?: number;
  title: string;
  lastrevid?: number;
  missing?: boolean;
  revisions?: { revid: number; timestamp: string; slots: { main: { content: string } } }[];
}

/** All pages embedding Template:Map, with their latest revision id (one cheap pass). */
async function listMapPages(): Promise<ApiPage[]> {
  const out: ApiPage[] = [];
  let cont: Record<string, string> = {};
  for (;;) {
    const d = await api({
      action: 'query',
      generator: 'embeddedin',
      geititle: 'Template:Map',
      geinamespace: '0',
      geilimit: '500',
      prop: 'info',
      ...cont,
    });
    const pages = ((d.query as { pages?: ApiPage[] } | undefined)?.pages ?? []) as ApiPage[];
    out.push(...pages);
    process.stdout.write(`\r  listed ${out.length} pages`);
    if (!d.continue) break;
    cont = d.continue as Record<string, string>;
  }
  process.stdout.write('\n');
  return out;
}

async function fetchContents(titles: string[]): Promise<ApiPage[]> {
  const out: ApiPage[] = [];
  for (let i = 0; i < titles.length; i += BATCH) {
    const chunk = titles.slice(i, i + BATCH);
    const d = await api({
      action: 'query',
      titles: chunk.join('|'),
      prop: 'revisions',
      rvprop: 'content|ids|timestamp',
      rvslots: 'main',
    });
    out.push(...(((d.query as { pages?: ApiPage[] } | undefined)?.pages ?? []) as ApiPage[]));
    process.stdout.write(`\r  fetched ${Math.min(i + BATCH, titles.length)}/${titles.length}`);
  }
  if (titles.length) process.stdout.write('\n');
  return out;
}

async function infoFor(titles: string[]): Promise<ApiPage[]> {
  const out: ApiPage[] = [];
  for (let i = 0; i < titles.length; i += BATCH) {
    const d = await api({
      action: 'query',
      titles: titles.slice(i, i + BATCH).join('|'),
      prop: 'info',
    });
    out.push(...(((d.query as { pages?: ApiPage[] } | undefined)?.pages ?? []) as ApiPage[]));
  }
  return out;
}

function save(p: ApiPage, kind: IndexEntry['kind'], index: Record<string, IndexEntry>) {
  const rev = p.revisions?.[0];
  if (!p.pageid || !rev) return;
  const page: CachedPage = {
    pageid: p.pageid,
    title: p.title,
    revid: rev.revid,
    timestamp: rev.timestamp,
    content: rev.slots.main.content,
  };
  writeFileSync(join(pagesDir, `${p.pageid}.json`), JSON.stringify(page));
  index[p.title] = { pageid: p.pageid, title: p.title, revid: rev.revid, kind };
}

/** "A/B/C" → ["A/B", "A"]: candidate tournament roots that hold the infobox. */
export function ancestors(title: string): string[] {
  const parts = title.split('/');
  const out: string[] = [];
  for (let i = parts.length - 1; i >= 1; i--) out.push(parts.slice(0, i).join('/'));
  return out;
}

const UNITE_PICK = /\|\s*t1h1\s*=\s*[A-Za-z]/;

async function main() {
  mkdirSync(pagesDir, { recursive: true });
  const index: Record<string, IndexEntry> =
    existsSync(indexPath) && !force ? JSON.parse(readFileSync(indexPath, 'utf8')) : {};

  console.log('Listing pages that embed {{Map}}…');
  const listed = await listMapPages();
  const stale = listed.filter((p) => force || index[p.title]?.revid !== p.lastrevid);
  console.log(`${listed.length} map pages; ${stale.length} new or edited since the last run.`);
  for (const p of await fetchContents(stale.map((p) => p.title))) save(p, 'map', index);

  // Roots: ancestors of pages that contain UNITE picks (VGC pages are skipped to save requests).
  const roots = new Set<string>();
  for (const e of Object.values(index)) {
    if (e.kind !== 'map') continue;
    const file = join(pagesDir, `${e.pageid}.json`);
    if (!existsSync(file)) continue;
    const page = JSON.parse(readFileSync(file, 'utf8')) as CachedPage;
    if (!UNITE_PICK.test(page.content)) continue;
    for (const a of ancestors(e.title)) roots.add(a);
  }
  const candidates = [...roots].filter((t) => !index[t] || index[t]!.kind === 'root');
  const info = await infoFor(candidates);
  const staleRoots = info
    .filter((p) => !p.missing && p.pageid && (force || index[p.title]?.revid !== p.lastrevid))
    .map((p) => p.title);
  console.log(`${candidates.length} tournament root pages; ${staleRoots.length} to (re)fetch.`);
  for (const p of await fetchContents(staleRoots)) save(p, 'root', index);

  writeFileSync(indexPath, JSON.stringify(index, null, 1));
  writeFileSync(
    join(dir, 'fetch-log.json'),
    JSON.stringify(
      {
        fetchedAt: new Date().toISOString(),
        mapPages: listed.length,
        refreshed: stale.length,
        roots: candidates.length,
      },
      null,
      1,
    ),
  );
  console.log('✓ Liquipedia cache updated:', dir);
}

await main();
