import { POKEMON_ROLES, type PokemonRole } from '@/types/domain';
import { ROLE_ICON_PATHS, roleSymbolId } from '@/features/asset-manager/emblem';

/** Inline SVG sprite: every role glyph is defined once and referenced with <use>. */
export function RoleSprite() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true" focusable="false">
      {POKEMON_ROLES.map((role) => (
        <symbol key={role} id={roleSymbolId(role)} viewBox="0 0 24 24">
          {ROLE_ICON_PATHS[role].map((d) => (
            <path
              key={d}
              d={d}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </symbol>
      ))}
    </svg>
  );
}

export function RoleIcon({
  role,
  className,
  label,
}: {
  role: PokemonRole;
  className?: string;
  label?: string;
}) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      aria-hidden={label ? undefined : true}
      role={label ? 'img' : undefined}
      aria-label={label}
    >
      <use href={`#${roleSymbolId(role)}`} />
    </svg>
  );
}
