import { Trophy, X } from 'lucide-react';
import { useSeries } from '@/stores/seriesStore';
import { useSpin } from '@/stores/spinStore';
import { useUi } from '@/stores/uiStore';
import { useLocale, useT } from '@/hooks/useT';
import { useTeamName } from '@/hooks/useTeamName';
import { catalog } from '@/services/data';
import { audioEngine } from '@/services/engines';
import { format } from '@/i18n';
import {
  excludedIds,
  gameNumber,
  isOver,
  isRecorded,
  score,
  seriesWinner,
} from '@/features/series/series';
import type { TeamId } from '@/types/domain';

/**
 * Best-of-3 series with the All-Star Draft rule (features/series): score, the question "who won
 * game N?" once a lineup is on screen, the Pokémon the series has banned, and the way out. Sits
 * right above the machine; only while a series is open (the toggle is in the result actions).
 */
export function SeriesBar() {
  const t = useT();
  const locale = useLocale();
  const active = useSeries((s) => s.active);
  const games = useSeries((s) => s.games);
  const setActive = useSeries((s) => s.setActive);
  const record = useSeries((s) => s.record);
  const result = useSpin((s) => s.result);
  const busy = useSpin((s) => s.busy);
  const toast = useUi((s) => s.toast);
  const purple = useTeamName('purple');
  const orange = useTeamName('orange');
  if (!active) return null;

  const name = (team: TeamId) => (team === 'purple' ? purple : orange);
  const s = score(games);
  const over = isOver(games);
  const winner = seriesWinner(games);
  const n = gameNumber(games);
  const used = excludedIds(games);
  // A lineup on screen that is not the one already recorded: it is the game being played now.
  const asking = !over && !busy && !!result && !isRecorded(games, result);

  const report = (team: TeamId) => {
    if (!result) return;
    record(result, team);
    // locks belong to one lineup; the next game cannot reuse those Pokémon anyway
    useSpin.setState({ locks: [] });
    audioEngine.play('select');
    toast(format(t.series.recorded, { n, team: name(team) }));
  };

  return (
    <section id="series" className="series-bar" aria-label={t.series.title}>
      <div className="series-head">
        <Trophy size={18} aria-hidden="true" className="flex-none" />
        <h2 className="series-title">{t.series.title}</h2>
        <p className="series-score" aria-live="polite">
          <span className="series-team" data-team="purple">
            {purple}
          </span>
          <strong className="tabular-nums">
            {s.purple} – {s.orange}
          </strong>
          <span className="series-team" data-team="orange">
            {orange}
          </span>
        </p>
        <button
          type="button"
          className="series-leave"
          onClick={() => setActive(false)}
          aria-label={t.series.leave}
          title={t.series.leave}
        >
          <X size={16} aria-hidden="true" />
        </button>
      </div>

      <div className="series-body" aria-live="polite">
        {over && winner ? (
          <>
            <p className="series-status">
              <strong>
                {format(t.series.winner, {
                  team: name(winner),
                  score: `${Math.max(s.purple, s.orange)}–${Math.min(s.purple, s.orange)}`,
                })}
              </strong>
            </p>
            <button type="button" className="series-btn" onClick={() => setActive(true)}>
              {t.series.restart}
            </button>
          </>
        ) : asking ? (
          <>
            <p className="series-status">
              <span className="series-game">{format(t.series.game, { n })}</span>{' '}
              {format(t.series.whoWon, { n })}
            </p>
            <div className="series-actions">
              {(['purple', 'orange'] as const).map((team) => (
                <button
                  key={team}
                  type="button"
                  className="series-btn"
                  data-team={team}
                  onClick={() => report(team)}
                >
                  {format(t.series.won, { team: name(team) })}
                </button>
              ))}
            </div>
          </>
        ) : (
          <p className="series-status">
            <span className="series-game">{format(t.series.game, { n })}</span>{' '}
            {format(t.series.hint, { n })}
          </p>
        )}
      </div>

      <p className="series-rule">{t.series.rule}</p>
      {used.length > 0 && (
        <details className="series-used">
          <summary>{format(t.series.excluded, { n: used.length })}</summary>
          <ul>
            {used.map((id) => (
              <li key={id}>{catalog.displayName(id, locale)}</li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}
