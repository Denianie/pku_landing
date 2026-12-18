/**
 * Daily data refresh — run once a day (CI cron or a local scheduler; see docs/DEPLOYMENT.md):
 *
 *   npm run update:daily              # refresh everything, rebuild the model, validate, test
 *   npm run update:daily -- --offline # rebuild from the local caches only (no network)
 *
 * 1. Liquipedia: new/edited tournament pages (incremental) → src/data/history/tournament-games.json
 * 2. unite-db: kit data (move levels, move types, builds)  → assets-src/unitedb/pokemon.json
 * 3. UNITE API: a NEW weekly ranked snapshot, if published → src/data/meta/<YYYY-MM>/…
 *    With meta/index.json `autoAdvance: true` the new week becomes the active ranked period;
 *    superseded weekly files move to src/data/meta/archive/ (kept, but out of the bundle). The
 *    reference period (October 2026) and the tournament period stay as they are.
 * 4. build:model → src/data/competitive-model.json (functional roles, pro strength)
 *    build:draft → src/data/draft-data.json (draft priors, synergies, kits; re-checks every kit
 *    quote against the fresh unite-db text and reports dropped tags in draft-model-report.md)
 *    build:counters → src/data/counters.json (kit counters between Pokémon, for the generator's
 *    «Enfrentamientos» criterion; read from the fresh draft data)
 *    build:clips → src/data/clips.json (tournament clips; checks every embed with YouTube oEmbed)
 * 5. validate:catalog + unit tests. Any failure exits non-zero, so CI never publishes bad data.
 *
 * Every run appends one line to docs/reports/data-updates.md. Nothing here publishes or deploys.
 */
import { spawnSync } from 'node:child_process';
import { appendFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { registerRankedWeek } from './lib/meta-periods';

const offline = process.argv.includes('--offline');
const TSX = ['tsx', '--tsconfig', 'tsconfig.node.json'];

function run(label: string, cmd: string[], opts: { allowFail?: boolean } = {}): string {
  console.log(`\n▶ ${label}`);
  const r = spawnSync('npx', cmd, { encoding: 'utf8', shell: process.platform === 'win32' });
  const out = `${r.stdout ?? ''}${r.stderr ?? ''}`;
  process.stdout.write(out);
  if (r.status !== 0 && !opts.allowFail) {
    console.error(`✗ ${label} failed (exit ${r.status}).`);
    process.exit(r.status ?? 1);
  }
  return out;
}

function main() {
  const started = new Date().toISOString();
  let rankedNote = 'offline';
  if (!offline) {
    run('Liquipedia tournament pages', [...TSX, 'scripts/fetch-tournament-history.ts']);
    run('unite-db kit data', [...TSX, 'scripts/fetch-unitedb.ts']);
    const out = run(
      'UNITE API weekly ranked snapshot',
      [...TSX, 'scripts/fetch-ranked-snapshot.ts'],
      {
        allowFail: true,
      },
    );
    const fresh = out.match(/^NEW (\S+) (\S+) (.+)$/m);
    if (fresh) {
      const [, start, end, file] = fresh;
      run('Import ranked snapshot', [
        ...TSX,
        'scripts/update-competitive-stats.ts',
        '--from',
        file!.trim(),
        '--period',
        end!.slice(0, 7),
      ]);
      for (const line of registerRankedWeek(resolve('src/data/meta'), start!, end!))
        console.log(`• ${line}`);
      rankedNote = `new week ${start} → ${end}`;
    } else {
      rankedNote = /UNCHANGED/.test(out)
        ? 'no new week'
        : 'could not read UNITE API (kept previous)';
    }
  }
  run('Tournament history dataset', [...TSX, 'scripts/build-tournament-history.ts']);
  run('Competitive model', [...TSX, 'scripts/build-competitive-model.ts', '--no-validate']);
  run('Tournament draft data', [...TSX, 'scripts/build-draft-data.ts']);
  run('Kit counter table (team generator)', [...TSX, 'scripts/build-counters.ts']);
  // Drops the clips of broadcasts that are gone; a network problem keeps the previous check.
  run('Tournament clips', [...TSX, 'scripts/build-clips.ts', ...(offline ? ['--offline'] : [])], {
    allowFail: true,
  });
  run('Catalog + snapshot validation', [...TSX, 'scripts/validate-pokemon-catalog.ts']);
  run('Unit tests', ['vitest', 'run']);

  const history = JSON.parse(
    readFileSync(resolve('src/data/history/tournament-games.json'), 'utf8'),
  ) as {
    games: unknown[];
    lastGame: string | null;
  };
  const model = JSON.parse(readFileSync(resolve('src/data/competitive-model.json'), 'utf8')) as {
    version: string;
  };
  const log = resolve('docs/reports/data-updates.md');
  if (!existsSync(log)) {
    writeFileSync(
      log,
      '# Data updates\n\nOne line per `npm run update:daily` run (newest last).\n\n| Run (UTC) | Pro games | Last pro game | Ranked | Model |\n|---|---:|---|---|---|\n',
    );
  }
  appendFileSync(
    log,
    `| ${started.slice(0, 16).replace('T', ' ')} | ${history.games.length} | ${history.lastGame} | ${rankedNote} | ${model.version} |\n`,
  );
  console.log(
    '\n✓ Daily update complete. Review `git diff`, then commit/deploy if you want it live.',
  );
}

main();
