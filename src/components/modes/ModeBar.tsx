import { useSettings } from '@/stores/settingsStore';
import { useSpin } from '@/stores/spinStore';
import { useLocale, useT } from '@/hooks/useT';
import { selectMode, useModeAvailability } from '@/hooks/useModeAvailability';
import { FEATURED_MODES } from '@/features/team-generator/modes';
import { META_INDEX } from '@/services/data';
import { format } from '@/i18n';
import { ModeIcon } from './ModeIcon';

/**
 * The active mode, right above the machine: what will be generated, and the three modes to switch
 * to without scrolling back to the stage (the stage tabs are the main mode picker).
 */
export function ModeBar() {
  const t = useT();
  const locale = useLocale();
  const modeId = useSettings((s) => s.modeId);
  const busy = useSpin((s) => s.busy);
  const availability = useModeAvailability();
  const current = availability(modeId);
  const period = META_INDEX.periods.find((p) => p.period === META_INDEX.activePeriod);

  return (
    <div className="mode-bar">
      <ModeIcon modeId={modeId} size={18} className="flex-none" />
      <p className="min-w-0 flex-1" aria-live="polite">
        <strong className="font-display font-semibold">{t.modes.items[modeId].name}</strong>
        <span className="mode-bar-sep" aria-hidden="true">
          ·
        </span>
        <span className="text-ink-2">
          {current.available
            ? t.modes.items[modeId].short
            : t.modes.reasons[current.reason ?? 'insufficient-pool']}
          {current.available && modeId === 'meta' && period && (
            <>
              {' '}
              {format(t.modes.notes.dataPeriod, {
                label: period.label[locale] ?? period.label.en ?? '',
              })}
            </>
          )}
        </span>
      </p>
      <div className="mode-bar-picks" role="group" aria-label={t.modes.switch}>
        {FEATURED_MODES.map((id) => {
          const a = availability(id);
          return (
            <button
              key={id}
              type="button"
              className="mode-bar-pick"
              aria-pressed={modeId === id}
              disabled={busy || !a.available}
              title={a.reason ? t.modes.reasons[a.reason] : t.modes.items[id].short}
              onClick={() => selectMode(id)}
            >
              {t.modes.items[id].name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
