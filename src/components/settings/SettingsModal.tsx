import { useState, type ReactNode } from 'react';
import { BarChart3, Ban, Expand, Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { useUi } from '@/stores/uiStore';
import { useSettings } from '@/stores/settingsStore';
import { useLibrary } from '@/stores/libraryStore';
import { useT } from '@/hooks/useT';
import { format } from '@/i18n';
import { POKEMON_ROLES, TEAM_SIZE, type PokemonRole } from '@/types/domain';
import { audioEngine } from '@/services/engines';
import { analytics } from '@/features/analytics/AnalyticsService';
import { sanitizeTeamName } from '@/features/sharing/ShareService';
import type { SpinSpeed } from '@/features/animation-engine/timeline';
import type { BalanceLevel } from '@/features/team-generator/modes';
import { RoleIcon } from '@/components/ui/RoleSprite';
import { PokemonPicker } from './PokemonPicker';

function Row({
  label,
  hint,
  children,
  htmlFor,
}: {
  label: string;
  hint?: string;
  children: ReactNode;
  htmlFor?: string;
}) {
  return (
    <div className="flex min-h-[48px] items-center justify-between gap-4">
      <div className="min-w-0">
        <label htmlFor={htmlFor} className="text-[14px] font-medium text-ink">
          {label}
        </label>
        {hint && <p className="text-[12px] leading-snug text-ink-3">{hint}</p>}
      </div>
      <div className="flex-none">{children}</div>
    </div>
  );
}

function Toggle({
  id,
  checked,
  onChange,
  label,
}: {
  id: string;
  checked: boolean;
  onChange: (v: boolean) => void;
  label: string;
}) {
  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      className="toggle"
      onClick={() => onChange(!checked)}
    />
  );
}

function Seg<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: { value: T; label: string }[];
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="seg" role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          role="radio"
          aria-checked={value === o.value}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-1">
      <h3 className="field-label pb-1">{title}</h3>
      {children}
    </section>
  );
}

export function SettingsModal() {
  const t = useT();
  const panel = useUi((s) => s.panel);
  const close = useUi((s) => s.close);
  const open = useUi((s) => s.open);
  const toast = useUi((s) => s.toast);
  const s = useSettings();
  const clearAll = useLibrary((x) => x.clearAll);
  const [confirming, setConfirming] = useState(false);

  const setSpeed = (v: SpinSpeed) => {
    s.set('speed', v);
    analytics.track('animation_speed_changed', { speed: v });
  };
  const toggleRole = (r: PokemonRole) => {
    const roles = s.custom.allowedRoles.includes(r)
      ? s.custom.allowedRoles.filter((x) => x !== r)
      : [...s.custom.allowedRoles, r];
    if (!roles.length) return;
    const quotas = { ...s.custom.roleQuotas };
    if (!roles.includes(r)) delete quotas[r];
    s.set('custom', { ...s.custom, allowedRoles: roles, roleQuotas: quotas });
  };
  const quotaTotal = Object.values(s.custom.roleQuotas).reduce((a, b) => a + (b ?? 0), 0);
  const setQuota = (r: PokemonRole, n: number) => {
    const current = s.custom.roleQuotas[r] ?? 0;
    if (n < 0 || n > TEAM_SIZE || quotaTotal - current + n > TEAM_SIZE) return;
    s.set('custom', { ...s.custom, roleQuotas: { ...s.custom.roleQuotas, [r]: n } });
  };

  const fullscreen = () => {
    const el = document.getElementById('machine');
    close();
    if (document.fullscreenElement) void document.exitFullscreen();
    else void el?.requestFullscreen?.().catch(() => undefined);
  };

  return (
    <Modal
      open={panel === 'settings'}
      onClose={close}
      title={t.settings.title}
      size="lg"
      closeLabel={t.settings.close}
    >
      <div className="grid gap-6 md:grid-cols-2 md:gap-x-8">
        <div className="space-y-6">
          <Section title={t.settings.sound}>
            <Row label={t.settings.soundEnabled} htmlFor="set-sound">
              <Toggle
                id="set-sound"
                label={t.settings.soundEnabled}
                checked={s.soundEnabled}
                onChange={(v) => {
                  s.set('soundEnabled', v);
                  audioEngine.setMuted(!v);
                  if (v) void audioEngine.unlock().then(() => audioEngine.play('select'));
                  analytics.track('audio_toggled', { enabled: v });
                }}
              />
            </Row>
            <div className="py-1">
              <label
                htmlFor="set-volume"
                className="flex items-center justify-between text-[14px] font-medium text-ink"
              >
                {t.settings.volume}
                <span className="text-[12px] tabular-nums text-ink-3">
                  {Math.round(s.volume * 100)}%
                </span>
              </label>
              <input
                id="set-volume"
                type="range"
                className="range"
                min={0}
                max={1}
                step={0.05}
                value={s.volume}
                disabled={!s.soundEnabled}
                onChange={(e) => {
                  const v = Number(e.target.value);
                  s.set('volume', v);
                  audioEngine.setVolume(v);
                }}
                onPointerUp={() => audioEngine.play('select')}
              />
            </div>
            <Row label={t.settings.hoverSound} htmlFor="set-hover">
              <Toggle
                id="set-hover"
                label={t.settings.hoverSound}
                checked={s.hoverSound}
                onChange={(v) => s.set('hoverSound', v)}
              />
            </Row>
          </Section>

          <Section title={t.settings.animation}>
            <div className="space-y-2 py-1">
              <p className="text-[14px] font-medium text-ink">{t.settings.speed}</p>
              <Seg
                label={t.settings.speed}
                value={s.speed}
                onChange={setSpeed}
                options={(['cinematic', 'fast', 'instant'] as const).map((v) => ({
                  value: v,
                  label: t.settings.speeds[v],
                }))}
              />
            </div>
            <div className="space-y-2 py-1">
              <p className="text-[14px] font-medium text-ink">{t.settings.motion}</p>
              <Seg
                label={t.settings.motion}
                value={s.motion}
                onChange={(v) => s.set('motion', v)}
                options={(['system', 'reduce', 'full'] as const).map((v) => ({
                  value: v,
                  label: t.settings.motionModes[v],
                }))}
              />
            </div>
          </Section>

          <Section title={t.settings.rules}>
            <Row label={t.settings.crossDupes} hint={t.settings.crossDupesHint} htmlFor="set-dupes">
              <Toggle
                id="set-dupes"
                label={t.settings.crossDupes}
                checked={s.allowCrossTeamDuplicates}
                onChange={(v) => s.set('allowCrossTeamDuplicates', v)}
              />
            </Row>
            <Row
              label={t.settings.bans}
              hint={format(t.settings.bansCount, { n: s.bannedIds.length })}
            >
              <button type="button" className="ghost-btn border-line" onClick={() => open('bans')}>
                <Ban size={16} aria-hidden="true" />
                {t.settings.manageBans}
              </button>
            </Row>
          </Section>

          <Section title={t.settings.teamNames}>
            <div className="grid grid-cols-2 gap-2 py-1">
              {(['purple', 'orange'] as const).map((team) => (
                <label key={team} className="block" data-team={team}>
                  <span className="text-[12px] font-semibold" style={{ color: 'var(--team-hi)' }}>
                    {team === 'purple' ? t.teams.purple : t.teams.orange}
                  </span>
                  <input
                    type="text"
                    maxLength={24}
                    value={s.teamNames[team] ?? ''}
                    placeholder={team === 'purple' ? t.teams.purple : t.teams.orange}
                    onChange={(e) =>
                      s.set('teamNames', {
                        ...s.teamNames,
                        [team]: sanitizeTeamName(e.target.value) ?? null,
                      })
                    }
                    className="mt-1 block min-h-[44px] w-full rounded-[10px] border border-line bg-bg px-3 text-[14px] text-ink placeholder:text-ink-3"
                  />
                </label>
              ))}
            </div>
          </Section>
        </div>

        <div className="space-y-6">
          <Section title={t.settings.custom}>
            <p className="text-[14px] font-medium text-ink">{t.settings.allowedRoles}</p>
            <div className="flex flex-wrap gap-1.5 py-1.5">
              {POKEMON_ROLES.map((r) => (
                <button
                  key={r}
                  type="button"
                  className="chip !min-h-[36px] !px-3 !text-[12px]"
                  aria-pressed={s.custom.allowedRoles.includes(r)}
                  onClick={() => toggleRole(r)}
                >
                  <RoleIcon role={r} className="h-3.5 w-3.5" />
                  {t.roles[r].label}
                </button>
              ))}
            </div>
            <p className="pt-2 text-[14px] font-medium text-ink">{t.settings.quotas}</p>
            <ul className="grid gap-1 py-1">
              {POKEMON_ROLES.filter((r) => s.custom.allowedRoles.includes(r)).map((r) => {
                const n = s.custom.roleQuotas[r] ?? 0;
                return (
                  <li
                    key={r}
                    className="flex items-center justify-between gap-2 text-[13px] text-ink-2"
                  >
                    <span className="inline-flex items-center gap-1.5">
                      <RoleIcon role={r} className="h-3.5 w-3.5" />
                      {t.roles[r].label}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        className="icon-btn h-9 w-9"
                        onClick={() => setQuota(r, n - 1)}
                        aria-label={`− ${t.roles[r].label}`}
                        disabled={n === 0}
                      >
                        −
                      </button>
                      <span
                        className="w-5 text-center font-semibold tabular-nums text-ink"
                        aria-live="polite"
                      >
                        {n}
                      </span>
                      <button
                        type="button"
                        className="icon-btn h-9 w-9"
                        onClick={() => setQuota(r, n + 1)}
                        aria-label={`+ ${t.roles[r].label}`}
                        disabled={quotaTotal >= TEAM_SIZE}
                      >
                        +
                      </button>
                    </span>
                  </li>
                );
              })}
            </ul>
            <div className="space-y-2 py-1">
              <p className="text-[14px] font-medium text-ink">{t.settings.balanceLevel}</p>
              <Seg
                label={t.settings.balanceLevel}
                value={s.custom.balanceLevel}
                onChange={(v: BalanceLevel) => s.set('custom', { ...s.custom, balanceLevel: v })}
                options={(['off', 'normal', 'strict'] as const).map((v) => ({
                  value: v,
                  label: t.settings.balanceLevels[v],
                }))}
              />
            </div>
            <details className="group rounded-[12px] border border-line px-3 py-2">
              <summary className="flex min-h-[40px] cursor-pointer list-none items-center justify-between text-[14px] font-medium text-ink">
                {t.settings.required}
                <span className="text-[12px] text-ink-3">{s.custom.requiredIds.length}/10</span>
              </summary>
              <div className="pb-2 pt-2">
                <PokemonPicker
                  selected={s.custom.requiredIds}
                  max={10}
                  allowBulk={false}
                  selectedLabel={`${s.custom.requiredIds.length}/10`}
                  onChange={(ids) =>
                    s.set('custom', {
                      ...s.custom,
                      requiredIds: ids.filter((id) => !s.bannedIds.includes(id)),
                    })
                  }
                />
              </div>
            </details>
          </Section>

          <Section title={t.settings.display}>
            <Row label={t.settings.streamer} hint={t.settings.streamerHint} htmlFor="set-streamer">
              <Toggle
                id="set-streamer"
                label={t.settings.streamer}
                checked={s.streamer}
                onChange={(v) => s.set('streamer', v)}
              />
            </Row>
            <Row label={t.settings.fullscreen}>
              <button type="button" className="ghost-btn border-line" onClick={fullscreen}>
                <Expand size={16} aria-hidden="true" />
                {t.settings.fullscreen}
              </button>
            </Row>
          </Section>

          <Section title={t.settings.data}>
            <p className="pb-2 text-[12px] text-ink-3">{t.settings.dataHint}</p>
            <div className="flex flex-wrap gap-2">
              <button type="button" className="ghost-btn border-line" onClick={() => open('stats')}>
                <BarChart3 size={16} aria-hidden="true" />
                {t.settings.stats}
              </button>
              {!confirming ? (
                <button
                  type="button"
                  className="ghost-btn border-line !text-[#fca5a5]"
                  onClick={() => setConfirming(true)}
                >
                  <Trash2 size={16} aria-hidden="true" />
                  {t.settings.clearAll}
                </button>
              ) : (
                <div
                  className="w-full rounded-[12px] border border-error/40 bg-error/10 p-3"
                  role="alertdialog"
                  aria-label={t.settings.clearAll}
                >
                  <p className="text-[13px] text-[#fecaca]">{t.settings.clearConfirm}</p>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      className="ghost-btn border-error/60 !text-[#fecaca]"
                      onClick={() => {
                        clearAll();
                        s.reset();
                        setConfirming(false);
                        toast(t.settings.cleared);
                      }}
                    >
                      {t.settings.clearAll}
                    </button>
                    <button
                      type="button"
                      className="ghost-btn"
                      onClick={() => setConfirming(false)}
                    >
                      {t.settings.close}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </Section>
        </div>
      </div>
    </Modal>
  );
}
