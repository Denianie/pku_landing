import { useEffect, useRef } from 'react';
import { useSettings, resolveLocale } from '@/stores/settingsStore';
import { useLibrary } from '@/stores/libraryStore';
import { useSeries } from '@/stores/seriesStore';
import { useUi } from '@/stores/uiStore';
import { analytics } from '@/features/analytics/AnalyticsService';
import { audioEngine } from '@/services/engines';
import { getMessages } from '@/i18n';
import type { PageId } from '@/pages/routes';

/** Side effects every page shares: saved settings, <html lang>, the page title, audio prefs. */
export function usePageEffects(page: PageId) {
  const hydratedOnce = useRef(false);

  useEffect(() => {
    if (hydratedOnce.current) return;
    hydratedOnce.current = true;
    useSettings.getState().hydrate();
    useLibrary.getState().hydrate();
    useSeries.getState().hydrate();
    const s = useSettings.getState();
    audioEngine.setVolume(s.volume);
    audioEngine.setMuted(!s.soundEnabled);
    const t = getMessages(resolveLocale(s.locale));
    if (s.storageCorrupted || useLibrary.getState().corrupted)
      useUi.getState().toast(t.errors.storageReset, 'error');
    analytics.track('page_view', { page, locale: resolveLocale(s.locale) });
    if (useLibrary.getState().returning) analytics.track('session_returned');
  }, [page]);

  // <html lang>, <title> and the description follow the UI language.
  const locale = useSettings((s) => s.locale);
  const hydrated = useSettings((s) => s.hydrated);
  useEffect(() => {
    if (!hydrated) return;
    const l = resolveLocale(locale);
    const t = getMessages(l);
    const meta = page === 'home' ? t.meta : t.pages[page];
    document.documentElement.lang = l;
    document.title = meta.title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', meta.description);
  }, [locale, hydrated, page]);

  // Optional hover sound (off by default): one delegated listener, rate-limited in the engine.
  const hoverSound = useSettings((s) => s.hoverSound);
  useEffect(() => {
    if (!hoverSound) return;
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      const el = (e.target as HTMLElement | null)?.closest('button, a');
      if (el && !(el as HTMLButtonElement).disabled) audioEngine.play('hover');
    };
    document.addEventListener('pointerover', onOver);
    return () => document.removeEventListener('pointerover', onOver);
  }, [hoverSound]);
}
