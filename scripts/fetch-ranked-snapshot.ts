/**
 * Reads the public UNITE API meta table (https://uniteapi.dev/en/meta — a weekly snapshot of ranked
 * pick/win/ban rates) with headless Chrome, because the table is rendered client-side.
 *
 *   npm run fetch:ranked              # prints the research file path when a NEW week is available
 *
 * Writes assets-src/uniteapi/ranked-<start>.json in the `update:stats` research format only when
 * the page's date range ends after every ranked snapshot already stored in src/data/meta. One page
 * load per run; identifying User-Agent. The site's robots.txt sets no content signal for this use.
 * Exit code 0 with "UNCHANGED" when there is nothing new; 2 when the page could not be read.
 */
import { chromium } from '@playwright/test';
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const PAGE = 'https://uniteapi.dev/en/meta';
const UA = 'Mozilla/5.0 (compatible; UNITE-Spin/0.1; community fan tool; weekly meta snapshot)';
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

/** "Nov 2, 2026" → "2026-11-02". */
export function isoDate(text: string): string | null {
  const m = text.trim().match(/^([A-Za-z]{3})[a-z]*\.?\s+(\d{1,2}),\s*(\d{4})$/);
  if (!m) return null;
  const month = MONTHS.indexOf(m[1]!.toLowerCase());
  if (month < 0) return null;
  return `${m[3]}-${String(month + 1).padStart(2, '0')}-${m[2]!.padStart(2, '0')}`;
}

/** Latest endDate of the ranked snapshots already in src/data/meta (archive included). */
function latestStoredEnd(): string {
  let latest = '';
  const walk = (d: string) => {
    for (const f of readdirSync(d)) {
      const p = join(d, f);
      if (statSync(p).isDirectory()) walk(p);
      else if (f.startsWith('ranked-') && f.endsWith('.json')) {
        const s = JSON.parse(readFileSync(p, 'utf8')) as { endDate?: string };
        if (s.endDate && s.endDate > latest) latest = s.endDate;
      }
    }
  };
  walk(resolve('src/data/meta'));
  return latest;
}

async function main() {
  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  let scraped: { header: string; rows: string[][] };
  try {
    const page = await browser.newPage({ userAgent: UA });
    // Ads keep the network busy: wait for the table itself, not for network idle.
    await page.goto(PAGE, { waitUntil: 'domcontentloaded', timeout: 60_000 });
    await page.waitForSelector('table tr:nth-child(20)', { timeout: 60_000 });
    scraped = await page.evaluate(() => {
      const h = document.body.innerText.match(/Data from[^\n]*/)?.[0] ?? '';
      const trs = [...document.querySelectorAll('table tr')].slice(1);
      return {
        header: h,
        rows: trs.map((tr) =>
          [...tr.querySelectorAll('td')].map((td) => (td as HTMLElement).innerText.trim()),
        ),
      };
    });
  } catch (e) {
    console.error(`✗ Could not read ${PAGE}: ${(e as Error).message}`);
    process.exitCode = 2;
    return;
  } finally {
    await browser.close();
  }
  const { header, rows } = scraped;

  const m = header.match(/Data from (.+?) to (.+?) \(([\d,]+) games analyzed\)/);
  const start = m ? isoDate(m[1]!) : null;
  const end = m ? isoDate(m[2]!) : null;
  if (!start || !end) {
    console.error(`✗ Unrecognised header: "${header}"`);
    process.exitCode = 2;
    return;
  }
  const stored = latestStoredEnd();
  if (end <= stored) {
    console.log(
      `UNCHANGED — page covers ${start} → ${end}; stored data already reaches ${stored}.`,
    );
    return;
  }
  const pct = (cell: string | undefined) => {
    const v = Number.parseFloat((cell ?? '').split('\n')[0]!.replace('%', ''));
    return Number.isFinite(v) ? v : null;
  };
  const parsed = rows
    .filter((r) => r.length >= 5)
    .map((r) => ({
      name: r[1]!.split('\n')[0]!,
      winRate: pct(r[2]),
      pickRate: pct(r[3]),
      banRate: pct(r[4]),
    }));
  if (parsed.length < 80) {
    console.error(`✗ Only ${parsed.length} rows parsed; refusing to import a partial table.`);
    process.exitCode = 2;
    return;
  }
  const research = {
    accessedAt: new Date().toISOString().slice(0, 10),
    ranked: {
      source: 'UNITE API (uniteapi.dev) — unofficial aggregator',
      url: PAGE,
      periodCovered: `${start} to ${end}`,
      rankTier: 'not stated on the page (all tiers shown by default)',
      sampleSize: Number(m![3]!.replace(/,/g, '')),
      gameVersion: null,
      methodology: `Read automatically by scripts/fetch-ranked-snapshot.ts from the public meta table (headless Chrome). Page header: "${header}". Rates are percentages as displayed; the "+/-" weekly deltas are ignored.`,
      limitations:
        'Unofficial aggregator; sampling and rank-tier mix are undocumented. Ban-rate denominator is undocumented (see DATA_SOURCES.md).',
      rows: parsed,
    },
    tournaments: [],
  };
  const dir = resolve('assets-src/uniteapi');
  mkdirSync(dir, { recursive: true });
  const out = join(dir, `ranked-${start}.json`);
  if (existsSync(out)) console.warn(`! overwriting ${out}`);
  writeFileSync(out, JSON.stringify(research, null, 1));
  console.log(`NEW ${start} ${end} ${out}`);
}

await main();
