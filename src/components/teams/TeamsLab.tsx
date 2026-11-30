import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, X } from 'lucide-react';
import rawData from '@/data/draft-data.json';
import type { DraftData } from '@/features/draft/types';
import type { Objective } from '@/features/draft/engine';
import { AXES } from '@/features/draft/types';
import {
  STYLES,
  type Formation,
  type Lane,
  type SearchOutput,
  type Style,
  type TeamQuery,
  type TeamResult,
} from '@/features/teams/finder';
import type { FromWorker, ToWorker } from '@/features/teams/finder.worker';
import FinderWorker from '@/features/teams/finder.worker?worker';
import { planTeam } from '@/features/teams/coach';
import { bestTopSet } from '@/features/teams/coach';
import { useLocale } from '@/hooks/useT';
import { format } from '@/i18n';
import { audioEngine } from '@/services/engines';
import { catalog } from '@/services/data';
import { PokemonArtwork } from '@/components/pokemon/PokemonArtwork';
import { nameOf, useCoachT } from './useCoachT';
import { TeamPlanView } from './Playbook';
import { TopRanking } from './TopRanking';
import { BuzzwoleGuide } from './BuzzwoleGuide';

const data = rawData as unknown as DraftData;
const STORE_KEY = 'unite-spin:team-lab';
const LIMIT = 5;

interface Form {
  myLane: Lane | 'any';
  mine: string | null;
  lock: string[];
  exclude: string[];
  enemy: string[];
  style: Style;
  objective: Objective;
  formation: Formation;
}
const initial: Form = {
  myLane: 'top',
  mine: null,
  lock: [],
  exclude: [],
  enemy: [],
  style: 'best',
  objective: 'groudon',
  formation: 'solo-top',
};
type Tab = 'build' | 'top' | 'buzzwole';

/** Resumes the last form; anything unusable falls back to the defaults. */
function loadForm(): Form {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    const saved: unknown = raw ? JSON.parse(raw) : null;
    if (!saved || typeof saved !== 'object') return initial;
    const s = saved as Partial<Form>;
    const known = (xs: unknown): string[] =>
      Array.isArray(xs)
        ? xs.filter((x): x is string => typeof x === 'string' && x in data.pokemon)
        : [];
    return {
      ...initial,
      ...s,
      mine: typeof s.mine === 'string' && s.mine in data.pokemon ? s.mine : null,
      lock: known(s.lock),
      exclude: known(s.exclude),
      enemy: known(s.enemy),
      style: STYLES.includes(s.style as Style) ? (s.style as Style) : 'best',
    };
  } catch {
    return initial;
  }
}

/** Newest-wins search in a worker, with the progress counter. */
function useFinder() {
  const worker = useRef<Worker | null>(null);
  const seq = useRef(0);
  const [busy, setBusy] = useState(false);
  const [evaluated, setEvaluated] = useState(0);
  const [output, setOutput] = useState<SearchOutput | null>(null);

  const start = useCallback(() => {
    const w = new FinderWorker();
    const init: ToWorker = { type: 'init', data };
    w.postMessage(init);
    w.onmessage = (e: MessageEvent<FromWorker>) => {
      const m = e.data;
      if (m.id !== seq.current) return;
      if (m.type === 'progress') setEvaluated(m.evaluated);
      else {
        setOutput(m.output);
        setBusy(false);
      }
    };
    worker.current = w;
    return w;
  }, []);

  useEffect(() => () => worker.current?.terminate(), []);

  const run = useCallback(
    (query: TeamQuery) => {
      // A search in progress is obsolete: restart the worker instead of queueing behind it.
      if (busy) {
        worker.current?.terminate();
        worker.current = null;
      }
      const w = worker.current ?? start();
      seq.current++;
      setBusy(true);
      setEvaluated(0);
      const msg: ToWorker = { type: 'search', id: seq.current, query };
      w.postMessage(msg);
    },
    [busy, start],
  );
  return { busy, evaluated, output, run };
}

export default function TeamsLab() {
  const t = useCoachT();
  const locale = useLocale();
  const c = t.coach;
  const [tab, setTab] = useState<Tab>('build');
  // Client-only chunk (never prerendered): reading storage while initialising is safe.
  const [form, setForm] = useState<Form>(loadForm);
  const finder = useFinder();
  const [sets, setSets] = useState<Record<string, number>>({});
  const [open, setOpen] = useState<number>(0);
  const { run } = finder;

  useEffect(() => {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(form));
    } catch {
      /* ignore */
    }
  }, [form]);

  const search = useCallback(
    (f: Form) => {
      setOpen(0);
      setSets({});
      run({ ...f, lock: f.lock, limit: LIMIT });
    },
    [run],
  );
  // First search with the default form, so the section is never empty.
  const started = useRef(false);
  useEffect(() => {
    if (started.current) return;
    const id = window.setTimeout(() => {
      started.current = true;
      search(form);
    }, 50);
    return () => window.clearTimeout(id);
  }, [search, form]);

  const patch = (p: Partial<Form>) => setForm((f) => ({ ...f, ...p }));
  const play = (s: 'pop' | 'select' | 'swipe') =>
    void audioEngine.unlock().then(() => audioEngine.play(s));

  const results: TeamResult[] = useMemo(() => {
    const list = finder.output?.results ?? [];
    return list.map((r) => ({
      ...r,
      members: r.members.map((m) => {
        const p = data.pokemon[m.id]!;
        const fallback =
          m.lane === 'top' && form.formation === 'solo-top' ? bestTopSet(m.id, data) : 0;
        return { ...m, set: Math.min(sets[m.id] ?? fallback, p.sets.length - 1) };
      }),
    }));
  }, [finder.output, sets, form.formation]);

  const st = finder.output?.stats;

  return (
    <div className="draft-lab teams-lab" data-surface="dark">
      <div className="coach-tabs" role="tablist" aria-label={c.nav}>
        {(['build', 'top', 'buzzwole'] as const).map((x) => (
          <button
            key={x}
            type="button"
            role="tab"
            className="coach-tab"
            aria-selected={tab === x}
            onClick={() => {
              play('select');
              setTab(x);
            }}
          >
            {c.tabs[x]}
          </button>
        ))}
      </div>

      {tab === 'top' && (
        <TopRanking
          data={data}
          onUse={(id) => {
            play('pop');
            patch({ mine: id, myLane: 'top', formation: 'solo-top' });
            setTab('build');
            search({ ...form, mine: id, myLane: 'top', formation: 'solo-top' });
          }}
        />
      )}
      {tab === 'buzzwole' && <BuzzwoleGuide />}

      {tab === 'build' && (
        <>
          <form
            className="teams-form"
            onSubmit={(e) => {
              e.preventDefault();
              play('swipe');
              search(form);
            }}
          >
            <Select
              label={c.form.myLane}
              value={form.myLane}
              options={(['any', 'top', 'jungle', 'bottom'] as const).map((v) => [
                v,
                c.form.lanes[v],
              ])}
              onChange={(v) => patch({ myLane: v as Form['myLane'] })}
            />
            <PokemonSelect
              label={c.form.mine}
              value={form.mine}
              empty={c.form.none}
              taken={[...form.exclude, ...form.enemy, ...form.lock]}
              onChange={(id) => patch({ mine: id })}
            />
            <Select
              label={c.form.formation}
              value={form.formation}
              options={(['solo-top', 'duo-top'] as const).map((v) => [v, c.form.formations[v]])}
              onChange={(v) => patch({ formation: v as Formation })}
            />
            <Select
              label={c.form.style}
              value={form.style}
              options={STYLES.map((v) => [v, c.form.styles[v]])}
              onChange={(v) => patch({ style: v as Style })}
            />
            <Select
              label={c.form.objective}
              value={form.objective}
              options={(['groudon', 'kyogre', 'rayquaza'] as const).map((v) => [
                v,
                t.draft.objective[v],
              ])}
              onChange={(v) => patch({ objective: v as Objective })}
            />
            <Chips
              label={c.form.lock}
              add={c.form.addLock}
              ids={form.lock}
              taken={[
                ...form.exclude,
                ...form.enemy,
                ...(form.mine ? [form.mine] : []),
                ...form.lock,
              ]}
              onChange={(lock) => patch({ lock: lock.slice(0, 4) })}
            />
            <Chips
              label={c.form.exclude}
              add={c.form.addExclude}
              ids={form.exclude}
              taken={[
                ...form.exclude,
                ...form.enemy,
                ...form.lock,
                ...(form.mine ? [form.mine] : []),
              ]}
              onChange={(exclude) => patch({ exclude })}
            />
            <Chips
              label={c.form.enemy}
              add={c.form.addEnemy}
              ids={form.enemy}
              taken={[
                ...form.exclude,
                ...form.enemy,
                ...form.lock,
                ...(form.mine ? [form.mine] : []),
              ]}
              onChange={(enemy) => patch({ enemy: enemy.slice(0, 5) })}
            />
            <button type="submit" className="draft-pick-btn teams-go">
              {finder.output ? c.form.again : c.form.search}
            </button>
          </form>

          <p className="draft-note">{c.intro.note}</p>
          <p className="draft-note" role="status" aria-live="polite">
            {finder.busy
              ? format(c.form.searching, { n: finder.evaluated.toLocaleString(locale) })
              : st
                ? format(c.result.stats, {
                    evaluated: st.evaluated.toLocaleString(locale),
                    space: st.space.toLocaleString(locale),
                    s: (st.ms / 1000).toLocaleString(locale, { maximumFractionDigits: 1 }),
                  })
                : ''}
          </p>

          {finder.output && results.length === 0 && !finder.busy && (
            <p className="draft-note">{c.result.empty}</p>
          )}
          <ul className="teams-list" data-busy={finder.busy || undefined}>
            {results.map((r, i) => (
              <TeamCard
                key={r.members.map((m) => m.id).join('-')}
                team={r}
                data={data}
                mine={
                  form.mine ??
                  (form.myLane === 'top'
                    ? (r.members.find((m) => m.lane === 'top')?.id ?? null)
                    : null)
                }
                soloTop={form.formation === 'solo-top'}
                open={open === i}
                onToggle={() => setOpen(open === i ? -1 : i)}
                onSet={(id, k) => setSets((s) => ({ ...s, [id]: k }))}
              />
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

function TeamCard({
  team,
  data: d,
  mine,
  soloTop,
  open,
  onToggle,
  onSet,
}: {
  team: TeamResult;
  data: DraftData;
  mine: string | null;
  soloTop: boolean;
  open: boolean;
  onToggle: () => void;
  onSet: (id: string, set: number) => void;
}) {
  const t = useCoachT();
  const locale = useLocale();
  const c = t.coach;
  const plan = useMemo(() => planTeam(team, d), [team, d]);
  return (
    <li className="teams-card" data-open={open || undefined}>
      <button type="button" className="teams-card-head" aria-expanded={open} onClick={onToggle}>
        <span className="teams-row">
          {team.members.map((m, i) => (
            <span key={m.id} className="teams-member" data-mine={m.id === mine || undefined}>
              <PokemonArtwork pokemon={catalog.get(m.id)} size={48} />
              <span className="teams-member-name">{nameOf(m.id, locale)}</span>
              <span className="coach-chip">{c.lanes[m.lane]}</span>
              <span className="teams-mission">{c.missions[plan.missions[i]!]}</span>
              {m.id === mine && <span className="teams-you">{c.result.mine}</span>}
            </span>
          ))}
        </span>
        <ChevronDown size={18} aria-hidden="true" className="teams-chev" />
      </button>

      {open && (
        <div className="teams-body">
          <ul className="teams-axes" aria-label={c.result.pctNote}>
            {AXES.map((a) => (
              <li key={a}>
                <span>{c.axes[a]}</span>
                <span className="draft-bar" aria-hidden="true">
                  <span style={{ width: `${team.pct[a]}%` }} />
                </span>
                <span className="draft-bar-val">P{team.pct[a]}</span>
              </li>
            ))}
          </ul>
          <p className="text-xs text-ink-3">{c.result.pctNote}</p>
          {team.synergies.length > 0 && (
            <div>
              <p className="draft-label">{c.result.why}</p>
              <ul className="coach-list">
                {team.synergies.slice(0, 3).map((s) => (
                  <li key={`${s.a}-${s.b}`} className="coach-note" data-src="data">
                    <span>
                      {format(c.result.synergy, {
                        a: nameOf(s.a, locale),
                        b: nameOf(s.b, locale),
                        lift: s.lift.toLocaleString(locale),
                        n: s.games,
                      })}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="coach-winweak">
            <div>
              <p className="draft-label">{c.result.threats}</p>
              <ul className="draft-tags">
                {team.threats.map((x) => (
                  <li key={x.id} className="draft-tag">
                    {nameOf(x.id, locale)}
                    {x.reason?.move && <span className="text-ink-3"> · {x.reason.move}</span>}
                  </li>
                ))}
              </ul>
            </div>
            <div>
              <p className="draft-label">{c.result.alternatives}</p>
              <ul className="draft-tags">
                {team.alternatives.map((a) => (
                  <li key={a.out} className="draft-tag">
                    {format(c.result.altItem, {
                      out: nameOf(a.out, locale),
                      in: nameOf(a.in, locale),
                    })}
                  </li>
                ))}
              </ul>
            </div>
          </div>
          <TeamPlanView team={team} data={d} mine={mine} soloTop={soloTop} onSet={onSet} />
        </div>
      )}
    </li>
  );
}

// ───────────────────────── Form controls ─────────────────────────

function Select({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: readonly (readonly [string, string])[];
  onChange: (v: string) => void;
}) {
  return (
    <label className="teams-field">
      <span>{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([v, text]) => (
          <option key={v} value={v}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

function useSortedIds() {
  const locale = useLocale();
  return useMemo(
    () =>
      Object.keys(data.pokemon).sort((a, b) =>
        nameOf(a, locale).localeCompare(nameOf(b, locale), locale),
      ),
    [locale],
  );
}

function PokemonSelect({
  label,
  value,
  empty,
  taken,
  onChange,
}: {
  label: string;
  value: string | null;
  empty: string;
  taken: string[];
  onChange: (id: string | null) => void;
}) {
  const locale = useLocale();
  const ids = useSortedIds();
  return (
    <label className="teams-field">
      <span>{label}</span>
      <select value={value ?? ''} onChange={(e) => onChange(e.target.value || null)}>
        <option value="">{empty}</option>
        {ids
          .filter((id) => id === value || !taken.includes(id))
          .map((id) => (
            <option key={id} value={id}>
              {nameOf(id, locale)}
            </option>
          ))}
      </select>
    </label>
  );
}

function Chips({
  label,
  add,
  ids,
  taken,
  onChange,
}: {
  label: string;
  add: string;
  ids: string[];
  taken: string[];
  onChange: (ids: string[]) => void;
}) {
  const t = useCoachT();
  const locale = useLocale();
  const all = useSortedIds();
  return (
    <div className="teams-field teams-chips" role="group" aria-label={label}>
      <span>{label}</span>
      <div className="flex flex-wrap items-center gap-1.5">
        {ids.map((id) => (
          <button
            key={id}
            type="button"
            className="draft-tag teams-chip"
            onClick={() => onChange(ids.filter((x) => x !== id))}
            aria-label={format(t.coach.form.remove, { name: nameOf(id, locale) })}
          >
            {nameOf(id, locale)}
            <X size={14} aria-hidden="true" />
          </button>
        ))}
        <select
          aria-label={add}
          value=""
          onChange={(e) => e.target.value && onChange([...ids, e.target.value])}
        >
          <option value="">{add}…</option>
          {all
            .filter((id) => !taken.includes(id))
            .map((id) => (
              <option key={id} value={id}>
                {nameOf(id, locale)}
              </option>
            ))}
        </select>
      </div>
    </div>
  );
}
