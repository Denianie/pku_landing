import { useEffect, useRef } from 'react';
import { useSettings, resolveLocale } from '@/stores/settingsStore';
import { prefetchSpinArt, useSpin, warmUpSpinPath } from '@/stores/spinStore';
import { useUi } from '@/stores/uiStore';
import { decodeShare } from '@/features/sharing/ShareService';
import { audioEngine } from '@/services/engines';
import { catalog } from '@/services/data';
import { getMessages, format } from '@/i18n';
import { usePageEffects } from './usePageEffects';

/**
 * The generator page's side effects (on top of the shared page ones): share links, shortcuts,
 * a11y announcements, spin warm-up and audio warm-up.
 */
export function useAppEffects() {
  usePageEffects('home');

  // A shared result in the URL (after the saved settings, which usePageEffects loads first).
  const restoredOnce = useRef(false);
  useEffect(() => {
    if (restoredOnce.current) return;
    restoredOnce.current = true;
    const decoded = decodeShare(window.location.search);
    if (decoded.ok) useSpin.getState().restore(decoded.payload, 'link');
    else if (decoded.reason === 'invalid') useSpin.setState({ linkNotice: 'invalid' });
  }, []);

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
      // (Enter on a <summary>, a tab or any focusable widget is that widget's, not a spin)
      const onControl =
        !!target &&
        target !== document.body &&
        !!target.closest(
          'button, a[href], summary, iframe, [role="button"], [role="tab"], [role="link"], [role="switch"], [role="checkbox"], [role="radio"], [role="menuitem"], [tabindex]:not([tabindex="-1"])',
        );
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
}
