import type { ReactNode } from 'react';
import {
  Settings2,
  Volume2,
  VolumeX,
  Languages,
  Minimize2,
  Shuffle,
  Swords,
  Users,
} from 'lucide-react';
import { useSettings } from '@/stores/settingsStore';
import { useUi } from '@/stores/uiStore';
import { useT, useLocale } from '@/hooks/useT';
import { SUPPORTED_LOCALES, LOCALE_LABELS } from '@/i18n';
import { audioEngine } from '@/services/engines';
import { analytics } from '@/features/analytics/AnalyticsService';
import { PAGE_PATH, type PageId } from '@/pages/routes';
import { BrandLogo } from './BrandLogo';

/**
 * 'bar': the in-flow header (streamer mode). 'stage': overlaid on the full-screen mode stage,
 * with the mode tabs in the centre slot (second row on phones).
 */
export function Header({
  variant = 'bar',
  center,
  page = 'home',
}: { variant?: 'bar' | 'stage'; center?: ReactNode; page?: PageId } = {}) {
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

  const onHome = page === 'home';
  const bar = variant === 'bar';
  // In the slim bar of the other pages the labels fit from 360 px; on the stage they wait for room
  // beside the mode tabs (at 1024 px they ran over the last one).
  const label = bar ? 'hidden min-[360px]:inline' : 'hidden min-[1100px]:inline';
  const pageLinks = (onHome ? !streamer : true) && (
    <>
      {!onHome && (
        <a
          href={PAGE_PATH.home}
          className="ghost-btn !px-2.5 font-semibold"
          aria-label={t.header.generatorLabel}
          title={t.header.generatorLabel}
        >
          <Shuffle size={18} aria-hidden="true" />
          <span className={label}>{t.header.generator}</span>
        </a>
      )}
      <a
        href={PAGE_PATH.teams}
        className="ghost-btn !px-2.5 font-semibold"
        aria-label={t.trainer.navLabel}
        aria-current={page === 'teams' ? 'page' : undefined}
        title={t.trainer.navLabel}
      >
        <Users size={18} aria-hidden="true" />
        <span className={label}>{t.trainer.nav}</span>
      </a>
      <a
        href={PAGE_PATH.draft}
        className="ghost-btn !px-2.5 font-semibold"
        aria-label={t.draft.navLabel}
        aria-current={page === 'draft' ? 'page' : undefined}
        title={t.draft.navLabel}
      >
        <Swords size={18} aria-hidden="true" />
        <span className={label}>{t.draft.nav}</span>
      </a>
    </>
  );

  return (
    <header
      className={
        variant === 'stage'
          ? 'stage-header'
          : 'mx-auto flex w-full max-w-[1100px] flex-wrap items-center justify-between gap-x-3 gap-y-1 px-4 pt-3 sm:px-6 sm:pt-4'
      }
    >
      <a
        href={PAGE_PATH.home}
        className={`-ml-1 rounded-[10px] p-1${bar ? ' bar-brand' : ''}`}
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
      {bar && !onHome && (
        // Links between pages: their own row on phones, between the logo and the controls above.
        <nav
          className="order-last flex w-full items-center justify-center gap-1 sm:order-none sm:w-auto"
          aria-label={t.header.pages}
        >
          {pageLinks}
        </nav>
      )}
      <nav
        className="flex items-center gap-1"
        aria-label={t.settings.title}
        data-rise=""
        style={{ ['--rise' as string]: 160 }}
      >
        {streamer && onHome && (
          <button type="button" className="ghost-btn" onClick={() => set('streamer', false)}>
            <Minimize2 size={16} aria-hidden="true" />
            <span className="hidden sm:inline">{t.header.streamerExit}</span>
          </button>
        )}
        {(!bar || onHome) && pageLinks}
        <button
          type="button"
          className="icon-btn"
          onClick={toggleSound}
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
          className="lang-btn ghost-btn !px-2.5 font-semibold uppercase tracking-wider"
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
