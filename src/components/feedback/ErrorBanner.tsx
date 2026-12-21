import { AlertTriangle, X } from 'lucide-react';
import { useSpin } from '@/stores/spinStore';
import { useSettings } from '@/stores/settingsStore';
import { useUi } from '@/stores/uiStore';
import { useT } from '@/hooks/useT';
import type { GenerationSuggestion } from '@/features/team-generator/errors';
import { selectMode } from '@/hooks/useModeAvailability';

export function ErrorBanner() {
  const t = useT();
  const error = useSpin((s) => s.error);
  const linkNotice = useSpin((s) => s.linkNotice);
  const clear = useSpin((s) => s.clearError);
  const set = useSettings((s) => s.set);
  const open = useUi((s) => s.open);

  const apply = (s: GenerationSuggestion) => {
    clear();
    if (s === 'enable-cross-team-duplicates') set('allowCrossTeamDuplicates', true);
    else if (s === 'reduce-bans') open('bans');
    // three modes left (2026-12-15): Caos total draws from the whole pool, the least demanding
    else if (s === 'choose-other-mode')
      selectMode(useSettings.getState().modeId === 'chaos' ? 'balanced' : 'chaos');
    else if (s === 'relax-quotas') open('settings');
    else if (s === 'reduce-locks') useSpin.setState({ locks: [] });
  };

  if (!error && !linkNotice) return null;
  if (!error && linkNotice) {
    const text =
      linkNotice === 'loaded'
        ? t.share.loadedFromLink
        : linkNotice === 'missing'
          ? t.share.missingPokemon
          : t.share.invalidLink;
    return (
      <div
        className="mx-auto mt-3 w-full max-w-[960px] text-center text-[13px] text-ink-2"
        role="status"
      >
        {text}
      </div>
    );
  }
  const message = error
    ? ((t.errors[error.code as keyof typeof t.errors] as string | undefined) ?? t.errors.generic)
    : '';
  return (
    <div
      className="mx-auto mt-3 flex w-full max-w-[960px] items-start gap-3 rounded-[12px] border border-warning/40 bg-[#221a0c] px-4 py-3 text-[13px] text-[#fde68a]"
      data-surface="dark"
      role="alert"
    >
      <AlertTriangle size={18} className="mt-0.5 flex-none" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-medium">{message}</p>
        {error && error.suggestions.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {error.suggestions.map((s) => (
              <button
                key={s}
                type="button"
                className="min-h-[36px] rounded-[8px] border border-warning/40 px-3 text-[12px] font-semibold text-[#fde68a] hover:bg-warning/10"
                onClick={() => apply(s)}
              >
                {t.errors.suggestions[s]}
              </button>
            ))}
          </div>
        )}
      </div>
      <button
        type="button"
        className="icon-btn -my-2 -mr-2 h-9 w-9 text-[#fde68a]"
        onClick={clear}
        aria-label={t.settings.close}
      >
        <X size={16} aria-hidden="true" />
      </button>
    </div>
  );
}
