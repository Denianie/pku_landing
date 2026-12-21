import { useDeferredValue, useMemo } from 'react';
import { Ban, Shield, Swords, Shuffle, Eye } from 'lucide-react';
import type { DraftData } from '@/features/draft/types';
import {
  bestPair,
  currentTurn,
  laneBullies,
  other,
  readPick,
  recommend,
  rankFor,
  suggestBans,
  type Recommendation,
  type Scored,
  type Side,
} from '@/features/draft/engine';
import { useLocale } from '@/hooks/useT';
import { useDraftT } from './useDraftT';
import { format } from '@/i18n';
import { catalog } from '@/services/data';
import { PokemonArtwork } from '@/components/pokemon/PokemonArtwork';
import { explain, nameOf, pct, type Why } from './explain';
import type { LabState } from './DraftLab';

export function Advice({
  lab,
  data,
  onPick,
  onFocus,
}: {
  lab: LabState;
  data: DraftData;
  onPick: (id: string) => void;
  onFocus: (id: string) => void;
}) {
  const t = useDraftT();
  const deferred = useDeferredValue(lab);
  const d = deferred.draft;
  const turn = currentTurn(d);
  const made = d.picks.ally.length + d.picks.enemy.length;

  const advice = useMemo(() => {
    if (deferred.phase === 'bans') return { kind: 'bans' as const, bans: suggestBans(d, data, 6) };
    if (turn.done) return { kind: 'done' as const };
    if (turn.side === 'enemy')
      return { kind: 'enemy' as const, likely: rankFor('enemy', d, data).slice(0, 3) };
    const recs = recommend(d, data, 'ally');
    const pair = turn.left === 2 ? bestPair(d, data, 'ally') : null;
    return { kind: 'ally' as const, recs, pair };
  }, [deferred.phase, d, data, turn.done, turn.side, turn.left]);

  const enemyFirst = d.first === 'enemy';
  const scenario =
    deferred.phase === 'picks' && made === 0 && !enemyFirst
      ? 'A'
      : deferred.phase === 'picks' && enemyFirst && made >= 1 && made <= 3
        ? 'B'
        : null;
  const focus = deferred.focus ?? d.picks.enemy.at(-1) ?? null;

  return (
    <section className="draft-advice" aria-label={t.draft.rec.combo}>
      {scenario && (
        <div className="draft-scenario" data-scenario={scenario}>
          <p className="font-display font-semibold">
            {scenario === 'A' ? t.draft.rec.scenarioA : t.draft.rec.scenarioB}
          </p>
          <p className="text-sm text-ink-2">
            {scenario === 'A' ? t.draft.rec.scenarioAText : t.draft.rec.scenarioBText}
          </p>
        </div>
      )}

      {advice.kind === 'bans' && (
        <div>
          <h2 className="draft-h3">{t.draft.rec.banTitle}</h2>
          <p className="draft-note">{t.draft.rec.banHint}</p>
          <ul className="draft-mini-list">
            {advice.bans.map((b) => (
              <MiniPick
                key={b.id}
                id={b.id}
                data={data}
                onClick={() => onPick(b.id)}
                action="ban"
              />
            ))}
          </ul>
        </div>
      )}

      {advice.kind === 'done' && <p className="draft-note">{t.draft.rec.done}</p>}

      {advice.kind === 'enemy' && (
        <div>
          <h2 className="draft-h3">{t.draft.rec.enemyTurn}</h2>
          <p className="draft-note">{t.draft.rec.enemyTurnHint}</p>
          <div className="draft-cards">
            {advice.likely.map((s) => (
              <Card
                key={s.id}
                label={null}
                icon={null}
                scored={s}
                side="enemy"
                lab={deferred}
                data={data}
                onPick={onPick}
              />
            ))}
          </div>
        </div>
      )}

      {advice.kind === 'ally' && (
        <>
          <div className="draft-cards">
            {advice.recs.map((r) => (
              <RecCard
                key={r.category + r.pick.id}
                rec={r}
                lab={deferred}
                data={data}
                onPick={onPick}
              />
            ))}
          </div>
          {advice.pair && (
            <p className="draft-combo">
              <strong>{t.draft.rec.combo}:</strong> <PairChips pair={advice.pair} onPick={onPick} />
            </p>
          )}
        </>
      )}

      {focus && deferred.phase === 'picks' && (
        <Reading id={focus} lab={deferred} data={data} onPick={onPick} onFocus={onFocus} />
      )}
    </section>
  );
}

function PairChips({ pair, onPick }: { pair: [Scored, Scored]; onPick: (id: string) => void }) {
  const locale = useLocale();
  return (
    <>
      {pair.map((p, i) => (
        <span key={p.id}>
          {i > 0 && ' + '}
          <button type="button" className="draft-link" onClick={() => onPick(p.id)}>
            {nameOf(p.id, locale)}
          </button>
        </span>
      ))}
    </>
  );
}

function RecCard({
  rec,
  lab,
  data,
  onPick,
}: {
  rec: Recommendation;
  lab: LabState;
  data: DraftData;
  onPick: (id: string) => void;
}) {
  const t = useDraftT();
  const locale = useLocale();
  const r = t.draft.rec;
  const noEnemy = lab.draft.picks.enemy.length === 0;
  const blind = lab.draft.picks.ally.length + lab.draft.picks.enemy.length === 0;
  const [label, hint, Icon] =
    rec.category === 'safe'
      ? [blind ? r.safeFirst : r.safe, r.safeHint, Shield]
      : rec.category === 'counter'
        ? noEnemy
          ? [r.flex, r.flexHint, Shuffle]
          : [r.counter, r.counterHint, Swords]
        : [r.deny, r.denyHint, Ban];
  const [a, b] = rec.likelyAnswers;
  return (
    <Card
      label={label}
      hint={hint}
      icon={<Icon size={16} aria-hidden="true" />}
      category={rec.category}
      scored={rec.pick}
      side="ally"
      lab={lab}
      data={data}
      onPick={onPick}
      footer={
        a && b ? (
          <p className="draft-alert">
            {format(r.answersAlert, {
              name: nameOf(rec.pick.id, locale),
              a: nameOf(a.id, locale),
              b: nameOf(b.id, locale),
            })}
          </p>
        ) : null
      }
    />
  );
}

function Card({
  label,
  hint,
  icon,
  scored,
  side,
  lab,
  data,
  onPick,
  footer,
  category,
}: {
  label: string | null;
  hint?: string;
  icon: React.ReactNode;
  scored: Scored;
  side: Side;
  lab: LabState;
  data: DraftData;
  onPick: (id: string) => void;
  footer?: React.ReactNode;
  category?: 'safe' | 'counter' | 'deny';
}) {
  const t = useDraftT();
  const locale = useLocale();
  const p = data.pokemon[scored.id];
  const whys = explain(scored, side, lab.draft, data, t, locale, 4, category);
  const name = nameOf(scored.id, locale);
  return (
    <article className="draft-card" data-side={side}>
      {label && (
        <header className="draft-card-label">
          {icon}
          <span>{label}</span>
        </header>
      )}
      {hint && <p className="draft-card-hint">{hint}</p>}
      <div className="flex items-center gap-3">
        <PokemonArtwork
          pokemon={catalog.get(scored.id)}
          team={side === 'ally' ? 'purple' : 'orange'}
          size={56}
        />
        <div className="min-w-0">
          <p className="font-display text-lg font-semibold leading-tight">{name}</p>
          <p className="text-xs text-ink-3">
            {p && p.pickRate !== null
              ? format(t.draft.rec.stats, {
                  pick: pct(p.pickRate, locale),
                  ban: pct(p.banRate ?? 0, locale),
                })
              : t.draft.rec.statsNone}
          </p>
        </div>
      </div>
      <WhyList whys={whys} />
      {footer}
      <button type="button" className="draft-pick-btn" onClick={() => onPick(scored.id)}>
        {format(t.draft.rec.pickIt, { name })}
      </button>
    </article>
  );
}

function WhyList({ whys }: { whys: Why[] }) {
  const t = useDraftT();
  return (
    <ul className="draft-whys">
      {whys.map((w, i) => (
        <li key={i} data-tone={w.tone}>
          {w.text}
          {w.evidence && (
            <details>
              <summary>{t.draft.rec.evidence}</summary>
              <q lang="en">{w.evidence}</q>
            </details>
          )}
        </li>
      ))}
    </ul>
  );
}

function MiniPick({
  id,
  data,
  onClick,
  action,
}: {
  id: string;
  data: DraftData;
  onClick: () => void;
  action: 'ban' | 'pick';
}) {
  const t = useDraftT();
  const locale = useLocale();
  const p = data.pokemon[id];
  const name = nameOf(id, locale);
  // The button's name is its visible text plus the verb around the name for screen readers
  // ("Banear Umbreon, …"): an aria-label without the stats hid them and failed label-in-name.
  const [before = '', after = ''] = (
    action === 'ban' ? t.draft.rec.banIt : t.draft.rec.pickIt
  ).split('{name}');
  return (
    <li>
      <button type="button" className="draft-mini" onClick={onClick}>
        <PokemonArtwork pokemon={catalog.get(id)} size={40} />
        <span className="min-w-0 text-left">
          <span className="block truncate text-sm font-semibold">
            {before && <span className="sr-only">{before}</span>}
            {name}
            {after && <span className="sr-only">{after}</span>}
          </span>
          <span className="block text-xs text-ink-3">
            {p && p.pickRate !== null
              ? format(t.draft.rec.stats, {
                  pick: pct(p.pickRate, locale),
                  ban: pct(p.banRate ?? 0, locale),
                })
              : t.draft.rec.statsNone}
          </span>
        </span>
      </button>
    </li>
  );
}

function Reading({
  id,
  lab,
  data,
  onPick,
  onFocus,
}: {
  id: string;
  lab: LabState;
  data: DraftData;
  onPick: (id: string) => void;
  onFocus: (id: string) => void;
}) {
  const t = useDraftT();
  const locale = useLocale();
  const d = lab.draft;
  const rd = useMemo(() => readPick(id, d, data), [id, d, data]);
  const bullies = useMemo(
    () => (rd.archetypes.includes('lateScaler') ? laneBullies(d, data, other('enemy')) : []),
    [rd, d, data],
  );
  const r = t.draft.reading;
  const times = (x: number) => (Math.round(x * 10) / 10).toLocaleString(locale);
  return (
    <div className="draft-reading">
      <h2 className="draft-h3">
        <Eye size={16} aria-hidden="true" />
        {r.title}: {nameOf(id, locale)}
      </h2>
      {d.picks.enemy.length > 1 && (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={r.pick}>
          {d.picks.enemy.map((e) => (
            <button
              key={e}
              type="button"
              className="chip !min-h-9 !px-3 text-xs"
              aria-pressed={e === id}
              onClick={() => onFocus(e)}
            >
              {nameOf(e, locale)}
            </button>
          ))}
        </div>
      )}
      <ul className="draft-list">
        {rd.archetypes.length ? (
          rd.archetypes.map((a) => <li key={a}>{r[a]}</li>)
        ) : (
          <li>{r.none}</li>
        )}
      </ul>
      <div className="draft-reading-cols">
        <div>
          <p className="draft-label">{r.partners}</p>
          <ul className="draft-tags">
            {rd.partners.length ? (
              rd.partners.map((x) => (
                <li key={x.id}>
                  <button type="button" className="draft-tag" onClick={() => onPick(x.id)}>
                    {nameOf(x.id, locale)} <span className="text-ink-3">×{times(x.lift)}</span>
                  </button>
                </li>
              ))
            ) : (
              <li className="text-ink-3">{r.none}</li>
            )}
          </ul>
        </div>
        <div>
          <p className="draft-label">{r.answers}</p>
          <ul className="draft-tags">
            {rd.answers.length ? (
              rd.answers.map((x) => (
                <li key={x.id}>
                  <button type="button" className="draft-tag" onClick={() => onPick(x.id)}>
                    {nameOf(x.id, locale)} <span className="text-ink-3">×{times(x.lift)}</span>
                  </button>
                </li>
              ))
            ) : (
              <li className="text-ink-3">{r.none}</li>
            )}
          </ul>
        </div>
        {bullies.length > 0 && (
          <div>
            <p className="draft-label">{r.bullies}</p>
            <ul className="draft-tags">
              {bullies.map((x) => (
                <li key={x.id}>
                  <button type="button" className="draft-tag" onClick={() => onPick(x.id)}>
                    {nameOf(x.id, locale)}
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
