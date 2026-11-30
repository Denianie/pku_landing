import { useMemo } from 'react';
import coachEs, { type CoachMessages } from '@/i18n/locales/coach.es';
import coachEn from '@/i18n/locales/coach.en';
import { useLocale } from '@/hooks/useT';
import { useDraftT, type DraftT } from '@/components/draft/useDraftT';
import { format, type UiLocale } from '@/i18n';
import { catalog } from '@/services/data';
import type { Note } from '@/features/teams/coach';

export type CoachT = DraftT & { coach: CoachMessages };

export function useCoachT(): CoachT {
  const t = useDraftT();
  const locale = useLocale();
  return useMemo(() => ({ ...t, coach: locale === 'en' ? coachEn : coachEs }), [t, locale]);
}

export const nameOf = (id: string, locale: UiLocale) => catalog.displayName(id, locale);

/** Turns a coach note into text: "@id" becomes a localised name, "#cc:kind" a CC kind, seconds a suffix. */
export function noteText(
  note: Note,
  t: CoachT,
  locale: UiLocale,
  extra: Record<string, string | number> = {},
): string {
  const template = (t.coach.notes as Record<string, string>)[note.key] ?? note.key;
  const vars: Record<string, string | number> = {};
  for (const [k, v] of Object.entries({ ...note.params, ...extra })) {
    if (typeof v === 'string' && v.startsWith('@')) vars[k] = nameOf(v.slice(1), locale);
    else if (typeof v === 'string' && v.startsWith('#cc:'))
      vars[k] = (t.draft.cc as Record<string, string>)[v.slice(4)] ?? '';
    else if (k === 'secs')
      vars[k] = v === '' ? '' : format(t.draft.secs, { s: Number(v).toLocaleString(locale) });
    else if (typeof v === 'number') vars[k] = v.toLocaleString(locale);
    else vars[k] = v;
  }
  return format(template, vars);
}
