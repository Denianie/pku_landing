import { useEffect, useRef } from 'react';
import { useSpin } from '@/stores/spinStore';
import { useReducedMotion } from '@/hooks/useReducedMotion';
import { rigAllowed } from '@/features/character-rig/flags';
import { useSettings } from '@/stores/settingsStore';
import { useT } from '@/hooks/useT';
import { FULL_SPIN } from '@/features/animation-engine/timeline';
import { stageColor } from '@/features/hero/stage';
import { isDraftRuleId } from '@/features/team-generator/modes';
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
    void import('./reelRig').then(({ startReelRig }) => {
      if (!cancelled) stop = startReelRig(el);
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
  const rule = useSpin((s) => s.pending?.context.rule ?? null);
  const show = useSpin(
    (s) =>
      s.busy &&
      !!s.pending &&
      s.spinning.filter(Boolean).length >= FULL_SPIN &&
      (s.phase === 'PREPARING' || s.phase === 'SPINNING'),
  );
  if (!show || speed === 'instant') return null;
  const item = isDraftRuleId(rule) ? t.draftRules[rule] : t.modes.items[modeId];
  return (
    <div
      key={`rule-${spins}`}
      className="rule-banner"
      data-speed={speed}
      style={{ ['--rule-bg' as string]: stageColor(modeId) }}
      aria-hidden="true"
    >
      <span className="rule-banner-tag">{t.teams.rule}</span>
      <strong>{item.name}</strong>
      <span className="rule-banner-text">{item.short}</span>
    </div>
  );
}
