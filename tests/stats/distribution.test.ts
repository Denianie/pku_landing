/**
 * Statistical simulation over the REAL catalog and snapshots. Writes
 * docs/reports/statistical-report.md. Intentional weighting (Meta, Tournament Picks) is reported
 * as such and is not treated as a bias.
 */
import { describe, expect, it } from 'vitest';
import { writeFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import rawCatalog from '@/data/pokemon.json';
import ranked from '@/data/meta/2026-10/ranked-uniteapi-2026-11-02.json';
import worlds from '@/data/tournaments/2026-10/pokemon-unite-world-championship-2026.json';
import rawModel from '@/data/competitive-model.json';
import { CompositionModel } from '@/features/team-balancer/CompositionModel';
import { PokemonCatalogService } from '@/features/pokemon-catalog/PokemonCatalogService';
import { CompetitiveDataService } from '@/features/competitive-data/CompetitiveDataService';
import { competitiveSnapshotSchema } from '@/features/pokemon-catalog/schema';
import { TeamGenerator, DEFAULT_OPTIONS } from '@/features/team-generator/TeamGenerator';
import { STRATEGIES, type ModeId } from '@/features/team-generator/modes';
import { validateTeams } from '@/features/team-generator/ConstraintValidator';
import { SeededRandom } from '@/features/team-generator/SeededRandomGenerator';
import type {
  CompetitiveModel,
  CompetitiveSnapshot,
  PokemonCatalog,
  PokemonRole,
} from '@/types/domain';
import { POKEMON_ROLES } from '@/types/domain';

const catalog = new PokemonCatalogService(rawCatalog as PokemonCatalog);
const snapshots = [ranked, worlds].map(
  (s) => competitiveSnapshotSchema.parse(s) as CompetitiveSnapshot,
);
const competitive = new CompetitiveDataService(snapshots, '2026-10');
// Same wiring as the app (src/services/data.ts): functional roles learned from pro games.
const model = new CompositionModel(rawModel as CompetitiveModel);
const generator = new TeamGenerator(catalog, competitive, model);

const RUNS = Number(process.env.STAT_RUNS ?? 2000);

interface ModeReport {
  mode: ModeId;
  runs: number;
  poolSize: number;
  distinctSeen: number;
  neverSeenInPool: string[];
  minFreq: number;
  maxFreq: number;
  expectedUniform: number;
  maxOverExpected: number;
  chiSquareP: string;
  violations: number;
  meanBalance: number;
  p10Balance: number;
  /** % of runs where at least one team has a critical composition issue (2 junglers / none). */
  criticalShare: number;
  /** % of runs with two farm-hungry junglers on one team. */
  jungleConflictShare: number;
  /** % of runs where the composition rule had to be relaxed. */
  relaxedShare: number;
  labelShare: Record<string, number>;
  roleShare: Record<PokemonRole, number>;
  msPerSpin: number;
  sameRoleColumns: number;
  weighted: boolean;
}

/** Wilson–Hilferty approximation of the chi-square upper tail (adequate for a report flag). */
function chiSquareP(x: number, k: number): number {
  const z = (Math.cbrt(x / k) - (1 - 2 / (9 * k))) / Math.sqrt(2 / (9 * k));
  const t = 1 / (1 + 0.2316419 * Math.abs(z));
  const d = 0.3989423 * Math.exp((-z * z) / 2);
  const p =
    d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return z > 0 ? p : 1 - p;
}

function simulate(mode: ModeId): ModeReport {
  const plan = STRATEGIES[mode].plan(
    generator.env(
      new SeededRandom('plan'),
      { ...DEFAULT_OPTIONS, date: '2026-11-26' },
      null,
      mode === 'daily',
    ),
  );
  const poolIds = new Set([...plan.purple.pool, ...plan.orange.pool].map((p) => p.id));
  const freq = new Map<string, number>([...poolIds].map((id) => [id, 0]));
  const roles = Object.fromEntries(POKEMON_ROLES.map((r) => [r, 0])) as Record<PokemonRole, number>;
  const labels: Record<string, number> = {};
  const scores: number[] = [];
  let violations = 0;
  let sameRoleColumns = 0;
  let critical = 0;
  let jungleConflict = 0;
  let relaxed = 0;
  const t0 = performance.now();
  const runs = mode === 'daily' ? 1 : RUNS;
  for (let i = 0; i < runs; i++) {
    const r = generator.generate({
      modeId: mode,
      seed: `stat-${i}`,
      options: { ...DEFAULT_OPTIONS, date: '2026-11-26' },
    });
    const env = generator.env(
      new SeededRandom(`${mode}:${r.seed}`),
      { ...DEFAULT_OPTIONS, date: '2026-11-26' },
      r.context,
      mode === 'daily',
    );
    const issues = validateTeams({
      teams: r,
      catalog,
      allowCrossTeamDuplicates: false,
      plan: STRATEGIES[mode].plan(env),
    });
    if (issues.length) violations++;
    for (const id of [...r.purple, ...r.orange]) {
      freq.set(id, (freq.get(id) ?? 0) + 1);
      roles[catalog.require(id).role]++;
    }
    for (let c = 0; c < 5; c++)
      if (catalog.require(r.purple[c]!).role === catalog.require(r.orange[c]!).role)
        sameRoleColumns++;
    const comp = r.balance.composition;
    const issues2 = comp ? [...comp.purple.issues, ...comp.orange.issues] : [];
    if (issues2.some((x) => x.critical)) critical++;
    if (issues2.some((x) => x.code === 'jungle-conflict')) jungleConflict++;
    if (r.warnings.some((w) => w.code === 'composition-relaxed')) relaxed++;
    scores.push(r.balance.score);
    labels[r.balance.label] = (labels[r.balance.label] ?? 0) + 1;
  }
  const ms = (performance.now() - t0) / runs;
  const values = [...poolIds].map((id) => freq.get(id) ?? 0);
  const picks = values.reduce((a, b) => a + b, 0);
  const expected = picks / poolIds.size;
  const chi = values.reduce((s, v) => s + (v - expected) ** 2 / expected, 0);
  scores.sort((a, b) => a - b);
  const totalRoles = Object.values(roles).reduce((a, b) => a + b, 0);
  return {
    mode,
    runs,
    poolSize: poolIds.size,
    distinctSeen: values.filter((v) => v > 0).length,
    neverSeenInPool: [...poolIds].filter((id) => !freq.get(id)),
    minFreq: Math.min(...values),
    maxFreq: Math.max(...values),
    expectedUniform: Math.round(expected),
    maxOverExpected: Math.round((Math.max(...values) / expected) * 100) / 100,
    chiSquareP: runs > 1 ? chiSquareP(chi, poolIds.size - 1).toExponential(1) : '—',
    violations,
    meanBalance: Math.round(scores.reduce((a, b) => a + b, 0) / scores.length),
    p10Balance: scores[Math.floor(scores.length * 0.1)] ?? 0,
    criticalShare: Math.round((critical / runs) * 1000) / 10,
    jungleConflictShare: Math.round((jungleConflict / runs) * 1000) / 10,
    relaxedShare: Math.round((relaxed / runs) * 1000) / 10,
    labelShare: Object.fromEntries(
      Object.entries(labels).map(([k, v]) => [k, Math.round((v / runs) * 100)]),
    ),
    roleShare: Object.fromEntries(
      POKEMON_ROLES.map((r) => [r, Math.round((roles[r] / totalRoles) * 100)]),
    ) as Record<PokemonRole, number>,
    msPerSpin: Math.round(ms * 100) / 100,
    sameRoleColumns: Math.round((sameRoleColumns / (runs * 5)) * 100),
    weighted: !!(plan.purple.weight || plan.orange.weight),
  };
}

const EXPECTATIONS: Partial<Record<ModeId, string>> = {
  balanced:
    'Uniform within each role (each team gets one per role). Pokémon in small roles (Supporter 12, Defender/Speedster 13) appear more often than All-Rounders (36) — expected, not a bias. Balance objective picks among the top-4 of 32 candidates.',
  chaos: 'Uniform over all 102 (chi-square should NOT reject uniformity).',
  meta: 'Intentionally weighted toward the top-20 ranked presence (√presence + 0.5).',
  'anti-meta':
    'Bottom-20 ranked presence; uniform inside the pool apart from the balance selection.',
  'tournament-picks': 'Intentionally weighted toward the top-20 tournament presence.',
  'forgotten-legends':
    'Bottom-20 eligible tournament presence (Pokémon released after the event are excluded).',
  mirror: 'Both teams identical; one per role.',
};

describe('Statistical simulation (real catalog)', () => {
  const modes: ModeId[] = [
    'balanced',
    'chaos',
    'meta',
    'anti-meta',
    'tournament-picks',
    'forgotten-legends',
    'meta-vs-anti',
    'only-defender',
    'only-supporter',
    'only-attacker',
    'only-all-rounder',
    'only-speedster',
    'offensive-force',
    'fortress',
    'extreme-speed',
    'mirror',
    'protect-carry',
    'draft-challenge',
    'custom',
  ];
  const reports: ModeReport[] = [];

  for (const mode of modes) {
    it(`${mode}: no constraint violations, no accidental exclusions`, () => {
      const r = simulate(mode);
      reports.push(r);
      expect(r.violations).toBe(0);
      if (mode !== 'draft-challenge') expect(r.neverSeenInPool).toEqual([]);
      expect(r.msPerSpin).toBeLessThan(20);
    });
  }

  it('chaos is statistically uniform', () => {
    const chaos = reports.find((r) => r.mode === 'chaos')!;
    expect(Number(chaos.chiSquareP)).toBeGreaterThan(0.001);
    expect(chaos.maxOverExpected).toBeLessThan(1.25);
  });

  it('balanced mode yields balanced lineups with no role conflicts', () => {
    const b = reports.find((r) => r.mode === 'balanced')!;
    expect(b.meanBalance).toBeGreaterThanOrEqual(80);
    expect(b.criticalShare).toBe(0);
    expect(b.relaxedShare).toBe(0);
  });

  it('mirror teams never carry two junglers or none', () => {
    expect(reports.find((r) => r.mode === 'mirror')!.criticalShare).toBe(0);
  });

  it('writes the report', () => {
    const lines: string[] = [
      '# Statistical report — team generator',
      '',
      `Generated by \`npm run test:stats\` on ${new Date().toISOString().slice(0, 10)} · catalog ${catalog.version} (${catalog.size} Pokémon) · ${RUNS} seeded generations per mode · competitive period ${competitive.period}.`,
      '',
      'Columns: **pool** = distinct Pokémon the mode can draw; **seen** = how many appeared at least once; **min/max** = appearance counts; **max/exp** = most frequent ÷ uniform expectation; **χ² p** = uniformity test (low p is *expected* for weighted or role-templated modes); **viol.** = runs failing an invariant; **balance** = mean / 10th percentile of balanceScore; **ms** = generation time per spin (Node, this machine).',
      '',
      '| Mode | pool | seen | min | max | max/exp | χ² p | viol. | balance (mean/p10) | ms | weighted |',
      '|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|:-:|',
      ...reports.map(
        (r) =>
          `| ${r.mode} | ${r.poolSize} | ${r.distinctSeen} | ${r.minFreq} | ${r.maxFreq} | ${r.maxOverExpected} | ${r.chiSquareP} | ${r.violations} | ${r.meanBalance} / ${r.p10Balance} | ${r.msPerSpin} | ${r.weighted ? 'yes' : ''} |`,
      ),
      '',
      '## Functional-role conflicts (share of runs, %)',
      '',
      'Critical = at least one team has two farm-hungry junglers or nobody who can jungle (see docs/ALGORITHMS.md). Relaxed = the composition rule could not be met with the pool. Themed modes (only-*, fortress, offensive force, protect the carry, chaos) do not apply the rule on purpose.',
      '',
      '| Mode | critical | jungle conflict | rule relaxed |',
      '|---|---:|---:|---:|',
      ...reports.map(
        (r) => `| ${r.mode} | ${r.criticalShare} | ${r.jungleConflictShare} | ${r.relaxedShare} |`,
      ),
      '',
      '## Balance labels (share of runs, %)',
      '',
      '| Mode | very balanced | balanced | moderate | asymmetric |',
      '|---|---:|---:|---:|---:|',
      ...reports.map(
        (r) =>
          `| ${r.mode} | ${r.labelShare['very-balanced'] ?? 0} | ${r.labelShare.balanced ?? 0} | ${r.labelShare.moderate ?? 0} | ${r.labelShare.asymmetric ?? 0} |`,
      ),
      '',
      '## Role distribution (share of all picks, %)',
      '',
      `| Mode | ${POKEMON_ROLES.join(' | ')} |`,
      `|---|${POKEMON_ROLES.map(() => '---:').join('|')}|`,
      ...reports.map(
        (r) => `| ${r.mode} | ${POKEMON_ROLES.map((x) => r.roleShare[x]).join(' | ')} |`,
      ),
      '',
      '## Expected distributions',
      '',
      ...Object.entries(EXPECTATIONS).map(([m, e]) => `- **${m}** — ${e}`),
      '- **Role-only / Offensive force / Fortress** — uniform within the allowed roles; role templates keep both teams symmetric.',
      "- **Draft Challenge** — a rule is drawn per seed; Pokémon outside every rule's pool can legitimately never appear for some rules.",
      '',
      '## Findings',
      '',
      `- Constraint violations across all modes: **${reports.reduce((a, r) => a + r.violations, 0)}**.`,
      `- Accidental exclusions (pool members never drawn, excluding Draft Challenge): **${reports.filter((r) => r.mode !== 'draft-challenge').reduce((a, r) => a + r.neverSeenInPool.length, 0)}**.`,
      `- Slowest mode: **${[...reports].sort((a, b) => b.msPerSpin - a.msPerSpin)[0]?.mode}** at ${[...reports].sort((a, b) => b.msPerSpin - a.msPerSpin)[0]?.msPerSpin} ms/spin.`,
      '',
    ];
    mkdirSync(resolve('docs/reports'), { recursive: true });
    writeFileSync(resolve('docs/reports/statistical-report.md'), lines.join('\n'));
    expect(reports.length).toBe(modes.length);
  });
});
