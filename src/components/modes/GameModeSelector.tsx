import { useSettings } from '@/stores/settingsStore';
import { useSpin } from '@/stores/spinStore';
import { useT } from '@/hooks/useT';
import { FEATURED_MODES, type ModeId } from '@/features/team-generator/modes';
import { selectMode, useModeAvailability } from '@/hooks/useModeAvailability';
import { META_INDEX } from '@/services/data';
import { useLocale } from '@/hooks/useT';
import { format } from '@/i18n';
import { ModeIcon } from './ModeIcon';

export function GameModeSelector() {
  const t = useT();
  const locale = useLocale();
  const modeId = useSettings((s) => s.modeId);
  const busy = useSpin((s) => s.busy);
  const availability = useModeAvailability();
  const chips: ModeId[] = FEATURED_MODES;
  const current = availability(modeId);
  const period = META_INDEX.periods.find((p) => p.period === META_INDEX.activePeriod);
  const isDataMode = modeId === 'meta';

  return (
    <section className="mx-auto w-full max-w-[960px]" aria-labelledby="modes-label">
      <h2 id="modes-label" className="sr-only">
        {t.modes.label}
      </h2>
      <div
        className="grid grid-cols-2 gap-2 min-[560px]:flex min-[560px]:flex-wrap min-[560px]:justify-center"
        role="group"
        aria-labelledby="modes-label"
      >
        {chips.map((id) => {
          const a = availability(id);
          const reason = a.reason ? t.modes.reasons[a.reason] : undefined;
          return (
            <button
              key={id}
              type="button"
              className="chip justify-center"
              aria-pressed={modeId === id}
              disabled={busy || !a.available}
              title={reason ?? t.modes.items[id].short}
              onClick={() => selectMode(id)}
            >
              <ModeIcon modeId={id} size={16} className={modeId === id ? 'text-purple-hi' : ''} />
              <span className="truncate">{t.modes.items[id].name}</span>
            </button>
          );
        })}
      </div>
      <p
        className="mx-auto mt-2.5 min-h-[20px] max-w-[60ch] px-2 text-center text-[13px] text-ink-2"
        aria-live="polite"
      >
        {current.available
          ? t.modes.items[modeId].short
          : t.modes.reasons[current.reason ?? 'insufficient-pool']}
        {current.available && isDataMode && period && (
          <span className="text-ink-3">
            {' '}
            ·{' '}
            {format(t.modes.notes.dataPeriod, {
              label: period.label[locale] ?? period.label.en ?? '',
            })}
          </span>
        )}
      </p>
    </section>
  );
}
