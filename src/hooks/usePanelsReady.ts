import { lazy, useEffect, useState } from 'react';
import { useUi } from '@/stores/uiStore';

const loadPanels = () => import('@/components/Panels');
/** All dialogs (settings, info, history…), one lazy chunk shared by every page. */
export const Panels = lazy(loadPanels);

/**
 * Dialogs mount on first request (and stay mounted for exit animations). Their module is only
 * downloaded on idle, never evaluated/rendered during load or in the middle of a spin.
 */
export function usePanelsReady(): boolean {
  const [mounted, setMounted] = useState(false);
  const wanted = useUi(
    (s) => (s.panel !== null && s.panel !== 'greeting') || s.cardActions !== null,
  );
  useEffect(() => {
    if (wanted && !mounted) {
      const id = window.setTimeout(() => setMounted(true), 0);
      return () => window.clearTimeout(id);
    }
  }, [wanted, mounted]);
  // Prefetch the dialog chunk once the visitor engages (first pointer/key), during idle time.
  useEffect(() => {
    const prefetch = () => {
      window.removeEventListener('pointerdown', prefetch, true);
      window.removeEventListener('keydown', prefetch, true);
      const run = () => void loadPanels();
      const w: Window = window;
      if (typeof w.requestIdleCallback === 'function')
        w.requestIdleCallback(run, { timeout: 3000 });
      else setTimeout(run, 1200);
    };
    window.addEventListener('pointerdown', prefetch, true);
    window.addEventListener('keydown', prefetch, true);
    return () => {
      window.removeEventListener('pointerdown', prefetch, true);
      window.removeEventListener('keydown', prefetch, true);
    };
  }, []);
  return mounted || wanted;
}
