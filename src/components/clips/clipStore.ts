import { create } from 'zustand';

/** Only one clip plays at a time: the key of the deck + clip that is open. */
export const useClipStore = create<{ active: string | null; open: (key: string | null) => void }>(
  (set) => ({ active: null, open: (active) => set({ active }) }),
);
