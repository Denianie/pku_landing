import { Settings2, Volume2, VolumeX, Languages, Minimize2 } from 'lucide-react';
import { useSettings } from '@/stores/settingsStore';
import { useUi } from '@/stores/uiStore';
import { useT, useLocale } from '@/hooks/useT';
import { SUPPORTED_LOCALES, LOCALE_LABELS } from '@/i18n';
import { audioEngine } from '@/services/engines';
import { analytics } from '@/features/analytics/AnalyticsService';
import { BrandLogo } from './BrandLogo';

export function Header() {
  const t = useT();
  const locale = useLocale();
  const soundEnabled = useSettings((s) => s.soundEnabled);
  const streamer = useSettings((s) => s.streamer);
  const set = useSettings((s) => s.set);
  const open = useUi((s) => s.open);

  const toggleSound = () => {
    const next = !soundEnabled;
    set('soundEnabled', next);
    audioEngine.setMuted(!next);
    if (next) void audioEngine.unlock().then(() => audioEngine.play('select'));
    analytics.track('audio_toggled', { enabled: next });
  };
  const nextLocale =
    SUPPORTED_LOCALES[(SUPPORTED_LOCALES.indexOf(locale) + 1) % SUPPORTED_LOCALES.length]!;

  return (
    <header className="mx-auto flex w-full max-w-[1100px] items-center justify-between gap-3 px-4 pt-3 sm:px-6 sm:pt-4">
      <a href="./" className="-ml-1 rounded-[10px] p-1" aria-label={t.header.brandLabel}>
        <BrandLogo />
      </a>
      <nav className="flex items-center gap-1" aria-label={t.settings.title}>
        {streamer && (
          <button type="button" className="ghost-btn" onClick={() => set('streamer', false)}>
            <Minimize2 size={16} aria-hidden="true" />
            <span className="hidden sm:inline">{t.header.streamerExit}</span>
          </button>
        )}
        <button
          type="button"
          className="icon-btn"
          onClick={toggleSound}
          aria-pressed={soundEnabled}
          aria-label={soundEnabled ? t.header.soundOn : t.header.soundOff}
          title={soundEnabled ? t.header.soundOn : t.header.soundOff}
        >
          {soundEnabled ? (
            <Volume2 size={20} aria-hidden="true" />
          ) : (
            <VolumeX size={20} aria-hidden="true" />
          )}
        </button>
        <button
          type="button"
          className="ghost-btn !px-2.5 font-semibold uppercase tracking-wider"
          onClick={() => set('locale', nextLocale)}
          aria-label={`${locale} — ${t.header.language}: ${LOCALE_LABELS[locale]} → ${LOCALE_LABELS[nextLocale]}`}
          title={t.header.language}
        >
          <Languages size={18} aria-hidden="true" />
          <span aria-hidden="true">{locale}</span>
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={() => open('settings')}
          aria-label={t.header.settings}
          title={t.header.settings}
        >
          <Settings2 size={20} aria-hidden="true" />
        </button>
      </nav>
    </header>
  );
}
