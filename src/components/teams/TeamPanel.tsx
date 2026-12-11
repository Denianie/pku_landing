import type { TeamId } from '@/types/domain';
import { TEAM_SIZE } from '@/types/domain';
import { strengthOf, useSpin } from '@/stores/spinStore';
import { useT } from '@/hooks/useT';
import { format } from '@/i18n';
import { ReelSlot } from '@/components/roulette/ReelSlot';
import { useTeamName } from '@/hooks/useTeamName';

export function TeamPanel({ team }: { team: TeamId }) {
  const name = useTeamName(team);
  const offset = team === 'purple' ? 0 : TEAM_SIZE;
  const headingId = `team-${team}-heading`;

  return (
    <section className="team-panel" data-team={team} aria-labelledby={headingId}>
      <div className="team-head">
        <h2 id={headingId} className="team-name">
          <span className="team-dot" aria-hidden="true" />
          <span>{name}</span>
        </h2>
        <TeamScore team={team} name={name} />
      </div>
      <div className="reel-row">
        {Array.from({ length: TEAM_SIZE }, (_, i) => (
          <ReelSlot key={i} slot={offset + i} />
        ))}
      </div>
    </section>
  );
}

/**
 * Scoreboard of the team's strength (0–10 per Pokémon, so 0–50) that fills as each glass lifts: the
 * same number as the balance's "strength" (the model's power percentile). Before the first lineup,
 * or without the model, the plain "n/5" count stays.
 */
function TeamScore({ team, name }: { team: TeamId; name: string }) {
  const t = useT();
  const offset = team === 'purple' ? 0 : TEAM_SIZE;
  const revealedCount = useSpin((s) => {
    const hasLineup = !!(s.pending ?? s.result);
    return hasLineup ? s.revealed.slice(offset, offset + TEAM_SIZE).filter(Boolean).length : 0;
  });
  const total = useSpin((s) => {
    const r = s.pending ?? s.result;
    if (!r) return null;
    let sum = 0;
    for (let i = 0; i < TEAM_SIZE; i++) {
      if (!s.revealed[offset + i]) continue;
      const n = strengthOf(r[team][i] ?? '');
      if (n === null) return null;
      sum += n;
    }
    return sum;
  });

  if (total === null)
    return (
      <span className="team-count" data-full={revealedCount === TEAM_SIZE} aria-hidden="true">
        {format(t.teams.count, { n: revealedCount })}
      </span>
    );
  const max = TEAM_SIZE * 10;
  return (
    <div
      className="team-meter"
      data-full={revealedCount === TEAM_SIZE}
      role="meter"
      aria-valuemin={0}
      aria-valuemax={max}
      aria-valuenow={total}
      aria-label={format(t.teams.strengthOf, { team: name, n: total, max })}
    >
      <span className="team-meter-label" aria-hidden="true">
        {t.teams.strength}
      </span>
      <span className="team-meter-bar" aria-hidden="true">
        <span style={{ transform: `scaleX(${total / max})` }} />
      </span>
      <span className="team-meter-value" aria-hidden="true">
        <b key={total}>{total}</b>/{max}
      </span>
    </div>
  );
}
