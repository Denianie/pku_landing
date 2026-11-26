import { useSpin } from '@/stores/spinStore';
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

  return (
    <div className="machine" data-energized={energized} aria-busy={busy}>
      <TeamPanel team="purple" />
      <VersusDivider />
      <TeamPanel team="orange" />
      <p className="sr-only" aria-live="polite">
        {status ?? ''}
      </p>
    </div>
  );
}
