import { ArrowUpDown, Ban, Lock, LockOpen, RefreshCw } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { useUi } from '@/stores/uiStore';
import { useSpin, slotIndex } from '@/stores/spinStore';
import { useT, useLocale } from '@/hooks/useT';
import { format } from '@/i18n';
import { catalog } from '@/services/data';
import { ROLE_COLORS } from '@/features/asset-manager/emblem';
import { RoleIcon } from '@/components/ui/RoleSprite';
import { PokemonArtwork } from './PokemonArtwork';

export function CardActionsSheet() {
  const t = useT();
  const locale = useLocale();
  const slot = useUi((s) => s.cardActions);
  const closeCard = useUi((s) => s.closeCard);
  const toast = useUi((s) => s.toast);
  const result = useSpin((s) => s.result);
  const locks = useSpin((s) => s.locks);
  const { toggleLock, reroll, swap, ban } = useSpin.getState();

  const id = slot && result ? result[slot.team][slot.index] : undefined;
  const pokemon = id ? catalog.get(id) : undefined;
  const name = pokemon ? catalog.displayName(pokemon.id, locale) : (id ?? '');
  const locked = !!slot && locks.some((l) => l.team === slot.team && l.index === slot.index);
  const otherLocked = !!slot && locks.some((l) => l.index === slot.index && l.team !== slot.team);
  const mirror = result?.modeId === 'mirror';
  const index = slot ? slotIndex(slot) : 0;

  const row =
    'flex min-h-[52px] w-full items-center gap-3 rounded-[12px] px-3 text-left text-[15px] font-medium text-ink transition-colors hover:bg-surface disabled:opacity-45 disabled:hover:bg-transparent';

  return (
    <Modal
      open={!!slot && !!id}
      onClose={closeCard}
      title={name}
      subtitle={format(t.card.actionsFor, { name })}
      closeLabel={t.settings.close}
    >
      {pokemon && slot && (
        <div className="mb-4 flex items-center gap-3">
          <PokemonArtwork pokemon={pokemon} team={slot.team} size={64} />
          <div>
            <p
              className="inline-flex items-center gap-1.5 text-[12px] font-semibold uppercase tracking-wider"
              style={{ color: ROLE_COLORS[pokemon.role] }}
            >
              <RoleIcon role={pokemon.role} className="h-4 w-4" />
              {t.roles[pokemon.role].label} · {t.roles[pokemon.role].name}
            </p>
            <p className="mt-0.5 text-[13px] text-ink-2">
              {slot.team === 'purple' ? t.teams.purple : t.teams.orange} ·{' '}
              {format(t.teams.slot, { n: slot.index + 1 })}
            </p>
          </div>
        </div>
      )}
      <div className="grid gap-1">
        <button
          type="button"
          className={row}
          data-autofocus
          onClick={() => {
            toggleLock(index);
            toast(format(locked ? t.toast.unlocked : t.toast.locked, { name }));
            closeCard();
          }}
        >
          {locked ? (
            <LockOpen size={20} aria-hidden="true" />
          ) : (
            <Lock size={20} aria-hidden="true" />
          )}
          {locked ? t.card.unlock : t.card.lock}
        </button>
        <button
          type="button"
          className={row}
          disabled={locked}
          onClick={() => {
            closeCard();
            void reroll(index).then(() => {
              const r = useSpin.getState().result;
              const nid = r && slot ? r[slot.team][slot.index] : undefined;
              if (nid && nid !== id)
                toast(format(t.toast.rerolled, { name: catalog.displayName(nid, locale) }));
            });
          }}
        >
          <RefreshCw size={20} aria-hidden="true" />
          {t.card.reroll}
        </button>
        <button
          type="button"
          className={row}
          disabled={locked || otherLocked || mirror}
          onClick={() => {
            if (!slot) return;
            swap(slot.index);
            closeCard();
            if (!useSpin.getState().error) toast(t.toast.swapped);
          }}
        >
          <ArrowUpDown size={20} aria-hidden="true" />
          {t.card.swap}
        </button>
        <button
          type="button"
          className={`${row} text-[#fca5a5]`}
          onClick={() => {
            ban(index);
            toast(format(t.toast.banned, { name }));
            closeCard();
          }}
        >
          <Ban size={20} aria-hidden="true" />
          {t.card.ban}
        </button>
      </div>
    </Modal>
  );
}
