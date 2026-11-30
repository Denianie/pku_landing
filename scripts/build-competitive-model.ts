/**
 * Builds src/data/competitive-model.json (bundled, ~15 KB) and the validation report
 * docs/reports/competitive-model-report.md from:
 *
 *   - src/data/history/tournament-games.json   every recorded pro game since launch (Liquipedia)
 *   - assets-src/unitedb/pokemon.json          kit data: builds, move types, unlock/evolution levels
 *   - docs/research/roster.research.json       Game8 "Best Lanes" star ratings
 *   - docs/research/playstyle.research.json    guide research: early game, farm needs, lanes
 *   - the active ranked snapshot               ranked win rates (UNITE API)
 *
 *   npm run build:model            (add --no-validate to skip the held-out evaluation)
 *
 * Functional roles (jungle, tank, support, carry, bruiser) are learned with EM: every pro team is a
 * mixture over role compositions (e.g. 1-1-1-1-1); each Pokémon has a role membership vector.
 * A kit-based prior (official role, unite-db build labels, stat chart, Game8 lanes, guides) keeps
 * Pokémon with few or no pro games sensible. Details and the maths: docs/ALGORITHMS.md.
 */
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type {
  CompetitiveModel,
  CompetitiveSnapshot,
  EarlyGame,
  FarmDependency,
  PokemonCatalog,
  PokemonProfile,
} from '../src/types/domain';
import { EXPECTED_FUNCTIONAL_ROLE, FUNCTIONAL_ROLES } from '../src/types/domain';
import { CompositionModel } from '../src/features/team-balancer/CompositionModel';
import type { HistoryGame, HistoryTournament } from './build-tournament-history';

const R = FUNCTIONAL_ROLES.length;
const [T, S, C, B] = [1, 2, 3, 4];
const DAY = 86_400_000;

export const PARAMS = {
  /** Half-life of a game's weight for role learning (roles drift slowly). */
  roleHalfLifeDays: 365,
  /** Half-life for strength (win rate / presence drift with every patch). */
  strengthHalfLifeDays: 180,
  /** Pseudo-team-games of the kit prior in the role EM. */
  priorStrength: 8,
  /** Pseudo-games pulling pro win rates towards 50 %. */
  winRatePriorGames: 20,
  /** Minimum decayed pro games for a pro win rate to be reported. */
  minProGames: 3,
  /** Minimum decayed post-release games for a pro presence to be reported. */
  minPresenceGames: 30,
  /** Days after release before a Pokémon counts as available in tournaments. */
  eligibilityLagDays: 30,
  emIterations: 60,
  /** Weight of guide lane advice in the jungle prior for a Pokémon with no pro games… */
  guidePriorWeight: 0.5,
  /** …fading to 0 at this many decayed pro team-games. */
  guideFadeGames: 20,
};

interface Inputs {
  catalog: PokemonCatalog;
  games: HistoryGame[];
  tournaments: HistoryTournament[];
  perYear: Record<string, number>;
  unitedb: UniteDbEntry[];
  lanes: Record<string, { Top: number; Jungle: number; Bottom: number }>;
  research: Record<string, ResearchEntry>;
  ranked: CompetitiveSnapshot | null;
}
interface UniteDbEntry {
  name: string;
  evolution?: { name: string; level: string }[];
  builds?: { lane: string }[];
  skills: {
    ability: string;
    type?: string;
    upgrades?: { type?: string; level1?: string }[];
  }[];
}
interface ResearchEntry {
  id: string;
  guideLanes?: string[] | null;
  earlyGame?: EarlyGame | null;
  earlyGameEvidence?: string | null;
  farmDependency?: FarmDependency | null;
  farmEvidence?: string | null;
  powerSpikes?: string | null;
  mobility?: string | null;
  playstyle?: string | null;
  roleLabelFit?: 'fits' | 'misleading' | null;
  roleLabelNote?: string | null;
  sources?: string[];
}

const UDB_ALIAS: Record<string, string> = {
  ninetales: 'alolan-ninetales',
  raichu: 'alolan-raichu',
  rapidash: 'galarian-rapidash',
};
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const readJson = <X>(p: string): X => JSON.parse(readFileSync(resolve(p), 'utf8')) as X;

function loadInputs(): Inputs {
  const catalog = readJson<PokemonCatalog>('src/data/pokemon.json');
  const history = readJson<{
    games: HistoryGame[];
    tournaments: HistoryTournament[];
    perYear: Record<string, number>;
  }>('src/data/history/tournament-games.json');
  const unitedb = existsSync(resolve('assets-src/unitedb/pokemon.json'))
    ? readJson<UniteDbEntry[]>('assets-src/unitedb/pokemon.json')
    : [];
  if (!unitedb.length) console.warn('! assets-src/unitedb/pokemon.json missing: kit data skipped');
  const lanes: Inputs['lanes'] = {};
  for (const x of readJson<{ slug: string; notes?: string }[]>(
    'docs/research/roster.research.json',
  )) {
    const m = (x.notes ?? '').match(/Top (\d)\/5, Jungle (\d)\/5, Bottom (\d)\/5/);
    if (m) lanes[x.slug] = { Top: +m[1]!, Jungle: +m[2]!, Bottom: +m[3]! };
  }
  const research: Record<string, ResearchEntry> = {};
  if (existsSync(resolve('docs/research/playstyle.research.json'))) {
    const r = readJson<{ pokemon: ResearchEntry[] }>('docs/research/playstyle.research.json');
    for (const e of r.pokemon) research[e.id] = e;
  }
  const index = readJson<{ activePeriod: string }>('src/data/meta/index.json');
  const metaDir = resolve('src/data/meta', index.activePeriod);
  const ranked =
    (existsSync(metaDir) ? readdirSync(metaDir) : [])
      .map((f) => readJson<CompetitiveSnapshot>(join('src/data/meta', index.activePeriod, f)))
      .find((s) => s.competitionType === 'ranked') ?? null;
  return { catalog, ...history, unitedb, lanes, research, ranked };
}

// ───────────────────────── Kit data & prior ─────────────────────────

interface Kit {
  spikeLevel: number | null;
  evolutionLevels: number[];
  dashOptions: number;
  buildShares: number[] | null;
}

function kitFor(entry: UniteDbEntry | undefined, ranged: boolean): Kit {
  if (!entry) return { spikeLevel: null, evolutionLevels: [], dashOptions: 0, buildShares: null };
  const moves = entry.skills.filter((s) => /Move [12]/.test(s.ability));
  const levels = moves
    .flatMap((s) => (s.upgrades ?? []).map((u) => Number.parseInt(u.level1 ?? '', 10)))
    .filter((n) => Number.isFinite(n));
  const shares = [0, 0, 0, 0, 0];
  let n = 0;
  for (const b of entry.builds ?? []) {
    const parts: number[] = [];
    if (/tank/i.test(b.lane)) parts.push(T);
    if (/support|protector|utility|disrupt/i.test(b.lane)) parts.push(S);
    if (/damage|carry/i.test(b.lane)) parts.push(ranged ? C : B);
    if (!parts.length) continue;
    for (const r of parts) shares[r]! += 1 / parts.length;
    n++;
  }
  return {
    spikeLevel: levels.length ? Math.min(...levels) : null,
    evolutionLevels: (entry.evolution ?? [])
      .map((e) => Number.parseInt(e.level, 10))
      .filter((x) => Number.isFinite(x)),
    dashOptions: moves.reduce(
      (s, m) => s + (m.upgrades ?? []).filter((u) => /dash/i.test(u.type ?? '')).length,
      0,
    ),
    buildShares: n ? shares.map((x) => x / n) : null,
  };
}

const OFFICIAL_LANE: Record<string, number> = {
  Attacker: C,
  'All-Rounder': B,
  Defender: T,
  Supporter: S,
  Speedster: B, // their jungle side comes from the lane ratings
};

/** Kit-based prior membership; documented in docs/ALGORITHMS.md § Functional roles. */
function prior(
  p: PokemonCatalog['pokemon'][number],
  kit: Kit,
  lanes: Inputs['lanes'][string] | undefined,
  research: ResearchEntry | undefined,
  evidence: number,
): number[] {
  const ranged = p.attackRange === 'Ranged';
  const official = [0, 0, 0, 0, 0];
  official[OFFICIAL_LANE[p.role]!] = 1;
  const stats = [0, 0, 0, 0, 0];
  if (p.stats) {
    const tot = p.stats.endurance + p.stats.support + p.stats.offense || 1;
    stats[T] = p.stats.endurance / tot;
    stats[S] = p.stats.support / tot;
    stats[ranged ? C : B] = p.stats.offense / tot;
  }
  const lane = [0, 0, 0, 0, 0];
  for (const r of [T, S, C, B]) {
    lane[r] =
      0.4 * official[r]! +
      (kit.buildShares ? 0.4 * kit.buildShares[r]! : 0.2 * official[r]!) +
      (p.stats ? 0.2 * stats[r]! : 0.2 * official[r]!);
  }
  let pj = 0.2;
  if (lanes) pj = lanes.Jungle ** 2 / (lanes.Jungle ** 2 + lanes.Top ** 2 + lanes.Bottom ** 2);
  // Guide lanes only matter while pro evidence is thin (new releases): with them in the prior of
  // well-documented Pokémon the held-out fit got worse (guides over-recommend the jungle).
  const guide = research?.guideLanes?.map((l) => l.toLowerCase()) ?? null;
  const guideWeight = PARAMS.guidePriorWeight * Math.max(0, 1 - evidence / PARAMS.guideFadeGames);
  if (guide?.length && guideWeight > 0) {
    const g = guide[0] === 'jungle' ? 0.8 : guide.includes('jungle') ? 0.35 : 0.05;
    pj = (1 - guideWeight) * pj + guideWeight * g;
  }
  pj = Math.min(0.85, Math.max(0.03, pj));
  const sum = lane.reduce((a, b) => a + b, 0) || 1;
  return [pj, ...[T, S, C, B].map((r) => ((1 - pj) * lane[r]!) / sum)];
}

// ───────────────────────── Role EM ─────────────────────────

interface Team {
  m: string[];
  w: number;
}
const ALL_COUNTS: number[][] = [];
for (let a = 0; a <= 5; a++)
  for (let b = 0; a + b <= 5; b++)
    for (let c = 0; a + b + c <= 5; c++)
      for (let d = 0; a + b + c + d <= 5; d++) ALL_COUNTS.push([a, b, c, d, 5 - a - b - c - d]);

/** Sequences per composition, built once. */
const SEQS: Uint8Array[][] = ALL_COUNTS.map((counts) => {
  const out: Uint8Array[] = [];
  const left = counts.slice();
  const cur = new Uint8Array(5);
  const walk = (pos: number) => {
    if (pos === 5) return void out.push(cur.slice());
    for (let r = 0; r < R; r++) {
      if (!left[r]) continue;
      left[r]!--;
      cur[pos] = r;
      walk(pos + 1);
      left[r]!++;
    }
  };
  walk(0);
  return out;
});

function weighted(games: HistoryGame[], ref: number, halfLife: number): Team[] {
  // Identical 5-sets are merged (order-free) to cut work.
  const merged = new Map<string, Team>();
  for (const g of games) {
    const w = 0.5 ** ((ref - Date.parse(g.d)) / DAY / halfLife);
    for (const side of [g.a, g.b]) {
      const key = [...side].sort().join(',');
      const t = merged.get(key);
      if (t) t.w += w;
      else merged.set(key, { m: [...side].sort(), w });
    }
  }
  return [...merged.values()];
}

interface EmResult {
  theta: Record<string, number[]>;
  pi: number[];
  evidence: Record<string, number>;
}

function runEm(
  teams: Team[],
  priors: Record<string, number[]>,
  opts: { iterations: number; learnTheta: boolean; init?: EmResult },
): EmResult {
  const theta: Record<string, number[]> = {};
  for (const id in priors) theta[id] = (opts.init?.theta[id] ?? priors[id]!).slice();
  let pi = opts.init?.pi.slice() ?? ALL_COUNTS.map(() => 1 / ALL_COUNTS.length);
  const evidence: Record<string, number> = {};
  for (const t of teams) for (const p of t.m) evidence[p] = (evidence[p] ?? 0) + t.w;
  for (let it = 0; it < opts.iterations; it++) {
    const acc: Record<string, number[]> = {};
    const piAcc = ALL_COUNTS.map(() => 0);
    const active = pi.map((v, i) => (v >= 1e-5 || it < 5 ? i : -1)).filter((i) => i >= 0);
    for (const t of teams) {
      const th = t.m.map((p) => theta[p] ?? priors[p] ?? [0.2, 0.2, 0.2, 0.2, 0.2]);
      const post = t.m.map(() => [0, 0, 0, 0, 0]);
      const cpost = new Map<number, number>();
      let Z = 0;
      for (const ci of active) {
        const share = pi[ci]!;
        let csum = 0;
        for (const seq of SEQS[ci]!) {
          let p = share;
          for (let k = 0; k < 5; k++) p *= th[k]![seq[k]!]!;
          if (p === 0) continue;
          csum += p;
          for (let k = 0; k < 5; k++) post[k]![seq[k]!]! += p;
        }
        if (csum) cpost.set(ci, csum);
        Z += csum;
      }
      if (!Z) continue;
      t.m.forEach((p, k) => {
        const a = (acc[p] ??= [0, 0, 0, 0, 0]);
        for (let r = 0; r < R; r++) a[r]! += (t.w * post[k]![r]!) / Z;
      });
      for (const [ci, v] of cpost) piAcc[ci]! += (t.w * v) / Z;
    }
    if (opts.learnTheta) {
      for (const id in priors) {
        const a = acc[id] ?? [0, 0, 0, 0, 0];
        const n = evidence[id] ?? 0;
        theta[id] = priors[id]!.map(
          (pr, r) => (a[r]! + PARAMS.priorStrength * pr) / (n + PARAMS.priorStrength),
        );
      }
    }
    const z = piAcc.reduce((s, v) => s + v + 1e-3, 0);
    pi = piAcc.map((v) => (v + 1e-3) / z);
  }
  return { theta, pi, evidence };
}

function logLik(teams: Team[], em: EmResult, priors: Record<string, number[]>): number {
  let ll = 0;
  let w = 0;
  for (const t of teams) {
    const th = t.m.map((p) => em.theta[p] ?? priors[p]!);
    let Z = 0;
    em.pi.forEach((share, ci) => {
      if (share < 1e-6) return;
      for (const seq of SEQS[ci]!) {
        let p = share;
        for (let k = 0; k < 5; k++) p *= th[k]![seq[k]!]!;
        Z += p;
      }
    });
    ll += t.w * Math.log(Math.max(Z, 1e-300));
    w += t.w;
  }
  return ll / (w || 1);
}

// ───────────────────────── Strength ─────────────────────────

function proRecord(games: HistoryGame[], ref: number, releases: Record<string, string | null>) {
  const hl = PARAMS.strengthHalfLifeDays;
  const picks: Record<string, number> = {};
  const wins: Record<string, number> = {};
  const decided: Record<string, number> = {};
  const bans: Record<string, number> = {};
  /** Decayed games played after each Pokémon's release (presence denominators). */
  const eligible: Record<string, number> = {};
  const eligibleWithBans: Record<string, number> = {};
  for (const g of games) {
    const w = 0.5 ** ((ref - Date.parse(g.d)) / DAY / hl);
    const hasBans = g.ab.length > 0 || g.bb.length > 0;
    for (const [id, release] of Object.entries(releases)) {
      // Tournaments lock their game version weeks ahead: count games only once a Pokémon is
      // PARAMS.eligibilityLagDays past release.
      if (release && Date.parse(release) + PARAMS.eligibilityLagDays * DAY > Date.parse(g.d))
        continue;
      eligible[id] = (eligible[id] ?? 0) + w;
      if (hasBans) eligibleWithBans[id] = (eligibleWithBans[id] ?? 0) + w;
    }
    for (const [side, won] of [
      [g.a, g.w === 1],
      [g.b, g.w === 2],
    ] as const) {
      for (const p of side) {
        picks[p] = (picks[p] ?? 0) + w;
        if (g.w) {
          decided[p] = (decided[p] ?? 0) + w;
          if (won) wins[p] = (wins[p] ?? 0) + w;
        }
      }
    }
    for (const p of [...g.ab, ...g.bb]) bans[p] = (bans[p] ?? 0) + w;
  }
  return { picks, wins, decided, bans, eligible, eligibleWithBans };
}

function percentile(values: Record<string, number | null>): Record<string, number | null> {
  const known = Object.entries(values).filter((e): e is [string, number] => e[1] !== null);
  known.sort((a, b) => a[1] - b[1]);
  const out: Record<string, number | null> = {};
  for (const id in values) out[id] = null;
  known.forEach(([id], i) => (out[id] = known.length > 1 ? i / (known.length - 1) : 0.5));
  return out;
}

// ───────────────────────── Validation helpers ─────────────────────────

/** Mean same-team lift of pairs sharing a label vs pairs with different labels (stratified). */
function pairLift(games: HistoryGame[], label: (id: string) => string) {
  const strata = new Map<string, string[][]>();
  for (const g of games) {
    const k = g.d.slice(0, 4) + (g.d.slice(5, 7) < '07' ? 'a' : 'b');
    const list = strata.get(k) ?? [];
    list.push(g.a, g.b);
    strata.set(k, list);
  }
  let oSame = 0;
  let eSame = 0;
  let oDiff = 0;
  let eDiff = 0;
  for (const teams of strata.values()) {
    const n = teams.length;
    const count = new Map<string, number>();
    for (const t of teams) for (const p of t) count.set(p, (count.get(p) ?? 0) + 1);
    const ids = [...count.keys()];
    for (let i = 0; i < ids.length; i++)
      for (let j = i + 1; j < ids.length; j++) {
        const e = (count.get(ids[i]!)! * count.get(ids[j]!)!) / n;
        if (label(ids[i]!) === label(ids[j]!)) eSame += e;
        else eDiff += e;
      }
    for (const t of teams)
      for (let i = 0; i < 5; i++)
        for (let j = i + 1; j < 5; j++) {
          if (label(t[i]!) === label(t[j]!)) oSame++;
          else oDiff++;
        }
  }
  return { same: oSame / (eSame || 1), different: oDiff / (eDiff || 1) };
}

// ───────────────────────── Reusable role learner ─────────────────────────

/**
 * Functional-role memberships learned ONLY from the given games (as of `ref`). Used by the draft
 * and team backtests so test games never leak into the roles.
 */
export function learnRoles(games: HistoryGame[], ref: number): Record<string, number[]> {
  const inp = loadInputs();
  const udbById = new Map<string, UniteDbEntry>();
  for (const e of inp.unitedb) {
    const k = norm(e.name);
    const id = UDB_ALIAS[k] ?? inp.catalog.pokemon.find((p) => norm(p.id) === k)?.id;
    if (id) udbById.set(id, e);
  }
  const teams = weighted(games, ref, PARAMS.roleHalfLifeDays);
  const ev: Record<string, number> = {};
  for (const t of teams) for (const id of t.m) ev[id] = (ev[id] ?? 0) + t.w;
  const priors: Record<string, number[]> = {};
  for (const p of inp.catalog.pokemon)
    priors[p.id] = prior(
      p,
      kitFor(udbById.get(p.id), p.attackRange === 'Ranged'),
      inp.lanes[p.id],
      inp.research[p.id],
      ev[p.id] ?? 0,
    );
  return runEm(teams, priors, { iterations: PARAMS.emIterations, learnTheta: true }).theta;
}

// ───────────────────────── Main ─────────────────────────

function main() {
  const validate = !process.argv.includes('--no-validate');
  const inp = loadInputs();
  const ref = Date.now();
  const byId = new Map(inp.catalog.pokemon.map((p) => [p.id, p]));
  const udbById = new Map<string, UniteDbEntry>();
  for (const e of inp.unitedb) {
    const k = norm(e.name);
    const id = UDB_ALIAS[k] ?? inp.catalog.pokemon.find((p) => norm(p.id) === k)?.id;
    if (id) udbById.set(id, e);
  }

  const kits: Record<string, Kit> = {};
  for (const p of inp.catalog.pokemon)
    kits[p.id] = kitFor(udbById.get(p.id), p.attackRange === 'Ranged');
  const priorsFor = (teamList: Team[]) => {
    const ev: Record<string, number> = {};
    for (const t of teamList) for (const id of t.m) ev[id] = (ev[id] ?? 0) + t.w;
    const out: Record<string, number[]> = {};
    for (const p of inp.catalog.pokemon)
      out[p.id] = prior(p, kits[p.id]!, inp.lanes[p.id], inp.research[p.id], ev[p.id] ?? 0);
    return out;
  };

  console.log(`Learning functional roles from ${inp.games.length} pro games…`);
  const teams = weighted(inp.games, ref, PARAMS.roleHalfLifeDays);
  const priors = priorsFor(teams);
  const em = runEm(teams, priors, { iterations: PARAMS.emIterations, learnTheta: true });

  // Strength.
  const rec = proRecord(
    inp.games,
    ref,
    Object.fromEntries(inp.catalog.pokemon.map((p) => [p.id, p.releaseDate])),
  );
  const lastGame = inp.games.at(-1)?.d ?? null;
  const proWr: Record<string, number | null> = {};
  const presence: Record<string, number | null> = {};
  const rankedWr: Record<string, number | null> = {};
  for (const p of inp.catalog.pokemon) {
    const dec = rec.decided[p.id] ?? 0;
    const elig = rec.eligible[p.id] ?? 0;
    const K = PARAMS.winRatePriorGames;
    proWr[p.id] =
      dec >= PARAMS.minProGames ? (100 * ((rec.wins[p.id] ?? 0) + K / 2)) / (dec + K) : null;
    // Presence over games played after release; too few such games ⇒ unknown, not 0 %.
    presence[p.id] =
      elig >= PARAMS.minPresenceGames
        ? 100 *
          ((rec.picks[p.id] ?? 0) / elig +
            (rec.bans[p.id] ?? 0) / (rec.eligibleWithBans[p.id] || Infinity))
        : null;
    rankedWr[p.id] = inp.ranked?.stats.find((s) => s.pokemonId === p.id)?.winRate ?? null;
  }
  const pr = [percentile(rankedWr), percentile(proWr), percentile(presence)];

  const pokemon: Record<string, PokemonProfile> = {};
  for (const p of inp.catalog.pokemon) {
    const roles = em.theta[p.id]!.map((x) => Math.round(x * 1000) / 1000);
    const primary = FUNCTIONAL_ROLES[roles.indexOf(Math.max(...roles))]!;
    const parts = pr.map((m) => m[p.id]).filter((x): x is number => x !== null && x !== undefined);
    const research = inp.research[p.id];
    pokemon[p.id] = {
      roles,
      primary,
      pseudo: primary !== EXPECTED_FUNCTIONAL_ROLE[p.role],
      evidence: Math.round((em.evidence[p.id] ?? 0) * 10) / 10,
      spikeLevel: kits[p.id]!.spikeLevel,
      evolutionLevels: kits[p.id]!.evolutionLevels,
      dashOptions: kits[p.id]!.dashOptions,
      earlyGame: research?.earlyGame ?? null,
      farmDependency: research?.farmDependency ?? null,
      pro: {
        games: Math.round((rec.picks[p.id] ?? 0) * 10) / 10,
        winRate: proWr[p.id] === null ? null : Math.round(proWr[p.id]! * 10) / 10,
        presence: presence[p.id] === null ? null : Math.round(presence[p.id]! * 10) / 10,
      },
      // Missing metrics count as the median (0.5), so one lone metric cannot push power to 0 or 1.
      power: parts.length
        ? Math.round(
            ((parts.reduce((a, b) => a + b, 0) + 0.5 * (pr.length - parts.length)) / pr.length) *
              1000,
          ) / 1000
        : null,
    };
  }

  const compositions = ALL_COUNTS.map((counts, i) => ({ counts, share: em.pi[i]! }))
    .filter((c) => c.share >= 0.0005)
    .sort((a, b) => b.share - a.share)
    .map((c) => ({ counts: c.counts, share: Math.round(c.share * 10000) / 10000 }));

  // Coherence of real pro teams (same function the app uses) → thresholds for the generator.
  const cm = new CompositionModel({ compositions, pokemon });
  const fits = inp.games
    .flatMap((g) => [g.a, g.b])
    .map((t) => cm.evaluate(t).fit)
    .sort((a, b) => a - b);
  const quantile = (f: number) => fits[Math.round(f * (fits.length - 1))] ?? 0;
  const quantiles = Array.from({ length: 41 }, (_, i) => Number(quantile(i / 40).toPrecision(4)));

  const model: CompetitiveModel = {
    version: new Date(ref).toISOString().slice(0, 10),
    generatedAt: new Date(ref).toISOString(),
    params: { ...PARAMS },
    coverage: {
      games: inp.games.length,
      tournaments: inp.tournaments.length,
      firstGame: inp.games[0]?.d ?? null,
      lastGame,
      perYear: inp.perYear,
    },
    compositions,
    coherence: { quantiles },
    pokemon,
  };
  writeFileSync(resolve('src/data/competitive-model.json'), `${JSON.stringify(model)}\n`);
  console.log(
    `✓ src/data/competitive-model.json — ${compositions.length} compositions, pro fit p10 ${quantile(0.1).toPrecision(3)}, median ${quantile(0.5).toPrecision(3)}`,
  );

  let validation = '';
  if (validate) {
    console.log('Validating (train ≤ 2025, test 2026)…');
    const cut = '2026-01-01';
    const train = inp.games.filter((g) => g.d < cut);
    const test = inp.games.filter((g) => g.d >= cut);
    const trainTeams = weighted(train, Date.parse(cut), PARAMS.roleHalfLifeDays);
    const testTeams = weighted(test, Date.parse(cut), 1e9);
    const trainPriors = priorsFor(trainTeams);
    const learned = runEm(trainTeams, trainPriors, {
      iterations: PARAMS.emIterations,
      learnTheta: true,
    });
    const priorOnly = runEm(trainTeams, trainPriors, { iterations: 30, learnTheta: false });
    const officialPriors: Record<string, number[]> = {};
    for (const p of inp.catalog.pokemon) {
      const v = [0.05, 0.05, 0.05, 0.05, 0.05];
      v[FUNCTIONAL_ROLES.indexOf(EXPECTED_FUNCTIONAL_ROLE[p.role])] = 0.8;
      officialPriors[p.id] = v;
    }
    const official = runEm(trainTeams, officialPriors, { iterations: 30, learnTheta: false });
    const ll = {
      learned: logLik(testTeams, learned, trainPriors),
      priorOnly: logLik(testTeams, priorOnly, trainPriors),
      official: logLik(testTeams, official, officialPriors),
    };
    const fLift = pairLift(inp.games, (id) => pokemon[id]?.primary ?? '?');
    const oLift = pairLift(inp.games, (id) => byId.get(id)?.role ?? '?');
    validation = [
      `Held-out test: ${test.length} games of 2026 (model trained on ${train.length} games ≤ 2025).`,
      '',
      '| Role model | Mean log-likelihood per team (higher is better) |',
      '|---|---|',
      `| Learned functional roles | ${ll.learned.toFixed(3)} |`,
      `| Kit prior only (no pro data) | ${ll.priorOnly.toFixed(3)} |`,
      `| Official roles | ${ll.official.toFixed(3)} |`,
      '',
      'Same-team pair lift (observed ÷ expected co-occurrence, stratified by half-year; < 1 = pros avoid combining them):',
      '',
      '| Grouping | Same group | Different groups |',
      '|---|---|---|',
      `| Functional role (learned) | ${fLift.same.toFixed(2)} | ${fLift.different.toFixed(2)} |`,
      `| Official role | ${oLift.same.toFixed(2)} | ${oLift.different.toFixed(2)} |`,
    ].join('\n');
    console.log(validation);
  }

  writeReport(model, inp, validation);
}

const ES: Record<string, string> = {
  jungle: 'Jungla',
  tank: 'Tanque',
  support: 'Apoyo',
  carry: 'Tirador/Mago',
  bruiser: 'Luchador',
};
const OFFICIAL_ES: Record<string, string> = {
  Attacker: 'Atacante',
  'All-Rounder': 'Equilibrado',
  Defender: 'Defensivo',
  Supporter: 'Apoyo',
  Speedster: 'Ágil',
};

function writeReport(model: CompetitiveModel, inp: Inputs, validation: string) {
  const rows = inp.catalog.pokemon
    .map((p) => ({ p, prof: model.pokemon[p.id]! }))
    .sort((a, b) => Number(b.prof.pseudo) - Number(a.prof.pseudo) || a.p.id.localeCompare(b.p.id));
  const pct = (x: number) => `${Math.round(x * 100)}`;
  const lines = [
    '# Competitive model report',
    '',
    `Generated ${model.generatedAt.slice(0, 10)} by \`npm run build:model\`. Do not edit by hand.`,
    '',
    `Pro data: ${model.coverage.games} games from ${model.coverage.tournaments} tournaments, ${model.coverage.firstGame} → ${model.coverage.lastGame} (Liquipedia). Per year: ${Object.entries(
      model.coverage.perYear,
    )
      .map(([y, n]) => `${y}: ${n}`)
      .join(', ')}. No 2021 games have picks recorded on Liquipedia.`,
    '',
    '## Pro team compositions (functional roles J-T-S-C-B)',
    '',
    '| Jungle | Tank | Support | Carry | Bruiser | Share of pro teams |',
    '|---|---|---|---|---|---|',
    ...model.compositions
      .filter((c) => c.share >= 0.002)
      .map((c) => `| ${c.counts.join(' | ')} | ${(c.share * 100).toFixed(1)} % |`),
    '',
    `Raw fit of real pro teams (likelihood ÷ best): p10 ${model.coherence.quantiles[4]}, p25 ${model.coherence.quantiles[10]}, median ${model.coherence.quantiles[20]}. The app reports coherence as the percentile of a lineup's fit among these teams.`,
    '',
    '## Validation',
    '',
    validation || '_Skipped (--no-validate)._',
    '',
    '## Every Pokémon: official role vs functional role',
    '',
    'Membership in % (J jungle · T tank · S support · C carry/mage · B bruiser). "Pro games" is the time-decayed number of pro team-games (half-life 365 days). Pseudo = the official role promises a different job.',
    '',
    '| Pokémon | Official role | Plays as | Pseudo | J | T | S | C | B | Pro games | Spike Lv | Dash options |',
    '|---|---|---|---|---|---|---|---|---|---|---|---|',
    ...rows.map(
      ({ p, prof }) =>
        `| ${p.name} | ${OFFICIAL_ES[p.role]} | ${ES[prof.primary]} | ${prof.pseudo ? `**pseudo-${(OFFICIAL_ES[p.role] ?? p.role).toLowerCase()}**` : ''} | ${prof.roles.map(pct).join(' | ')} | ${prof.evidence} | ${prof.spikeLevel ?? '—'} | ${prof.dashOptions} |`,
    ),
    '',
  ];
  mkdirSync(resolve('docs/reports'), { recursive: true });
  writeFileSync(resolve('docs/reports/competitive-model-report.md'), lines.join('\n'));
  console.log('✓ docs/reports/competitive-model-report.md');
  writePlaystyle(model, inp);
}

const EARLY_ES: Record<string, string> = { strong: 'fuerte', average: 'normal', weak: 'débil' };
const FARM_ES: Record<string, string> = { high: 'alta', medium: 'media', low: 'baja' };

/** Per-Pokémon research sheet: pro data + kit data + guide research, with sources. */
function writePlaystyle(model: CompetitiveModel, inp: Inputs) {
  const pseudo = Object.values(model.pokemon).filter((p) => p.pseudo).length;
  const out = [
    '# Cómo juega cada Pokémon (investigación)',
    '',
    `Generado el ${model.generatedAt.slice(0, 10)} por \`npm run build:model\` a partir de tres fuentes; no editar a mano.`,
    '',
    '- **Juega de** y los porcentajes J/T/S/C/B (jungla, tanque, apoyo, tirador/mago, luchador): aprendidos de las partidas profesionales registradas en Liquipedia (ver `docs/reports/competitive-model-report.md`). Es cómo lo usan los equipos de verdad, no lo que dice su etiqueta.',
    '- **Pico de poder** (nivel de la primera mejora de movimiento), **evoluciones** y **desplazamientos** (opciones de mejora de tipo Dash): unite-db.',
    '- **Inicio de partida**, **dependencia del farmeo**, movilidad y estilo: paráfrasis de guías comunitarias (Game8, GameWith JP) actualizadas entre el 21 sep y el 13 oct 2026, es decir, **antes** del parche del 12 nov 2026. Son opiniones de guía, no datos oficiales.',
    '',
    `**Pseudo-roles detectados: ${pseudo}** de ${inp.catalog.pokemon.length} (su rol oficial promete un trabajo distinto del que hacen en partidas profesionales). Aparecen primero.`,
    '',
  ];
  const sorted = [...inp.catalog.pokemon].sort(
    (a, b) =>
      Number(model.pokemon[b.id]!.pseudo) - Number(model.pokemon[a.id]!.pseudo) ||
      a.name.localeCompare(b.name),
  );
  for (const p of sorted) {
    const prof = model.pokemon[p.id]!;
    const r = inp.research[p.id];
    const official = OFFICIAL_ES[p.role] ?? p.role;
    const pct = prof.roles.map((x, i) => `${'JTSCB'[i]} ${Math.round(x * 100)}`).join(' · ');
    const evo = prof.evolutionLevels.length
      ? prof.evolutionLevels.map((l) => `Nv ${l}`).join(', ')
      : 'ninguna';
    out.push(
      `## ${p.name}${prof.pseudo ? ` — pseudo-${official.toLowerCase()}` : ''}`,
      '',
      `- Rol oficial: **${official}** · juega de: **${ES[prof.primary]}** (${pct}; ${prof.evidence} partidas-equipo profesionales ponderadas)`,
      `- Pico de poder: nivel ${prof.spikeLevel ?? '—'} · evoluciones: ${evo} · opciones de desplazamiento: ${prof.dashOptions}`,
      `- Inicio de partida (guías): ${prof.earlyGame ? EARLY_ES[prof.earlyGame] : 'sin dato'}${r?.earlyGameEvidence ? ` — ${r.earlyGameEvidence}` : ''}`,
      `- Dependencia del farmeo (guías): ${prof.farmDependency ? FARM_ES[prof.farmDependency] : 'sin dato'}${r?.farmEvidence ? ` — ${r.farmEvidence}` : ''}`,
      ...(r?.powerSpikes ? [`- Picos (guías): ${r.powerSpikes}`] : []),
      ...(r?.mobility ? [`- Movilidad (guías): ${r.mobility}`] : []),
      ...(r?.playstyle ? [`- Estilo (guías): ${r.playstyle}`] : []),
      ...(r?.roleLabelNote
        ? [
            `- ¿El rol oficial engaña? (guías) ${r.roleLabelFit === 'misleading' ? 'Sí' : 'No'} — ${r.roleLabelNote}`,
          ]
        : []),
      `- Torneos (ponderado, semivida ${PARAMS.strengthHalfLifeDays} días): ${prof.pro.games} partidas · victoria ${prof.pro.winRate ?? '—'} % · presencia ${prof.pro.presence ?? '—'} % · fuerza (percentil) ${prof.power ?? '—'}`,
      ...(r?.sources?.length ? [`- Fuentes: ${r.sources.join(' · ')}`] : []),
      '',
    );
  }
  writeFileSync(resolve('docs/research/pokemon-playstyle.md'), out.join('\n'));
  console.log('✓ docs/research/pokemon-playstyle.md');
}

// Importable (learnRoles) without rebuilding the model.
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
