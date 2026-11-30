/**
 * Parses the Liquipedia cache (scripts/fetch-tournament-history.ts) into one compact dataset of
 * every recorded Pokémon UNITE tournament game since launch:
 *
 *   src/data/history/tournament-games.json   (build-time only — never imported by the app)
 *
 *   npm run build:tournaments
 *
 * A game counts only if both teams have 5 recognised picks. Liquipedia names are mapped to catalog
 * ids (aliases below); unknown names are reported and the game is dropped. Dates come from the
 * match's |date=; when missing, the tournament's end date is used and the game is flagged.
 * Duplicate games (same date, same 10 picks, same winner) are kept once.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { PokemonCatalog } from '../src/types/domain';

const cacheDir = resolve('assets-src/liquipedia/pages');
const outDir = resolve('src/data/history');
const LAUNCH = '2021-07-21';

interface CachedPage {
  pageid: number;
  title: string;
  revid: number;
  content: string;
}

export interface HistoryTournament {
  title: string;
  name: string;
  tier: number | null;
  type: string | null;
  country: string | null;
  startDate: string | null;
  endDate: string | null;
  url: string;
}

/** Compact game row. a/b = picks of team 1/2; ab/bb = bans; w = winner (1, 2 or 0 = unknown). */
export interface HistoryGame {
  d: string;
  /** 1 when the date is the tournament end date (match date missing). */
  approx?: 1;
  t: number;
  a: string[];
  b: string[];
  ab: string[];
  bb: string[];
  w: 0 | 1 | 2;
}

export const ALIASES: Record<string, string> = {
  mime: 'mr-mime',
  mrmime: 'mr-mime',
  hooh: 'ho-oh',
  charizardx: 'mega-charizard-x',
  mcharizardx: 'mega-charizard-x',
  megacharizardx: 'mega-charizard-x',
  charizardy: 'mega-charizard-y',
  mcharizardy: 'mega-charizard-y',
  megacharizardy: 'mega-charizard-y',
  mgyarados: 'mega-gyarados',
  megagyarados: 'mega-gyarados',
  mlucario: 'mega-lucario',
  megalucario: 'mega-lucario',
  ninetales: 'alolan-ninetales',
  raichu: 'alolan-raichu',
  rapidash: 'galarian-rapidash',
  mewtwox: 'mewtwo-x',
  mewtwoy: 'mewtwo-y',
  scyther: 'scizor',
};

const MONTHS = [
  'january',
  'february',
  'march',
  'april',
  'may',
  'june',
  'july',
  'august',
  'september',
  'october',
  'november',
  'december',
];

/** Index of the "}}" closing the template that opens at `start` ("{{"); -1 if unbalanced. */
export function templateEnd(s: string, start: number): number {
  let depth = 0;
  for (let k = start; k < s.length - 1; k++) {
    if (s[k] === '{' && s[k + 1] === '{') {
      depth++;
      k++;
    } else if (s[k] === '}' && s[k + 1] === '}') {
      depth--;
      k++;
      if (depth === 0) return k + 1;
    }
  }
  return -1;
}

/** Top-level |key=value params of a template body (nested {{…}} and [[…]] kept intact). */
export function templateParams(body: string): Record<string, string> {
  const parts: string[] = [];
  let depth = 0;
  let cur = '';
  for (let k = 0; k < body.length; k++) {
    const c = body[k]!;
    const n = body[k + 1];
    if ((c === '{' && n === '{') || (c === '[' && n === '[')) {
      depth++;
      cur += c + n;
      k++;
      continue;
    }
    if ((c === '}' && n === '}') || (c === ']' && n === ']')) {
      depth--;
      cur += c + n;
      k++;
      continue;
    }
    if (c === '|' && depth === 0) {
      parts.push(cur);
      cur = '';
      continue;
    }
    cur += c;
  }
  parts.push(cur);
  const out: Record<string, string> = {};
  for (const p of parts.slice(1)) {
    const eq = p.indexOf('=');
    if (eq < 0) continue;
    out[p.slice(0, eq).trim()] = p
      .slice(eq + 1)
      .replace(/<!--[\s\S]*?-->/g, '')
      .trim();
  }
  return out;
}

/** "June 12, 2026 - 10:00 {{Abbr/PDT}}" | "2024-08-16" → "YYYY-MM-DD" (null if unparseable). */
export function parseDate(raw: string | undefined): string | null {
  if (!raw) return null;
  const s = raw
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\{\{[^}]*\}\}/g, '')
    .split(' - ')[0]!
    .trim();
  const iso = s.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (iso) return iso[2] === '00' || iso[3] === '00' ? null : `${iso[1]}-${iso[2]}-${iso[3]}`;
  const us = s.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})/);
  const eu = s.match(/^(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})/);
  const [month, day, year] = us ? [us[1]!, us[2]!, us[3]!] : eu ? [eu[2]!, eu[1]!, eu[3]!] : [];
  if (!month) return null;
  const m = MONTHS.indexOf(month.toLowerCase());
  if (m < 0) return null;
  return `${year}-${String(m + 1).padStart(2, '0')}-${day!.padStart(2, '0')}`;
}

function main() {
  if (!existsSync(cacheDir)) {
    console.error('✗ No Liquipedia cache. Run `npm run fetch:tournaments` first.');
    process.exit(1);
  }
  const catalog = JSON.parse(
    readFileSync(resolve('src/data/pokemon.json'), 'utf8'),
  ) as PokemonCatalog;
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const byNorm = new Map(catalog.pokemon.map((p) => [norm(p.id), p.id]));
  const toId = (name: string): string | null => {
    const n = norm(name);
    return ALIASES[n] ?? byNorm.get(n) ?? null;
  };

  const pages = readdirSync(cacheDir).map(
    (f) => JSON.parse(readFileSync(join(cacheDir, f), 'utf8')) as CachedPage,
  );
  const byTitle = new Map(pages.map((p) => [p.title, p]));

  // Tournament roots: nearest ancestor (or the page itself) with an {{Infobox league}}.
  const tournaments: HistoryTournament[] = [];
  const tIndex = new Map<string, number>();
  const rootOf = (title: string): number => {
    const parts = title.split('/');
    for (let i = parts.length; i >= 1; i--) {
      const t = parts.slice(0, i).join('/');
      const page = byTitle.get(t);
      const at = page?.content.indexOf('{{Infobox league') ?? -1;
      if (!page || at < 0) continue;
      if (tIndex.has(t)) return tIndex.get(t)!;
      const P = templateParams(page.content.slice(at + 2, templateEnd(page.content, at) - 2));
      const tier = Number.parseInt(P.liquipediatier ?? '', 10);
      tournaments.push({
        title: t,
        name: P.name || t,
        tier: Number.isFinite(tier) ? tier : null,
        type: P.type || null,
        country: P.country || null,
        startDate: parseDate(P.sdate),
        endDate: parseDate(P.edate) ?? parseDate(P.date),
        url: `https://liquipedia.net/pokemon/${t.replace(/ /g, '_')}`,
      });
      tIndex.set(t, tournaments.length - 1);
      return tournaments.length - 1;
    }
    return -1;
  };

  const games: HistoryGame[] = [];
  const seen = new Set<string>();
  const unknown = new Map<string, number>();
  let partial = 0;
  let duplicates = 0;
  let undated = 0;
  for (const page of pages) {
    const s = page.content;
    if (!/\|\s*t1h1\s*=\s*[A-Za-z]/.test(s)) continue;
    // Walk {{Map}} templates; the match date is the last |date= seen before the map.
    let lastDate: string | null = null;
    const dateRe = /\|\s*date\s*=([^|\n]*)/g;
    const dates: { at: number; value: string | null }[] = [];
    for (const m of s.matchAll(dateRe)) dates.push({ at: m.index!, value: parseDate(m[1]) });
    let di = 0;
    let i = 0;
    while ((i = s.indexOf('{{Map', i)) >= 0) {
      const end = templateEnd(s, i);
      if (end < 0) break;
      while (di < dates.length && dates[di]!.at < i) lastDate = dates[di++]!.value ?? lastDate;
      const P = templateParams(s.slice(i + 2, end - 2));
      i = end;
      const pick = (team: 1 | 2, kind: 'h' | 'b', n: number) =>
        Array.from({ length: n }, (_, k) => P[`t${team}${kind}${k + 1}`] ?? '').filter(Boolean);
      const rawA = pick(1, 'h', 5);
      const rawB = pick(2, 'h', 5);
      if (!rawA.length && !rawB.length) continue;
      if (rawA.length < 5 || rawB.length < 5) {
        partial++;
        continue;
      }
      const mapIds = (names: string[]) =>
        names.map((n) => {
          const id = toId(n);
          if (!id) unknown.set(n.toLowerCase(), (unknown.get(n.toLowerCase()) ?? 0) + 1);
          return id;
        });
      const a = mapIds(rawA);
      const b = mapIds(rawB);
      if (a.includes(null) || b.includes(null)) continue;
      const t = rootOf(page.title);
      const tour = t >= 0 ? tournaments[t] : undefined;
      let d = lastDate;
      let approx = false;
      if (!d) {
        d = tour?.endDate ?? tour?.startDate ?? null;
        approx = true;
      }
      if (!d) {
        undated++;
        continue;
      }
      if (d < LAUNCH) continue;
      const w = P.winner === '1' ? 1 : P.winner === '2' ? 2 : 0;
      const ab = mapIds(pick(1, 'b', 5)).filter((x): x is string => !!x);
      const bb = mapIds(pick(2, 'b', 5)).filter((x): x is string => !!x);
      const key = `${d}|${[...a].sort().join(',')}|${[...b].sort().join(',')}|${w}`;
      if (seen.has(key)) {
        duplicates++;
        continue;
      }
      seen.add(key);
      games.push({
        d,
        ...(approx ? { approx: 1 as const } : {}),
        t,
        a: a as string[],
        b: b as string[],
        ab,
        bb,
        w,
      });
    }
  }
  games.sort((x, y) => x.d.localeCompare(y.d) || x.t - y.t);

  mkdirSync(outDir, { recursive: true });
  const perYear: Record<string, number> = {};
  for (const g of games) perYear[g.d.slice(0, 4)] = (perYear[g.d.slice(0, 4)] ?? 0) + 1;
  const out = {
    generatedAt: new Date().toISOString().slice(0, 10),
    source: 'Liquipedia Pokémon wiki (https://liquipedia.net/pokemon/) — CC-BY-SA 3.0',
    method:
      'Every {{Map}} with 5+5 picks on pages that embed Template:Map; tournament metadata from the nearest {{Infobox league}}.',
    firstGame: games[0]?.d ?? null,
    lastGame: games.at(-1)?.d ?? null,
    perYear,
    dropped: {
      partialPicks: partial,
      duplicates,
      undated,
      unknownNames: Object.fromEntries(unknown),
    },
    tournaments,
    games,
  };
  writeFileSync(join(outDir, 'tournament-games.json'), `${JSON.stringify(out)}\n`);
  console.log(
    `✓ ${games.length} games (${out.firstGame} → ${out.lastGame}) from ${tournaments.length} tournaments`,
  );
  console.log('  per year:', perYear);
  console.log(
    `  dropped: ${partial} partial, ${duplicates} duplicates, ${undated} undated; ` +
      `approximate dates: ${games.filter((g) => g.approx).length}`,
  );
  if (unknown.size) console.warn('! unknown names:', Object.fromEntries(unknown));
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
