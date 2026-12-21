import { useMemo, useState } from 'react';
import { PlayCircle } from 'lucide-react';
import type { DraftData } from '@/features/draft/types';
import type { TeamResult } from '@/features/teams/finder';
import { planTeam, playbook, type Mission, type Note } from '@/features/teams/coach';
import { clipOfMission, clipsOf } from '@/features/clips/select';
import type { ClipKind } from '@/features/clips/types';
import { useLocale } from '@/hooks/useT';
import { format } from '@/i18n';
import { catalog } from '@/services/data';
import { ClipDeck } from '@/components/clips/ClipDeck';
import { clips } from '@/components/clips/data';
import { PokemonArtwork } from '@/components/pokemon/PokemonArtwork';
import { nameOf, noteText, useCoachT } from './useCoachT';

/** One coach note with its source and, for kit facts, the verbatim sentence. */
export function NoteLine({ note, extra }: { note: Note; extra?: Record<string, string | number> }) {
  const t = useCoachT();
  const locale = useLocale();
  return (
    <li className="coach-note" data-src={note.src}>
      <span>{noteText(note, t, locale, extra)}</span>
      <span className="coach-src">{t.coach.sources[note.src]}</span>
      {note.evidence && (
        <details>
          <summary>{t.coach.evidence}</summary>
          <q lang="en">{note.evidence}</q>
        </details>
      )}
    </li>
  );
}

const SECTIONS = ['job', 'lane', 'entry', 'target', 'unite', 'avoid', 'duo'] as const;
export function TeamPlanView({
  team,
  data,
  mine,
  soloTop,
  onSet,
}: {
  team: TeamResult;
  data: DraftData;
  mine: string | null;
  soloTop: boolean;
  onSet: (id: string, set: number) => void;
}) {
  const t = useCoachT();
  const locale = useLocale();
  const plan = useMemo(() => planTeam(team, data), [team, data]);
  const [open, setOpen] = useState<string>(
    mine && team.members.some((m) => m.id === mine) ? mine : team.members[0]!.id,
  );
  const pb = useMemo(() => playbook(team, open, data, { soloTop }), [team, open, data, soloTop]);
  const member = team.members.find((m) => m.id === open)!;
  const p = data.pokemon[open]!;
  const c = t.coach;
  // "Watch" buttons of the script: open that member's book and play their clip.
  const [watch, setWatch] = useState<{ who: string; n: number }>({ who: '', n: 0 });
  return (
    <div className="coach-plan">
      <h2 className="draft-h3">{c.result.plan}</h2>
      <ol className="coach-steps">
        {plan.steps.map((s, i) => (
          <li key={s.mission}>
            <span className="coach-step-n">{i + 1}</span>
            <PokemonArtwork pokemon={catalog.get(s.who)} size={36} />
            <div className="min-w-0 flex-1">
              <p className="text-xs text-ink-3">{c.missions[s.mission]}</p>
              <p className="text-sm">
                {noteText(s.note, t, locale, { who: nameOf(s.who, locale) })}
              </p>
              {s.note.evidence && (
                <details className="coach-evidence">
                  <summary>{c.evidence}</summary>
                  <q lang="en">{s.note.evidence}</q>
                </details>
              )}
            </div>
            {clipsOf(clips, s.who).length > 0 && (
              <button
                type="button"
                className="clip-watch"
                onClick={() => {
                  setOpen(s.who);
                  setWatch((w) => ({ who: s.who, n: w.n + 1 }));
                }}
              >
                <PlayCircle size={16} aria-hidden="true" />
                {c.clips.watch}
              </button>
            )}
          </li>
        ))}
      </ol>
      <div className="coach-winweak">
        <div>
          <p className="draft-label">{c.result.win}</p>
          <ul className="coach-list">
            {plan.win.map((n) => (
              <NoteLine key={n.key} note={n} />
            ))}
          </ul>
        </div>
        {plan.weak.length > 0 && (
          <div>
            <p className="draft-label">{c.result.weak}</p>
            <ul className="coach-list">
              {plan.weak.map((n) => (
                <NoteLine key={n.key} note={n} />
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="coach-tabs" role="tablist" aria-label={c.result.members}>
        {team.members.map((m) => (
          <button
            key={m.id}
            type="button"
            role="tab"
            className="coach-tab"
            aria-selected={m.id === open}
            onClick={() => {
              setOpen(m.id);
              setWatch({ who: '', n: 0 });
            }}
          >
            <PokemonArtwork pokemon={catalog.get(m.id)} size={36} />
            <span>{nameOf(m.id, locale)}</span>
          </button>
        ))}
      </div>

      <div className="coach-book" role="tabpanel">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="draft-h3">{format(c.result.playbook, { name: nameOf(open, locale) })}</h2>
          <span className="coach-chip">{c.missions[pb.mission]}</span>
          <span className="coach-chip">{c.lanes[pb.lane]}</span>
        </div>
        {p.sets.length > 1 && (
          <label className="coach-set">
            <span>{t.draft.moveset}</span>
            <select value={member.set} onChange={(e) => onSet(open, Number(e.target.value))}>
              {p.sets.map((s, i) => (
                <option key={i} value={i}>
                  {s.moves.join(' + ')}
                </option>
              ))}
            </select>
          </label>
        )}
        {p.sets[member.set]?.held.length ? (
          <p className="text-xs text-ink-3">
            {p.sets[member.set]!.held.join(' · ')}
            {p.sets[member.set]!.battle ? ` · ${p.sets[member.set]!.battle}` : ''} (unite-db)
          </p>
        ) : null}
        <MemberClips
          key={`${open}-${watch.who === open ? watch.n : 0}`}
          who={open}
          mission={pb.mission}
          lane={pb.lane}
          autoOpen={watch.who === open ? watch.n : 0}
        />
        <ShortPlan notes={pb.notes} />
        <details className="coach-full">
          <summary>{c.clips.readAll}</summary>
          <PlaybookSections notes={pb.notes} />
        </details>
      </div>
    </div>
  );
}

/** Tournament clips of a member: their own, or the same job done by somebody else. */
function MemberClips({
  who,
  mission,
  lane,
  autoOpen,
}: {
  who: string;
  mission: Mission;
  lane: string;
  autoOpen: number;
}) {
  const t = useCoachT();
  const locale = useLocale();
  const c = t.coach.clips;
  const own = useMemo(() => {
    const want: ClipKind = mission;
    const list = clipsOf(clips, who, want);
    // Lone top: if there is a lane clip, it comes right after the mission.
    if (lane !== 'top') return list;
    const first = list.slice(0, 1);
    const rest = list.slice(1);
    return [
      ...first,
      ...rest.filter((x) => x.kind === 'lane'),
      ...rest.filter((x) => x.kind !== 'lane'),
    ];
  }, [who, mission, lane]);
  const other = useMemo(
    () => (own.length ? null : clipOfMission(clips, mission)),
    [own.length, mission],
  );
  const name = nameOf(who, locale);
  return (
    <section className="clip-section">
      <p className="draft-label">{c.title}</p>
      {own.length > 0 ? (
        <ClipDeck clips={own} deck={`book-${who}`} autoOpen={autoOpen} />
      ) : other ? (
        <ClipDeck
          clips={[other]}
          deck={`book-${who}`}
          lead={format(c.noneOf, { name, other: nameOf(other.pokemon, locale) })}
        />
      ) : (
        <p className="text-xs text-ink-3">{format(c.none, { name })}</p>
      )}
      <p className="clip-foot">
        {c.patch} {c.privacy}
      </p>
    </section>
  );
}

/** The three lines worth remembering; everything else stays one tap away. */
function ShortPlan({ notes }: { notes: ReturnType<typeof playbook>['notes'] }) {
  const t = useCoachT();
  const picks = [notes.job[0], notes.entry[0], notes.avoid[0]].filter((n): n is Note => !!n);
  if (!picks.length) return null;
  return (
    <section>
      <p className="draft-label">{t.coach.clips.short}</p>
      <ul className="coach-list coach-short">
        {picks.map((n) => (
          <NoteLine key={n.key} note={n} />
        ))}
      </ul>
    </section>
  );
}

function PlaybookSections({ notes }: { notes: ReturnType<typeof playbook>['notes'] }) {
  const t = useCoachT();
  return (
    <div className="coach-sections">
      {SECTIONS.filter((k) => notes[k].length).map((k) => (
        <section key={k}>
          <p className="draft-label">{t.coach.book[k]}</p>
          <ul className="coach-list">
            {notes[k].map((n, i) => (
              <NoteLine key={`${n.key}-${i}`} note={n} />
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
