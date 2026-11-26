import type { TeamId } from '@/types/domain';
import { TEAM_SIZE } from '@/types/domain';
import { useSpin } from '@/stores/spinStore';
import { useT } from '@/hooks/useT';
import { format } from '@/i18n';
import { ReelSlot } from '@/components/roulette/ReelSlot';
import { useTeamName } from '@/hooks/useTeamName';

export function TeamPanel({ team }: { team: TeamId }) {
  const t = useT();
  const name = useTeamName(team);
  const offset = team === 'purple' ? 0 : TEAM_SIZE;
  const revealedCount = useSpin((s) => {
    const hasLineup = !!(s.pending ?? s.result);
    return hasLineup ? s.revealed.slice(offset, offset + TEAM_SIZE).filter(Boolean).length : 0;
  });
  const headingId = `team-${team}-heading`;

  return (
    <section className="team-panel" data-team={team} aria-labelledby={headingId}>
      <div className="team-head">
        <h2 id={headingId} className="team-name">
          <span className="team-dot" aria-hidden="true" />
          <span>{name}</span>
        </h2>
        <span className="team-count" data-full={revealedCount === TEAM_SIZE} aria-hidden="true">
          {format(t.teams.count, { n: revealedCount })}
        </span>
      </div>
      <div className="reel-row">
        {Array.from({ length: TEAM_SIZE }, (_, i) => (
          <ReelSlot key={i} slot={offset + i} />
        ))}
      </div>
    </section>
  );
}
