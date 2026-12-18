import { useEffect, useState } from 'react';
import { Modal } from '@/components/ui/Modal';
import { useUi } from '@/stores/uiStore';
import { useSpin } from '@/stores/spinStore';
import { useT, useLocale } from '@/hooks/useT';
import { format } from '@/i18n';
import { useTeamName } from '@/hooks/useTeamName';
import { catalog } from '@/services/data';
import type { TeamCompositionReport, TeamId } from '@/types/domain';
import { EXPECTED_FUNCTIONAL_ROLE } from '@/types/domain';

const THEMATIC = new Set(['meta-vs-anti', 'draft-challenge']);

export function BalanceExplainer() {
  const t = useT();
  const panel = useUi((s) => s.panel);
  const close = useUi((s) => s.close);
  const result = useSpin((s) => s.result);
  const purple = useTeamName('purple');
  const orange = useTeamName('orange');
  const balance = result?.balance;
  const locale = useLocale();
  const relaxed = !!result?.warnings.some((w) => w.code === 'composition-relaxed');
  const open = panel === 'balance' && !!balance;
  // Each Pokémon's kit threats: the draft data loads only once this panel opens (threats.ts).
  const [threats, setThreats] = useState<typeof import('./threats') | null>(null);
  useEffect(() => {
    if (!open || threats) return;
    let live = true;
    void import('./threats').then((m) => live && setThreats(m));
    return () => {
      live = false;
    };
  }, [open, threats]);

  const teamBlock = (team: TeamId, report: TeamCompositionReport, label: string) => {
    const ids = team === 'purple' ? result!.purple : result!.orange;
    const enemies = team === 'purple' ? result!.orange : result!.purple;
    const names = (list: string[]) => list.map((id) => catalog.displayName(id, locale)).join(', ');
    return (
      <div key={team} className="rounded-[12px] border border-line px-4 py-3">
        <p className="text-[14px] font-semibold text-ink">{label}</p>
        <p className="text-[12px] text-ink-3">
          {format(t.balance.coherence, { n: Math.round(report.coherence * 100) })}
        </p>
        <ul className="mt-2 space-y-2 text-[13px]">
          {ids.map((id, k) => {
            const role = report.assignment[k];
            const official = catalog.get(id)?.role;
            const pseudo = role && official && EXPECTED_FUNCTIONAL_ROLE[official] !== role;
            const th = threats ? threats.threatsFor(id, enemies, t, locale) : null;
            return (
              <li key={`${id}-${k}`} className="balance-member">
                <p className="flex flex-wrap gap-x-2">
                  <span className="font-medium text-ink">{catalog.displayName(id, locale)}</span>
                  {role && (
                    <span className="text-ink-2">
                      {format(t.balance.playsAs, { role: t.functional[role].plain })}
                    </span>
                  )}
                  {pseudo && official && (
                    <span className="text-ink-3">
                      ({format(t.balance.officialRole, { role: t.roles[official].label })})
                    </span>
                  )}
                </p>
                {th && th.count > 0 && (
                  <div className="balance-threats">
                    <p className="text-[12px] text-ink-3">
                      {format(t.balance.counteredBy, { n: th.count })}
                    </p>
                    <ul>
                      {th.top.map((x) => (
                        <li key={x.by} className="text-[12px] text-ink-2">
                          <span className="font-medium text-ink">
                            {format(t.balance.watchOut, {
                              name: catalog.displayName(x.by, locale),
                            })}
                          </span>
                          {': '}
                          {x.text}
                          {x.evidence && (
                            <details>
                              <summary>{t.balance.evidence}</summary>
                              <q lang="en">{x.evidence}</q>
                            </details>
                          )}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
        {report.issues.length > 0 && (
          <ul className="mt-2 space-y-1">
            {report.issues.map((issue) => (
              <li
                key={`${issue.code}-${issue.role}`}
                className={`text-[13px] ${issue.critical ? 'text-error' : 'text-warning'}`}
              >
                {format(t.balance.issues[issue.code], {
                  names: names(issue.ids),
                  role: t.functional[issue.role].plain,
                })}
              </li>
            ))}
          </ul>
        )}
      </div>
    );
  };

  return (
    <Modal
      open={open}
      onClose={close}
      title={t.balance.title}
      subtitle={t.balance.disclaimer}
      closeLabel={t.settings.close}
    >
      {balance && (
        <div className="space-y-4">
          <p className="font-display text-xl font-semibold text-ink">
            {t.balance.labels[balance.label]}
          </p>
          {result && THEMATIC.has(result.modeId) && (
            <p className="text-[13px] text-warning">{t.balance.thematic}</p>
          )}
          {balance.capped && <p className="text-[13px] text-error">{t.balance.capped}</p>}
          {relaxed && <p className="text-[13px] text-warning">{t.balance.relaxed}</p>}
          <ul className="divide-y divide-line rounded-[12px] border border-line">
            {balance.components.map((c) => {
              const level =
                c.value === null
                  ? 'none'
                  : c.value >= 0.8
                    ? 'high'
                    : c.value >= 0.5
                      ? 'mid'
                      : 'low';
              const lead =
                c.leader && c.leader !== 'even' && level !== 'high' && level !== 'none'
                  ? format(t.balance.leads, { team: c.leader === 'purple' ? purple : orange })
                  : null;
              const width = c.value === null ? 0 : Math.round(c.value * 100);
              return (
                <li key={c.key} className="flex items-center gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <p className="text-[14px] font-medium text-ink">
                      {t.balance.components[c.key]}
                    </p>
                    <p className="text-[12px] text-ink-3">
                      {t.balance.levels[level]}
                      {lead ? ` · ${lead}` : ''}
                    </p>
                  </div>
                  <div
                    className="h-1.5 w-24 flex-none overflow-hidden rounded-full bg-line"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${width}%`,
                        background:
                          level === 'high' ? '#22C55E' : level === 'mid' ? '#F59E0B' : '#94A3B8',
                      }}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
          {balance.composition && result && (
            <section aria-labelledby="balance-composition" className="space-y-2">
              <h3
                id="balance-composition"
                className="font-display text-[15px] font-semibold text-ink"
              >
                {t.balance.compositionTitle}
              </h3>
              <p className="text-[12px] text-ink-3">{t.balance.threatsNote}</p>
              {teamBlock('purple', balance.composition.purple, purple)}
              {teamBlock('orange', balance.composition.orange, orange)}
            </section>
          )}
          <p className="text-[12px] text-ink-3">
            {format(t.balance.coverage, { n: Math.round(balance.dataCoverage * 100) })}
          </p>
        </div>
      )}
    </Modal>
  );
}
