import { useMemo } from 'react';
import { useSettings } from '@/stores/settingsStore';
import { optionsFromSettings } from '@/stores/spinStore';
import { useSeries } from '@/stores/seriesStore';
import type { ModeId } from '@/features/team-generator/modes';
import { generator } from '@/services/data';
import { audioEngine } from '@/services/engines';
import { analytics } from '@/features/analytics/AnalyticsService';
import type { UiSound } from '@/features/audio-engine/voices';

export function useModeAvailability() {
  const bans = useSettings((s) => s.bannedIds);
  const dupes = useSettings((s) => s.allowCrossTeamDuplicates);
  const seriesGames = useSeries((s) => s.games);
  const seriesActive = useSeries((s) => s.active);
  return useMemo(() => {
    // bans + the open series' used Pokémon come from their stores
    const opts = { ...optionsFromSettings([]), allowCrossTeamDuplicates: dupes };
    return (id: ModeId) => generator.availability(id, opts);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [bans, dupes, seriesGames, seriesActive]);
}

export function selectMode(id: ModeId, sound: UiSound = 'select') {
  const s = useSettings.getState();
  if (s.modeId === id) return;
  s.set('modeId', id);
  audioEngine.play(sound);
  analytics.track('mode_selected', { mode: id });
}
