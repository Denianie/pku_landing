import { SlidersHorizontal } from 'lucide-react';
import { useSettings } from '@/stores/settingsStore';
import { useSpin } from '@/stores/spinStore';
import { useUi } from '@/stores/uiStore';
import { useLocale, useT } from '@/hooks/useT';
import { useModeAvailability } from '@/hooks/useModeAvailability';
import { META_INDEX } from '@/services/data';
import { audioEngine } from '@/services/engines';
import { format } from '@/i18n';
import { ModeIcon } from './ModeIcon';

const DATA_MODES = ['meta', 'anti-meta', 'tournament-picks', 'forgotten-legends', 'meta-vs-anti'];

/**
 * The active mode, right above the machine: what will be generated and a way to change it without
 * scrolling back to the stage (the stage tabs are the main mode picker).
 */
export function ModeBar() {
  const t = useT();
  const locale = useLocale();
  const modeId = useSettings((s) => s.modeId);
  const busy = useSpin((s) => s.busy);
  const open = useUi((s) => s.open);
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
          {current.available && DATA_MODES.includes(modeId) && period && (
            <>
              {' '}
              {format(t.modes.notes.dataPeriod, {
                label: period.label[locale] ?? period.label.en ?? '',
              })}
            </>
          )}
        </span>
      </p>
      <button
        type="button"
        className="ghost-btn flex-none"
        disabled={busy}
        aria-haspopup="dialog"
        onClick={() => {
          audioEngine.play('open');
          open('modes');
        }}
      >
        <SlidersHorizontal size={16} aria-hidden="true" />
        {t.modes.change}
      </button>
    </div>
  );
}
