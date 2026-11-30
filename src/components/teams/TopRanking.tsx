import { useMemo, useState } from 'react';
import type { DraftData } from '@/features/draft/types';
import { rankTop, type TopProfile } from '@/features/teams/top';
import { useLocale } from '@/hooks/useT';
import { format } from '@/i18n';
import { catalog } from '@/services/data';
import { PokemonArtwork } from '@/components/pokemon/PokemonArtwork';
import { nameOf, useCoachT } from './useCoachT';

/** Transparent ranking of who can hold (or win) the top lane alone. */
export function TopRanking({ data, onUse }: { data: DraftData; onUse: (id: string) => void }) {
  const t = useCoachT();
  const locale = useLocale();
  const c = t.coach.top;
  const [profile, setProfile] = useState<TopProfile>('hold');
  const [jungle, setJungle] = useState(false);
  const list = useMemo(
    () => rankTop(data, profile, { includeJungle: jungle }).slice(0, 15),
    [data, profile, jungle],
  );
  const parts = [
    'line',
    'survive',
    'escape',
    'disrupt',
    'early',
    ...(profile === 'pressure' ? ['threat'] : []),
  ] as const;
  return (
    <section className="coach-top">
      <p className="draft-note">{c.lead}</p>
      <div className="flex flex-wrap items-center gap-3">
        <div className="draft-seg-row" role="group">
          {(['hold', 'pressure'] as const).map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={p === profile}
              onClick={() => setProfile(p)}
            >
              {c.profiles[p]}
            </button>
          ))}
        </div>
        <label className="coach-check">
          <input type="checkbox" checked={jungle} onChange={(e) => setJungle(e.target.checked)} />
          <span>{c.jungle}</span>
        </label>
      </div>
      <p className="text-xs text-ink-3">{c.note}</p>
      <ol className="coach-top-list">
        {list.map((r, i) => {
          const p = data.pokemon[r.id]!;
          const set = p.sets[r.set];
          return (
            <li key={r.id} className="coach-top-row">
              <span className="coach-rank">{i + 1}</span>
              <PokemonArtwork pokemon={catalog.get(r.id)} size={48} />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2">
                  <strong>{nameOf(r.id, locale)}</strong>
                  {r.late && (
                    <span className="draft-badge" data-kind="new">
                      {c.late}
                    </span>
                  )}
                </p>
                <p className="text-xs text-ink-3">
                  {p.pickRate !== null
                    ? format(c.proShare, { p: `${p.pickRate.toLocaleString(locale)} %` })
                    : c.proNone}
                  {set ? ` · ${format(c.bestSet, { set: set.moves.join(' + ') })}` : ''}
                </p>
                <ul className="coach-bars">
                  {parts.map((k) => (
                    <li key={k}>
                      <span>{c.parts[k as keyof typeof c.parts]}</span>
                      <span className="draft-bar" aria-hidden="true">
                        <span
                          style={{
                            width: `${Math.round(r.parts[k as keyof typeof r.parts] * 100)}%`,
                          }}
                        />
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
              <div className="coach-top-side">
                <span className="coach-score">{Math.round(r.score * 100)}</span>
                <button type="button" className="draft-pick-btn" onClick={() => onUse(r.id)}>
                  {c.use}
                </button>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
