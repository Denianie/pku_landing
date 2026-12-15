import { useEffect, useMemo, useState } from 'react';
import { Copy, Download, Link2, MessageCircle, Share, Hash } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { useUi } from '@/stores/uiStore';
import { useSpin } from '@/stores/spinStore';
import { useT, useLocale } from '@/hooks/useT';
import { format } from '@/i18n';
import { catalog } from '@/services/data';
import { audioEngine } from '@/services/engines';
import { analytics } from '@/features/analytics/AnalyticsService';
import {
  buildDiscordText,
  buildShareText,
  copyText,
  payloadFrom,
  shareUrl,
  whatsappUrl,
} from '@/features/sharing/ShareService';
import {
  renderShareImage,
  downloadBlob,
  type ShareImageFormat,
} from '@/features/sharing/ShareImage';
import { isModeId } from '@/features/team-generator/modes';
import { useTeamName } from '@/hooks/useTeamName';
import { useSettings } from '@/stores/settingsStore';

export function ShareModal() {
  const t = useT();
  const locale = useLocale();
  const panel = useUi((s) => s.panel);
  const close = useUi((s) => s.close);
  const toast = useUi((s) => s.toast);
  const result = useSpin((s) => s.result);
  const purpleLabel = useTeamName('purple');
  const orangeLabel = useTeamName('orange');
  const customNames = useSettings((s) => s.teamNames);
  const [preview, setPreview] = useState<string | null>(null);
  const open = panel === 'share' && !!result;

  const data = useMemo(() => {
    if (!result) return null;
    const url =
      typeof window !== 'undefined'
        ? shareUrl(
            payloadFrom(result, {
              purple: customNames.purple ?? undefined,
              orange: customNames.orange ?? undefined,
            }),
            window.location.origin + window.location.pathname,
          )
        : undefined;
    const modeName = isModeId(result.modeId) ? t.modes.items[result.modeId].name : t.modes.retired;
    const input = {
      header: t.share.textHeader,
      purpleLabel,
      orangeLabel,
      purple: result.purple.map((id) => catalog.displayName(id, locale)),
      orange: result.orange.map((id) => catalog.displayName(id, locale)),
      modeLine: format(t.share.textMode, { mode: modeName }),
      footer: t.share.textFooter,
      url,
    };
    return {
      url: url ?? '',
      text: buildShareText(input),
      discord: buildDiscordText(input),
      modeName,
    };
  }, [result, t, locale, purpleLabel, orangeLabel, customNames]);

  const imageInput = (formatKind: ShareImageFormat) => ({
    format: formatKind,
    purple: result!.purple.map((id) => catalog.get(id)),
    orange: result!.orange.map((id) => catalog.get(id)),
    purpleLabel,
    orangeLabel,
    modeLabel: data!.modeName,
    roleLabel: (p: { role: keyof typeof t.roles }) => t.roles[p.role].label,
    nameOf: (p: { id: string }) => catalog.displayName(p.id, locale),
    footer: 'UNITE Spin · unofficial fan tool',
    url:
      typeof window !== 'undefined' && !/localhost|127\.0\.0\.1/.test(window.location.host)
        ? window.location.host
        : undefined,
  });

  useEffect(() => {
    if (!open || !data) return;
    let url: string | null = null;
    let cancelled = false;
    renderShareImage(imageInput('wide'))
      .then((blob) => {
        if (cancelled) return;
        url = URL.createObjectURL(blob);
        setPreview(url);
      })
      .catch(() => setPreview(null));
    return () => {
      cancelled = true;
      if (url) URL.revokeObjectURL(url);
      setPreview(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, data]);

  const copy = async (text: string, channel: string) => {
    const ok = await copyText(text);
    toast(ok ? t.share.copied : t.share.copyFailed, ok ? 'success' : 'error');
    if (ok) {
      audioEngine.play('share');
      analytics.track('team_shared', { channel });
    }
  };

  const nativeShare = async () => {
    if (!data) return;
    try {
      await navigator.share({
        title: 'UNITE Spin',
        text: data.text.replace(data.url, '').trim(),
        url: data.url,
      });
      analytics.track('team_shared', { channel: 'native' });
    } catch {
      /* user cancelled */
    }
  };

  const download = async (f: ShareImageFormat) => {
    const blob = await renderShareImage(imageInput(f));
    downloadBlob(blob, `unite-spin-${result!.seed}-${f}.png`);
    audioEngine.play('share');
    analytics.track('team_shared', { channel: `image-${f}` });
  };

  const canNative = typeof navigator !== 'undefined' && typeof navigator.share === 'function';
  const btn = 'ghost-btn justify-start border-line bg-bg/40 !text-ink';

  return (
    <Modal
      open={open}
      onClose={close}
      title={t.share.title}
      size="lg"
      closeLabel={t.settings.close}
    >
      {data && (
        <div className="grid gap-5 md:grid-cols-[1.1fr_1fr]">
          <div className="min-w-0 space-y-3">
            <div className="overflow-hidden rounded-[12px] border border-line bg-bg">
              {preview ? (
                <img
                  src={preview}
                  alt={t.share.imageAlt}
                  className="block aspect-[1200/630] w-full"
                />
              ) : (
                <div className="aspect-[1200/630] w-full animate-pulse bg-surface/50" />
              )}
            </div>
            <div className="grid grid-cols-1 gap-2 min-[420px]:grid-cols-2">
              <button type="button" className={btn} onClick={() => void download('square')}>
                <Download size={16} aria-hidden="true" />
                {t.share.downloadSquare}
              </button>
              <button type="button" className={btn} onClick={() => void download('wide')}>
                <Download size={16} aria-hidden="true" />
                {t.share.downloadWide}
              </button>
            </div>
          </div>
          <div className="min-w-0 space-y-3">
            <label className="block">
              <span className="field-label">{t.share.link}</span>
              <input
                readOnly
                value={data.url}
                onFocus={(e) => e.currentTarget.select()}
                className="mt-1.5 block min-h-[44px] w-full rounded-[10px] border border-line bg-bg px-3 text-[13px] text-ink-2"
              />
            </label>
            <div className="grid gap-2">
              {canNative && (
                <button
                  type="button"
                  className={btn}
                  onClick={() => void nativeShare()}
                  data-autofocus
                >
                  <Share size={16} aria-hidden="true" />
                  {t.share.native}
                </button>
              )}
              <button
                type="button"
                className={btn}
                onClick={() => void copy(data.url, 'link')}
                data-autofocus={!canNative || undefined}
              >
                <Link2 size={16} aria-hidden="true" />
                {t.share.copyLink}
              </button>
              <button type="button" className={btn} onClick={() => void copy(data.text, 'text')}>
                <Copy size={16} aria-hidden="true" />
                {t.share.copyText}
              </button>
              <button
                type="button"
                className={btn}
                onClick={() => void copy(data.discord, 'discord')}
              >
                <Hash size={16} aria-hidden="true" />
                {t.share.copyDiscord}
              </button>
              <a
                className={btn}
                href={whatsappUrl(data.text)}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => analytics.track('team_shared', { channel: 'whatsapp' })}
              >
                <MessageCircle size={16} aria-hidden="true" />
                {t.share.whatsapp}
              </a>
            </div>
            <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-all rounded-[10px] border border-line bg-bg p-3 font-sans text-[12px] leading-relaxed text-ink-2">
              {data.text}
            </pre>
          </div>
        </div>
      )}
    </Modal>
  );
}
