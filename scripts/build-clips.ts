/**
 * Tournament clips: docs/research/clips/batch-*.json (annotated by watching the broadcasts) →
 * src/data/clips.json + docs/reports/clips-report.md.
 *
 *   npm run build:clips              # validates, cross-checks line-ups, checks every embed (network)
 *   npm run build:clips -- --offline # same without touching the network
 *
 * A clip is dropped when its format is wrong, its line-up contradicts Liquipedia, or YouTube says the
 * video is gone or cannot be embedded. Nothing is downloaded: only ids, marks and our own text.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { PokemonCatalog } from '@/types/domain';
import {
  CLIP_EVENTS,
  CLIP_KINDS,
  CLIP_STAGES,
  type Clip,
  type ClipData,
  type ClipEvent,
} from '@/features/clips/types';
import { ALIASES, templateEnd, templateParams } from './build-tournament-history';

const researchDir = resolve('docs/research/clips');
const cacheDir = resolve('assets-src/liquipedia/pages');
const outFile = resolve('src/data/clips.json');
const reportFile = resolve('docs/reports/clips-report.md');

export const CLIP_LIMITS = { min: 6, max: 30, see: 170, moment: 100 } as const;

/** Every problem of one annotated clip (empty = fine). Pure, unit-tested. */
export function clipProblems(c: Partial<Clip>, ids: ReadonlySet<string>): string[] {
  const out: string[] = [];
  const is = (ok: unknown, msg: string) => {
    if (!ok) out.push(msg);
  };
  is(c.pokemon && ids.has(c.pokemon), `unknown pokemon "${c.pokemon}"`);
  is(CLIP_KINDS.includes(c.kind as never), `kind "${c.kind}"`);
  is(/^[\w-]{11}$/.test(c.video ?? ''), `video id "${c.video}"`);
  is(Number.isInteger(c.start) && Number.isInteger(c.end), 'start/end must be whole seconds');
  const len = (c.end ?? 0) - (c.start ?? 0);
  is(len >= CLIP_LIMITS.min && len <= CLIP_LIMITS.max, `length ${len} s`);
  is(['en', 'es', 'ja', 'pt'].includes(c.lang ?? ''), `lang "${c.lang}"`);
  is(CLIP_EVENTS.includes(c.event as never), `event "${c.event}"`);
  is(CLIP_STAGES.includes(c.stage as never), `stage "${c.stage}"`);
  is(Array.isArray(c.teams) && c.teams.length === 2 && c.teams.every(Boolean), 'teams');
  is(c.team && c.teams?.includes(c.team), `team "${c.team}" is not one of the two`);
  is(c.color === 'purple' || c.color === 'orange', `color "${c.color}"`);
  is(c.confidence === 'high' || c.confidence === 'medium', `confidence "${c.confidence}"`);
  for (const k of ['es', 'en'] as const) {
    const see = c.see?.[k]?.trim() ?? '';
    is(see.length > 10 && see.length <= CLIP_LIMITS.see, `see.${k} has ${see.length} characters`);
  }
  is(Array.isArray(c.moments) && c.moments.length >= 1, 'no moments');
  let prev = -1;
  for (const m of c.moments ?? []) {
    is(m.t >= (c.start ?? 0) && m.t <= (c.end ?? 0), `moment ${m.t} outside the clip`);
    is(m.t >= prev, `moment ${m.t} out of order`);
    prev = m.t;
    for (const k of ['es', 'en'] as const) {
      const n = m[k]?.trim().length ?? 0;
      is(n > 3 && n <= CLIP_LIMITS.moment, `moment ${m.t}.${k} has ${n} characters`);
    }
  }
  return out;
}

/** Liquipedia pages of each event, to confirm the line-ups. */
const PAGES: Record<ClipEvent, RegExp> = {
  worlds26: /World Championship\/2026/,
  naic26: /Championship Series\/2026\/Final Stretch/,
  euic26: /Championship Series\/2026\/Aeos Cup/,
  puacl26: /UNITE Asia Champions League\/2026$/,
  laic26: /International\/Latin America\/2026/,
  regional26: /Championship Series\/2026\/[\w ]+\/Playoffs$/,
  latam26: /Championship Series\/2026\/Latin America\/Regular Season/,
  europe26: /Championship Series\/2026\/Europe\/Regular Season/,
};
/** Spellings that differ between the broadcast overlay and Liquipedia. */
const SAME_TEAM: Record<string, string> = {
  peru: 'peruunite',
  stmnesports: 'stamina',
  staminaesports: 'stamina',
  cacm: 'cacmesports',
  ingage: 'engage',
  tuzzy: 'tuzzyesports',
  komaiesport: 'komai',
  gremioesports: 'gremio',
  zeta: 'zetadivision',
  dreammax: 'dreammaxesports',
  eg: 'evilgeniuses',
  bh3esport: 'bh3',
  infamousgaming: 'infamous',
};
export const teamKey = (s: string) => {
  const k = s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]/g, '');
  return SAME_TEAM[k] ?? k;
};

export interface LpGame {
  page: string;
  teams: [string, string];
  n: number;
  picks: [string[], string[]];
}

/** Every 2026 map of the cached Liquipedia pages with both team names. */
function liquipediaGames(toId: (s: string) => string | null): LpGame[] {
  const games: LpGame[] = [];
  if (!existsSync(cacheDir)) return games;
  for (const f of readdirSync(cacheDir)) {
    const pg = JSON.parse(readFileSync(join(cacheDir, f), 'utf8')) as {
      title: string;
      content: string;
    };
    if (!/2026/.test(pg.title) || !/t1h1\s*=\s*[A-Za-z]/.test(pg.content)) continue;
    const s = pg.content;
    let i = 0;
    while ((i = s.indexOf('{{Match\n', i)) >= 0) {
      const end = templateEnd(s, i);
      if (end < 0) break;
      const P = templateParams(s.slice(i + 2, end - 2));
      i = end;
      const team = (x: string | undefined) =>
        x?.match(/\{\{TeamOpponent\|([^|}]+)/)?.[1]?.trim() ?? '';
      for (let n = 1; n <= 9; n++) {
        const raw = P[`map${n}`];
        if (!raw) continue;
        const q = templateParams(raw.replace(/^\{\{/, '').replace(/\}\}$/, ''));
        const pick = (t: 1 | 2) =>
          [1, 2, 3, 4, 5].map((k) => toId(q[`t${t}h${k}`] ?? '')).filter((x): x is string => !!x);
        const a = pick(1);
        const b = pick(2);
        if (a.length < 5 || b.length < 5) continue;
        games.push({
          page: pg.title,
          teams: [teamKey(team(P.opponent1)), teamKey(team(P.opponent2))],
          n,
          picks: [a, b],
        });
      }
    }
  }
  return games;
}

export type PickCheck = 'liquipedia' | 'broadcast' | 'wrong';

/** Was the Pokémon on that team in that game? 'broadcast' = the match is not on Liquipedia. */
export function checkPick(
  c: Pick<Clip, 'teams' | 'team' | 'event' | 'game' | 'pokemon'>,
  games: readonly LpGame[],
): PickCheck {
  const [x, y] = c.teams.map(teamKey) as [string, string];
  const own = teamKey(c.team);
  const match = games.filter(
    (g) =>
      PAGES[c.event].test(g.page) &&
      ((g.teams[0] === x && g.teams[1] === y) || (g.teams[0] === y && g.teams[1] === x)),
  );
  if (!match.length) return 'broadcast';
  const exact = c.game ? match.filter((g) => g.n === c.game) : match;
  if (c.game && !exact.length) return 'broadcast';
  return exact.some((g) => g.picks[g.teams[0] === own ? 0 : 1].includes(c.pokemon))
    ? 'liquipedia'
    : 'wrong';
}

async function oembed(id: string): Promise<{ title: string; channel: string } | null | 'error'> {
  try {
    const watch = encodeURIComponent(`https://www.youtube.com/watch?v=${id}`);
    const r = await fetch(`https://www.youtube.com/oembed?format=json&url=${watch}`, {
      signal: AbortSignal.timeout(15000),
    });
    // 401/403 = embedding disabled, 404 = removed or private.
    if ([400, 401, 403, 404].includes(r.status)) return null;
    if (!r.ok) return 'error';
    const j = (await r.json()) as { title: string; author_name: string };
    return { title: j.title, channel: j.author_name };
  } catch {
    return 'error';
  }
}

async function main() {
  const offline = process.argv.includes('--offline');
  const catalog = JSON.parse(
    readFileSync(resolve('src/data/pokemon.json'), 'utf8'),
  ) as PokemonCatalog;
  const ids = new Set(catalog.pokemon.map((p) => p.id));
  const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
  const byNorm = new Map(catalog.pokemon.map((p) => [norm(p.id), p.id]));
  const toId = (n: string) => ALIASES[norm(n)] ?? byNorm.get(norm(n)) ?? null;

  const previous: ClipData | null = existsSync(outFile)
    ? (JSON.parse(readFileSync(outFile, 'utf8')) as ClipData)
    : null;
  const games = liquipediaGames(toId);
  const before = new Map(previous?.clips.map((c) => [c.id, c]) ?? []);
  const dropped: string[] = [];
  const unlisted: string[] = [];
  const clips: Clip[] = [];
  const files = readdirSync(researchDir).filter((f) => /^batch-.*\.json$/.test(f));
  for (const f of files) {
    const rows = JSON.parse(readFileSync(join(researchDir, f), 'utf8')) as (Clip & {
      evidence?: string;
    })[];
    for (const row of rows) {
      const id = `${row.pokemon}-${row.video}-${row.start}`;
      const label = `${f} · ${id}`;
      const problems = clipProblems(row, ids);
      if (!row.evidence?.trim()) problems.push('no evidence');
      if (clips.some((c) => c.id === id)) problems.push('duplicate');
      if (problems.length) {
        dropped.push(`${label}: ${problems.join('; ')}`);
        continue;
      }
      // Without the Liquipedia cache (a fresh clone) the previous check is kept.
      const pick = games.length ? checkPick(row, games) : (before.get(id)?.pick ?? 'broadcast');
      if (pick === 'wrong') {
        dropped.push(`${label}: Liquipedia lists no ${row.pokemon} on ${row.team} in that game`);
        continue;
      }
      if (pick === 'broadcast') unlisted.push(`${label} (${row.teams.join(' vs ')}, ${row.event})`);
      clips.push({
        id,
        pokemon: row.pokemon,
        kind: row.kind,
        video: row.video,
        start: row.start,
        end: row.end,
        lang: row.lang,
        event: row.event,
        stage: row.stage,
        teams: row.teams,
        game: row.game ?? null,
        team: row.team,
        color: row.color,
        replay: !!row.replay,
        moments: row.moments.map((m) => ({ t: m.t, es: m.es.trim(), en: m.en.trim() })),
        see: { es: row.see.es.trim(), en: row.see.en.trim() },
        confidence: row.confidence,
        pick,
        ...(row.topics?.length ? { topics: row.topics } : {}),
      });
    }
  }

  const videos: ClipData['videos'] = { ...previous?.videos };
  const gone: string[] = [];
  const unreachable: string[] = [];
  const used = [...new Set(clips.map((c) => c.video))].sort();
  if (!offline)
    for (const v of used) {
      const r = await oembed(v);
      if (r === null) gone.push(v);
      else if (r === 'error') unreachable.push(v);
      else videos[v] = r;
    }
  const alive = clips
    .filter((c) => !gone.includes(c.video))
    .sort((a, b) => a.pokemon.localeCompare(b.pokemon) || a.id.localeCompare(b.id));
  for (const v of gone)
    dropped.push(`${v}: YouTube says the video is gone or cannot be embedded (its clips are out)`);
  const today = new Date().toISOString().slice(0, 10);
  const data: ClipData = {
    generatedAt: today,
    checkedAt: !offline && !unreachable.length ? today : (previous?.checkedAt ?? null),
    videos: Object.fromEntries(
      used.filter((v) => videos[v] && !gone.includes(v)).map((v) => [v, videos[v]!]),
    ),
    clips: alive,
  };
  if (!alive.length) {
    console.error('✗ No valid clips; src/data/clips.json left as it was.');
    console.error(dropped.join('\n'));
    process.exit(1);
  }
  writeFileSync(outFile, `${JSON.stringify(data)}\n`);

  const covered = new Set(alive.filter((c) => c.kind !== 'mistake').map((c) => c.pokemon));
  const count = (f: (c: Clip) => string) => {
    const m = new Map<string, number>();
    for (const c of alive) m.set(f(c), (m.get(f(c)) ?? 0) + 1);
    return [...m]
      .sort((a, b) => b[1] - a[1])
      .map(([k, n]) => `${k} ${n}`)
      .join(', ');
  };
  const list = (xs: string[]) => (xs.length ? xs.map((x) => `- ${x}`) : ['None.']);
  mkdirSync(resolve('docs/reports'), { recursive: true });
  writeFileSync(
    reportFile,
    [
      '# Tournament clips',
      '',
      `Generated ${today} by \`npm run build:clips\`. Embeds last checked: ${data.checkedAt ?? 'never'}.`,
      '',
      `${alive.length} clips of ${covered.size} of ${ids.size} Pokémon, from ${used.length} broadcasts.`,
      '',
      `- By kind: ${count((c) => c.kind)}`,
      `- By event: ${count((c) => c.event)}`,
      `- Confidence: ${count((c) => c.confidence)}`,
      `- Line-up confirmed by: ${count((c) => c.pick)}`,
      '',
      '## Pokémon without a clip',
      '',
      [...ids].filter((x) => !covered.has(x)).join(', ') || 'None.',
      '',
      '## Line-up only seen in the broadcast (game not on Liquipedia)',
      '',
      ...list(unlisted),
      '',
      '## Dropped',
      '',
      ...list(dropped),
      ...(unreachable.length ? ['', `Not checked (network): ${unreachable.join(', ')}`] : []),
      '',
      '## Broadcasts',
      '',
      ...used.map(
        (v) => `- ${v}: ${videos[v] ? `${videos[v].title} (${videos[v].channel})` : '?'}`,
      ),
      '',
    ].join('\n'),
  );
  console.log(`✓ ${alive.length} clips, ${covered.size} Pokémon, ${used.length} broadcasts`);
  if (dropped.length) console.warn(`! dropped ${dropped.length}:\n  ${dropped.join('\n  ')}`);
  if (unreachable.length) console.warn(`! not checked: ${unreachable.join(', ')}`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) void main();
