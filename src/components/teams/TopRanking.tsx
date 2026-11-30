import { useMemo, useState } from 'react';
import { PlayCircle } from 'lucide-react';
import type { DraftData } from '@/features/draft/types';
import { rankTop, type TopProfile } from '@/features/teams/top';
import { clipsOf } from '@/features/clips/select';
import { useLocale } from '@/hooks/useT';
import { format } from '@/i18n';
import { catalog } from '@/services/data';
import { ClipDeck } from '@/components/clips/ClipDeck';
import { clips } from '@/components/clips/data';
import { PokemonArtwork } from '@/components/pokemon/PokemonArtwork';
import { nameOf, useCoachT } from './useCoachT';

/** Transparent ranking of who can hold (or win) the top lane alone. */
export function TopRanking({ data, onUse }: { data: DraftData; onUse: (id: string) => void }) {
  const t = useCoachT();
  const locale = useLocale();
  const c = t.coach.top;
  const [profile, setProfile] = useState<TopProfile>('hold');
  const [jungle, setJungle] = useState(false);
  const [shown, setShown] = useState<string | null>(null);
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
          const videos = clipsOf(clips, r.id, 'lane');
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
                {videos.length > 0 && (
                  <button
                    type="button"
                    className="clip-watch"
                    aria-expanded={shown === r.id}
                    onClick={() => setShown(shown === r.id ? null : r.id)}
                  >
                    <PlayCircle size={16} aria-hidden="true" />
                    {shown === r.id ? t.coach.clips.hide : t.coach.clips.watch}
                  </button>
                )}
              </div>
              {shown === r.id && (
                <div className="coach-top-clips">
                  <ClipDeck
                    clips={videos}
                    deck={`top-${r.id}`}
                    lead={videos.some((x) => x.kind === 'lane') ? undefined : t.coach.clips.noLane}
                    autoOpen={1}
                  />
                  <p className="clip-foot">
                    {t.coach.clips.patch} {t.coach.clips.privacy}
                  </p>
                </div>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
