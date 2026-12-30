import { Suspense, useEffect } from 'react';
import { Header } from '@/components/layout/Header';
import { HeroStage } from '@/components/hero/HeroStage';
import { ModeBar } from '@/components/modes/ModeBar';
import { Footer } from '@/components/layout/Footer';
import { GameModeSelector } from '@/components/modes/GameModeSelector';
import { RouletteMachine } from '@/components/roulette/RouletteMachine';
import { SeriesBar } from '@/components/series/SeriesBar';
import { GenerateButton } from '@/components/roulette/GenerateButton';
import { DockedCta } from '@/components/roulette/DockedCta';
import { ResultActions } from '@/components/feedback/ResultActions';
import { ErrorBanner } from '@/components/feedback/ErrorBanner';
import { Toaster } from '@/components/feedback/Toaster';
import { RoleSprite } from '@/components/ui/RoleSprite';
import { useSettings } from '@/stores/settingsStore';
import { useAppEffects } from '@/hooks/useAppEffects';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { useT } from '@/hooks/useT';
import { Panels, usePanelsReady } from '@/hooks/usePanelsReady';
import { useNewYear } from '@/components/hero/season';
import { NewYearPlaza, NewYearTrail } from '@/components/hero/NewYearMachine';
import { NewYearGreeting } from '@/components/hero/NewYearGreeting';

/**
 * The generator: the mode stage and the machine, nothing else, so it is usable the moment the page
 * opens. Competitive teams (/equipos/) and the tournament draft (/draft/) are pages of their own.
 */
export function App() {
  const t = useT();
  const streamer = useSettings((s) => s.streamer);
  const reduced = useReducedMotion();
  const panelsReady = usePanelsReady();
  const newYear = useNewYear();
  useAppEffects();

  useEffect(() => {
    document.documentElement.dataset.motion = reduced ? 'reduce' : 'full';
    document.documentElement.dataset.streamer = String(streamer);
  }, [reduced, streamer]);

  return (
    <>
      <RoleSprite />
      {/* (not "Generar equipos": a link that only moves the focus must not read like the action) */}
      <a href="#machine" className="skip-link">
        {t.header.skip}
      </a>
      <div className="surface-light">
        {streamer ? <Header /> : <HeroStage />}
        <main
          id="main"
          className={`relative mx-auto w-full max-w-[1100px] px-3 min-[360px]:px-4 sm:px-6 ${streamer ? '' : 'pt-10 sm:pt-14'}`}
        >
          {/* New Year: the stage's confetti goes on down the page (NewYearMachine.tsx) */}
          {newYear && !streamer && <NewYearTrail />}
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
            <SeriesBar />
            <RouletteMachine />
            {newYear && !streamer && <NewYearPlaza />}
            <div className="mt-6 flex flex-col items-center gap-3 pb-1 sm:mt-7">
              <GenerateButton />
              {!streamer && <ResultActions />}
            </div>
          </section>
        </main>
        {!streamer && <Footer />}
      </div>
      {panelsReady && (
        <Suspense fallback={null}>
          <Panels />
        </Suspense>
      )}
      {/* New Year: the card that greets whoever enters (greeting.ts) */}
      {newYear && !streamer && <NewYearGreeting />}
      <DockedCta />
      <Toaster />
    </>
  );
}
