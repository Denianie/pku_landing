import type { Pokemon, TeamId } from '@/types/domain';
import { ROLE_COLORS, emblemFor } from '@/features/asset-manager/emblem';
import { artUrl, thumbnailUrl } from '@/features/asset-manager/AssetManager';
import { RoleIcon } from '@/components/ui/RoleSprite';

/** React rendering of the same art contract the reels paint imperatively (lists, sheets, previews). */
export function PokemonArtwork({
  pokemon,
  team,
  size = 44,
}: {
  pokemon: Pokemon | undefined;
  team?: TeamId;
  size?: number;
}) {
  const thumb = pokemon ? thumbnailUrl(pokemon) : null;
  // Lists show 28–132 px icons: the browser takes the ~8 KB 200 px file unless the icon needs more
  // (the 384 px one is ~21 KB; /draft/ loaded ~2 MB more than it showed, 2026-12-21 audit).
  const spin = pokemon ? artUrl(pokemon, 'spin') : null;
  const e = pokemon ? emblemFor(pokemon) : null;
  const mode = !pokemon ? 'empty' : thumb ? 'art' : 'emblem';
  return (
    <span
      className="reel-window relative block flex-none overflow-hidden"
      data-team={team}
      style={{
        width: size,
        borderRadius: Math.max(6, size * 0.16),
        borderColor: team ? undefined : '#263247',
        background: team ? undefined : '#1C2639',
      }}
      aria-hidden="true"
    >
      <span className="art">
        {thumb && (
          <img
            className="art-img"
            src={thumb}
            srcSet={spin ? `${spin} 200w, ${thumb} 384w` : undefined}
            sizes={`${size}px`}
            alt=""
            loading="lazy"
            decoding="async"
          />
        )}
        <span
          className="emblem"
          data-mode={mode}
          style={
            e && pokemon
              ? {
                  ['--hue' as string]: e.hue,
                  ['--role-color' as string]: ROLE_COLORS[pokemon.role],
                }
              : undefined
          }
        >
          {e && size >= 56 && <span className="emblem-dex">{e.dex}</span>}
          {mode !== 'art' && <span className="emblem-mono">{e ? e.mono : '?'}</span>}
          {e && pokemon && size >= 40 && <RoleIcon role={pokemon.role} className="emblem-role" />}
        </span>
      </span>
    </span>
  );
}
