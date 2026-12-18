import rawData from '@/data/draft-data.json';
import { kitCounter, type KitReason } from '@/features/draft/engine';
import type { DraftData } from '@/features/draft/types';
import draftEs from '@/i18n/locales/draft.es';
import draftEn from '@/i18n/locales/draft.en';
import type { Messages } from '@/i18n/locales/es';
import type { UiLocale } from '@/i18n';
import { kitText } from '@/components/draft/explain';
import type { DraftT } from '@/components/draft/useDraftT';

/**
 * Each Pokémon's main threats in a generated match (balance panel, «Cómo juega cada equipo»),
 * worded and sourced exactly like the draft simulator: the kit rule, the move and the verbatim
 * unite-db sentence behind it. Loaded only when the panel opens (the draft data is ~90 KB
 * gzipped), so the main page never pays for it.
 */
const data = rawData as unknown as DraftData;

export interface Threat {
  /** The opponent that counters this Pokémon. */
  by: string;
  text: string;
  evidence?: string;
  value: number;
}

export interface Threats {
  /** How many opponents counter it by kit (0–5). */
  count: number;
  /** The strongest ones, strongest first. */
  top: Threat[];
}

const withDraft = (t: Messages, locale: UiLocale): DraftT => ({
  ...t,
  draft: { ...t.draft, ...(locale === 'en' ? draftEn : draftEs) },
});

export function threatsFor(
  id: string,
  opponents: readonly string[],
  t: Messages,
  locale: UiLocale,
  limit = 2,
): Threats {
  const dt = withDraft(t, locale);
  const found: { by: string; value: number; reason: KitReason }[] = [];
  for (const by of opponents) {
    const k = kitCounter(by, [id], data);
    if (k.value > 0 && k.reasons[0]) found.push({ by, value: k.value, reason: k.reasons[0] });
  }
  found.sort((a, b) => b.value - a.value || a.by.localeCompare(b.by));
  return {
    count: found.length,
    top: found.slice(0, limit).map((f) => ({
      by: f.by,
      text: kitText(f.reason, dt, locale) ?? '',
      evidence: f.reason.evidence,
      value: f.value,
    })),
  };
}
