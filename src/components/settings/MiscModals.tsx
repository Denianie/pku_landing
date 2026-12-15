import { Modal } from '@/components/ui/Modal';
import { useUi, type InfoTab } from '@/stores/uiStore';
import { useSettings } from '@/stores/settingsStore';
import { useLibrary } from '@/stores/libraryStore';
import { useT, useLocale } from '@/hooks/useT';
import { format, formatDate } from '@/i18n';
import { catalog, competitive, snapshots } from '@/services/data';
import { isModeId } from '@/features/team-generator/modes';
import { PokemonPicker } from './PokemonPicker';
import { PokemonArtwork } from '@/components/pokemon/PokemonArtwork';
import catalogSources from '@/data/sources.json';

export function BansModal() {
  const t = useT();
  const panel = useUi((s) => s.panel);
  const close = useUi((s) => s.close);
  const bans = useSettings((s) => s.bannedIds);
  const setBans = useSettings((s) => s.setBans);
  return (
    <Modal
      open={panel === 'bans'}
      onClose={close}
      title={t.settings.bans}
      subtitle={format(t.settings.bansCount, { n: bans.length })}
      size="lg"
      closeLabel={t.settings.close}
    >
      <PokemonPicker
        selected={bans}
        onChange={setBans}
        selectedLabel={format(t.settings.bansCount, { n: bans.length })}
      />
    </Modal>
  );
}

export function StatsModal() {
  const t = useT();
  const locale = useLocale();
  const panel = useUi((s) => s.panel);
  const close = useUi((s) => s.close);
  const stats = useLibrary((s) => s.stats);
  const favorites = useLibrary((s) => s.favorites.length);
  const topModes = Object.entries(stats.modes)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 5);
  const topMons = Object.entries(stats.pokemon)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8);
  return (
    <Modal
      open={panel === 'stats'}
      onClose={close}
      title={t.stats.title}
      closeLabel={t.settings.close}
    >
      {stats.spins === 0 ? (
        <p className="py-6 text-center text-[14px] text-ink-2">{t.stats.none}</p>
      ) : (
        <div className="space-y-5">
          <dl className="grid grid-cols-2 gap-2">
            <div className="rounded-[12px] border border-line bg-bg/40 p-3">
              <dt className="text-[12px] text-ink-3">{t.stats.spins}</dt>
              <dd className="font-display text-2xl font-semibold text-ink">{stats.spins}</dd>
            </div>
            <div className="rounded-[12px] border border-line bg-bg/40 p-3">
              <dt className="text-[12px] text-ink-3">{t.stats.favorites}</dt>
              <dd className="font-display text-2xl font-semibold text-ink">{favorites}</dd>
            </div>
          </dl>
          <section>
            <h3 className="field-label mb-2">{t.stats.topModes}</h3>
            <ul className="space-y-1 text-[14px]">
              {topModes.map(([id, n]) => (
                <li key={id} className="flex justify-between gap-2 text-ink-2">
                  <span>{isModeId(id) ? t.modes.items[id].name : t.modes.retired}</span>
                  <span className="tabular-nums text-ink">{n}</span>
                </li>
              ))}
            </ul>
          </section>
          <section>
            <h3 className="field-label mb-2">{t.stats.topPokemon}</h3>
            <ul className="grid grid-cols-2 gap-1.5">
              {topMons.map(([id, n]) => (
                <li key={id} className="flex items-center gap-2 text-[13px] text-ink-2">
                  <PokemonArtwork pokemon={catalog.get(id)} size={28} />
                  <span className="min-w-0 flex-1 truncate">{catalog.displayName(id, locale)}</span>
                  <span className="tabular-nums text-ink">{n}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}
    </Modal>
  );
}

interface SourceEntry {
  name: string;
  url: string;
  accessed: string;
  use: Record<string, string>;
}

export function InfoModal() {
  const t = useT();
  const locale = useLocale();
  const panel = useUi((s) => s.panel);
  const tab = useUi((s) => s.infoTab);
  const open = useUi((s) => s.open);
  const close = useUi((s) => s.close);
  const tabs: InfoTab[] = ['sources', 'credits', 'legal'];
  const labels: Record<InfoTab, string> = {
    sources: t.info.sourcesTitle,
    credits: t.info.creditsTitle,
    legal: t.info.legalTitle,
  };
  // The ranked snapshot in use plus the tournament snapshots tournament modes read.
  const ranked = competitive.rankedSnapshot();
  const active = [
    ...(ranked ? [ranked] : []),
    ...snapshots.filter(
      (s) => s.competitionType !== 'ranked' && s.period === competitive.tournamentPeriod,
    ),
  ];
  const linkCls = 'text-purple-hi underline-offset-4 hover:underline break-all';

  return (
    <Modal
      open={panel === 'info'}
      onClose={close}
      title={t.info.title}
      size="lg"
      closeLabel={t.settings.close}
    >
      <div className="seg mb-5" role="tablist" aria-label={t.info.title}>
        {tabs.map((k) => (
          <button
            key={k}
            type="button"
            role="tab"
            aria-selected={tab === k}
            aria-checked={tab === k}
            onClick={() => open('info', { infoTab: k })}
          >
            {labels[k]}
          </button>
        ))}
      </div>
      <div role="tabpanel" className="space-y-4 text-[14px] leading-relaxed text-ink-2">
        {tab === 'sources' && (
          <>
            <ul className="space-y-3">
              {(catalogSources as SourceEntry[]).map((s) => (
                <li key={s.url} className="rounded-[12px] border border-line bg-bg/40 p-3">
                  <p className="font-semibold text-ink">{s.name}</p>
                  <p className="text-[13px]">{s.use[locale] ?? s.use.en}</p>
                  <p className="mt-1 text-[12px] text-ink-3">
                    <a className={linkCls} href={s.url} target="_blank" rel="noopener noreferrer">
                      {s.url}
                    </a>{' '}
                    · {format(t.info.accessed, { date: formatDate(s.accessed, locale) })}
                  </p>
                </li>
              ))}
              {active.map((s) => (
                <li key={s.id} className="rounded-[12px] border border-line bg-bg/40 p-3">
                  <p className="font-semibold text-ink">{s.label}</p>
                  <p className="text-[13px]">
                    {s.source} · {formatDate(s.startDate, locale)} – {formatDate(s.endDate, locale)}
                    {s.sampleSize
                      ? ` · ${format(t.info.sampleSize, { n: s.sampleSize.toLocaleString(locale) })}`
                      : ''}
                  </p>
                  <p className="mt-1 text-[12px] text-ink-3">{s.limitations}</p>
                  <p className="mt-1 text-[12px] text-ink-3">
                    <a
                      className={linkCls}
                      href={s.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {s.sourceUrl}
                    </a>{' '}
                    · {format(t.info.accessed, { date: formatDate(s.collectedAt, locale) })}
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
        {tab === 'credits' && <p>{t.info.creditsBody}</p>}
        {tab === 'legal' && (
          <>
            <p>{t.footer.unofficial}</p>
            <p>{t.footer.artNotice}</p>
            <h3 className="field-label pt-2">{t.info.privacyTitle}</h3>
            <p>{t.info.privacyBody}</p>
          </>
        )}
      </div>
    </Modal>
  );
}
