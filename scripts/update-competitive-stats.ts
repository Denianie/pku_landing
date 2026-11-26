/**
 * Converts a researched competitive dataset into versioned snapshot files.
 *
 *   npm run update:stats -- --from path/to/competitive.json --period 2026-10
 *
 * - The ranked dataset becomes src/data/meta/<period>/ranked-<source>-<start>.json
 * - Each tournament becomes src/data/tournaments/<bucket>/<slug>.json, where <bucket> is the
 *   reference period when the event ended within 75 days before / during it AND has ≥ 20 games;
 *   otherwise a half-year archive bucket (e.g. 2026-h1). Existing files are never overwritten
 *   unless --force is passed: snapshots are historical records.
 * Names are mapped to catalog ids; any unmatched name aborts the import.
 */
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import type {
  CompetitionType,
  CompetitiveSnapshot,
  CompetitiveStats,
  PokemonCatalog,
} from '../src/types/domain';

interface RankedRow {
  name: string;
  pickRate: number | null;
  winRate: number | null;
  banRate: number | null;
}
interface TournamentRow {
  name: string;
  picks: number | null;
  bans: number | null;
  wins: number | null;
  losses: number | null;
}
interface Research {
  accessedAt: string;
  ranked: {
    source: string;
    url: string;
    periodCovered: string;
    rankTier: string;
    sampleSize: number | null;
    gameVersion: string | null;
    methodology: string;
    limitations: string;
    rows: RankedRow[];
  } | null;
  tournaments: {
    name: string;
    url: string;
    tier: string;
    region: string;
    startDate: string;
    endDate: string;
    gamesPlayed: number | null;
    rows: TournamentRow[];
    meta?: { dataCompleteness?: string; gameVersionAtEvent?: string | null; periodNote?: string };
  }[];
}

const ALIASES: Record<string, string> = {
  'mega mewtwo x': 'mewtwo-x',
  'mega mewtwo y': 'mewtwo-y',
  vapereon: 'vaporeon',
};

function arg(name: string): string | undefined {
  const i = process.argv.indexOf(`--${name}`);
  return i >= 0 ? process.argv[i + 1] : undefined;
}
const norm = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .replace(/[’`]/g, "'")
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
const slugify = (s: string) =>
  norm(s)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 60);

const from = arg('from');
const period = arg('period');
if (!from || !period || !/^\d{4}-\d{2}$/.test(period)) {
  console.error(
    'Usage: npm run update:stats -- --from <competitive.json> --period YYYY-MM [--start YYYY-MM-DD --end YYYY-MM-DD] [--force]',
  );
  process.exit(1);
}
const force = process.argv.includes('--force');
const research = JSON.parse(readFileSync(resolve(from), 'utf8')) as Research;
const catalog = JSON.parse(
  readFileSync(resolve('src/data/pokemon.json'), 'utf8'),
) as PokemonCatalog;
const byName = new Map<string, string>();
for (const p of catalog.pokemon) {
  byName.set(norm(p.name), p.id);
  for (const n of Object.values(p.localizedNames)) if (n) byName.set(norm(n), p.id);
}
const unmatched = new Set<string>();
const idFor = (name: string): string | null => {
  const key = norm(name);
  const id = ALIASES[key] ?? byName.get(key) ?? null;
  if (!id) unmatched.add(name);
  return id;
};

const periodStart = `${period}-01`;
const periodEnd = new Date(Date.UTC(Number(period.slice(0, 4)), Number(period.slice(5, 7)), 0))
  .toISOString()
  .slice(0, 10);
const accessed = research.accessedAt;
const out: { path: string; snapshot: CompetitiveSnapshot }[] = [];

if (research.ranked) {
  const r = research.ranked;
  const [, start, end] = r.periodCovered.match(/(\d{4}-\d{2}-\d{2}) to (\d{4}-\d{2}-\d{2})/) ?? [];
  const startDate = arg('start') ?? start ?? periodStart;
  const endDate = arg('end') ?? end ?? periodEnd;
  const stats: CompetitiveStats[] = [];
  for (const row of r.rows) {
    const id = idFor(row.name);
    if (!id) continue;
    stats.push({
      pokemonId: id,
      period,
      gameVersion: r.gameVersion,
      competitionType: 'ranked',
      region: null,
      pickRate: row.pickRate,
      banRate: row.banRate,
      winRate: row.winRate,
      picks: null,
      bans: null,
      matchesAnalyzed: r.sampleSize,
      source: 'UNITE API',
      updatedAt: accessed,
    });
  }
  out.push({
    path: join('src/data/meta', period, `ranked-uniteapi-${startDate}.json`),
    snapshot: {
      id: `ranked-uniteapi-${startDate}`,
      period,
      startDate,
      endDate,
      label: `UNITE API · ${startDate} → ${endDate}`,
      collectedAt: accessed,
      gameVersion: r.gameVersion?.split(' (')[0] ?? null,
      competitionType: 'ranked',
      region: null,
      source: 'UNITE API (uniteapi.dev) — unofficial aggregator',
      sourceUrl: r.url,
      methodology: r.methodology,
      limitations: `${r.limitations} Rank tier: ${r.rankTier}`,
      sampleSize: r.sampleSize,
      stats,
    },
  });
}

const DAY = 86_400_000;
for (const t of research.tournaments) {
  const games = t.gamesPlayed ?? 0;
  const inWindow =
    Date.parse(t.endDate) >= Date.parse(periodStart) - 75 * DAY &&
    Date.parse(t.endDate) <= Date.parse(periodEnd);
  const bucket =
    inWindow && games >= 20
      ? period
      : `${t.endDate.slice(0, 4)}-h${Number(t.endDate.slice(5, 7)) <= 6 ? 1 : 2}`;
  const competitionType: CompetitionType = /international|world/i.test(`${t.region} ${t.name}`)
    ? 'tournament-international'
    : 'tournament-regional';
  const stats: CompetitiveStats[] = [];
  for (const row of t.rows) {
    const id = idFor(row.name);
    if (!id) continue;
    const decided = (row.wins ?? 0) + (row.losses ?? 0);
    stats.push({
      pokemonId: id,
      period: bucket,
      gameVersion: t.meta?.gameVersionAtEvent ?? null,
      competitionType,
      region: t.region,
      pickRate: games && row.picks !== null ? Math.round((row.picks / games) * 1000) / 10 : null,
      banRate: games && row.bans !== null ? Math.round((row.bans / games) * 1000) / 10 : null,
      winRate: decided ? Math.round(((row.wins ?? 0) / decided) * 1000) / 10 : null,
      picks: row.picks,
      bans: row.bans,
      matchesAnalyzed: games || null,
      source: 'Liquipedia',
      updatedAt: accessed,
    });
  }
  const slug = slugify(t.name);
  out.push({
    path: join('src/data/tournaments', bucket, `${slug}.json`),
    snapshot: {
      id: slug,
      period: bucket,
      startDate: t.startDate,
      endDate: t.endDate,
      label: t.name,
      collectedAt: accessed,
      gameVersion: t.meta?.gameVersionAtEvent?.split(' (')[0] ?? null,
      competitionType,
      region: t.region,
      source: 'Liquipedia (match2/LPDB via public MediaWiki API)',
      sourceUrl: t.url,
      methodology: `Per-Pokémon picks/bans/wins over ${games} recorded games (${t.tier}). Pokémon never picked nor banned are absent from the table: eligible ones count as 0.`,
      limitations: [t.meta?.dataCompleteness, t.meta?.periodNote].filter(Boolean).join(' '),
      sampleSize: games || null,
      stats,
    },
  });
}

if (unmatched.size) {
  console.error(
    `✗ Unmatched names (add to ALIASES or fix the catalog): ${[...unmatched].join(', ')}`,
  );
  process.exit(1);
}
for (const { path, snapshot } of out) {
  if (existsSync(path) && !force) {
    console.log(`= kept existing ${path} (historical snapshot; use --force to replace)`);
    continue;
  }
  mkdirSync(join(path, '..'), { recursive: true });
  writeFileSync(path, `${JSON.stringify(snapshot, null, 2)}\n`);
  console.log(`✓ ${path} (${snapshot.stats.length} rows, period ${snapshot.period})`);
}
