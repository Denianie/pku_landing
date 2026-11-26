import { mkdirSync, readFileSync, readdirSync, renameSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export interface Period {
  period: string;
  label: Record<string, string>;
  note: Record<string, string>;
}
export interface MetaIndexFile {
  activePeriod: string;
  tournamentPeriod?: string;
  referencePeriod?: string;
  autoAdvance?: boolean;
  periods: Period[];
  endOfService: string | null;
}

const MONTH_ES = [
  'enero',
  'febrero',
  'marzo',
  'abril',
  'mayo',
  'junio',
  'julio',
  'agosto',
  'septiembre',
  'octubre',
  'noviembre',
  'diciembre',
];
const MONTH_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

/**
 * Registers a new weekly ranked snapshot (already written to <metaDir>/<YYYY-MM>/ by update:stats)
 * in meta/index.json. With `autoAdvance` it becomes the active ranked period, and superseded weekly
 * files move to <metaDir>/archive/ — kept in the repo, out of the bundle. The reference period and
 * the tournament period are never touched. Returns a log of what changed.
 */
export function registerRankedWeek(metaDir: string, start: string, end: string): string[] {
  const log: string[] = [];
  const indexPath = join(metaDir, 'index.json');
  const index = JSON.parse(readFileSync(indexPath, 'utf8')) as MetaIndexFile;
  const period = end.slice(0, 7);
  const m = Number(period.slice(5, 7)) - 1;
  const year = period.slice(0, 4);
  const entry: Period = {
    period,
    label: {
      es: `${MONTH_ES[m]} ${year} · semana del ${start} al ${end}`,
      en: `${MONTH_EN[m]} ${year} · week of ${start} to ${end}`,
    },
    note: {
      es: `Clasificatorias: UNITE API del ${start} al ${end} (importado automáticamente). Torneos: los del periodo ${index.tournamentPeriod ?? index.activePeriod}; la fuerza en torneos usa todo el histórico desde 2022.`,
      en: `Ranked: UNITE API, ${start} to ${end} (imported automatically). Tournaments: those of period ${index.tournamentPeriod ?? index.activePeriod}; tournament strength uses the full history since 2022.`,
    },
  };
  const at = index.periods.findIndex((p) => p.period === period);
  if (at >= 0) index.periods[at] = entry;
  else index.periods.unshift(entry);
  if (!index.autoAdvance) {
    writeFileSync(indexPath, `${JSON.stringify(index, null, 2)}\n`);
    log.push(`${period} registered; autoAdvance is off, active period stays ${index.activePeriod}`);
    return log;
  }
  index.tournamentPeriod ??= index.activePeriod;
  index.activePeriod = period;
  writeFileSync(indexPath, `${JSON.stringify(index, null, 2)}\n`);
  // Keep in the bundle: the reference period and the newest ranked file of the active period.
  const keep = new Set([index.referencePeriod, index.tournamentPeriod]);
  for (const dir of readdirSync(metaDir)) {
    if (dir === 'archive' || dir === 'index.json' || keep.has(dir)) continue;
    const files = readdirSync(join(metaDir, dir)).filter((f) => f.startsWith('ranked-'));
    const newest = dir === period ? files.sort().at(-1) : undefined;
    for (const f of files) {
      if (f === newest) continue;
      const target = join(metaDir, 'archive', dir);
      mkdirSync(target, { recursive: true });
      renameSync(join(metaDir, dir, f), join(target, f));
      log.push(`archived ${dir}/${f}`);
    }
  }
  log.push(`active ranked period → ${period}`);
  return log;
}
