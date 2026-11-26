import es, { type Messages } from './locales/es';
import en from './locales/en';

/**
 * Locale registry. To add pt / ja / fr: create locales/<code>.ts typed as `Messages`,
 * register it below and add it to SUPPORTED_LOCALES. Pokémon names come from the catalog's
 * `localizedNames`, falling back to the English name.
 */
export const SUPPORTED_LOCALES = ['es', 'en'] as const;
export type UiLocale = (typeof SUPPORTED_LOCALES)[number];
export const PLANNED_LOCALES = ['pt', 'ja', 'fr'] as const;

export const LOCALE_LABELS: Record<UiLocale, string> = { es: 'Español', en: 'English' };

const registry: Record<UiLocale, Messages> = { es, en };

export function getMessages(locale: UiLocale): Messages {
  return registry[locale] ?? es;
}

export function isUiLocale(value: unknown): value is UiLocale {
  return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

export function detectLocale(languages: readonly string[] | undefined): UiLocale {
  for (const lang of languages ?? []) {
    const base = lang.toLowerCase().split('-')[0];
    if (isUiLocale(base)) return base;
  }
  return 'en';
}

/** `{name}` placeholder interpolation. Values are inserted as text (React escapes them). */
export function format(template: string, vars: Record<string, string | number> = {}): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) =>
    key in vars ? String(vars[key]) : `{${key}}`,
  );
}

const MONTHS: Record<UiLocale, string[]> = {
  es: [
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre',
  ],
  en: [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December',
  ],
};
const formatters = new Map<string, Intl.DateTimeFormat>();

/**
 * Date-only styles are formatted by hand: constructing Intl.DateTimeFormat loads ICU locale data,
 * which measurably blocks first render on slow phones. Other styles use a cached Intl formatter.
 */
export function formatDate(
  iso: string,
  locale: UiLocale,
  opts: Intl.DateTimeFormatOptions = { dateStyle: 'medium' },
): string {
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  if (Number.isNaN(d.getTime())) return iso;
  const keys = Object.keys(opts);
  if (keys.length === 1 && (opts.dateStyle === 'medium' || opts.dateStyle === 'long')) {
    const month = MONTHS[locale][d.getMonth()]!;
    const day = d.getDate();
    const year = d.getFullYear();
    if (opts.dateStyle === 'long')
      return locale === 'es' ? `${day} de ${month} de ${year}` : `${month} ${day}, ${year}`;
    return locale === 'es'
      ? `${day} ${month.slice(0, 3)} ${year}`
      : `${month.slice(0, 3)} ${day}, ${year}`;
  }
  const key = `${locale}:${JSON.stringify(opts)}`;
  let f = formatters.get(key);
  if (!f) formatters.set(key, (f = new Intl.DateTimeFormat(locale === 'es' ? 'es' : 'en', opts)));
  return f.format(d);
}

export type { Messages };
