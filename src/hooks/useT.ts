import { useSettings, resolveLocale } from '@/stores/settingsStore';
import { getMessages, type UiLocale } from '@/i18n';

export function useLocale(): UiLocale {
  // Before hydration (and during prerender) render Spanish so server and first client paint match.
  // A primitive selector: components re-render only when the resolved language actually changes.
  return useSettings((s) => (s.hydrated ? resolveLocale(s.locale) : 'es'));
}

export function useT() {
  return getMessages(useLocale());
}
