import type { DraftData } from '@/features/draft/types';
import { AXES } from '@/features/draft/types';
import {
  axisPercentile,
  damageMix,
  teamAxes,
  TEAM_SIZE,
  type DraftState,
} from '@/features/draft/engine';
import { useDraftT } from './useDraftT';
import { format } from '@/i18n';

/** Five axes per team; bars scale to the strongest pro team, the tick marks the pro median. */
export function Thermometer({ draft, data }: { draft: DraftState; data: DraftData }) {
  const t = useDraftT();
  const th = t.draft.thermo;
  const teams = {
    ally: { axes: teamAxes(draft.picks.ally, data, draft), n: draft.picks.ally.length },
    enemy: { axes: teamAxes(draft.picks.enemy, data, draft), n: draft.picks.enemy.length },
  };
  const mix = {
    ally: damageMix(draft.picks.ally, data),
    enemy: damageMix(draft.picks.enemy, data),
  };
  return (
    <section className="draft-thermo" aria-labelledby="draft-thermo-title">
      <h2 id="draft-thermo-title" className="draft-h3">
        {th.title}
      </h2>
      <p className="draft-note">{th.hint}</p>
      <dl className="draft-axes">
        {AXES.map((axis) => {
          const q = data.teamAxes[axis];
          const max = q.at(-1) || 1;
          const median = q[5] ?? max / 2;
          return (
            <div key={axis} className="draft-axis">
              <dt>{th[axis]}</dt>
              {(['ally', 'enemy'] as const).map((side) => {
                const { axes, n } = teams[side];
                const v = axes[axis];
                const full = n === TEAM_SIZE;
                const p = full ? axisPercentile(axis, v, data) : null;
                const expected = (median * n) / TEAM_SIZE;
                return (
                  <dd key={side} data-side={side}>
                    <span className="draft-bar" aria-hidden="true">
                      <span style={{ width: `${Math.min(100, (v / max) * 100)}%` }} />
                      {n > 0 && <i style={{ left: `${Math.min(100, (expected / max) * 100)}%` }} />}
                    </span>
                    <span className="draft-bar-val">
                      {p !== null ? format(th.percentile, { p }) : n > 0 ? `${n}/5` : '–'}
                    </span>
                    <span className="sr-only">
                      {t.draft.sides[side]}: {p !== null ? format(th.percentile, { p }) : `${n}/5`}
                    </span>
                  </dd>
                );
              })}
            </div>
          );
        })}
      </dl>
      <ul className="draft-mix">
        {(['ally', 'enemy'] as const).map((side) => {
          const m = mix[side];
          const skew = teams[side].n >= 4 && (m.physical === 0 || m.special === 0);
          return (
            <li key={side} data-side={side}>
              <strong>{t.draft.sides[side]}:</strong>{' '}
              {format(th.damage, { phys: m.physical, spec: m.special })}
              {skew && <span className="block text-xs text-warning">{th.skew}</span>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
