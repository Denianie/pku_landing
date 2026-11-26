import { useMemo, useState } from 'react';
import { Check, Search } from 'lucide-react';
import { POKEMON_ROLES, type PokemonRole } from '@/types/domain';
import { useT, useLocale } from '@/hooks/useT';
import { format } from '@/i18n';
import { catalog } from '@/services/data';
import { RoleIcon } from '@/components/ui/RoleSprite';
import { ROLE_COLORS } from '@/features/asset-manager/emblem';
import { PokemonArtwork } from '@/components/pokemon/PokemonArtwork';

interface Props {
  selected: readonly string[];
  onChange: (ids: string[]) => void;
  max?: number;
  selectedLabel: string;
  allowBulk?: boolean;
}

/** Search + role filter + multi-select. Used for the ban list and the custom mode's must-picks. */
export function PokemonPicker({ selected, onChange, max, selectedLabel, allowBulk = true }: Props) {
  const t = useT();
  const locale = useLocale();
  const [query, setQuery] = useState('');
  const [role, setRole] = useState<PokemonRole | null>(null);
  const set = useMemo(() => new Set(selected), [selected]);

  const normalize = (s: string) =>
    s
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase();
  const visible = useMemo(() => {
    const q = normalize(query.trim());
    return catalog
      .enabled()
      .filter(
        (p) =>
          (!role || p.role === role) &&
          (!q || normalize(catalog.displayName(p.id, locale)).includes(q) || p.slug.includes(q)),
      )
      .sort((a, b) =>
        catalog.displayName(a.id, locale).localeCompare(catalog.displayName(b.id, locale), locale),
      );
  }, [query, role, locale]);

  const toggle = (id: string) => {
    if (set.has(id)) onChange(selected.filter((x) => x !== id));
    else if (!max || selected.length < max) onChange([...selected, id]);
  };

  return (
    <div className="space-y-3">
      <label className="relative block">
        <span className="sr-only">{t.filter.search}</span>
        <Search
          size={16}
          className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-ink-3"
          aria-hidden="true"
        />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.filter.search}
          className="block min-h-[44px] w-full rounded-[10px] border border-line bg-bg pl-9 pr-3 text-[14px] text-ink placeholder:text-ink-3"
          data-autofocus
        />
      </label>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label={t.filter.allRoles}>
        <button
          type="button"
          className="chip !min-h-[36px] !px-3 !text-[12px]"
          aria-pressed={role === null}
          onClick={() => setRole(null)}
        >
          {t.filter.allRoles}
        </button>
        {POKEMON_ROLES.map((r) => (
          <button
            key={r}
            type="button"
            className="chip !min-h-[36px] !px-3 !text-[12px]"
            aria-pressed={role === r}
            onClick={() => setRole(role === r ? null : r)}
          >
            <RoleIcon role={r} className="h-3.5 w-3.5" />
            {t.roles[r].label}
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between gap-2 text-[12px] text-ink-3">
        <span aria-live="polite">
          {format(t.filter.results, { n: visible.length })} · {selectedLabel}
        </span>
        {allowBulk && (
          <span className="flex gap-1">
            <button
              type="button"
              className="rounded-[8px] px-2 py-1.5 font-semibold text-ink-2 hover:bg-surface hover:text-ink"
              onClick={() => onChange([...new Set([...selected, ...visible.map((p) => p.id)])])}
            >
              {t.filter.selectAll}
            </button>
            <button
              type="button"
              className="rounded-[8px] px-2 py-1.5 font-semibold text-ink-2 hover:bg-surface hover:text-ink"
              onClick={() => onChange([])}
            >
              {t.filter.clear}
            </button>
          </span>
        )}
      </div>
      <ul className="grid grid-cols-1 gap-1.5 min-[420px]:grid-cols-2">
        {visible.map((p) => {
          const on = set.has(p.id);
          return (
            <li key={p.id}>
              <button
                type="button"
                role="checkbox"
                aria-checked={on}
                onClick={() => toggle(p.id)}
                className={`flex min-h-[48px] w-full items-center gap-2.5 rounded-[10px] border px-2 py-1.5 text-left transition-colors ${
                  on ? 'border-error/50 bg-error/10' : 'border-line bg-bg/40 hover:border-[#3a4a66]'
                }`}
              >
                <PokemonArtwork pokemon={p} size={30} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold text-ink">
                    {catalog.displayName(p.id, locale)}
                  </span>
                  <span
                    className="flex items-center gap-1 text-[11px] font-medium"
                    style={{ color: ROLE_COLORS[p.role] }}
                  >
                    <RoleIcon role={p.role} className="h-3 w-3" />
                    {t.roles[p.role].label}
                  </span>
                </span>
                <span
                  className={`grid h-5 w-5 flex-none place-items-center rounded-[6px] border ${on ? 'border-error bg-error text-white' : 'border-line'}`}
                  aria-hidden="true"
                >
                  {on && <Check size={13} strokeWidth={3} />}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
