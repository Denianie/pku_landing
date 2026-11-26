import { useEffect, useRef } from 'react';
import { useSettings, resolveLocale } from '@/stores/settingsStore';
import { useLibrary } from '@/stores/libraryStore';
import { prefetchSpinArt, useSpin, warmUpSpinPath } from '@/stores/spinStore';
import { useUi } from '@/stores/uiStore';
import { decodeShare } from '@/features/sharing/ShareService';
import { analytics } from '@/features/analytics/AnalyticsService';
import { audioEngine } from '@/services/engines';
import { catalog } from '@/services/data';
import { getMessages, format } from '@/i18n';

/** App-level side effects: hydration, share links, <html lang>, shortcuts, audio prefs, a11y announcements. */
export function useAppEffects() {
  const hydratedOnce = useRef(false);

  useEffect(() => {
    if (hydratedOnce.current) return;
    hydratedOnce.current = true;
    useSettings.getState().hydrate();
    useLibrary.getState().hydrate();
    const s = useSettings.getState();
    audioEngine.setVolume(s.volume);
    audioEngine.setMuted(!s.soundEnabled);
    const t = getMessages(resolveLocale(s.locale));
    if (s.storageCorrupted || useLibrary.getState().corrupted)
      useUi.getState().toast(t.errors.storageReset, 'error');

    analytics.track('page_view', { locale: resolveLocale(s.locale) });
    if (useLibrary.getState().returning) analytics.track('session_returned');

    const decoded = decodeShare(window.location.search);
    if (decoded.ok) useSpin.getState().restore(decoded.payload, 'link');
    else if (decoded.reason === 'invalid') useSpin.setState({ linkNotice: 'invalid' });
  }, []);

  // <html lang> and <title> follow the UI language.
  const locale = useSettings((s) => s.locale);
  const hydrated = useSettings((s) => s.hydrated);
  useEffect(() => {
    if (!hydrated) return;
    const l = resolveLocale(locale);
    const t = getMessages(l);
    document.documentElement.lang = l;
    document.title = t.meta.title;
    document.querySelector('meta[name="description"]')?.setAttribute('content', t.meta.description);
  }, [locale, hydrated]);

  // Keyboard: Space/Enter generate (when nothing else has focus), Esc skips.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const ui = useUi.getState();
      if (ui.panel || ui.cardActions) return;
      const target = e.target as HTMLElement | null;
      const typing =
        target && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
      if (typing) return;
      const onControl = target && target !== document.body && /^(BUTTON|A)$/.test(target.tagName);
      if (e.key === 'Escape') {
        useSpin.getState().skip();
        return;
      }
      if ((e.key === ' ' || e.key === 'Enter') && !onControl && !e.repeat) {
        e.preventDefault();
        void useSpin.getState().spin();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Screen-reader summary when a spin completes.
  useEffect(
    () =>
      useSpin.subscribe((state, prev) => {
        if (!state.result || state.result === prev.result || state.busy) return;
        const t = getMessages(resolveLocale(useSettings.getState().locale));
        const l = resolveLocale(useSettings.getState().locale);
        const names = (ids: string[]) => ids.map((id) => catalog.displayName(id, l)).join(', ');
        state.setAnnounce(
          format(t.status.announceResult, {
            purple: names(state.result.purple),
            orange: names(state.result.orange),
            balance: t.balance.labels[state.result.balance.label],
          }),
        );
      }),
    [],
  );

  // Warm the spin path once the page is idle (first spin then runs at steady-state cost).
  useEffect(() => {
    const idle = 'requestIdleCallback' in window;
    const id = idle
      ? window.requestIdleCallback(() => warmUpSpinPath(), { timeout: 1500 })
      : window.setTimeout(warmUpSpinPath, 800);
    return () => (idle ? window.cancelIdleCallback(id) : window.clearTimeout(id));
  }, []);

  // Warm up audio on the first interaction of any kind, so the first spin never waits for the
  // audio device (autoplay policies require a user gesture; nothing plays until a real action).
  useEffect(() => {
    const warm = () => {
      if (useSettings.getState().soundEnabled) void audioEngine.unlock();
      // Engaged visitor: fetch the reel artwork for the current mode in the background.
      setTimeout(prefetchSpinArt, 0);
      window.removeEventListener('pointerdown', warm, true);
      window.removeEventListener('keydown', warm, true);
    };
    window.addEventListener('pointerdown', warm, true);
    window.addEventListener('keydown', warm, true);
    return () => {
      window.removeEventListener('pointerdown', warm, true);
      window.removeEventListener('keydown', warm, true);
    };
  }, []);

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
