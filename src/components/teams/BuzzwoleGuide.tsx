import { useState } from 'react';
import { PlayCircle } from 'lucide-react';
import { clipsOf, clipsOfTopic } from '@/features/clips/select';
import { ClipDeck } from '@/components/clips/ClipDeck';
import { clips } from '@/components/clips/data';
import { format } from '@/i18n';
import { catalog } from '@/services/data';
import { PokemonArtwork } from '@/components/pokemon/PokemonArtwork';
import { useCoachT } from './useCoachT';

const ORDER = [
  'gauge',
  'builds',
  'before',
  'enterSuper',
  'enterLeech',
  'fight',
  'unite',
  'mistakes',
  'top',
  'matchups',
] as const;

/** Curated Buzzwole guide: every point states whether it is kit text, a guide or reasoning. */
export function BuzzwoleGuide() {
  const t = useCoachT();
  const g = t.coach.guide;
  const c = t.coach.clips;
  const all = clipsOf(clips, 'buzzwole');
  return (
    <article className="coach-guide">
      <header className="flex items-center gap-3">
        <PokemonArtwork pokemon={catalog.get('buzzwole')} size={72} />
        <div>
          <h2 className="draft-title !text-2xl">{g.title}</h2>
          <p className="text-sm text-ink-2">{g.intro}</p>
        </div>
      </header>
      {all.length > 0 && (
        <section className="clip-section">
          <p className="draft-label">{c.title}</p>
          <p className="text-sm text-ink-2">{c.lead}</p>
          <ClipDeck clips={all} deck="buzzwole" />
          <p className="clip-foot">
            {c.patch} {c.privacy}
          </p>
        </section>
      )}
      <p className="draft-note">{g.legend}</p>
      <div className="coach-sections">
        {ORDER.map((k) => (
          <section key={k}>
            <p className="draft-label">{g.sections[k]}</p>
            <p className="coach-lead">{g.short[k]}</p>
            <TopicClips topic={k} />
            <details className="coach-full">
              <summary>{format(c.readSection, { n: g.items[k].length })}</summary>
              <ul className="coach-list">
                {(g.items[k] as { t: string; s: 'kit' | 'guide' | 'principle'; q?: string }[]).map(
                  (x) => (
                    <li key={x.t} className="coach-note" data-src={x.s}>
                      <span>{x.t}</span>
                      <span className="coach-src">
                        {t.coach.sources[x.s === 'kit' ? 'fact' : x.s]}
                      </span>
                      {x.q && (
                        <details>
                          <summary>{t.coach.evidence}</summary>
                          <q lang="en">{x.q}</q>
                        </details>
                      )}
                    </li>
                  ),
                )}
              </ul>
            </details>
          </section>
        ))}
      </div>
      <p className="draft-source">{g.sourcesTitle}</p>
      <ul className="draft-list">
        {g.sources.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </article>
  );
}

/** The plays of one section, on demand (they are also in the deck at the top). */
function TopicClips({ topic }: { topic: string }) {
  const t = useCoachT();
  const [shown, setShown] = useState(false);
  const list = clipsOfTopic(clips, 'buzzwole', topic);
  if (!list.length) return null;
  return (
    <div className="clip-section">
      <button
        type="button"
        className="clip-watch"
        aria-expanded={shown}
        onClick={() => setShown(!shown)}
      >
        <PlayCircle size={16} aria-hidden="true" />
        {shown ? t.coach.clips.hide : t.coach.clips.watch}
      </button>
      {shown && <ClipDeck clips={list} deck={`buzzwole-${topic}`} autoOpen={1} />}
    </div>
  );
}
