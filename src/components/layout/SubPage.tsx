import { Suspense, useEffect, type ReactNode } from 'react';
import { Header } from '@/components/layout/Header';
import { Footer } from '@/components/layout/Footer';
import { Toaster } from '@/components/feedback/Toaster';
import { RoleSprite } from '@/components/ui/RoleSprite';
import { usePageEffects } from '@/hooks/usePageEffects';
import { Panels, usePanelsReady } from '@/hooks/usePanelsReady';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useSettings } from '@/stores/settingsStore';
import { useT } from '@/hooks/useT';
import type { SubPageId } from '@/pages/routes';

/**
 * Frame of every page other than the generator: header with the links between pages, the content,
 * the footer and the shared dialogs (settings, sources, legal). Its colour comes from the page's
 * HTML (`--page` on <html>), so the prerendered paint is already right.
 */
export function SubPage({ page, children }: { page: SubPageId; children: ReactNode }) {
  const t = useT();
  const reduced = useReducedMotion();
  const streamer = useSettings((s) => s.streamer);
  const panelsReady = usePanelsReady();
  usePageEffects(page);

  useEffect(() => {
    document.documentElement.dataset.motion = reduced ? 'reduce' : 'full';
    document.documentElement.dataset.streamer = String(streamer);
  }, [reduced, streamer]);

  return (
    <>
      <RoleSprite />
      <a href="#main" className="skip-link">
        {t.header.skip}
      </a>
      <div className="surface-light">
        <Header page={page} />
        <main id="main" className="mx-auto w-full max-w-[1100px] px-3 min-[360px]:px-4 sm:px-6">
          {children}
        </main>
        <Footer />
      </div>
      {panelsReady && (
        <Suspense fallback={null}>
          <Panels />
        </Suspense>
      )}
      <Toaster />
    </>
  );
}
