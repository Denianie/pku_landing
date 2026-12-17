import { useEffect, useRef } from 'react';
import { useSpin } from '@/stores/spinStore';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { rigAllowed } from '@/features/character-rig/flags';
import { lowPower } from './reelEffects';
import { useT } from '@/hooks/useT';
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
      <TeamPanel team="purple" />
      <VersusDivider />
      <TeamPanel team="orange" />
      <p className="sr-only" aria-live="polite">
        {status ?? ''}
      </p>
    </div>
  );
}
