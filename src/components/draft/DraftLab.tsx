import { useEffect, useMemo, useReducer } from 'react';
import { RotateCcw, Undo2, ChevronRight, Lock } from 'lucide-react';
import rawData from '@/data/draft-data.json';
import type { DraftData } from '@/features/draft/types';
import {
  currentTurn,
  emptyState,
  pickSides,
  type DraftState,
  type Objective,
  type Side,
} from '@/features/draft/engine';
import { useLocale } from '@/hooks/useT';
import { useDraftT } from './useDraftT';
import { format } from '@/i18n';
import { audioEngine } from '@/services/engines';
import { catalog } from '@/services/data';
import { PokemonArtwork } from '@/components/pokemon/PokemonArtwork';
import { nameOf } from './explain';
import { Advice } from './DraftAdvice';
import { Picker } from './DraftPicker';
import { Thermometer } from './DraftThermometer';
import { MatchReview } from './MatchReview';

const data = rawData as unknown as DraftData;
const STORE_KEY = 'unite-spin:draft-lab';

export interface LabState {
  draft: DraftState;
  phase: 'bans' | 'picks';
  banSide: Side;
  format: 'draft' | 'allstar';
  game: number;
  /** Opponent pick whose plan is being read. */
  focus: string | null;
}

type Action =
  | { type: 'choose'; id: string }
  | { type: 'remove'; kind: 'ban' | 'pick'; side: Side; id: string }
  | { type: 'first'; side: Side }
  | { type: 'objective'; objective: Objective }
  | { type: 'format'; format: LabState['format'] }
  | { type: 'phase'; phase: LabState['phase']; side?: Side }
  | { type: 'set'; id: string; index: number }
  | { type: 'focus'; id: string | null }
  | { type: 'nextGame' }
  | { type: 'reset' }
  | { type: 'undo' }
  | { type: 'load'; state: LabState };

interface Store {
  now: LabState;
  past: LabState[];
}

const initial = (): LabState => ({
  draft: emptyState('ally', 'groudon'),
  phase: 'bans',
  banSide: 'ally',
  format: 'draft',
  game: 1,
  focus: null,
});

const BANS = 3;

function step(s: LabState, a: Action): LabState {
  const d = s.draft;
  switch (a.type) {
    case 'choose': {
      if (s.phase === 'bans') {
        if (d.bans[s.banSide].length >= BANS) return s;
        const bans = { ...d.bans, [s.banSide]: [...d.bans[s.banSide], a.id] };
        const otherSide: Side = s.banSide === 'ally' ? 'enemy' : 'ally';
        const nextSide = bans[otherSide].length < BANS ? otherSide : s.banSide;
        const full = bans.ally.length >= BANS && bans.enemy.length >= BANS;
        return {
          ...s,
          draft: { ...d, bans },
          banSide: nextSide,
          phase: full ? 'picks' : 'bans',
        };
      }
      const turn = currentTurn(d);
      if (turn.done) return s;
      const picks = { ...d.picks, [turn.side]: [...d.picks[turn.side], a.id] };
      return {
        ...s,
        draft: { ...d, picks },
        focus: turn.side === 'enemy' ? a.id : s.focus,
      };
    }
    case 'remove': {
      const list = (a.kind === 'ban' ? d.bans : d.picks)[a.side].filter((x) => x !== a.id);
      const draft =
        a.kind === 'ban'
          ? { ...d, bans: { ...d.bans, [a.side]: list } }
          : { ...d, picks: { ...d.picks, [a.side]: list } };
      return {
        ...s,
        draft,
        phase: a.kind === 'ban' ? 'bans' : s.phase,
        banSide: a.kind === 'ban' ? a.side : s.banSide,
        focus: s.focus === a.id ? null : s.focus,
      };
    }
    case 'first':
      return { ...s, draft: { ...d, first: a.side } };
    case 'objective':
      return { ...s, draft: { ...d, objective: a.objective } };
    case 'format':
      return a.format === 'draft'
        ? { ...s, format: 'draft', game: 1, draft: { ...d, locked: [] } }
        : { ...s, format: 'allstar' };
    case 'phase':
      return { ...s, phase: a.phase, banSide: a.side ?? s.banSide };
    case 'set':
      return { ...s, draft: { ...d, sets: { ...d.sets, [a.id]: a.index } } };
    case 'focus':
      return { ...s, focus: a.id };
    case 'nextGame': {
      const used = [...d.picks.ally, ...d.picks.enemy];
      return {
        ...s,
        game: s.game + 1,
        phase: 'bans',
        banSide: 'ally',
        focus: null,
        draft: {
          ...emptyState(d.first, d.objective),
          locked: [...new Set([...d.locked, ...used])],
        },
      };
    }
    case 'reset':
      return { ...initial(), format: s.format, draft: emptyState(d.first, d.objective) };
    default:
      return s;
  }
}

function reducer(store: Store, a: Action): Store {
  if (a.type === 'undo') {
    const prev = store.past.at(-1);
    return prev ? { now: prev, past: store.past.slice(0, -1) } : store;
  }
  if (a.type === 'load') return { now: a.state, past: [] };
  const next = step(store.now, a);
  if (next === store.now) return store;
  const keep = a.type !== 'focus';
  return { now: next, past: keep ? [...store.past.slice(-40), store.now] : store.past };
}

function isLabState(x: unknown): x is LabState {
  const s = x as LabState;
  return (
    !!s &&
    typeof s === 'object' &&
    Array.isArray(s.draft?.picks?.ally) &&
    Array.isArray(s.draft?.bans?.enemy) &&
    Array.isArray(s.draft?.locked) &&
    (s.phase === 'bans' || s.phase === 'picks')
  );
}

const play = (sound: 'pop' | 'select' | 'swipe' | 'swipe-back') => {
  void audioEngine.unlock().then(() => audioEngine.play(sound));
};

export default function DraftLab() {
  const t = useDraftT();
  const locale = useLocale();
  const [store, dispatch] = useReducer(reducer, undefined, () => ({ now: initial(), past: [] }));
  const s = store.now;
  const d = s.draft;

  // Per-viewer convenience: resume a draft in progress after a reload.
  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORE_KEY);
      const parsed: unknown = raw ? JSON.parse(raw) : null;
      if (isLabState(parsed)) dispatch({ type: 'load', state: parsed });
    } catch {
      /* storage unavailable: start fresh */
    }
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(s));
    } catch {
      /* ignore */
    }
  }, [s]);

  const turn = useMemo(() => currentTurn(d), [d]);
  const sides = useMemo(() => pickSides(d.first), [d.first]);
  const choose = (id: string) => {
    play('pop');
    dispatch({ type: 'choose', id });
  };

  const target =
    s.phase === 'bans'
      ? format(t.draft.turn.ban, {
          side: t.draft.sides[s.banSide],
          n: d.bans[s.banSide].length,
        })
      : turn.done
        ? t.draft.turn.done
        : format(t.draft.turn.pick, {
            side: t.draft.sides[turn.side],
            count: turn.left === 2 ? t.draft.turn.two : t.draft.turn.one,
            no: turn.pickNo,
          });

  return (
    <div className="draft-lab" data-surface="dark">
      {/* ── controls ── */}
      <div className="draft-controls">
        <Segmented
          label={t.draft.controls.first}
          value={d.first}
          options={[
            ['ally', t.draft.controls.ally],
            ['enemy', t.draft.controls.enemy],
          ]}
          onChange={(v) => {
            play('select');
            dispatch({ type: 'first', side: v });
          }}
        />
        <Segmented
          label={t.draft.controls.objective}
          value={d.objective}
          options={[
            ['groudon', t.draft.objective.groudon],
            ['kyogre', t.draft.objective.kyogre],
            ['rayquaza', t.draft.objective.rayquaza],
          ]}
          onChange={(v) => {
            play('select');
            dispatch({ type: 'objective', objective: v });
          }}
        />
        <Segmented
          label={t.draft.controls.format}
          value={s.format}
          options={[
            ['draft', t.draft.controls.draftPick],
            ['allstar', t.draft.controls.allStar],
          ]}
          onChange={(v) => {
            play('select');
            dispatch({ type: 'format', format: v });
          }}
        />
        <div className="draft-actions">
          {s.format === 'allstar' && (
            <>
              <span className="draft-game">
                <Lock size={14} aria-hidden="true" />
                {format(t.draft.controls.game, { n: s.game })}
                {d.locked.length > 0 && (
                  <span className="text-ink-3">
                    {' · '}
                    {format(t.draft.controls.lockedCount, { n: d.locked.length })}
                  </span>
                )}
              </span>
              <button
                type="button"
                className="ghost-btn"
                disabled={d.picks.ally.length + d.picks.enemy.length < 10}
                title={t.draft.controls.nextGameHint}
                onClick={() => {
                  play('swipe');
                  dispatch({ type: 'nextGame' });
                }}
              >
                {t.draft.controls.nextGame}
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            </>
          )}
          <button
            type="button"
            className="ghost-btn"
            disabled={!store.past.length}
            onClick={() => {
              play('swipe-back');
              dispatch({ type: 'undo' });
            }}
          >
            <Undo2 size={16} aria-hidden="true" />
            {t.draft.controls.undo}
          </button>
          <button
            type="button"
            className="ghost-btn"
            onClick={() => {
              play('swipe-back');
              dispatch({ type: 'reset' });
            }}
          >
            <RotateCcw size={16} aria-hidden="true" />
            {t.draft.controls.reset}
          </button>
        </div>
      </div>

      {/* ── board ── */}
      <div className="draft-board">
        {(['ally', 'enemy'] as const).map((side) => (
          <TeamColumn
            key={side}
            side={side}
            lab={s}
            sides={sides}
            turnSide={!turn.done && s.phase === 'picks' ? turn.side : null}
            onRemove={(kind, id) => {
              play('swipe-back');
              dispatch({ type: 'remove', kind, side, id });
            }}
            onBanSlot={() => dispatch({ type: 'phase', phase: 'bans', side })}
            onSet={(id, index) => dispatch({ type: 'set', id, index })}
            onFocus={(id) => dispatch({ type: 'focus', id })}
          />
        ))}
        <div className="draft-order" aria-label={t.draft.order}>
          <p className="draft-turn" aria-live="polite">
            {target}
          </p>
          <ol className="draft-pips">
            {sides.map((side, i) => {
              const made = d.picks.ally.length + d.picks.enemy.length;
              const state = i < made ? 'done' : i === made && s.phase === 'picks' ? 'now' : 'next';
              return (
                <li key={i} data-side={side} data-state={state}>
                  <span className="sr-only">{t.draft.sides[side]}</span>
                  {i + 1}
                </li>
              );
            })}
          </ol>
          <div className="flex flex-wrap justify-center gap-2">
            {s.phase === 'bans' ? (
              <button
                type="button"
                className="ghost-btn"
                onClick={() => dispatch({ type: 'phase', phase: 'picks' })}
              >
                {t.draft.controls.toPicks}
                <ChevronRight size={16} aria-hidden="true" />
              </button>
            ) : (
              <button
                type="button"
                className="ghost-btn"
                onClick={() => dispatch({ type: 'phase', phase: 'bans' })}
              >
                {t.draft.controls.toBans}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* ── advice + thermometer ── */}
      <div className="draft-grid">
        <Advice
          lab={s}
          data={data}
          onPick={choose}
          onFocus={(id) => dispatch({ type: 'focus', id })}
        />
        <Thermometer draft={d} data={data} />
      </div>

      {/* ── picker ── */}
      <Picker
        draft={d}
        data={data}
        hint={format(t.draft.picker.assignTo, { target })}
        disabled={s.phase === 'picks' && turn.done}
        onChoose={choose}
      />

      <ObjectiveInfo objective={d.objective} />
      <MatchReview />
      <Method />
      <p className="sr-only" aria-live="polite">
        {[...d.picks.ally, ...d.picks.enemy].map((id) => nameOf(id, locale)).join(', ')}
      </p>
    </div>
  );
}

function Segmented<V extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: V;
  options: [V, string][];
  onChange: (v: V) => void;
}) {
  return (
    <div className="draft-seg" role="group" aria-label={label}>
      <span className="draft-seg-label">{label}</span>
      <div className="draft-seg-row">
        {options.map(([v, text]) => (
          <button
            key={v}
            type="button"
            aria-pressed={v === value}
            onClick={() => v !== value && onChange(v)}
          >
            {text}
          </button>
        ))}
      </div>
    </div>
  );
}

function TeamColumn({
  side,
  lab,
  sides,
  turnSide,
  onRemove,
  onBanSlot,
  onSet,
  onFocus,
}: {
  side: Side;
  lab: LabState;
  sides: Side[];
  turnSide: Side | null;
  onRemove: (kind: 'ban' | 'pick', id: string) => void;
  onBanSlot: () => void;
  onSet: (id: string, index: number) => void;
  onFocus: (id: string) => void;
}) {
  const t = useDraftT();
  const locale = useLocale();
  const d = lab.draft;
  const bans = d.bans[side];
  const picks = d.picks[side];
  // Overall pick numbers owned by this side (e.g. 1, 4, 5, 8, 9).
  const numbers = sides.map((s, i) => (s === side ? i + 1 : 0)).filter(Boolean);
  const banActive = lab.phase === 'bans' && lab.banSide === side;
  return (
    <section
      className="draft-team"
      data-side={side}
      data-turn={turnSide === side || undefined}
      aria-label={t.draft.sides[side]}
    >
      <h3 className="draft-team-title">
        {t.draft.sides[side]}
        {d.first === side && <span className="draft-fp">FP</span>}
      </h3>
      <p className="draft-label">{t.draft.bans}</p>
      <ul className="draft-bans" data-active={banActive || undefined}>
        {Array.from({ length: BANS }, (_, i) => {
          const id = bans[i];
          return (
            <li key={i}>
              {id ? (
                <button
                  type="button"
                  className="draft-ban"
                  onClick={() => onRemove('ban', id)}
                  aria-label={format(t.draft.removeHint, { name: nameOf(id, locale) })}
                  title={format(t.draft.removeHint, { name: nameOf(id, locale) })}
                >
                  <PokemonArtwork pokemon={catalog.get(id)} size={40} />
                </button>
              ) : (
                <button
                  type="button"
                  className="draft-ban draft-empty"
                  onClick={onBanSlot}
                  aria-label={`${t.draft.emptyBan} · ${t.draft.sides[side]}`}
                />
              )}
            </li>
          );
        })}
      </ul>
      <p className="draft-label">{t.draft.picks}</p>
      <ol className="draft-picks">
        {numbers.map((no, i) => {
          const id = picks[i];
          const p = id ? data.pokemon[id] : undefined;
          return (
            <li key={no} className="draft-pick" data-filled={!!id || undefined}>
              <span className="draft-no" aria-hidden="true">
                {no}
              </span>
              {id ? (
                <>
                  <button
                    type="button"
                    className="draft-pick-art"
                    onClick={() => (side === 'enemy' ? onFocus(id) : undefined)}
                    aria-label={nameOf(id, locale)}
                  >
                    <PokemonArtwork
                      pokemon={catalog.get(id)}
                      team={side === 'ally' ? 'purple' : 'orange'}
                      size={44}
                    />
                  </button>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{nameOf(id, locale)}</p>
                    {p && p.sets.length > 1 ? (
                      <select
                        className="draft-set"
                        aria-label={`${t.draft.moveset} · ${nameOf(id, locale)}`}
                        value={d.sets[id] ?? 0}
                        onChange={(e) => onSet(id, Number(e.target.value))}
                      >
                        {p.sets.map((set, k) => (
                          <option key={k} value={k}>
                            {set.moves.join(' + ')}
                          </option>
                        ))}
                      </select>
                    ) : (
                      p?.sets[0] && (
                        <p className="truncate text-xs text-ink-3">{p.sets[0].moves.join(' + ')}</p>
                      )
                    )}
                  </div>
                  <button
                    type="button"
                    className="icon-btn draft-x"
                    onClick={() => onRemove('pick', id)}
                    aria-label={format(t.draft.removeHint, { name: nameOf(id, locale) })}
                    title={format(t.draft.removeHint, { name: nameOf(id, locale) })}
                  >
                    ×
                  </button>
                </>
              ) : (
                <span className="text-sm text-ink-3">{format(t.draft.emptyPick, { n: no })}</span>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}

function ObjectiveInfo({ objective }: { objective: Objective }) {
  const t = useDraftT();
  const o = t.draft.objective;
  return (
    <details className="draft-details">
      <summary>{o.title}</summary>
      <ul className="draft-list">
        {o.timeline.map((line) => (
          <li key={line}>{line}</li>
        ))}
        <li className="font-semibold text-ink">{o.effects[objective]}</li>
      </ul>
      <p className="draft-note">{o.note}</p>
      <p className="draft-source">{o.source}</p>
    </details>
  );
}

function Method() {
  const t = useDraftT();
  const locale = useLocale();
  const m = t.draft.method;
  const b = data.backtest;
  const pc = (x: number) => `${x.toLocaleString(locale)} %`;
  return (
    <details className="draft-details">
      <summary>{m.title}</summary>
      <ul className="draft-list">
        {m.body.map((line, i) => (
          <li key={i}>
            {format(line, {
              games: data.coverage.games.toLocaleString(locale),
              from: data.coverage.firstGame,
              to: data.coverage.lastGame,
              patch: data.patch.name,
            })}
          </li>
        ))}
        {b && (
          <li>
            {format(m.backtest, {
              n: b.testGames,
              cut: b.cut,
              model: pc(b.completeTop5.model),
              pop: pc(b.completeTop5.popularity),
            })}
          </li>
        )}
        {b && (
          <li>
            {format(m.response, {
              model: pc(b.response.model),
              pop: pc(b.response.popularity),
            })}
          </li>
        )}
        {b && <li>{format(m.noWinrate, { acc: pc(b.outcome.matchups) })}</li>}
        <li>{m.limits}</li>
      </ul>
      <p className="draft-source">{t.draft.rulesTitle}:</p>
      <ul className="draft-list">
        {t.draft.rules.map((r) => (
          <li key={r}>{r}</li>
        ))}
      </ul>
      <p className="draft-source">{t.draft.rulesSource}</p>
    </details>
  );
}
