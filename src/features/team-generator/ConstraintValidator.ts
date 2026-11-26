import type { LockedSlot, TeamId, TeamResult } from '@/types/domain';
import { TEAM_SIZE } from '@/types/domain';
import type { PokemonCatalogService } from '@/features/pokemon-catalog/PokemonCatalogService';
import type { ModePlan } from './modes';

export type ConstraintIssueCode =
  | 'team-size'
  | 'unknown-pokemon'
  | 'disabled-pokemon'
  | 'duplicate-in-team'
  | 'cross-team-duplicate'
  | 'banned-present'
  | 'lock-violated'
  | 'outside-mode-pool'
  | 'mirror-mismatch';

export interface ConstraintIssue {
  code: ConstraintIssueCode;
  team?: TeamId;
  index?: number;
  pokemonId?: string;
}

export interface ValidationInput {
  teams: TeamResult;
  catalog: PokemonCatalogService;
  allowCrossTeamDuplicates: boolean;
  bannedIds?: readonly string[];
  locked?: readonly LockedSlot[];
  plan?: ModePlan;
}

/** Independent re-check of every generation invariant. Used after generation (dev) and in tests. */
export function validateTeams(input: ValidationInput): ConstraintIssue[] {
  const { teams, catalog, plan } = input;
  const issues: ConstraintIssue[] = [];
  const banned = new Set(input.bannedIds ?? []);
  const lockedIds = new Set((input.locked ?? []).map((l) => `${l.team}:${l.index}:${l.pokemonId}`));
  const dupAllowed = input.allowCrossTeamDuplicates || !!plan?.forceCrossTeamDuplicates;

  for (const team of ['purple', 'orange'] as const) {
    const roster = teams[team];
    if (roster.length !== TEAM_SIZE) issues.push({ code: 'team-size', team });
    const seen = new Set<string>();
    roster.forEach((id, index) => {
      const p = catalog.get(id);
      if (!p) issues.push({ code: 'unknown-pokemon', team, index, pokemonId: id });
      else if (!p.enabled) issues.push({ code: 'disabled-pokemon', team, index, pokemonId: id });
      if (seen.has(id)) issues.push({ code: 'duplicate-in-team', team, index, pokemonId: id });
      seen.add(id);
      const isLocked = lockedIds.has(`${team}:${index}:${id}`);
      if (banned.has(id) && !isLocked && !plan?.ignoreUserFilters) {
        issues.push({ code: 'banned-present', team, index, pokemonId: id });
      }
      if (
        plan &&
        !isLocked &&
        !plan[team].pool.some((x) => x.id === id) &&
        !(plan.mirror && team === 'orange')
      ) {
        issues.push({ code: 'outside-mode-pool', team, index, pokemonId: id });
      }
    });
  }

  if (plan?.mirror) {
    teams.purple.forEach((id, i) => {
      if (teams.orange[i] !== id) issues.push({ code: 'mirror-mismatch', index: i });
    });
  } else if (!dupAllowed) {
    for (const id of teams.purple) {
      if (teams.orange.includes(id)) issues.push({ code: 'cross-team-duplicate', pokemonId: id });
    }
  }

  if (!plan?.ignoreUserFilters) {
    for (const l of input.locked ?? []) {
      if (plan?.mirror && l.team === 'orange') continue;
      if (teams[l.team][l.index] !== l.pokemonId) {
        issues.push({
          code: 'lock-violated',
          team: l.team,
          index: l.index,
          pokemonId: l.pokemonId,
        });
      }
    }
  }
  return issues;
}
