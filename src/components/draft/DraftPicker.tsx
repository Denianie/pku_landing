import { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import type { DraftData } from '@/features/draft/types';
import type { DraftState } from '@/features/draft/engine';
import { FUNCTIONAL_ROLES, type FunctionalRole } from '@/types/domain';
import { useLocale } from '@/hooks/useT';
import { useDraftT } from './useDraftT';
import { catalog } from '@/services/data';
import { PokemonArtwork } from '@/components/pokemon/PokemonArtwork';
import { nameOf } from './explain';

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

export function Picker({
  draft,
  data,
  hint,
  disabled,
  onChoose,
}: {
  draft: DraftState;
  data: DraftData;
  hint: string;
  disabled: boolean;
  onChoose: (id: string) => void;
}) {
  const t = useDraftT();
  const locale = useLocale();
  const [q, setQ] = useState('');
  const [role, setRole] = useState<FunctionalRole | 'all'>('all');
  const [sort, setSort] = useState<'priority' | 'name'>('priority');

  const status = useMemo(() => {
    const m = new Map<string, string>();
    for (const id of [...draft.bans.ally, ...draft.bans.enemy]) m.set(id, t.draft.picker.banned);
    for (const id of [...draft.picks.ally, ...draft.picks.enemy]) m.set(id, t.draft.picker.picked);
    for (const id of draft.locked) m.set(id, t.draft.picker.locked);
    return m;
  }, [draft, t]);

  const list = useMemo(() => {
    const needle = fold(q.trim());
    const ri = role === 'all' ? -1 : FUNCTIONAL_ROLES.indexOf(role);
    const ids = Object.keys(data.pokemon).filter((id) => {
      if (needle && !fold(nameOf(id, locale)).includes(needle) && !fold(id).includes(needle))
        return false;
      if (ri >= 0 && (data.pokemon[id]!.roles[ri] ?? 0) < 0.3) return false;
      return true;
    });
    const prio = (id: string) => {
      const p = data.pokemon[id]!;
      return p.pickShare + (p.banRate ?? 0) / 200;
    };
    return ids.sort((a, b) =>
      sort === 'name'
        ? nameOf(a, locale).localeCompare(nameOf(b, locale), locale)
        : prio(b) - prio(a),
    );
  }, [q, role, sort, data, locale]);

  return (
    <section className="draft-picker" aria-label={t.draft.picker.search}>
      <div className="draft-picker-bar">
        <label className="draft-search">
          <Search size={16} aria-hidden="true" />
          <span className="sr-only">{t.draft.picker.search}</span>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t.draft.picker.search}
            autoComplete="off"
          />
        </label>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label={t.draft.picker.all}>
          <button
            type="button"
            className="chip !min-h-9 !px-3 text-xs"
            aria-pressed={role === 'all'}
            onClick={() => setRole('all')}
          >
            {t.draft.picker.all}
          </button>
          {FUNCTIONAL_ROLES.map((r) => (
            <button
              key={r}
              type="button"
              className="chip !min-h-9 !px-3 text-xs"
              aria-pressed={role === r}
              onClick={() => setRole(r)}
            >
              {t.functional[r].label}
            </button>
          ))}
        </div>
        <div className="flex gap-1.5" role="group">
          <button
            type="button"
            className="chip !min-h-9 !px-3 text-xs"
            aria-pressed={sort === 'priority'}
            onClick={() => setSort('priority')}
          >
            {t.draft.picker.sortPriority}
          </button>
          <button
            type="button"
            className="chip !min-h-9 !px-3 text-xs"
            aria-pressed={sort === 'name'}
            onClick={() => setSort('name')}
          >
            {t.draft.picker.sortName}
          </button>
        </div>
      </div>
      <p className="draft-note" aria-live="polite">
        {hint}
      </p>
      {list.length === 0 ? (
        <p className="draft-note">{t.draft.picker.noResults}</p>
      ) : (
        <ul className="draft-grid-picker">
          {list.map((id) => {
            const p = data.pokemon[id]!;
            const st = status.get(id);
            const patch = data.patch.changes[id]?.dir;
            return (
              <li key={id}>
                <button
                  type="button"
                  className="draft-tile"
                  disabled={disabled || !!st}
                  onClick={() => onChoose(id)}
                  title={st ?? nameOf(id, locale)}
                >
                  <PokemonArtwork pokemon={catalog.get(id)} size={48} />
                  <span className="draft-tile-name">{nameOf(id, locale)}</span>
                  {st ? (
                    <span className="draft-badge" data-kind="off">
                      {st}
                    </span>
                  ) : patch === 'buff' || patch === 'nerf' ? (
                    <span className="draft-badge" data-kind={patch}>
                      {t.draft.badge[patch]}
                    </span>
                  ) : p.priorSource !== 'pro' ? (
                    <span className="draft-badge" data-kind="new">
                      {t.draft.badge.noPro}
                    </span>
                  ) : null}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
