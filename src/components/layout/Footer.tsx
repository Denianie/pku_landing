import { useUi } from '@/stores/uiStore';
import { useT, useLocale } from '@/hooks/useT';
import { format, formatDate } from '@/i18n';
import { catalog, META_INDEX } from '@/services/data';

export function Footer() {
  const t = useT();
  const locale = useLocale();
  const open = useUi((s) => s.open);
  const period = META_INDEX.periods.find((p) => p.period === META_INDEX.activePeriod);
  const link =
    'inline-flex min-h-[32px] items-center rounded px-2 text-ink-2 underline-offset-4 hover:text-ink hover:underline';

  return (
    <footer className="mx-auto mt-10 w-full max-w-[960px] px-4 pb-8 text-center text-[12px] leading-relaxed text-ink-3 sm:px-6">
      <div className="mx-auto mb-4 h-px w-full max-w-[480px] bg-gradient-to-r from-transparent via-line to-transparent" />
      <p>
        {format(t.footer.catalog, {
          n: catalog.size,
          date: formatDate(catalog.catalog.updatedAt, locale),
        })}
        {period && (
          <> · {format(t.footer.meta, { label: period.label[locale] ?? period.label.en ?? '' })}</>
        )}
      </p>
      <p className="mt-2 flex flex-wrap items-center justify-center gap-x-3 gap-y-1">
        <button type="button" className={link} onClick={() => open('info', { infoTab: 'sources' })}>
          {t.footer.sources}
        </button>
        <span aria-hidden="true">·</span>
        <button type="button" className={link} onClick={() => open('info', { infoTab: 'credits' })}>
          {t.footer.credits}
        </button>
        <span aria-hidden="true">·</span>
        <button type="button" className={link} onClick={() => open('info', { infoTab: 'legal' })}>
          {t.footer.legal}
        </button>
      </p>
      <p className="mx-auto mt-3 max-w-[70ch]">{t.footer.unofficial}</p>
      <p className="mx-auto mt-1 max-w-[70ch]">{t.footer.artNotice}</p>
      {META_INDEX.endOfService && (
        <p className="mx-auto mt-1 max-w-[70ch]">
          {format(t.footer.eos, {
            date: formatDate(META_INDEX.endOfService, locale, { dateStyle: 'long' }),
          })}
        </p>
      )}
    </footer>
  );
}
