import { useMemo } from 'react';
import type { Messages } from '@/i18n/locales/es';
import draftEs, { type DraftMessages } from '@/i18n/locales/draft.es';
import draftEn from '@/i18n/locales/draft.en';
import { useLocale, useT } from '@/hooks/useT';

export type DraftT = Omit<Messages, 'draft'> & { draft: Messages['draft'] & DraftMessages };

/** App messages plus the simulator's own strings (which ship only in the draft chunk). */
export function useDraftT(): DraftT {
  const t = useT();
  const locale = useLocale();
  return useMemo(
    () => ({ ...t, draft: { ...t.draft, ...(locale === 'en' ? draftEn : draftEs) } }),
    [t, locale],
  );
}
