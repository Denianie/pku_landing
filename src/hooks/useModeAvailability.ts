import { useMemo } from 'react';
import { useSettings } from '@/stores/settingsStore';
import { optionsFromSettings } from '@/stores/spinStore';
import type { ModeId } from '@/features/team-generator/modes';
import { generator } from '@/services/data';
import { audioEngine } from '@/services/engines';
import { analytics } from '@/features/analytics/AnalyticsService';

export function useModeAvailability() {
  const bans = useSettings((s) => s.bannedIds);
  const dupes = useSettings((s) => s.allowCrossTeamDuplicates);
  const custom = useSettings((s) => s.custom);
  const draftRuleId = useSettings((s) => s.draftRuleId);
  return useMemo(() => {
    const opts = {
      ...optionsFromSettings([]),
      bannedIds: bans,
      allowCrossTeamDuplicates: dupes,
      custom,
      draftRuleId,
    };
    return (id: ModeId) => generator.availability(id, opts);
  }, [bans, dupes, custom, draftRuleId]);
}

export function selectMode(id: ModeId) {
  const s = useSettings.getState();
  if (s.modeId === id) return;
  s.set('modeId', id);
  audioEngine.play('select');
  analytics.track('mode_selected', { mode: id });
}
