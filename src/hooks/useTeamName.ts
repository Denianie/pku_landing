import type { TeamId } from '@/types/domain';
import { useSettings } from '@/stores/settingsStore';
import { useSpin } from '@/stores/spinStore';
import { useT } from './useT';

/** Team label: shared-link name › user's custom name › localised default. */
export function useTeamName(team: TeamId): string {
  const t = useT();
  const custom = useSettings((s) => s.teamNames[team]);
  const fromLink = useSpin((s) => s.linkTeamNames?.[team]);
  return fromLink || custom || (team === 'purple' ? t.teams.purple : t.teams.orange);
}
