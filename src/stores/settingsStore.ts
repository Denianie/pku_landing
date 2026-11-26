import { create } from 'zustand';
import type { CustomModeConfig, DraftRuleId, ModeId } from '@/features/team-generator/modes';
import { DEFAULT_CUSTOM_CONFIG } from '@/features/team-generator/modes';
import type { SpinSpeed } from '@/features/animation-engine/timeline';
import { StorageService } from '@/features/storage/StorageService';
import { settingsSchema } from '@/features/storage/schemas';
import { detectLocale, type UiLocale } from '@/i18n';

export type MotionPreference = 'system' | 'reduce' | 'full';

export interface Settings {
  /** null ⇒ follow the browser language. */
  locale: UiLocale | null;
  soundEnabled: boolean;
  volume: number;
  hoverSound: boolean;
  speed: SpinSpeed;
  motion: MotionPreference;
  allowCrossTeamDuplicates: boolean;
  teamNames: { purple: string | null; orange: string | null };
  bannedIds: string[];
  modeId: ModeId;
  draftRuleId: DraftRuleId | null;
  custom: CustomModeConfig;
  streamer: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  locale: null,
  soundEnabled: true,
  volume: 0.7,
  hoverSound: false,
  speed: 'cinematic',
  motion: 'system',
  allowCrossTeamDuplicates: false,
  teamNames: { purple: null, orange: null },
  bannedIds: [],
  modeId: 'balanced',
  draftRuleId: null,
  custom: DEFAULT_CUSTOM_CONFIG,
  streamer: false,
};

const KEY = 'settings';

function load(): { settings: Settings; corrupted: boolean } {
  const { value, corrupted } = StorageService.read<Settings>(
    KEY,
    (raw) => {
      // Merge onto defaults first so older saved shapes gain new fields instead of failing.
      const merged =
        raw && typeof raw === 'object' ? { ...DEFAULT_SETTINGS, ...(raw as object) } : raw;
      const r = settingsSchema.safeParse(merged);
      return r.success
        ? { success: true as const, data: r.data as Settings }
        : { success: false as const };
    },
    DEFAULT_SETTINGS,
  );
  return { settings: value, corrupted };
}

interface SettingsState extends Settings {
  hydrated: boolean;
  storageCorrupted: boolean;
  hydrate: () => void;
  set: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  patch: (partial: Partial<Settings>) => void;
  toggleBan: (id: string) => void;
  setBans: (ids: string[]) => void;
  reset: () => void;
}

export const useSettings = create<SettingsState>()((set, get) => ({
  ...DEFAULT_SETTINGS,
  hydrated: false,
  storageCorrupted: false,
  hydrate: () => {
    if (get().hydrated) return;
    const { settings, corrupted } = load();
    set({ ...settings, hydrated: true, storageCorrupted: corrupted });
  },
  set: (key, value) => set({ [key]: value } as Partial<SettingsState>),
  patch: (partial) => set(partial),
  toggleBan: (id) => {
    const bans = get().bannedIds;
    set({ bannedIds: bans.includes(id) ? bans.filter((b) => b !== id) : [...bans, id] });
  },
  setBans: (ids) => set({ bannedIds: [...new Set(ids)] }),
  reset: () => set({ ...DEFAULT_SETTINGS }),
}));

// Persist on change (after hydration only, so defaults never overwrite stored values).
useSettings.subscribe((state) => {
  if (!state.hydrated) return;
  const snapshot: Settings = {
    locale: state.locale,
    soundEnabled: state.soundEnabled,
    volume: state.volume,
    hoverSound: state.hoverSound,
    speed: state.speed,
    motion: state.motion,
    allowCrossTeamDuplicates: state.allowCrossTeamDuplicates,
    teamNames: state.teamNames,
    bannedIds: state.bannedIds,
    modeId: state.modeId,
    draftRuleId: state.draftRuleId,
    custom: state.custom,
    streamer: state.streamer,
  };
  StorageService.write(KEY, snapshot);
});

export function resolveLocale(locale: UiLocale | null): UiLocale {
  if (locale) return locale;
  if (typeof navigator === 'undefined') return 'es';
  return detectLocale(navigator.languages ?? [navigator.language]);
}
