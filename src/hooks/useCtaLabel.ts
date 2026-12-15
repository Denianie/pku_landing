import { useSpin } from '@/stores/spinStore';
import { useSeries } from '@/stores/seriesStore';
import { gameNumber, isOver } from '@/features/series/series';
import { format } from '@/i18n';
import { useT } from './useT';

/** Text of every GENERATE button (stage, machine, docked): spin state and the series' game. */
export function useCtaLabel(): string {
  const t = useT();
  const busy = useSpin((s) => s.busy);
  const hasResult = useSpin((s) => !!s.result);
  const active = useSeries((s) => s.active);
  const games = useSeries((s) => s.games);
  if (busy) return t.cta.generating;
  if (active)
    return isOver(games) ? t.series.ctaNew : format(t.series.cta, { n: gameNumber(games) });
  return hasResult ? t.cta.again : t.cta.generate;
}
