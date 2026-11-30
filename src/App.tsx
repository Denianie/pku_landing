import { Suspense, lazy, useEffect, useState } from 'react';
import { Header } from '@/components/layout/Header';
import { HeroStage } from '@/components/hero/HeroStage';
import { ModeBar } from '@/components/modes/ModeBar';
import { Footer } from '@/components/layout/Footer';
import { GameModeSelector } from '@/components/modes/GameModeSelector';
import { RouletteMachine } from '@/components/roulette/RouletteMachine';
import { GenerateButton } from '@/components/roulette/GenerateButton';
import { DockedCta } from '@/components/roulette/DockedCta';
import { DraftSection } from '@/components/draft/DraftSection';
import { TeamsSection } from '@/components/teams/TeamsSection';
import { ResultActions } from '@/components/feedback/ResultActions';
import { ErrorBanner } from '@/components/feedback/ErrorBanner';
import { Toaster } from '@/components/feedback/Toaster';
import { RoleSprite } from '@/components/ui/RoleSprite';
import { useSettings } from '@/stores/settingsStore';
import { useUi } from '@/stores/uiStore';
import { useAppEffects } from '@/hooks/useAppEffects';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useT } from '@/hooks/useT';

const loadPanels = () => import('@/components/Panels');
const Panels = lazy(loadPanels);

/**
 * Dialogs mount on first request (and stay mounted for exit animations). Their module is only
 * downloaded on idle, never evaluated/rendered during load or in the middle of a spin.
 */
function usePanelsReady(): boolean {
  const [mounted, setMounted] = useState(false);
  const wanted = useUi((s) => s.panel !== null || s.cardActions !== null);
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

export function App() {
  const t = useT();
  const streamer = useSettings((s) => s.streamer);
  const reduced = useReducedMotion();
  const panelsReady = usePanelsReady();
  useAppEffects();

  useEffect(() => {
    document.documentElement.dataset.motion = reduced ? 'reduce' : 'full';
    document.documentElement.dataset.streamer = String(streamer);
  }, [reduced, streamer]);

  return (
    <>
      <RoleSprite />
      <a href="#machine" className="skip-link">
        {t.cta.generate}
      </a>
      <div className="surface-light">
        {streamer ? <Header /> : <HeroStage />}
        <main
          id="main"
          className={`mx-auto w-full max-w-[1100px] px-3 min-[360px]:px-4 sm:px-6 ${streamer ? '' : 'pt-10 sm:pt-14'}`}
        >
          {streamer ? (
            <div className="mt-4">
              <GameModeSelector />
            </div>
          ) : (
            <div className="mx-auto w-full max-w-[960px]">
              <ModeBar />
            </div>
          )}
          <ErrorBanner />
          <section
            id="machine"
            aria-label="UNITE Spin"
            className={`relative mx-auto mt-4 w-full ${streamer ? 'max-w-[1240px]' : 'max-w-[960px]'} scroll-mt-4`}
          >
            <RouletteMachine />
            <div className="mt-6 flex flex-col items-center gap-3 pb-1 sm:mt-7">
              <GenerateButton />
              {!streamer && <ResultActions />}
            </div>
          </section>
          {!streamer && (
            <>
              <TeamsSection />
              <DraftSection />
            </>
          )}
        </main>
        {!streamer && <Footer />}
      </div>
      {panelsReady && (
        <Suspense fallback={null}>
          <Panels />
        </Suspense>
      )}
      <DockedCta />
      <Toaster />
    </>
  );
}
