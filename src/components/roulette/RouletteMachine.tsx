import { useEffect, useRef } from 'react';
import { useSpin } from '@/stores/spinStore';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { rigAllowed } from '@/features/character-rig/flags';
import { useSeries } from '@/stores/seriesStore';
import { excludedIds, gameNumber } from '@/features/series/series';
import { format } from '@/i18n';
import { lowPower } from './reelEffects';
import { useSettings } from '@/stores/settingsStore';
import { useT } from '@/hooks/useT';
import { FULL_SPIN } from '@/features/animation-engine/timeline';
import { stageColor } from '@/features/hero/stage';
import { TeamPanel } from '@/components/teams/TeamPanel';
import { VersusDivider } from '@/components/teams/VersusDivider';

export function RouletteMachine() {
  const t = useT();
  const phase = useSpin((s) => s.phase);
  const busy = useSpin((s) => s.busy);
  const energized =
    busy && (phase === 'SPINNING' || phase === 'DECELERATING' || phase === 'PREPARING');
  const status =
    phase === 'SPINNING' || phase === 'DECELERATING' || phase === 'PREPARING'
      ? t.status.spinning
      : phase === 'REVEALING'
        ? t.status.revealing
        : null;

  const accent = useSpin((s) => s.accent);
  const spins = useSpin((s) => s.spins);
  const machineRef = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  // The characters on the reels (procedural rig). Off with reduced motion, or with ?rig=0 (A/B).
  useEffect(() => {
    const el = machineRef.current;
    if (!el || reduced || !rigAllowed()) return;
    let stop: (() => void) | null = null;
    let cancelled = false;
    const begin = () =>
      void import('./reelRig').then(({ startReelRig }) => {
        if (!cancelled) stop = startReelRig(el);
      });
    // Before the first spin the reels have no character to show. On phones / low-core machines,
    // setting the rig up then would land on the first spin itself (measured: −30 % frames at 4×
    // CPU), so it waits until the first lineup is on screen.
    let unsubscribe: (() => void) | null = null;
    const ready = (s: { result: unknown; busy: boolean }) => !!s.result && !s.busy;
    if (!lowPower || ready(useSpin.getState())) begin();
    else
      unsubscribe = useSpin.subscribe((s) => {
        if (!ready(s)) return;
        unsubscribe?.();
        unsubscribe = null;
        begin();
      });
    return () => {
      cancelled = true;
      unsubscribe?.();
      stop?.();
    };
  }, [reduced]);
  // The mode's Pokémon on top of the machine strikes each team's row (hostRig.ts). Same switches
  // as the reels' characters; on phones it is plain CSS on one image, so it starts right away.
  useEffect(() => {
    const el = machineRef.current;
    if (!el || reduced || !rigAllowed()) return;
    let stop: (() => void) | null = null;
    let cancelled = false;
    void import('./hostRig').then(({ startHostRig }) => {
      if (!cancelled) stop = startHostRig(el);
    });
    return () => {
      cancelled = true;
      stop?.();
    };
  }, [reduced]);
  return (
    <div
      ref={machineRef}
      className="machine"
      data-energized={energized}
      data-accent={accent !== null || undefined}
      aria-busy={busy}
    >
      {accent !== null && (
        <span key={`glow-${spins}`} className="machine-glow" aria-hidden="true" />
      )}
      <RuleBanner />
      <TeamPanel team="purple" />
      <VersusDivider />
      <TeamPanel team="orange" />
      <p className="sr-only" aria-live="polite">
        {status ?? ''}
      </p>
    </div>
  );
}

/**
 * "Rule change" banner: each full spin opens by stamping the mode's rule over the machine (the drawn
 * rule in Draft Challenge), in the mode's colour. Gone before the first reel stops; not on rerolls.
 */
function RuleBanner() {
  const t = useT();
  const modeId = useSettings((s) => s.modeId);
  const speed = useSettings((s) => s.speed);
  const spins = useSpin((s) => s.spins);
  const seriesActive = useSeries((s) => s.active);
  const seriesGames = useSeries((s) => s.games);
  const show = useSpin(
    (s) =>
      s.busy &&
      !!s.pending &&
      s.spinning.filter(Boolean).length >= FULL_SPIN &&
      (s.phase === 'PREPARING' || s.phase === 'SPINNING'),
  );
  if (!show || speed === 'instant') return null;
  const item = t.modes.items[modeId];
  // In an All-Star series, game 2 and 3 stamp the series rule; game 1 names the game.
  const n = gameNumber(seriesGames);
  const allStar = seriesActive && n > 1;
  return (
    <div
      key={`rule-${spins}`}
      className="rule-banner"
      data-speed={speed}
      style={{ ['--rule-bg' as string]: stageColor(modeId) }}
      aria-hidden="true"
    >
      <span className="rule-banner-tag">
        {seriesActive ? format(t.series.game, { n }) : t.teams.rule}
      </span>
      <strong>{allStar ? t.series.bannerName : item.name}</strong>
      <span className="rule-banner-text">
        {allStar ? format(t.series.bannerText, { n: excludedIds(seriesGames).length }) : item.short}
      </span>
    </div>
  );
}
