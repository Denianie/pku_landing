import { Info } from 'lucide-react';
import { useSpin } from '@/stores/spinStore';
import { useSettings } from '@/stores/settingsStore';
import { useUi } from '@/stores/uiStore';
import { useT } from '@/hooks/useT';
import { ModeIcon } from '@/components/modes/ModeIcon';
import type { BalanceLabel } from '@/types/domain';

const SEGMENTS: Record<BalanceLabel, number> = {
  'very-balanced': 4,
  balanced: 3,
  moderate: 2,
  asymmetric: 1,
};

export function TeamBalanceIndicator() {
  const t = useT();
  const balance = useSpin((s) => (s.busy ? null : (s.result?.balance ?? null)));
  const open = useUi((s) => s.open);
  if (!balance) return <span className="hidden sm:block" />;
  const filled = SEGMENTS[balance.label];
  const label = t.balance.labels[balance.label];
  return (
    <button
      type="button"
      onClick={() => open('balance')}
      className="group inline-flex min-h-[44px] max-w-full flex-none items-center gap-1.5 rounded-[10px] px-1.5 text-left transition-colors hover:bg-surface/70 sm:gap-2 sm:px-2"
      aria-label={`${t.balance.title}: ${label}. ${t.balance.explain}`}
    >
      <span className="hidden gap-[3px] min-[360px]:flex" aria-hidden="true">
        {[0, 1, 2, 3].map((i) => (
          <span
            key={i}
            className="h-[14px] w-[5px] rounded-[2px] transition-colors"
            style={{
              background:
                i < filled
                  ? filled >= 3
                    ? '#22C55E'
                    : filled === 2
                      ? '#F59E0B'
                      : '#94A3B8'
                  : '#263247',
            }}
          />
        ))}
      </span>
      <span className="truncate text-[12px] font-semibold text-ink sm:text-[13px]">
        <span className="min-[480px]:hidden">{t.balance.short[balance.label]}</span>
        <span className="hidden min-[480px]:inline">{label}</span>
      </span>
      <Info
        size={14}
        className="hidden flex-none text-ink-3 group-hover:text-ink-2 sm:block"
        aria-hidden="true"
      />
    </button>
  );
}

export function VersusDivider() {
  const t = useT();
  const modeId = useSettings((s) => s.modeId);
  const active = useSpin((s) => s.phase === 'COMPLETED' && !s.busy && !!s.result);
  const spins = useSpin((s) => s.spins);
  return (
    <div className="versus" data-active={active} key={active ? `vs-${spins}` : 'vs'}>
      <div className="versus-side">
        <span className="inline-flex min-w-0 items-center gap-2 rounded-full border border-line bg-bg/60 py-1 pl-2 pr-2 text-[12px] font-semibold text-ink-2 min-[480px]:pr-3">
          <ModeIcon modeId={modeId} size={14} className="flex-none text-purple-hi" />
          <span className="sr-only min-[480px]:not-sr-only min-[480px]:truncate">
            {t.modes.items[modeId].name}
          </span>
        </span>
      </div>
      <div className="vs-badge" aria-hidden="true">
        {t.teams.vs}
      </div>
      <div className="versus-side right">
        <TeamBalanceIndicator />
      </div>
    </div>
  );
}
