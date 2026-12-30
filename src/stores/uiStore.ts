import { create } from 'zustand';
import type { SlotRef } from '@/types/domain';

export type PanelId =
  | 'settings'
  | 'history'
  | 'favorites'
  | 'share'
  | 'info'
  | 'bans'
  | 'balance'
  | 'stats'
  /** The New Year card (components/hero/NewYearCard.tsx): not one of the dialogs of Panels.tsx. */
  | 'greeting'
  | null;
export type InfoTab = 'sources' | 'credits' | 'legal';

export interface Toast {
  id: number;
  message: string;
  tone: 'neutral' | 'success' | 'error';
}

interface UiState {
  panel: PanelId;
  infoTab: InfoTab;
  cardActions: SlotRef | null;
  toasts: Toast[];
  open: (panel: Exclude<PanelId, null>, opts?: { infoTab?: InfoTab }) => void;
  close: () => void;
  openCard: (slot: SlotRef) => void;
  closeCard: () => void;
  toast: (message: string, tone?: Toast['tone']) => void;
  dismiss: (id: number) => void;
}

let nextId = 1;

export const useUi = create<UiState>()((set, get) => ({
  panel: null,
  infoTab: 'sources',
  cardActions: null,
  toasts: [],
  open: (panel, opts) =>
    set({ panel, cardActions: null, ...(opts?.infoTab ? { infoTab: opts.infoTab } : {}) }),
  close: () => set({ panel: null }),
  openCard: (slot) => set({ cardActions: slot }),
  closeCard: () => set({ cardActions: null }),
  toast: (message, tone = 'neutral') => {
    const id = nextId++;
    set({ toasts: [...get().toasts.slice(-2), { id, message, tone }] });
    setTimeout(() => get().dismiss(id), 3200);
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));
