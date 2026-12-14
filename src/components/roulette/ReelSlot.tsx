import { memo } from 'react';
import { Lock, LockOpen, RefreshCw } from 'lucide-react';
import { useSpin, slotRef } from '@/stores/spinStore';
import { useUi } from '@/stores/uiStore';
import { useT, useLocale } from '@/hooks/useT';
import { format } from '@/i18n';
import { catalog } from '@/services/data';
import { ROLE_COLORS } from '@/features/asset-manager/emblem';
import { RoleIcon } from '@/components/ui/RoleSprite';
import { PokemonReel } from './PokemonReel';
import { softHyphenate } from '@/utils/hyphenate';

export const ReelSlot = memo(function ReelSlot({ slot }: { slot: number }) {
  const t = useT();
  const locale = useLocale();
  const ref = slotRef(slot);
  const displayId = useSpin((s) => {
    const r = s.pending ?? s.result;
    return r ? (r[ref.team][ref.index] ?? null) : null;
  });
  const committedId = useSpin((s) => (s.result ? (s.result[ref.team][ref.index] ?? null) : null));
  const revealed = useSpin((s) => s.revealed[slot]!);
  const fresh = useSpin((s) => s.fresh[slot]!);
  const spinning = useSpin((s) => s.spinning[slot]!);
  const busy = useSpin((s) => s.busy);
  const hasResult = useSpin((s) => !!s.result);
  const locked = useSpin((s) => s.locks.some((l) => l.team === ref.team && l.index === ref.index));
  const carry = useSpin((s) => {
    const r = s.pending ?? s.result;
    return r?.context.carrySlot === String(ref.index);
  });
  const strong = useSpin((s) => s.accent === slot);
  const toggleLock = useSpin((s) => s.toggleLock);
  const reroll = useSpin((s) => s.reroll);
  const openCard = useUi((s) => s.openCard);

  // What the caption shows: the revealed Pokémon, or the previous one while its reel hasn't spun yet.
  const captionId = revealed ? displayId : null;
  const pokemon = captionId ? catalog.get(captionId) : undefined;
  const idle = !hasResult && !spinning && !displayId;
  const state = idle ? 'idle' : spinning ? 'spinning' : revealed ? 'revealed' : 'stopped';
  const interactive = hasResult && !busy && revealed && !!committedId;
  const name = pokemon ? catalog.displayName(pokemon.id, locale) : null;
  const roleText = pokemon ? t.roles[pokemon.role].label : null;
  const position = format(t.teams.slot, { n: ref.index + 1 });
  const teamLabel = ref.team === 'purple' ? t.teams.purple : t.teams.orange;
  const ariaLabel = name
    ? `${format(t.card.actionsFor, { name })}. ${roleText}. ${teamLabel}, ${position}${locked ? `. ${t.card.locked}` : ''}`
    : `${teamLabel}, ${format(t.teams.emptySlot, { n: ref.index + 1 })}`;
  const unknown = revealed && displayId && !pokemon;

  return (
    <div className="slot">
      <div
        className="reel"
        data-state={state}
        data-fresh={fresh}
        data-interactive={interactive}
        data-locked={locked}
        data-pokemon={revealed ? (displayId ?? '') : ''}
        data-strong={strong || undefined}
      >
        <div className="reel-window">
          <PokemonReel reel={slot} team={ref.team} displayId={displayId} emptyGlyph="?" />
          {/* The living character: filled imperatively by reelRig.ts (empty without motion). */}
          <div className="reel-actor" data-slot={slot} aria-hidden="true" />
          {/* Face-down glass: covers the reel before it lands, lifts at the reveal. */}
          <div className="reel-cap" aria-hidden="true">
            <span className="reel-cap-q">?</span>
          </div>
          <div className="reel-light" />
          <div className="reel-flash" />
          {locked && (
            <span className="lock-badge" aria-hidden="true">
              <Lock size={12} strokeWidth={2.5} />
            </span>
          )}
          {carry && revealed && <span className="carry-badge">{t.teams.carry}</span>}
          <button
            type="button"
            className="absolute inset-0 z-[1] rounded-[inherit] bg-transparent disabled:cursor-default"
            aria-label={ariaLabel}
            disabled={!interactive}
            aria-haspopup="dialog"
            onClick={() => openCard(ref)}
          />
          {interactive && (
            <div className="reel-quick z-[2]">
              <button
                type="button"
                aria-label={`${locked ? t.card.unlock : t.card.lock}: ${name ?? ''}`}
                title={locked ? t.card.unlock : t.card.lock}
                onClick={() => toggleLock(slot)}
              >
                {locked ? (
                  <LockOpen size={16} aria-hidden="true" />
                ) : (
                  <Lock size={16} aria-hidden="true" />
                )}
              </button>
              {!locked && (
                <button
                  type="button"
                  aria-label={`${t.card.reroll}: ${name ?? ''}`}
                  title={t.card.reroll}
                  onClick={() => void reroll(slot)}
                >
                  <RefreshCw size={16} aria-hidden="true" />
                </button>
              )}
            </div>
          )}
        </div>
        <div className="reel-caption" aria-hidden="true">
          {pokemon ? (
            <>
              <span className="reel-name" lang={name === pokemon.name ? 'en' : locale}>
                {softHyphenate(name ?? '')}
              </span>
              <span
                className="reel-role"
                style={{ ['--role-color' as string]: ROLE_COLORS[pokemon.role] }}
              >
                <RoleIcon role={pokemon.role} />
                <span>{roleText}</span>
              </span>
            </>
          ) : unknown ? (
            <span className="reel-name">{displayId}</span>
          ) : (
            <span className="reel-name">{idle ? position : ' '}</span>
          )}
        </div>
      </div>
    </div>
  );
});
