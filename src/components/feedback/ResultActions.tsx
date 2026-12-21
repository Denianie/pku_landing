import { History, Share2, Star, Trophy } from 'lucide-react';
import { useSpin } from '@/stores/spinStore';
import { useUi } from '@/stores/uiStore';
import { useLibrary, sameLineup } from '@/stores/libraryStore';
import { useSeries } from '@/stores/seriesStore';
import { useT } from '@/hooks/useT';
import { analytics } from '@/features/analytics/AnalyticsService';

export function ResultActions() {
  const t = useT();
  const result = useSpin((s) => s.result);
  const busy = useSpin((s) => s.busy);
  const open = useUi((s) => s.open);
  const favorites = useLibrary((s) => s.favorites);
  const isFav = !!result && favorites.some((f) => sameLineup(f, result));
  const ready = !!result && !busy;
  const series = useSeries((s) => s.active);
  const setSeries = useSeries((s) => s.setActive);

  return (
    <div className="flex flex-wrap items-center justify-center gap-0 min-[360px]:gap-1 sm:gap-2 [&>button]:max-[359px]:px-2.5 [&>button]:max-[359px]:text-[13px]">
      <button
        type="button"
        className="ghost-btn"
        onClick={() => {
          open('history');
          analytics.track('history_opened');
        }}
      >
        <History size={17} aria-hidden="true" />
        {t.actions.history}
      </button>
      <button
        type="button"
        className="ghost-btn"
        disabled={!ready}
        onClick={() => open('share')}
        aria-haspopup="dialog"
      >
        <Share2 size={17} aria-hidden="true" />
        {t.actions.share}
      </button>
      <button
        type="button"
        className="ghost-btn"
        onClick={() => open('favorites')}
        aria-haspopup="dialog"
      >
        {/* (filled in ink when it is a favourite: the amber star was 1.1–1.6:1 on the pastel page) */}
        <Star size={17} aria-hidden="true" className={isFav ? 'fill-current' : ''} />
        {t.actions.favorites}
      </button>
      <button
        type="button"
        className="ghost-btn"
        aria-pressed={series}
        disabled={busy}
        onClick={() => {
          setSeries(!series);
          if (!series) document.getElementById('series')?.scrollIntoView({ block: 'nearest' });
        }}
      >
        <Trophy size={17} aria-hidden="true" className={series ? 'fill-current' : ''} />
        {t.series.toggle}
      </button>
    </div>
  );
}
