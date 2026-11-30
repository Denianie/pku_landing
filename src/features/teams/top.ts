import type { DraftData, DraftPokemon, KitFact, TargetFact } from '@/features/draft/types';
import { setTags } from '@/features/draft/engine';

/**
 * Solo top ranking (heuristic, transparent, NOT validated against results: no public data records
 * the lane of each pick in tournaments). Every component is 0–1 and comes from a source:
 *  - line:    Game8 "Best Lanes" stars for Top (community guide) — 1..5;
 *  - survive: official endurance + self-sustain mechanics (unite-db text);
 *  - escape:  self mobility, unstoppable, untargetable (unite-db) + official mobility;
 *  - disrupt: hard CC the kit puts on enemies (unite-db), which breaks dives;
 *  - early:   guide rating of the early game + level of the first move upgrade.
 * The result is scaled by the functional role: a lone tank or bruiser can hold; a lone ranged
 * carry or support is the pick guides warn about (it should not engage or stand alone).
 */

export type TopProfile = 'hold' | 'pressure';

export interface TopScore {
  score: number;
  parts: {
    line: number;
    survive: number;
    escape: number;
    disrupt: number;
    early: number;
    threat: number;
  };
  /** Index of the moveset that scored best. */
  set: number;
}

export const TOP_WEIGHTS: Record<TopProfile, TopScore['parts']> = {
  hold: { line: 0.25, survive: 0.3, escape: 0.2, disrupt: 0.15, early: 0.1, threat: 0 },
  pressure: { line: 0.25, survive: 0.12, escape: 0.15, disrupt: 0.08, early: 0.2, threat: 0.2 },
};

const clamp = (x: number) => Math.min(1, Math.max(0, x));
const own = (xs: KitFact[], skipBase = true) =>
  xs
    .filter((f) => (f as TargetFact).target === undefined || (f as TargetFact).target === 'self')
    .filter((f) => !skipBase || (f.slot !== 'move1' && f.slot !== 'move2'));

/** Score of a Pokémon as a lone top laner, with its best moveset for that job. */
export function soloTop(
  id: string,
  data: DraftData,
  profile: TopProfile = 'hold',
): TopScore | null {
  const p = data.pokemon[id];
  if (!p || !p.sets.length) return null;
  // Tank + bruiser membership: 1 = front-liner, 0 = pure carry or support.
  const sturdy = clamp((p.roles[1] ?? 0) + (p.roles[4] ?? 0));
  const roleFactor = profile === 'hold' ? 0.7 + 0.3 * sturdy : 0.85 + 0.15 * sturdy;
  let best: TopScore | null = null;
  p.sets.forEach((set, i) => {
    const t = setTags(p, set);
    const selfSustain =
      own(t.heal).length * 0.5 +
      own(t.shield).length * 0.4 +
      own(t.unstoppable).length * 0.35 +
      own(t.untargetable).length * 0.3;
    const escapes =
      t.mobility.filter((m) => m.kind !== 'speed_buff' && m.slot !== 'move1' && m.slot !== 'move2')
        .length *
        0.35 +
      own(t.unstoppable).length * 0.2 +
      own(t.untargetable).length * 0.25;
    const parts = {
      line: p.lanes ? (p.lanes.top - 1) / 4 : 0.5,
      survive: clamp(0.55 * (p.stats.endurance / 5) + 0.45 * clamp(selfSustain / 1.6)),
      escape: clamp(0.45 * (p.stats.mobility / 5) + 0.55 * clamp(escapes / 1.1)),
      disrupt: clamp(set.axes.cc),
      early:
        0.65 *
          (p.earlyGame === 'strong'
            ? 1
            : p.earlyGame === 'average'
              ? 0.5
              : p.earlyGame === 'weak'
                ? 0
                : 0.5) +
        0.35 * ((p.spikeLevel ?? 7) <= 5 ? 1 : (p.spikeLevel ?? 7) <= 7 ? 0.5 : 0.2),
      threat: clamp((p.stats.offense / 5) * 0.75 + 0.25 * clamp(set.axes.burst)),
    };
    const w = TOP_WEIGHTS[profile];
    const score =
      w.line * parts.line +
      w.survive * parts.survive +
      w.escape * parts.escape +
      w.disrupt * parts.disrupt +
      w.early * parts.early +
      w.threat * parts.threat;
    const total = score * roleFactor;
    if (!best || total > best.score) best = { score: total, parts, set: i };
  });
  return best;
}

export interface TopRanking {
  id: string;
  score: number;
  parts: TopScore['parts'];
  set: number;
  /** A farm-hungry late scaler: needs resources a lone lane rarely gets. */
  late: boolean;
  /** Pokémon whose functional role is the jungle (they should not be the lone top). */
  jungler: boolean;
}

/** Every Pokémon that could play top alone, best first. Junglers are excluded by default. */
export function rankTop(
  data: DraftData,
  profile: TopProfile,
  opts: { exclude?: readonly string[]; includeJungle?: boolean } = {},
): TopRanking[] {
  const out: TopRanking[] = [];
  for (const id of Object.keys(data.pokemon)) {
    if (opts.exclude?.includes(id)) continue;
    const p = data.pokemon[id]!;
    const s = soloTop(id, data, profile);
    if (!s) continue;
    const jungler = (p.roles[0] ?? 0) >= 0.6;
    if (jungler && !opts.includeJungle) continue;
    out.push({
      id,
      score: s.score,
      parts: s.parts,
      set: s.set,
      late: lateScaler(p),
      jungler,
    });
  }
  return out.sort((a, b) => b.score - a.score);
}

export const lateScaler = (p: DraftPokemon) =>
  (p.earlyGame === 'weak' || p.farmDependency === 'high') &&
  (Math.max(0, ...p.evolutionLevels) >= 7 || (p.spikeLevel ?? 0) >= 7);
