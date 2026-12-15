import { useEffect, useMemo, useState } from 'react';
import { Shuffle, SkipForward } from 'lucide-react';
import { useSpin } from '@/stores/spinStore';
import { useSettings } from '@/stores/settingsStore';
import { useT } from '@/hooks/useT';
import { generator } from '@/services/data';
import { optionsFromSettings } from '@/stores/spinStore';
import { useSeries } from '@/stores/seriesStore';
import { useCtaLabel } from '@/hooks/useCtaLabel';

export function GenerateButton() {
  const t = useT();
  const busy = useSpin((s) => s.busy);
  const spin = useSpin((s) => s.spin);
  const skip = useSpin((s) => s.skip);
  const speed = useSettings((s) => s.speed);
  const modeId = useSettings((s) => s.modeId);
  const bans = useSettings((s) => s.bannedIds);
  const dupes = useSettings((s) => s.allowCrossTeamDuplicates);
  const seriesGames = useSeries((s) => s.games);
  const seriesActive = useSeries((s) => s.active);
  const [pulse, setPulse] = useState(0);
  const available = useMemo(
    () =>
      generator.availability(modeId, {
        ...optionsFromSettings([]),
        allowCrossTeamDuplicates: dupes,
      }).available,
    // the options read the bans and the series' used Pokémon from their stores
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [modeId, bans, dupes, seriesGames, seriesActive],
  );
  const label = useCtaLabel();

  useEffect(() => {
    if (!pulse) return;
    const id = window.setTimeout(() => setPulse(0), 450);
    return () => window.clearTimeout(id);
  }, [pulse]);

  return (
    <div className="flex w-full flex-col items-center gap-3" id="cta-anchor">
      <div className="relative flex w-full flex-col items-center gap-2 sm:flex-row sm:justify-center">
        <button
          type="button"
          id="cta-main"
          className="cta w-full sm:w-auto"
          data-busy={busy}
          data-pulse={pulse > 0}
          // Stays focusable while spinning (aria-disabled), so keyboard focus is never lost.
          disabled={!available && !busy}
          aria-disabled={busy || !available}
          onPointerDown={() => {
            if (!busy && available) setPulse(Date.now());
          }}
          onClick={() => {
            if (!busy) {
              setPulse(Date.now());
              void spin();
            }
          }}
          aria-describedby="cta-hint"
        >
          <Shuffle className="cta-icon" aria-hidden="true" />
          <span>{label}</span>
        </button>
        {busy && speed !== 'instant' && (
          <button
            type="button"
            className="ghost-btn sm:absolute sm:left-[calc(50%+190px)]"
            onClick={skip}
          >
            <SkipForward size={16} aria-hidden="true" />
            {t.cta.skip}
          </button>
        )}
      </div>
      <p id="cta-hint" className="hidden text-[12px] text-ink-3 md:block">
        {t.cta.shortcutHint}
      </p>
    </div>
  );
}
