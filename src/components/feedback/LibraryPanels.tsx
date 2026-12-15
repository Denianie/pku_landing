import { RotateCcw, Star, Trash2 } from 'lucide-react';
import { audioEngine } from '@/services/engines';
import { analytics } from '@/features/analytics/AnalyticsService';
import { sameLineup } from '@/stores/libraryStore';
import { Modal } from '@/components/ui/Modal';
import { useUi } from '@/stores/uiStore';
import { useLibrary, HISTORY_LIMIT } from '@/stores/libraryStore';
import { useSpin } from '@/stores/spinStore';
import { useT, useLocale } from '@/hooks/useT';
import { format, formatDate } from '@/i18n';
import { catalog } from '@/services/data';
import { isModeId } from '@/features/team-generator/modes';
import type { SavedResult } from '@/features/storage/schemas';
import type { BalanceLabel } from '@/types/domain';
import { PokemonArtwork } from '@/components/pokemon/PokemonArtwork';

function LineupRow({
  entry,
  onRestore,
  extra,
}: {
  entry: SavedResult;
  onRestore: () => void;
  extra?: React.ReactNode;
}) {
  const t = useT();
  const locale = useLocale();
  const mode = isModeId(entry.modeId) ? t.modes.items[entry.modeId].name : t.modes.retired;
  const names = (ids: string[]) => ids.map((id) => catalog.displayName(id, locale)).join(', ');
  const outdated = entry.catalogVersion !== catalog.version;
  return (
    <li className="rounded-[14px] border border-line bg-bg/40 p-3">
      <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <p className="text-[13px] font-semibold text-ink">
          {entry.name ? `${entry.name} · ` : ''}
          {mode}
        </p>
        <p className="text-[12px] text-ink-3">
          {formatDate(entry.createdAt, locale, { dateStyle: 'medium', timeStyle: 'short' })}
          {' · '}
          {t.balance.labels[entry.balanceLabel as BalanceLabel] ?? ''}
        </p>
      </div>
      <div className="grid gap-1.5" aria-hidden="true">
        {(['purple', 'orange'] as const).map((team) => (
          <div key={team} className="flex gap-1.5">
            {entry[team].map((id, i) => (
              <PokemonArtwork key={`${id}-${i}`} pokemon={catalog.get(id)} team={team} size={34} />
            ))}
          </div>
        ))}
      </div>
      <p className="sr-only">
        {t.teams.purple}: {names(entry.purple)}. {t.teams.orange}: {names(entry.orange)}.
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <span className="text-[11px] text-ink-3">
          {format(t.history.seed, { seed: entry.seed })}
          {outdated ? ` · ${format(t.history.outdated, { v: entry.catalogVersion })}` : ''}
        </span>
        <span className="flex items-center gap-1">
          {extra}
          <button
            type="button"
            className="ghost-btn !min-h-[38px] !px-3 text-[13px]"
            onClick={onRestore}
          >
            <RotateCcw size={15} aria-hidden="true" />
            {t.history.restore}
          </button>
        </span>
      </div>
    </li>
  );
}

export function HistoryPanel() {
  const t = useT();
  const panel = useUi((s) => s.panel);
  const close = useUi((s) => s.close);
  const toast = useUi((s) => s.toast);
  const history = useLibrary((s) => s.history);
  const clearHistory = useLibrary((s) => s.clearHistory);
  const restore = useSpin((s) => s.restore);

  return (
    <Modal
      open={panel === 'history'}
      onClose={close}
      title={t.history.title}
      closeLabel={t.settings.close}
      footer={
        history.length > 0 ? (
          <button type="button" className="ghost-btn text-[13px]" onClick={clearHistory}>
            <Trash2 size={15} aria-hidden="true" />
            {t.history.clear}
          </button>
        ) : undefined
      }
    >
      {history.length === 0 ? (
        <p className="py-6 text-center text-[14px] text-ink-2">
          {format(t.history.empty, { n: HISTORY_LIMIT })}
        </p>
      ) : (
        <ul className="grid gap-2.5">
          {history.map((h) => (
            <LineupRow
              key={h.id}
              entry={h}
              onRestore={() => {
                restore(h, 'history');
                close();
                toast(t.toast.restored);
              }}
            />
          ))}
        </ul>
      )}
    </Modal>
  );
}

export function FavoritesPanel() {
  const t = useT();
  const panel = useUi((s) => s.panel);
  const close = useUi((s) => s.close);
  const toast = useUi((s) => s.toast);
  const favorites = useLibrary((s) => s.favorites);
  const removeFavorite = useLibrary((s) => s.removeFavorite);
  const toggleFavorite = useLibrary((s) => s.toggleFavorite);
  const restore = useSpin((s) => s.restore);
  const result = useSpin((s) => (s.busy ? null : s.result));
  const saved = !!result && favorites.some((f) => sameLineup(f, result));

  return (
    <Modal
      open={panel === 'favorites'}
      onClose={close}
      title={t.favorites.title}
      closeLabel={t.settings.close}
      footer={
        <button
          type="button"
          className="ghost-btn w-full justify-center border-line text-[14px] !text-ink"
          disabled={!result || saved}
          data-autofocus
          onClick={() => {
            if (!result) return;
            toggleFavorite(result);
            audioEngine.play('lock');
            toast(t.actions.savedFavorite, 'success');
            analytics.track('team_saved', { mode: result.modeId });
          }}
        >
          <Star size={16} aria-hidden="true" className={saved ? 'fill-warning text-warning' : ''} />
          {saved ? t.actions.savedFavorite : t.actions.saveFavorite}
        </button>
      }
    >
      {favorites.length === 0 ? (
        <p className="py-6 text-center text-[14px] text-ink-2">{t.favorites.empty}</p>
      ) : (
        <ul className="grid gap-2.5">
          {favorites.map((f) => (
            <LineupRow
              key={f.id}
              entry={f}
              onRestore={() => {
                restore(f, 'favorite');
                close();
                toast(t.toast.restored);
              }}
              extra={
                <button
                  type="button"
                  className="icon-btn h-[38px] w-[38px]"
                  onClick={() => removeFavorite(f.id)}
                  aria-label={t.favorites.remove}
                >
                  <Trash2 size={15} aria-hidden="true" />
                </button>
              }
            />
          ))}
        </ul>
      )}
    </Modal>
  );
}
