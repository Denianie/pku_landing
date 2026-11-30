import type { ReactNode } from 'react';
import { Settings2, Volume2, VolumeX, Languages, Minimize2, Swords, Users } from 'lucide-react';
import { useSettings } from '@/stores/settingsStore';
import { useUi } from '@/stores/uiStore';
import { useT, useLocale } from '@/hooks/useT';
import { SUPPORTED_LOCALES, LOCALE_LABELS } from '@/i18n';
import { audioEngine } from '@/services/engines';
import { analytics } from '@/features/analytics/AnalyticsService';
import { BrandLogo } from './BrandLogo';

/**
 * 'bar': the in-flow header (streamer mode). 'stage': overlaid on the full-screen mode stage,
 * with the mode tabs in the centre slot (second row on phones).
 */
export function Header({
  variant = 'bar',
  center,
}: { variant?: 'bar' | 'stage'; center?: ReactNode } = {}) {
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
    <header
      className={
        variant === 'stage'
          ? 'stage-header'
          : 'mx-auto flex w-full max-w-[1100px] items-center justify-between gap-3 px-4 pt-3 sm:px-6 sm:pt-4'
      }
    >
      <a
        href="./"
        className="-ml-1 rounded-[10px] p-1"
        aria-label={t.header.brandLabel}
        data-rise=""
        style={{ ['--rise' as string]: 0 }}
      >
        <BrandLogo />
      </a>
      {center && (
        <div className="stage-header-center" data-rise="" style={{ ['--rise' as string]: 80 }}>
          {center}
        </div>
      )}
      <nav
        className="flex items-center gap-1"
        aria-label={t.settings.title}
        data-rise=""
        style={{ ['--rise' as string]: 160 }}
      >
        {streamer && (
          <button type="button" className="ghost-btn" onClick={() => set('streamer', false)}>
            <Minimize2 size={16} aria-hidden="true" />
            <span className="hidden sm:inline">{t.header.streamerExit}</span>
          </button>
        )}
        {!streamer && (
          <a
            href="#equipos"
            className="ghost-btn !px-2.5 font-semibold"
            aria-label={t.trainer.navLabel}
            title={t.trainer.navLabel}
          >
            <Users size={18} aria-hidden="true" />
            <span className="hidden lg:inline">{t.trainer.nav}</span>
          </a>
        )}
        {!streamer && (
          <a
            href="#draft"
            className="ghost-btn !px-2.5 font-semibold"
            aria-label={t.draft.navLabel}
            title={t.draft.navLabel}
          >
            <Swords size={18} aria-hidden="true" />
            <span className="hidden lg:inline">{t.draft.nav}</span>
          </a>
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
