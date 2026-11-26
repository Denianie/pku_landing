/** Daily pipeline: registering new weekly ranked snapshots (scripts/lib/meta-periods.ts). */
import { afterEach, describe, expect, it } from 'vitest';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { registerRankedWeek, type MetaIndexFile } from '../../scripts/lib/meta-periods';

let dir = '';
afterEach(() => {
  if (dir) rmSync(dir, { recursive: true, force: true });
});

function setup(autoAdvance: boolean): string {
  dir = mkdtempSync(join(tmpdir(), 'meta-'));
  const index: MetaIndexFile = {
    activePeriod: '2026-10',
    tournamentPeriod: '2026-10',
    referencePeriod: '2026-10',
    autoAdvance,
    periods: [{ period: '2026-10', label: { es: 'oct', en: 'oct' }, note: { es: '', en: '' } }],
    endOfService: '2027-03-23',
  };
  writeFileSync(join(dir, 'index.json'), JSON.stringify(index));
  const put = (period: string, start: string) => {
    mkdirSync(join(dir, period), { recursive: true });
    writeFileSync(join(dir, period, `ranked-uniteapi-${start}.json`), '{}');
  };
  put('2026-10', '2026-11-02');
  return dir;
}
const read = () => JSON.parse(readFileSync(join(dir, 'index.json'), 'utf8')) as MetaIndexFile;
const put = (period: string, start: string) => {
  mkdirSync(join(dir, period), { recursive: true });
  writeFileSync(join(dir, period, `ranked-uniteapi-${start}.json`), '{}');
};

describe('registerRankedWeek', () => {
  it('activates new weeks, archives superseded ones and keeps the reference period', () => {
    setup(true);
    put('2026-11', '2026-11-16');
    registerRankedWeek(dir, '2026-11-16', '2026-11-23');
    expect(read().activePeriod).toBe('2026-11');
    expect(read().tournamentPeriod).toBe('2026-10');
    expect(read().periods[0]!.label.es).toContain('2026-11-16');

    put('2026-11', '2026-11-23');
    registerRankedWeek(dir, '2026-11-23', '2026-11-30');
    expect(existsSync(join(dir, '2026-11', 'ranked-uniteapi-2026-11-23.json'))).toBe(true);
    expect(existsSync(join(dir, 'archive', '2026-11', 'ranked-uniteapi-2026-11-16.json'))).toBe(
      true,
    );
    expect(read().periods.filter((p) => p.period === '2026-11')).toHaveLength(1);

    put('2026-12', '2026-11-30');
    registerRankedWeek(dir, '2026-11-30', '2026-12-07');
    expect(read().activePeriod).toBe('2026-12');
    expect(existsSync(join(dir, 'archive', '2026-11', 'ranked-uniteapi-2026-11-23.json'))).toBe(
      true,
    );
    // The October reference snapshot never moves.
    expect(existsSync(join(dir, '2026-10', 'ranked-uniteapi-2026-11-02.json'))).toBe(true);
  });

  it('only registers the period when autoAdvance is off', () => {
    setup(false);
    put('2026-11', '2026-11-16');
    registerRankedWeek(dir, '2026-11-16', '2026-11-23');
    expect(read().activePeriod).toBe('2026-10');
    expect(read().periods.map((p) => p.period)).toContain('2026-11');
    expect(existsSync(join(dir, '2026-11', 'ranked-uniteapi-2026-11-16.json'))).toBe(true);
  });
});
