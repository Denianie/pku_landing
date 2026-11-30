/**
 * Builds src/data/draft-data.json for the tournament draft / counterpick simulator.
 *
 *   npm run build:draft
 *
 * Inputs (all local; nothing is fetched here):
 *   - src/data/history/tournament-games.json   pro picks/bans/winners (Liquipedia, CC-BY-SA)
 *   - src/data/competitive-model.json           functional roles, early game, spikes
 *   - assets-src/unitedb/pokemon.json           move text, levels, cooldowns, builds (unite-db)
 *   - docs/research/kits/batch-*.json           move mechanics annotated from that text; every tag
 *                                               carries a verbatim quote, re-checked here
 *   - src/data/meta/<active>/ranked-*.json      ranked pick rates (prior for Pokémon with no pro games)
 *
 * Also runs an out-of-sample backtest of the engine (train < BACKTEST_CUT, test after) and writes
 * docs/reports/draft-model-report.md. Methods: docs/ALGORITHMS.md § Draft.
 */
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import type { CompetitiveModel, CompetitiveSnapshot, PokemonCatalog } from '@/types/domain';
import type {
  Axis,
  AxisValues,
  DraftData,
  DraftPokemon,
  HardCcFact,
  KitFact,
  KitTags,
  MobilityFact,
  MoveSlot,
  Moveset,
  PatchChange,
  SlowFact,
  TargetFact,
} from '@/features/draft/types';
import { AXES } from '@/features/draft/types';
import { emptyState, rankFor, type DraftState } from '@/features/draft/engine';
import { prepare, TEAM_WEIGHTS, teamScore, type Prepared } from '@/features/teams/finder';
import { learnRoles } from './build-competitive-model';

const DAY = 86_400_000;
const PARAMS = {
  /** Recency half-life for pick shares and lifts. */
  halfLifeDays: 240,
  /** Pseudo-observations pulling a lift towards 1. */
  liftSmoothing: 3,
  /** Minimum decayed observations to store a lift. */
  liftMinObs: 1,
  winRatePriorGames: 20,
  minProGames: 3,
  eligibilityLagDays: 30,
};
const TIER_WEIGHT: Record<number, number> = { 1: 1, 2: 0.85, 3: 0.7 };
/** Pseudo team-games pulling a recent release's pick share towards the average. */
const SHARE_PRIOR_TEAMS = 20;
const BACKTEST_CUT = '2026-03-01';
const TEAM_AXES_FROM = '2025-06-01';

/** Latest balance patch (official notes; pro data all predates it). */
const PATCH = {
  name: 'Echoes of Aeos',
  date: '2026-11-12',
  source: 'https://www.pokemonunite.jp/en/topics/update/20261112-1/',
  changes: {
    dragonite: {
      dir: 'buff',
      es: 'Ataque potenciado +5 %; recuperación de PS del ataque de agua 5 % → 6 %.',
      en: 'Boosted attack +5%; water-attack HP recovery 5% → 6%.',
    },
    chandelure: {
      dir: 'buff',
      es: 'Movimiento Unite: resistencia a obstáculos durante la segunda fase.',
      en: 'Unite Move: hindrance resistance during the second stage.',
    },
    vaporeon: {
      dir: 'buff',
      es: 'Hidrobomba +8 % de daño; escudo de Ida y Vuelta +8 %.',
      en: 'Hydro Pump +8% damage; Flip Turn shield +8%.',
    },
    moltres: {
      dir: 'buff',
      es: 'Onda Ígnea +8 % de daño y más curación (4 % → 4,5 % ×4).',
      en: 'Heat Wave +8% damage and more healing (4% → 4.5% ×4).',
    },
    goodra: {
      dir: 'buff',
      es: 'Baba 20 % → 33 %; Ácido lanza por 1 s (antes 0,75 s); más daño y defensas.',
      en: 'Gooey 20% → 33%; Acid Spray knock-up 1 s (was 0.75 s); more damage and defences.',
    },
    toxtricity: {
      dir: 'nerf',
      es: 'Menos velocidad de ataque por carga (8 % → 6 %) y menos daño de veneno.',
      en: 'Less attack speed per stack (8% → 6%) and less poison damage.',
    },
    slowbro: {
      dir: 'nerf',
      es: 'Escaldar 5 s → 6 s y Amnesia 9,5 s → 10 s de enfriamiento.',
      en: 'Scald 5 s → 6 s and Amnesia 9.5 s → 10 s cooldown.',
    },
    'mewtwo-x': {
      dir: 'nerf',
      es: 'Onda Mental −8 % de daño.',
      en: 'Psystrike −8% damage.',
    },
    darkrai: {
      dir: 'nerf',
      es: 'Pulso Umbrío −8 % de daño; escudo de Pulso Umbrío+ 2,5 s → 2 s.',
      en: 'Dark Pulse −8% damage; Dark Pulse+ shield 2.5 s → 2 s.',
    },
    urshifu: {
      dir: 'nerf',
      es: 'Azote Torrencial: ventana 4 s → 3 s; reducción de daño de la mejora 30 % → 20 %.',
      en: 'Surging Strikes: window 4 s → 3 s; upgrade damage reduction 30% → 20%.',
    },
  } satisfies Record<string, PatchChange>,
};

// ───────────────────────── Inputs ─────────────────────────

interface Game {
  d: string;
  t: number;
  a: string[];
  b: string[];
  ab: string[];
  bb: string[];
  w: 0 | 1 | 2;
}
interface UdbUpgrade {
  name: string;
  type?: string;
  cd1?: string;
  level1?: string;
  level2?: string;
  description1?: string;
  description2?: string;
  rsb?: { true_desc?: string; enhanced_true_desc?: string; notes?: string };
}
interface UdbSkill {
  name: string;
  ability: string;
  type?: string;
  cd?: string | number;
  level?: string;
  description?: string;
  buffs?: string;
  buff_duration?: string;
  rsb?: { true_desc?: string; notes?: string };
  upgrades?: UdbUpgrade[];
}
interface UdbEntry {
  name: string;
  tags?: { range?: string; role?: string };
  damage_type?: string;
  evolution?: { name: string; level: string }[];
  base_move_levels?: number[];
  builds?: {
    name: string;
    lane: string;
    upgrade?: string[];
    held_items?: string[];
    battle_item?: string;
  }[];
  skills: UdbSkill[];
}
interface AnnotatedMove {
  name: string;
  slot: MoveSlot;
  [k: string]: unknown;
}

const readJson = <X>(p: string): X => JSON.parse(readFileSync(resolve(p), 'utf8')) as X;
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const clean = (s: string | undefined) => (s ?? '').replace(/\s+/g, ' ').trim();
const UDB_ALIAS: Record<string, string> = {
  ninetales: 'alolan-ninetales',
  raichu: 'alolan-raichu',
  rapidash: 'galarian-rapidash',
};

const catalog = readJson<PokemonCatalog>('src/data/pokemon.json');
const history = readJson<{
  games: Game[];
  tournaments: { tier: number }[];
  firstGame: string;
  lastGame: string;
}>('src/data/history/tournament-games.json');
const model = readJson<CompetitiveModel>('src/data/competitive-model.json');
const unitedb = readJson<UdbEntry[]>('assets-src/unitedb/pokemon.json');
const playstyle = existsSync('docs/research/playstyle.research.json')
  ? readJson<{ pokemon: { id: string; powerSpikes?: string | null }[] }>(
      'docs/research/playstyle.research.json',
    )
  : { pokemon: [] };
const activePeriod = readJson<{ activePeriod: string }>('src/data/meta/index.json').activePeriod;
const ranked =
  readdirSync(resolve('src/data/meta', activePeriod))
    .map((f) => readJson<CompetitiveSnapshot>(join('src/data/meta', activePeriod, f)))
    .find((s) => s.competitionType === 'ranked') ?? null;

/** Game8 "Best Lanes" stars (docs/research/roster.research.json notes). */
const LANES = new Map<string, { top: number; jungle: number; bottom: number }>();
for (const x of readJson<{ slug: string; notes?: string }[]>(
  'docs/research/roster.research.json',
)) {
  const m = (x.notes ?? '').match(/Top (\d)\/5, Jungle (\d)\/5, Bottom (\d)\/5/);
  if (m) LANES.set(x.slug, { top: +m[1]!, jungle: +m[2]!, bottom: +m[3]! });
}

const udbById = new Map<string, UdbEntry>();
for (const e of unitedb) {
  const k = norm(e.name);
  const id = UDB_ALIAS[k] ?? catalog.pokemon.find((p) => norm(p.id) === k)?.id;
  if (id) udbById.set(id, e);
}
for (const id of Object.keys(PATCH.changes))
  if (!catalog.pokemon.some((p) => p.id === id)) throw new Error(`Patch id not in catalog: ${id}`);

/** Same text the annotators read (scripts → assets-src/unitedb/kit-text), for evidence checks. */
function kitText(e: UdbEntry): string {
  const parts: string[] = [];
  for (const s of e.skills) {
    parts.push(s.name, clean(s.rsb?.true_desc || s.description));
    if (s.buffs) parts.push(`Unite buffs: ${s.buffs}`);
    parts.push(clean(s.rsb?.notes));
    for (const u of s.upgrades ?? [])
      parts.push(
        u.name,
        clean(u.rsb?.true_desc || u.description1),
        clean(u.rsb?.enhanced_true_desc || u.description2),
        clean(u.rsb?.notes),
      );
  }
  return parts.join(' ').replace(/\s+/g, ' ');
}

// ───────────────────────── Kits ─────────────────────────

interface MoveMeta {
  slot: MoveSlot;
  level: number | null;
  cd: number | null;
}
function moveMeta(e: UdbEntry): Map<string, MoveMeta> {
  const out = new Map<string, MoveMeta>();
  const baseLv = e.base_move_levels ?? [];
  for (const s of e.skills) {
    const slot: MoveSlot | null = /Passive/.test(s.ability)
      ? 'passive'
      : /Basic/.test(s.ability)
        ? 'basic'
        : /Unite/.test(s.ability)
          ? 'unite'
          : /Move 1/.test(s.ability)
            ? 'move1'
            : /Move 2/.test(s.ability)
              ? 'move2'
              : null;
    if (!slot) continue;
    const lvl =
      slot === 'unite'
        ? Number.parseInt(s.level ?? '', 10)
        : slot === 'move1'
          ? (baseLv[0] ?? 1)
          : slot === 'move2'
            ? (baseLv[1] ?? 3)
            : 1;
    out.set(norm(s.name), {
      slot,
      level: Number.isFinite(lvl) ? lvl : null,
      cd: Number.parseFloat(String(s.cd ?? '')) || null,
    });
    for (const u of s.upgrades ?? []) {
      const lv = Number.parseInt(u.level1 ?? '', 10);
      out.set(norm(u.name), {
        slot: slot === 'move1' ? 'move1-upgrade' : 'move2-upgrade',
        level: Number.isFinite(lv) ? lv : null,
        cd: Number.parseFloat(u.cd1 ?? '') || null,
      });
    }
  }
  return out;
}

const annotations = new Map<string, AnnotatedMove[]>();
const kitsDir = resolve('docs/research/kits');
if (existsSync(kitsDir))
  for (const f of readdirSync(kitsDir).filter((x) => /^batch-\d+\.json$/.test(x)))
    for (const p of readJson<{ pokemon: { id: string; moves: AnnotatedMove[] }[] }>(
      join(kitsDir, f),
    ).pokemon)
      annotations.set(p.id, p.moves);

const emptyTags = (): KitTags => ({
  hardCC: [],
  slow: [],
  antiHeal: [],
  statDebuff: [],
  mobility: [],
  unstoppable: [],
  shield: [],
  heal: [],
  cleanse: [],
  untargetable: [],
  execute: [],
  wildBonus: [],
  allyBuff: [],
});

let droppedEvidence = 0;
const dropped: string[] = [];

/** All validated facts of a Pokémon, keyed by move (normalised name). */
function factsFor(id: string, e: UdbEntry): Map<string, KitTags> {
  const meta = moveMeta(e);
  const text = kitText(e);
  const dashMoves = new Set<string>();
  for (const sk of e.skills) {
    if (sk.type === 'Dash') dashMoves.add(norm(sk.name));
    for (const u of sk.upgrades ?? []) if (u.type === 'Dash') dashMoves.add(norm(u.name));
  }
  const out = new Map<string, KitTags>();
  for (const m of annotations.get(id) ?? []) {
    const mm = meta.get(norm(m.name));
    const tags = emptyTags();
    const base = { move: m.name, slot: mm?.slot ?? m.slot, level: mm?.level ?? null };
    for (const key of Object.keys(tags) as (keyof KitTags)[]) {
      const list = m[key];
      if (!Array.isArray(list)) continue;
      for (const raw of list as Record<string, unknown>[]) {
        // Annotators sometimes keep the source's field label ("Upgrade+: …", "Notes: …") or quote
        // the move header ("Fire Punch (Dash; cd 6s"); both are checked against the real field.
        let evidence = clean(String(raw.evidence ?? '')).replace(
          /^(Upgrade\+|Notes|Unite buffs): /,
          '',
        );
        const header = evidence.match(/^(.+?) \((Dash)/);
        if (header && norm(header[1]!) === norm(m.name) && dashMoves.has(norm(m.name)))
          evidence = `${m.name} (Dash)`;
        const ok = evidence.endsWith('(Dash)') ? !!header : text.includes(evidence);
        if (!evidence || !ok) {
          droppedEvidence++;
          dropped.push(`${id} / ${m.name} / ${key}: ${evidence.slice(0, 80)}`);
          continue;
        }
        const f = { ...base, evidence };
        const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) ? v : null);
        if (key === 'hardCC')
          tags.hardCC.push({
            ...f,
            kind: raw.kind as HardCcFact['kind'],
            seconds: num(raw.seconds),
            delivery: (raw.delivery as HardCcFact['delivery']) ?? 'area',
          });
        else if (key === 'slow')
          tags.slow.push({
            ...f,
            percent: num(raw.percent),
            seconds: num(raw.seconds),
          } as SlowFact);
        else if (key === 'mobility')
          tags.mobility.push({ ...f, kind: raw.kind as MobilityFact['kind'] });
        else if (key === 'shield' || key === 'heal' || key === 'cleanse' || key === 'unstoppable')
          tags[key].push({ ...f, target: (raw.target as TargetFact['target']) ?? 'self' });
        else (tags[key] as KitFact[]).push(f);
      }
    }
    out.set(norm(m.name), tags);
  }
  return out;
}

const cleanBuildName = (s: string) =>
  s
    .replace(/\(PLEASE READ DESCRIPTION\)/gi, '')
    .replace(/\?{2,}/g, '')
    .replace(/\s+/g, ' ')
    .trim();

type RawSet = Omit<Moveset, 'axes'> & { tags: KitTags; _cd: Record<string, number | null> };

function movesetsFor(id: string, e: UdbEntry): RawSet[] {
  const meta = moveMeta(e);
  const facts = factsFor(id, e);
  const ups = (slot: MoveSlot) =>
    [...meta.entries()].filter(([, m]) => m.slot === slot).map(([k]) => k);
  const names = new Map<string, string>();
  for (const s of e.skills) {
    names.set(norm(s.name), s.name);
    for (const u of s.upgrades ?? []) names.set(norm(u.name), u.name);
  }
  const pairs: {
    name: string | null;
    lane: string | null;
    m1: string;
    m2: string;
    held: string[];
    battle: string | null;
  }[] = [];
  let itemsOnly: { held: string[]; battle: string | null; lane: string | null } | null = null;
  for (const b of e.builds ?? []) {
    // unite-db lists the two upgrades in either order: identify each by its move slot.
    const named = (b.upgrade ?? []).map((x) => (typeof x === 'string' ? norm(x) : ''));
    const a = named.find((x) => meta.get(x)?.slot === 'move1-upgrade');
    const c = named.find((x) => meta.get(x)?.slot === 'move2-upgrade');
    const held = (b.held_items ?? []).filter((x) => typeof x === 'string');
    const battle = typeof b.battle_item === 'string' ? b.battle_item : null;
    if (!a && !c) {
      // "Items only" builds: remember the items for every combination below.
      if (held.length && !itemsOnly) itemsOnly = { held, battle, lane: b.lane ?? null };
      continue;
    }
    // A build that names only one upgrade is a family: pair it with every option of the other slot.
    for (const m1 of a ? [a] : ups('move1-upgrade'))
      for (const m2 of c ? [c] : ups('move2-upgrade')) {
        if (pairs.some((p) => p.m1 === m1 && p.m2 === m2)) continue;
        pairs.push({
          name: a && c ? cleanBuildName(b.name) : null,
          lane: b.lane ?? null,
          m1,
          m2,
          held,
          battle,
        });
      }
  }
  if (!pairs.length)
    for (const a of ups('move1-upgrade'))
      for (const c of ups('move2-upgrade'))
        pairs.push({
          name: null,
          lane: itemsOnly?.lane ?? null,
          m1: a,
          m2: c,
          held: itemsOnly?.held ?? [],
          battle: itemsOnly?.battle ?? null,
        });

  return pairs.map((p) => {
    const tags = emptyTags();
    for (const [k, t] of facts) {
      const slot = meta.get(k)?.slot;
      const inSet =
        slot === 'passive' ||
        slot === 'basic' ||
        slot === 'unite' ||
        slot === 'move1' ||
        slot === 'move2' ||
        k === p.m1 ||
        k === p.m2;
      if (!inSet) continue;
      for (const key of Object.keys(tags) as (keyof KitTags)[])
        (tags[key] as KitFact[]).push(...(t[key] as KitFact[]));
    }
    const n1 = names.get(p.m1) ?? p.m1;
    const n2 = names.get(p.m2) ?? p.m2;
    return {
      name: p.name || `${n1} / ${n2}`,
      lane: p.lane,
      moves: [n1, n2] as [string, string],
      held: p.held,
      battle: p.battle,
      unlock: [meta.get(p.m1)?.level ?? null, meta.get(p.m2)?.level ?? null] as [
        number | null,
        number | null,
      ],
      tags,
      _cd: Object.fromEntries([...meta.entries()].map(([k, m]) => [k, m.cd])),
    } satisfies RawSet;
  });
}

// ───────────────────────── Axes ─────────────────────────

const slotWeight = (s: MoveSlot) => (s === 'move1' || s === 'move2' ? 0.35 : 1);
function cdFactor(f: KitFact, cds: Record<string, number | null>) {
  if (f.slot === 'unite') return 0.35;
  if (f.slot === 'passive' || f.slot === 'basic') return 0.8;
  const cd = cds[norm(f.move)];
  return cd ? Math.min(1.6, Math.max(0.5, 9 / cd)) : 1;
}
const DELIVERY = { targeted: 1.25, area: 1.1, skillshot: 0.9, conditional: 0.55 } as const;

function rawAxes(id: string, set: RawSet): AxisValues {
  const p = catalog.pokemon.find((x) => x.id === id)!;
  const st = p.stats ?? { offense: 2.5, endurance: 2.5, mobility: 2.5, scoring: 2, support: 1 };
  const t = set.tags;
  const jungle = model.pokemon[id]?.roles[0] ?? 0;
  const count = (xs: KitFact[], pred: (x: KitFact) => boolean = () => true) =>
    xs.filter(pred).reduce((s, x) => s + slotWeight(x.slot), 0);
  const selfOnly = (x: KitFact) => (x as TargetFact).target === 'self';
  const team = (x: KitFact) => (x as TargetFact).target !== 'self';
  let cc = 0;
  for (const c of t.hardCC) {
    const sec = c.seconds ?? (c.kind === 'shove' || c.kind === 'pull' ? 0.4 : 0.6);
    cc += slotWeight(c.slot) * sec * DELIVERY[c.delivery] * cdFactor(c, set._cd);
  }
  for (const s of t.slow)
    cc +=
      slotWeight(s.slot) *
      ((s.percent ?? 25) / 100) *
      (s.seconds ?? 1.5) *
      0.4 *
      cdFactor(s, set._cd);
  const dashLike = t.mobility.filter((m) => m.kind !== 'speed_buff');
  return {
    burst: st.offense / 5 + 0.12 * Math.min(count(t.execute), 2),
    sustain:
      (0.6 * st.endurance) / 5 +
      0.1 *
        Math.min(
          count(t.shield, selfOnly) +
            count(t.heal, selfOnly) +
            count(t.unstoppable, selfOnly) +
            count(t.untargetable),
          4,
        ) +
      0.15 * Math.min(count(t.shield, team) + count(t.heal, team) + count(t.cleanse, team), 4),
    cc,
    mobility:
      (0.6 * st.mobility) / 5 +
      0.12 * count(dashLike) +
      0.05 * count(t.mobility, (m) => (m as MobilityFact).kind === 'speed_buff'),
    secure:
      (0.45 * st.offense) / 5 +
      (t.execute.length ? 0.15 : 0) +
      (t.wildBonus.length ? 0.15 : 0) +
      0.35 * jungle,
  };
}

function quantile(sorted: number[], q: number) {
  if (!sorted.length) return 0;
  const i = (sorted.length - 1) * q;
  const lo = Math.floor(i);
  const hi = Math.ceil(i);
  return sorted[lo]! + (sorted[hi]! - sorted[lo]!) * (i - lo);
}
const r3 = (x: number) => Math.round(x * 1000) / 1000;

// ───────────────────────── Pro draft statistics ─────────────────────────

interface ProStats {
  pickShare: Record<string, number>;
  source: Record<string, 'pro' | 'ranked' | 'floor'>;
  pickRate: Record<string, number | null>;
  banRate: Record<string, number | null>;
  presence: Record<string, number | null>;
  games: Record<string, number>;
  winRate: Record<string, number | null>;
  syn: Record<string, Record<string, number>>;
  synN: Record<string, Record<string, number>>;
  ans: Record<string, Record<string, number>>;
}

function proStats(games: Game[], ref: number): ProStats {
  const hl = PARAMS.halfLifeDays;
  const w = (g: Game) =>
    0.5 ** ((ref - Date.parse(g.d)) / DAY / hl) *
    (TIER_WEIGHT[history.tournaments[g.t]?.tier ?? 3] ?? 0.7);
  const release = new Map(catalog.pokemon.map((p) => [p.id, p.releaseDate]));
  const eligible = (id: string, g: Game) => {
    const r = release.get(id);
    return !r || Date.parse(r) + PARAMS.eligibilityLagDays * DAY <= Date.parse(g.d);
  };
  const picks: Record<string, number> = {};
  const bans: Record<string, number> = {};
  const wins: Record<string, number> = {};
  const decided: Record<string, number> = {};
  const elig: Record<string, number> = {};
  const eligBan: Record<string, number> = {};

  for (const g of games) {
    const gw = w(g);

    const hasBans = g.ab.length + g.bb.length > 0;
    for (const p of catalog.pokemon)
      if (eligible(p.id, g)) {
        elig[p.id] = (elig[p.id] ?? 0) + gw;
        if (hasBans) eligBan[p.id] = (eligBan[p.id] ?? 0) + gw;
      }
    for (const [side, won] of [
      [g.a, g.w === 1],
      [g.b, g.w === 2],
    ] as const)
      for (const p of side) {
        picks[p] = (picks[p] ?? 0) + gw;
        if (g.w) {
          decided[p] = (decided[p] ?? 0) + gw;
          if (won) wins[p] = (wins[p] ?? 0) + gw;
        }
      }
    for (const p of new Set([...g.ab, ...g.bb])) bans[p] = (bans[p] ?? 0) + gw;
  }

  // Lifts, stratified by half-year so two Pokémon that were merely popular at the same time
  // don't look like partners.
  const strata = new Map<string, Game[]>();
  for (const g of games) {
    const k = g.d.slice(0, 4) + (g.d.slice(5, 7) < '07' ? 'a' : 'b');
    strata.set(k, [...(strata.get(k) ?? []), g]);
  }
  const same = new Map<string, { o: number; e: number }>();
  const opp = new Map<string, { o: number; e: number }>();
  const bump = (m: Map<string, { o: number; e: number }>, k: string, o: number, e: number) => {
    const s = m.get(k) ?? { o: 0, e: 0 };
    s.o += o;
    s.e += e;
    m.set(k, s);
  };
  for (const gs of strata.values()) {
    const sw = gs.reduce((s, g) => s + w(g), 0) / gs.length;
    const n = gs.length * 2;
    const c = new Map<string, number>();
    for (const g of gs) for (const p of [...g.a, ...g.b]) c.set(p, (c.get(p) ?? 0) + 1);
    const ids = [...c.keys()];
    for (const a of ids)
      for (const b of ids) {
        if (a === b) continue;
        const base = (c.get(a)! * c.get(b)!) / n;
        bump(same, `${a}|${b}`, 0, sw * base * (4 / 9));
        bump(opp, `${a}>${b}`, 0, sw * base * (5 / 9));
      }
    for (const g of gs)
      for (const [T, O] of [
        [g.a, g.b],
        [g.b, g.a],
      ] as const)
        for (const a of T) {
          for (const b of T) if (a !== b) bump(same, `${a}|${b}`, sw, 0);
          for (const b of O) bump(opp, `${a}>${b}`, sw, 0);
        }
  }
  const K = PARAMS.liftSmoothing;
  const rawSame = new Map<string, number>();
  for (const g of games)
    for (const T of [g.a, g.b])
      for (const x of T)
        for (const y of T) if (x < y) rawSame.set(`${x}|${y}`, (rawSame.get(`${x}|${y}`) ?? 0) + 1);
  const synN: ProStats['synN'] = {};
  const syn: ProStats['syn'] = {};
  const ans: ProStats['ans'] = {};
  for (const [k, s] of same) {
    if (s.o < PARAMS.liftMinObs) continue;
    const [a, b] = k.split('|') as [string, string];
    if (a > b) continue;
    const l = (s.o + K) / (s.e + K);
    if (Math.abs(Math.log(l)) < 0.1) continue;
    (syn[a] ??= {})[b] = Math.round(l * 100) / 100;
    (synN[a] ??= {})[b] = rawSame.get(k) ?? 0;
  }
  for (const [k, s] of opp) {
    if (s.o < PARAMS.liftMinObs) continue;
    const [a, b] = k.split('>') as [string, string];
    const l = (s.o + K) / (s.e + K);
    if (l < 1.1) continue;
    (ans[a] ??= {})[b] = Math.round(l * 100) / 100;
  }

  // Average per-team pick probability of a Pokémon (5 picks over the eligible roster).
  const baseRate = 5 / catalog.pokemon.length;
  const out: ProStats = {
    pickShare: {},
    source: {},
    pickRate: {},
    banRate: {},
    presence: {},
    games: {},
    winRate: {},
    syn,
    synN,
    ans,
  };
  for (const p of catalog.pokemon) {
    const id = p.id;
    const e = elig[id] ?? 0;
    out.games[id] = Math.round((picks[id] ?? 0) * 10) / 10;
    out.source[id] = 'pro';
    // Share of the pro teams that could pick it (post-release games), shrunk towards the overall
    // per-team rate when a recent release has few games.
    out.pickShare[id] =
      ((picks[id] ?? 0) + SHARE_PRIOR_TEAMS * baseRate) / (2 * e + SHARE_PRIOR_TEAMS);
    out.pickRate[id] = e >= 30 ? Math.round(((picks[id] ?? 0) / e) * 1000) / 10 : null;
    out.banRate[id] =
      (eligBan[id] ?? 0) >= 30 ? Math.round(((bans[id] ?? 0) / eligBan[id]!) * 1000) / 10 : null;
    out.presence[id] =
      e >= 30 ? Math.round((((picks[id] ?? 0) + (bans[id] ?? 0)) / e) * 1000) / 10 : null;
    const dcd = decided[id] ?? 0;
    out.winRate[id] =
      dcd >= PARAMS.minProGames
        ? Math.round(
            (((wins[id] ?? 0) + PARAMS.winRatePriorGames / 2) / (dcd + PARAMS.winRatePriorGames)) *
              1000,
          ) / 10
        : null;
  }
  return out;
}

/** Pokémon with too few pro games borrow a prior from ranked pick rates (scaled to pro shares). */
function fillPriors(pro: ProStats): string[] {
  const borrowed: string[] = [];
  const rk = new Map((ranked?.stats ?? []).map((s) => [s.pokemonId, s.pickRate]));
  const ratios: number[] = [];
  for (const p of catalog.pokemon) {
    const r = rk.get(p.id);
    if (r && pro.games[p.id]! >= 10) ratios.push(pro.pickShare[p.id]! / (r / 100));
  }
  ratios.sort((a, b) => a - b);
  const k = quantile(ratios, 0.5) || 0.3;
  const shares = catalog.pokemon
    .filter((p) => pro.games[p.id]! >= PARAMS.minProGames)
    .map((p) => pro.pickShare[p.id]!)
    .sort((a, b) => a - b);
  const floor = quantile(shares, 0.1);
  // New releases are over-picked in ranked while players try them: never above the pro median.
  const cap = quantile(shares, 0.5);
  for (const p of catalog.pokemon) {
    if (pro.games[p.id]! >= PARAMS.minProGames) continue;
    const r = rk.get(p.id);
    pro.pickShare[p.id] = Math.min(cap, Math.max(r ? (r / 100) * k : floor, floor, 1e-3));
    pro.source[p.id] = r ? 'ranked' : 'floor';
    borrowed.push(p.id);
  }
  return borrowed;
}

// ───────────────────────── Assemble ─────────────────────────

function assemble(pro: ProStats): DraftData['pokemon'] {
  const rawSets = new Map<string, RawSet[]>();
  for (const p of catalog.pokemon) {
    const e = udbById.get(p.id);
    rawSets.set(p.id, e ? movesetsFor(p.id, e) : []);
  }
  // Normalise each axis by the 90th percentile over every moveset.
  const raw = new Map<string, AxisValues[]>();
  const all: Record<Axis, number[]> = { burst: [], sustain: [], cc: [], mobility: [], secure: [] };
  for (const [id, sets] of rawSets) {
    const v = sets.map((s) => rawAxes(id, s));
    raw.set(id, v);
    for (const a of v) for (const k of AXES) all[k].push(a[k]);
  }
  const p90 = Object.fromEntries(
    AXES.map((k) => [
      k,
      quantile(
        all[k].sort((a, b) => a - b),
        0.9,
      ) || 1,
    ]),
  ) as AxisValues;

  const spikes = new Map(playstyle.pokemon.map((x) => [x.id, x.powerSpikes ?? null]));
  const out: DraftData['pokemon'] = {};
  for (const p of catalog.pokemon) {
    const prof = model.pokemon[p.id];
    const e = udbById.get(p.id);
    const sets = (rawSets.get(p.id) ?? []).map((s, i) => {
      const a = raw.get(p.id)![i]!;
      return {
        name: s.name,
        lane: s.lane,
        moves: s.moves,
        unlock: s.unlock,
        held: s.held,
        battle: s.battle,
        axes: Object.fromEntries(
          AXES.map((k) => [k, r3(Math.min(1.25, a[k] / p90[k]))]),
        ) as AxisValues,
      } satisfies Moveset;
    });
    // Every fact once (sets only differ in their two upgrades). Evidence is kept where the UI
    // quotes it (counter reasons); other facts keep the numbers only.
    const kit = emptyTags();
    const QUOTED = new Set<keyof KitTags>([
      'hardCC',
      'antiHeal',
      'unstoppable',
      'shield',
      'heal',
      'cleanse',
      'mobility',
      'untargetable',
      'execute',
    ]);
    const e2 = udbById.get(p.id);
    if (e2)
      for (const t of factsFor(p.id, e2).values())
        for (const k of Object.keys(kit) as (keyof KitTags)[])
          for (const f of t[k] as KitFact[])
            (kit[k] as KitFact[]).push(QUOTED.has(k) ? f : { ...f, evidence: '' });
    const unite = e?.skills.find((s) => /Unite/.test(s.ability));
    const uniteLevel = Number.parseInt(unite?.level ?? '', 10);
    out[p.id] = {
      pickShare: Math.round(pro.pickShare[p.id]! * 100000) / 100000,
      priorSource: pro.source[p.id] ?? 'pro',
      pickRate: pro.pickRate[p.id] ?? null,
      banRate: pro.banRate[p.id] ?? null,
      presence: pro.presence[p.id] ?? null,
      games: pro.games[p.id] ?? 0,
      winRate: pro.winRate[p.id] ?? null,
      syn: pro.syn[p.id] ?? {},
      synN: pro.synN[p.id] ?? {},
      lanes: LANES.get(p.id) ?? null,
      answeredBy: pro.ans[p.id] ?? {},
      range: p.attackRange,
      damage: p.attackType,
      officialRole: p.role,
      stats: p.stats ?? { offense: 2.5, endurance: 2.5, mobility: 2.5, scoring: 2, support: 1 },
      roles: prof?.roles ?? [0.2, 0.2, 0.2, 0.2, 0.2],
      earlyGame: prof?.earlyGame ?? null,
      farmDependency: prof?.farmDependency ?? null,
      spikeLevel: prof?.spikeLevel ?? null,
      evolutionLevels: prof?.evolutionLevels ?? [],
      uniteLevel: Number.isFinite(uniteLevel) ? uniteLevel : null,
      kit,
      sets,
      powerSpikes: spikes.get(p.id) ?? null,
    } satisfies DraftPokemon;
  }
  return out;
}

function teamAxisQuantiles(pokemon: DraftData['pokemon']): DraftData['teamAxes'] {
  const totals: Record<Axis, number[]> = {
    burst: [],
    sustain: [],
    cc: [],
    mobility: [],
    secure: [],
  };
  for (const g of history.games.filter((x) => x.d >= TEAM_AXES_FROM))
    for (const team of [g.a, g.b]) {
      const sum = { burst: 0, sustain: 0, cc: 0, mobility: 0, secure: 0 };
      let ok = true;
      for (const id of team) {
        const a = pokemon[id]?.sets[0]?.axes;
        if (!a) {
          ok = false;
          break;
        }
        for (const k of AXES) sum[k] += a[k];
      }
      if (ok) for (const k of AXES) totals[k].push(sum[k]);
    }
  return Object.fromEntries(
    AXES.map((k) => {
      const s = totals[k].sort((a, b) => a - b);
      return [k, Array.from({ length: 11 }, (_, i) => r3(quantile(s, i / 10)))];
    }),
  ) as DraftData['teamAxes'];
}

// ───────────────────────── Backtest ─────────────────────────

interface TrainWindow {
  pro: ProStats;
  trainRoles: Record<string, number[]>;
}
const windowCache = new Map<string, TrainWindow>();
function buildWindow(train: Game[], cut: string): TrainWindow {
  const pro = proStats(train, Date.parse(cut));
  fillPriors(pro);
  return { pro, trainRoles: learnRoles(train, Date.parse(cut)) };
}

export function backtest(
  full: DraftData,
  cut = BACKTEST_CUT,
  until = '9999-12-31',
): DraftData['backtest'] {
  const games = history.games.filter((g) => g.a.length === 5 && g.b.length === 5);
  const train = games.filter((g) => g.d < cut);
  const test = games.filter((g) => g.d >= cut && g.d < until);
  if (test.length < 50) return null;
  // Roles and draft statistics come from the training games only (memoised: the weight search
  // re-runs the same window many times). The shipped role model has seen the test games.
  const cached = windowCache.get(cut) ?? buildWindow(train, cut);
  windowCache.set(cut, cached);
  const { pro, trainRoles } = cached;
  const data: DraftData = {
    ...full,
    patch: { ...full.patch, changes: {} },
    pokemon: Object.fromEntries(
      Object.entries(full.pokemon).map(([id, p]) => [
        id,
        {
          ...p,
          roles: trainRoles[id] ?? p.roles,
          pickShare: pro.pickShare[id]!,
          syn: pro.syn[id] ?? {},
          answeredBy: pro.ans[id] ?? {},
        },
      ]),
    ),
  };
  const popularity = (state: DraftState) => {
    const gone = new Set([...state.bans.ally, ...state.picks.ally, ...state.picks.enemy]);
    return Object.keys(data.pokemon)
      .filter((id) => !gone.has(id))
      .sort((a, b) => data.pokemon[b]!.pickShare - data.pokemon[a]!.pickShare);
  };
  let m1 = 0;
  let m5 = 0;
  let p1 = 0;
  let p5 = 0;
  let n = 0;
  let respM = 0;
  let respP = 0;
  let respN = 0;
  for (const g of test)
    for (const [T, O] of [
      [g.a, g.b],
      [g.b, g.a],
    ] as const) {
      const bans = [...g.ab, ...g.bb];
      for (let k = 0; k < 5; k++) {
        const hidden = T[k]!;
        const state = emptyState();
        state.bans.ally = bans;
        state.picks.ally = T.filter((_, i) => i !== k);
        state.picks.enemy = [...O];
        const ranked = rankFor('ally', state, data, { objective: false }).map((x) => x.id);
        const pop = popularity(state);
        const ri = ranked.indexOf(hidden);
        const pi = pop.indexOf(hidden);
        n++;
        if (ri === 0) m1++;
        if (ri >= 0 && ri < 5) m5++;
        if (pi === 0) p1++;
        if (pi >= 0 && pi < 5) p5++;
      }
      const state = emptyState();
      state.bans.ally = bans;
      state.picks.enemy = [...O];
      const top = rankFor('ally', state, data, { objective: false })
        .slice(0, 5)
        .map((x) => x.id);
      respM += top.filter((x) => T.includes(x)).length;
      respP += popularity(state)
        .slice(0, 5)
        .filter((x) => T.includes(x)).length;
      respN += 5;
    }

  // Why pro win rates are not used: winner accuracy of win-rate signals on the same split.
  const wr = (id: string) => (pro.winRate[id] ?? 50) / 100;
  const lg = (x: number) =>
    Math.log(Math.min(0.9, Math.max(0.1, x)) / (1 - Math.min(0.9, Math.max(0.1, x))));
  const pairRes = new Map<string, { n: number; r: number }>();
  const vsRes = new Map<string, { n: number; r: number }>();
  for (const g of train.filter((x) => x.w))
    for (const [T, O, won] of [
      [g.a, g.b, g.w === 1],
      [g.b, g.a, g.w === 2],
    ] as const) {
      const y = won ? 1 : 0;
      for (let i = 0; i < 5; i++)
        for (let j = i + 1; j < 5; j++) {
          const k = [T[i]!, T[j]!].sort().join('|');
          const s = pairRes.get(k) ?? { n: 0, r: 0 };
          s.n++;
          s.r += y - (0.5 + (wr(T[i]!) - 0.5) + (wr(T[j]!) - 0.5));
          pairRes.set(k, s);
        }
      for (const a of T)
        for (const b of O) {
          const k = `${a}>${b}`;
          const s = vsRes.get(k) ?? { n: 0, r: 0 };
          s.n++;
          s.r += y - (0.5 + (wr(a) - 0.5) - (wr(b) - 0.5));
          vsRes.set(k, s);
        }
    }
  const pr = (m: Map<string, { n: number; r: number }>, k: string) => {
    const s = m.get(k);
    return s ? s.r / (s.n + 10) : 0;
  };
  let sOk = 0;
  let yOk = 0;
  let cOk = 0;
  let sN = 0;
  let yN = 0;
  let cN = 0;
  for (const g of test.filter((x) => x.w)) {
    const a1 = g.w === 1;
    const s = g.a.reduce((v, p) => v + lg(wr(p)), 0) - g.b.reduce((v, p) => v + lg(wr(p)), 0);
    const syn = (T: string[]) => {
      let v = 0;
      for (let i = 0; i < 5; i++)
        for (let j = i + 1; j < 5; j++) v += pr(pairRes, [T[i]!, T[j]!].sort().join('|'));
      return v;
    };
    const y = syn(g.a) - syn(g.b);
    let c = 0;
    for (const a of g.a) for (const b of g.b) c += pr(vsRes, `${a}>${b}`) - pr(vsRes, `${b}>${a}`);
    if (s) {
      sN++;
      if (s > 0 === a1) sOk++;
    }
    if (y) {
      yN++;
      if (y > 0 === a1) yOk++;
    }
    if (c) {
      cN++;
      if (c > 0 === a1) cOk++;
    }
  }
  const pct = (a: number, b: number) => Math.round((a / (b || 1)) * 1000) / 10;
  return {
    cut,
    testGames: test.length,
    completeTop5: { model: pct(m5, n), popularity: pct(p5, n) },
    completeTop1: { model: pct(m1, n), popularity: pct(p1, n) },
    response: { model: pct(respM, respN), popularity: pct(respP, respN) },
    outcome: { strength: pct(sOk, sN), synergy: pct(yOk, yN), matchups: pct(cOk, cN) },
  };
}

// ───────────────────────── Team finder: quantiles and evaluation ─────────────────────────

function teamQuantiles(data: DraftData): number[] {
  const prep = prepare(data);
  const scores = history.games
    .filter((g) => g.d >= TEAM_AXES_FROM && g.a.length === 5 && g.b.length === 5)
    .flatMap((g) => [g.a, g.b])
    .map((t) => teamScore(t, prep))
    .filter(Number.isFinite)
    .sort((a, b) => a - b);
  return Array.from({ length: 21 }, (_, i) => r3(quantile(scores, i / 20)));
}

/** Deterministic PRNG so the report is reproducible. */
function mulberry(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Data restricted to what was known before `cut`, for honest evaluation. */
function asOf(full: DraftData, cut: string): DraftData {
  const train = history.games.filter((g) => g.a.length === 5 && g.b.length === 5 && g.d < cut);
  const win = windowCache.get(cut) ?? buildWindow(train, cut);
  windowCache.set(cut, win);
  return {
    ...full,
    patch: { ...full.patch, changes: {} },
    pokemon: Object.fromEntries(
      Object.entries(full.pokemon).map(([id, p]) => [
        id,
        {
          ...p,
          roles: win.trainRoles[id] ?? p.roles,
          pickShare: win.pro.pickShare[id]!,
          syn: win.pro.syn[id] ?? {},
          synN: win.pro.synN[id] ?? {},
          answeredBy: win.pro.ans[id] ?? {},
        },
      ]),
    ),
  };
}

/** Random role-valid team: one Pokémon per slot of a composition drawn by its share. */
function randomTeam(prep: Prepared, rnd: () => number, byPopularity: boolean): string[] {
  const comps = prep.compositions.filter((c) => c.share >= 0.005);
  let u = rnd() * comps.reduce((s, c) => s + c.share, 0);
  const comp = comps.find((c) => (u -= c.share) <= 0) ?? comps[0]!;
  const slots = comp.counts.flatMap((c, r) => Array.from({ length: c }, () => r));
  const team: string[] = [];
  for (const r of slots) {
    const pool = prep.ids
      .map((id, i) => ({ id, m: Math.exp(prep.roleLn[r]![i]!), w: Math.exp(prep.prior[i]!) }))
      .filter((x) => x.m >= 0.2 && !team.includes(x.id));
    const total = pool.reduce((s, x) => s + (byPopularity ? x.w : 1), 0);
    let v = rnd() * total;
    const pick = pool.find((x) => (v -= byPopularity ? x.w : 1) <= 0) ?? pool[pool.length - 1]!;
    team.push(pick.id);
  }
  return team;
}

/** Real pro teams of the test window vs random role-valid teams, scored with training data only. */
export function evaluateTeams(
  full: DraftData,
  cut = BACKTEST_CUT,
  until = '9999-12-31',
): DraftData['teamEval'] {
  const test = history.games.filter(
    (g) => g.a.length === 5 && g.b.length === 5 && g.d >= cut && g.d < until,
  );
  if (test.length < 50) return null;
  const prep = prepare(asOf(full, cut));
  const pop = (t: readonly string[]) =>
    t.reduce((s, id) => s + prep.prior[prep.index.get(id)!]!, 0);
  const rnd = mulberry(20261130);
  const NEG = 60;
  const draw = (byPop: boolean) => Array.from({ length: 4000 }, () => randomTeam(prep, rnd, byPop));
  const teamsOf = test
    .flatMap((g) => [g.a, g.b])
    .filter((t) => t.every((id) => prep.index.has(id)));
  const measure = (negs: string[][]) => {
    const score = negs.map((t) => teamScore(t, prep));
    const popN = negs.map(pop);
    let m = 0;
    let p = 0;
    teamsOf.forEach((t, k) => {
      const ms = teamScore(t, prep);
      const ps = pop(t);
      let a = 0;
      let b = 0;
      for (let j = 0; j < NEG; j++) {
        const ix = (k * 97 + j * 31) % negs.length;
        if (ms > score[ix]!) a++;
        if (ps > popN[ix]!) b++;
      }
      m += a / NEG;
      p += b / NEG;
    });
    return {
      model: Math.round((m / teamsOf.length) * 1000) / 10,
      popularity: Math.round((p / teamsOf.length) * 1000) / 10,
    };
  };
  let right = 0;
  let decided = 0;
  for (const g of test) {
    if (!g.w || ![...g.a, ...g.b].every((id) => prep.index.has(id))) continue;
    const d = teamScore(g.a, prep) - teamScore(g.b, prep);
    if (!d) continue;
    decided++;
    if (d > 0 === (g.w === 1)) right++;
  }
  return {
    cut,
    teams: teamsOf.length,
    negatives: NEG,
    percentileByPopularity: measure(draw(true)),
    percentileUniform: measure(draw(false)),
    winnerAccuracy: Math.round((right / (decided || 1)) * 1000) / 10,
  };
}

/** Team-score weights chosen on the validation window only: prints the grid. */
export function tuneTeams(full: DraftData, from: string, to: string) {
  const W = TEAM_WEIGHTS;
  const keep = { ...W };
  const rows: { role: number; prior: number; syn: number; pct: number; uni: number }[] = [];
  for (const role of [0.5, 1, 2])
    for (const prior of [0.5, 1])
      for (const syn of [0.25, 0.5, 0.75, 1, 1.5]) {
        Object.assign(W, keep, { role, prior, syn });
        const e = evaluateTeams(full, from, to)!;
        rows.push({
          role,
          prior,
          syn,
          pct: e.percentileByPopularity.model,
          uni: e.percentileUniform.model,
        });
      }
  Object.assign(W, keep);
  return rows.sort((a, b) => b.pct - a.pct);
}

// ───────────────────────── Main ─────────────────────────

function main() {
  const pro = proStats(history.games, Date.now());
  const borrowed = fillPriors(pro);
  const pokemon = assemble(pro);
  const unannotated = catalog.pokemon.filter((p) => !annotations.has(p.id)).map((p) => p.id);
  const data: DraftData = {
    version: new Date().toISOString().slice(0, 10),
    generatedAt: new Date().toISOString(),
    params: { ...PARAMS },
    coverage: {
      games: history.games.length,
      firstGame: history.firstGame,
      lastGame: history.lastGame,
      tournaments: history.tournaments.length,
    },
    backtest: null,
    patch: PATCH,
    teamAxes: teamAxisQuantiles(pokemon),
    unannotated,
    compositions: model.compositions.filter((c) => c.share >= 0.005),
    teamScoreQuantiles: [],
    teamEval: null,
    pokemon,
  };
  console.log('Backtesting…');
  data.backtest = backtest(data);
  data.teamScoreQuantiles = teamQuantiles(data);
  data.teamEval = evaluateTeams(data);
  writeFileSync(resolve('src/data/draft-data.json'), `${JSON.stringify(data)}\n`);
  writeReport(data, borrowed);
  const size = (JSON.stringify(data).length / 1024).toFixed(0);
  console.log(
    `✓ draft-data.json (${size} KB): ${Object.keys(pokemon).length} Pokémon, ` +
      `${unannotated.length} without kit annotation, ${droppedEvidence} tags dropped (evidence not found)`,
  );
  if (data.backtest) console.log('  backtest', JSON.stringify(data.backtest));
  if (data.teamEval) console.log('  teams', JSON.stringify(data.teamEval));
}

function writeReport(data: DraftData, borrowed: string[]) {
  const b = data.backtest;
  const counts = { hardCC: 0, antiHeal: 0, unstoppable: 0, shield: 0, heal: 0, execute: 0 };
  for (const p of Object.values(data.pokemon))
    for (const k of Object.keys(counts) as (keyof typeof counts)[])
      if (p.kit[k].length) counts[k]++;
  const lines = [
    '# Draft model report',
    '',
    `Generated ${data.generatedAt.slice(0, 10)} by \`npm run build:draft\` (scripts/build-draft-data.ts).`,
    '',
    '## Data',
    '',
    `- Pro games: ${data.coverage.games} (${data.coverage.firstGame} → ${data.coverage.lastGame}), ${data.coverage.tournaments} tournaments, Liquipedia (CC-BY-SA 3.0). Recency half-life ${PARAMS.halfLifeDays} days; tier weights 1 / 0.85 / 0.7.`,
    `- Liquipedia does not record pick order reliably, so draft priority is read from pick share and presence (pick + ban rate), not from "first pick" frequency.`,
    `- Kits: unite-db move text annotated move by move; every tag carries a verbatim quote that this script re-checks (${droppedEvidence} tags dropped for a quote not found). Pokémon with kit tags: hard CC ${counts.hardCC}, anti-heal ${counts.antiHeal}, unstoppable ${counts.unstoppable}, shields ${counts.shield}, healing ${counts.heal}, execute ${counts.execute}.`,
    `- Without kit annotation: ${data.unannotated.join(', ') || 'none'}.`,
    `- Prior borrowed from ranked pick rates (fewer than ${PARAMS.minProGames} pro games): ${borrowed.join(', ') || 'none'}.`,
    `- Latest patch ${data.patch.name} (${data.patch.date}) postdates every pro game; buffed Pokémon get ×${1.15} on the prior and nerfed ones ×${0.87} (heuristic, see ALGORITHMS.md).`,
    '',
    '## Backtest (train before the cut, test after)',
    '',
  ];
  if (b) {
    lines.push(
      `Cut ${b.cut}; ${b.testGames} test games.`,
      '',
      '| Task | Engine | Popularity only |',
      '| --- | --- | --- |',
      `| Hidden 5th pick of a pro team in the top 5 | ${b.completeTop5.model} % | ${b.completeTop5.popularity} % |`,
      `| Hidden 5th pick ranked first | ${b.completeTop1.model} % | ${b.completeTop1.popularity} % |`,
      `| Opposing picks predicted from one side's 5 (precision@5) | ${b.response.model} % | ${b.response.popularity} % |`,
      '',
      'Winner accuracy of pro win-rate signals on the same split (50 % = chance):',
      '',
      `- Sum of individual win rates: ${b.outcome.strength} %`,
      `- Pair (same-team) win-rate residuals: ${b.outcome.synergy} %`,
      `- Matchup (A vs B) win-rate residuals: ${b.outcome.matchups} %`,
      '',
      'Matchup win rates do not predict winners with this sample, so the engine does not use them.',
      'Roles are re-learned from the training games only and the weights were chosen on an earlier',
      'validation window (scripts/tune-draft-weights.ts), so the numbers above are not tuned on the test.',
      'Predicting the opponent’s answer barely beats popularity: treat it as possibilities.',
      'Counters come from kit mechanics and from how pros actually respond to a pick (association,',
      'not win rate). The kit rules cannot be validated against results with public data; they are',
      'shown with the move and the unite-db sentence that justify them.',
    );
  }
  const te = data.teamEval;
  if (te)
    lines.push(
      '',
      '## Team finder (docs/ALGORITHMS.md § 8)',
      '',
      `Real pro teams ≥ ${te.cut} (${te.teams}) against ${te.negatives} random role-valid teams each; weights chosen on an earlier window.`,
      '',
      '| Negatives drawn | Finder percentile | Popularity percentile |',
      '| --- | --- | --- |',
      `| by popularity (50 = chance) | ${te.percentileByPopularity.model} | ${te.percentileByPopularity.popularity} |`,
      `| uniformly | ${te.percentileUniform.model} | ${te.percentileUniform.popularity} |`,
      '',
      `Winner accuracy of the score difference: ${te.winnerAccuracy} % (50 = chance). The finder recognises pro-like teams modestly; it does not predict winners.`,
    );
  if (dropped.length) lines.push('', '## Dropped tags', '', ...dropped.map((d) => `- ${d}`));
  writeFileSync(resolve('docs/reports/draft-model-report.md'), `${lines.join('\n')}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
