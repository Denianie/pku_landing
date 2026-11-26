import type { Pokemon, PokemonRole } from '@/types/domain';
import { hashString } from '@/features/team-generator/SeededRandomGenerator';

/**
 * Original role glyphs (24×24, stroke-based). Shared by the inline SVG sprite and the canvas
 * share-image renderer so both stay identical. Not derived from official UNITE icons.
 */
export const ROLE_ICON_PATHS: Record<PokemonRole, string[]> = {
  // Reticle: offensive focus.
  Attacker: [
    'M12 3v4',
    'M12 17v4',
    'M3 12h4',
    'M17 12h4',
    'M12 8.5a3.5 3.5 0 1 0 0 7a3.5 3.5 0 1 0 0-7',
  ],
  // Faceted shield.
  Defender: ['M12 3l7 3v5c0 4.5-3 8-7 10c-4-2-7-5.5-7-10V6z', 'M12 7v10'],
  // Crossed blades: offense + resilience.
  'All-Rounder': ['M5 19L17 7', 'M14 4h6v6', 'M19 19L7 7', 'M10 4H4v6'],
  // Plus inside a diamond: support.
  Supporter: ['M12 3l9 9l-9 9l-9-9z', 'M12 8.5v7', 'M8.5 12h7'],
  // Double chevron: speed.
  Speedster: ['M5 6l6 6l-6 6', 'M12 6l6 6l-6 6'],
};

export const ROLE_COLORS: Record<PokemonRole, string> = {
  Attacker: '#F87171',
  Defender: '#4ADE80',
  'All-Rounder': '#E879F9',
  Supporter: '#FACC15',
  Speedster: '#38BDF8',
};

export const roleSymbolId = (role: PokemonRole) =>
  `role-${role.toLowerCase().replace(/[^a-z]/g, '')}`;

const PREFIXES = /^(alolan|galarian|hisuian|paldean|mega)\s+/i;

/** Two-letter monogram, periodic-table style: "Snorlax" → "Sn", "Mr. Mime" → "MM", "Mega Mewtwo X" → "MX". */
export function monogram(name: string): string {
  const base = name
    .replace(PREFIXES, '')
    .replace(/[^\p{L}\p{N}\s.'’-]/gu, '')
    .trim();
  const words = base.split(/[\s-]+/).filter(Boolean);
  if (words.length >= 2) {
    const last = words.at(-1)!;
    return (words[0]![0]! + last[0]!).toUpperCase();
  }
  const w = words[0] ?? name;
  return w.charAt(0).toUpperCase() + (w.charAt(1) || '').toLowerCase();
}

/** Regional / Mega qualifier shown as a small label on the emblem. */
export function qualifier(name: string): string | null {
  const m = name.match(PREFIXES);
  if (!m) return null;
  const word = m[1]!.toLowerCase();
  return (
    { alolan: 'ALOLA', galarian: 'GALAR', hisuian: 'HISUI', paldean: 'PALDEA', mega: 'MEGA' }[
      word
    ] ?? null
  );
}

export interface EmblemData {
  mono: string;
  hue: number;
  dex: string;
  qualifier: string | null;
  role: PokemonRole;
}

export function emblemFor(p: Pokemon): EmblemData {
  return {
    mono: monogram(p.name),
    hue: hashString(p.id) % 360,
    dex: p.dexNumber ? `#${String(p.dexNumber).padStart(3, '0')}` : '',
    qualifier: qualifier(p.name),
    role: p.role,
  };
}
