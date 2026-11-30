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
  return (
    <article className="coach-guide">
      <header className="flex items-center gap-3">
        <PokemonArtwork pokemon={catalog.get('buzzwole')} size={72} />
        <div>
          <h3 className="draft-title !text-2xl">{g.title}</h3>
          <p className="text-sm text-ink-2">{g.intro}</p>
        </div>
      </header>
      <p className="draft-note">{g.legend}</p>
      <div className="coach-sections">
        {ORDER.map((k) => (
          <section key={k}>
            <p className="draft-label">{g.sections[k]}</p>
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
