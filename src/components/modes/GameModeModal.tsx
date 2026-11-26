import { Check } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { useUi } from '@/stores/uiStore';
import { useSettings } from '@/stores/settingsStore';
import { useT } from '@/hooks/useT';
import {
  MODE_META,
  DRAFT_RULE_IDS,
  type ModeCategory,
  type ModeId,
  type DraftRuleId,
} from '@/features/team-generator/modes';
import { format } from '@/i18n';
import { ModeIcon } from './ModeIcon';
import { selectMode, useModeAvailability } from '@/hooks/useModeAvailability';

const CATEGORIES: ModeCategory[] = [
  'core',
  'roles',
  'competitive',
  'themed',
  'challenge',
  'custom',
];

export function GameModeModal() {
  const t = useT();
  const panel = useUi((s) => s.panel);
  const close = useUi((s) => s.close);
  const open = useUi((s) => s.open);
  const modeId = useSettings((s) => s.modeId);
  const draftRuleId = useSettings((s) => s.draftRuleId);
  const setSetting = useSettings((s) => s.set);
  const availability = useModeAvailability();

  const choose = (id: ModeId) => {
    selectMode(id);
    if (id === 'custom') open('settings');
    else close();
  };

  return (
    <Modal
      open={panel === 'modes'}
      onClose={close}
      title={t.modes.panelTitle}
      subtitle={t.modes.panelSubtitle}
      size="lg"
      closeLabel={t.settings.close}
    >
      <div className="space-y-6">
        {CATEGORIES.map((cat) => {
          const modes = MODE_META.filter((m) => m.category === cat);
          return (
            <section key={cat} aria-labelledby={`cat-${cat}`}>
              <h3 id={`cat-${cat}`} className="field-label mb-2.5">
                {t.modes.categories[cat]}
              </h3>
              <ul className="grid gap-2 sm:grid-cols-2">
                {modes.map((m) => {
                  const a = availability(m.id);
                  const selected = modeId === m.id;
                  const note =
                    m.id === 'mirror'
                      ? t.modes.notes.mirror
                      : m.id === 'daily'
                        ? t.modes.notes.dailyIgnores
                        : null;
                  return (
                    <li key={m.id}>
                      <button
                        type="button"
                        onClick={() => choose(m.id)}
                        disabled={!a.available}
                        aria-pressed={selected}
                        className={`group flex h-full w-full items-start gap-3 rounded-[14px] border p-3.5 text-left transition-colors duration-200 ${
                          selected
                            ? 'border-purple/70 bg-cta/15'
                            : 'border-line bg-bg/40 hover:border-[#3a4a66] hover:bg-surface/60'
                        } disabled:cursor-not-allowed disabled:opacity-60`}
                      >
                        <span
                          className={`grid h-10 w-10 flex-none place-items-center rounded-[10px] border ${
                            selected
                              ? 'border-purple/60 bg-purple/20 text-purple-hi'
                              : 'border-line bg-surface text-ink-2'
                          }`}
                        >
                          <ModeIcon modeId={m.id} size={18} />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="flex items-center gap-2">
                            <span className="font-display text-[15px] font-semibold text-ink">
                              {t.modes.items[m.id].name}
                            </span>
                            {selected && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-purple/25 px-2 py-0.5 text-[11px] font-semibold text-purple-hi">
                                <Check size={12} aria-hidden="true" />
                                {t.modes.selected}
                              </span>
                            )}
                          </span>
                          <span className="mt-0.5 block text-[13px] leading-snug text-ink-2">
                            {t.modes.items[m.id].short}
                          </span>
                          {!a.available && a.reason && (
                            <span className="mt-1.5 block text-[12px] font-medium text-warning">
                              {t.modes.unavailable}: {t.modes.reasons[a.reason]}
                            </span>
                          )}
                          {a.available && note && (
                            <span className="mt-1.5 block text-[12px] text-ink-3">{note}</span>
                          )}
                          {a.available && a.poolSize !== undefined && m.category !== 'core' && (
                            <span className="mt-1 block text-[11px] text-ink-3">
                              {format(t.modes.poolSize, { n: a.poolSize })}
                            </span>
                          )}
                        </span>
                      </button>
                      {m.id === 'draft-challenge' && a.available && (
                        <label className="mt-1.5 flex items-center justify-between gap-2 px-1 text-[12px] text-ink-2">
                          <span>{t.settings.draftRule}</span>
                          <select
                            className="min-h-[36px] rounded-[8px] border border-line bg-bg px-2 text-[13px] text-ink"
                            value={draftRuleId ?? ''}
                            onChange={(e) =>
                              setSetting(
                                'draftRuleId',
                                (e.target.value || null) as DraftRuleId | null,
                              )
                            }
                          >
                            <option value="">{t.draftRules.random}</option>
                            {DRAFT_RULE_IDS.map((r) => (
                              <option key={r} value={r}>
                                {t.draftRules[r].name}
                              </option>
                            ))}
                          </select>
                        </label>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        })}
      </div>
    </Modal>
  );
}
