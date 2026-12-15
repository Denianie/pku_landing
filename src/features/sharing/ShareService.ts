import type { GenerationResult, TeamRoster } from '@/types/domain';
import { TEAM_SIZE } from '@/types/domain';
import { isKnownModeId, toModeId, type ModeId } from '@/features/team-generator/modes';
import { isValidSeed } from '@/features/team-generator/SeededRandomGenerator';

/**
 * Share links carry the EXACT Pokémon (explicit slugs) plus mode, seed and catalog version — so a
 * link keeps showing the same lineup even if the catalog or the algorithm change later.
 * Format: ?m=balanced&p=snorlax.pikachu.…&o=…&s=seed&c=2026.11.1[&pn=…&on=…][&r=rule]
 */
export interface SharePayload {
  modeId: ModeId;
  seed: string;
  catalogVersion: string;
  purple: TeamRoster;
  orange: TeamRoster;
  teamNames?: { purple?: string; orange?: string };
  context?: Record<string, string>;
}

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const VERSION = /^[a-z0-9._-]{1,32}$/i;
const CONTEXT_KEYS = ['rule', 'date', 'carrySlot', 'period'] as const;

export function sanitizeTeamName(input: string | null | undefined): string | undefined {
  if (!input) return undefined;
  // Strip control chars and angle brackets; React escapes on render, this keeps URLs tidy too.
  const clean = [...input]
    .filter((ch) => {
      const code = ch.charCodeAt(0);
      return code >= 32 && code !== 127 && ch !== '<' && ch !== '>';
    })
    .join('')
    .trim()
    .slice(0, 24);
  return clean || undefined;
}

export function encodeShare(payload: SharePayload): string {
  const params = new URLSearchParams();
  params.set('m', payload.modeId);
  params.set('p', payload.purple.join('.'));
  params.set('o', payload.orange.join('.'));
  params.set('s', payload.seed);
  params.set('c', payload.catalogVersion);
  const pn = sanitizeTeamName(payload.teamNames?.purple);
  const on = sanitizeTeamName(payload.teamNames?.orange);
  if (pn) params.set('pn', pn);
  if (on) params.set('on', on);
  if (payload.context?.rule) params.set('r', payload.context.rule);
  return params.toString();
}

export type DecodeResult =
  { ok: true; payload: SharePayload } | { ok: false; reason: 'absent' | 'invalid' };

export function decodeShare(search: string): DecodeResult {
  let params: URLSearchParams;
  try {
    params = new URLSearchParams(search);
  } catch {
    return { ok: false, reason: 'invalid' };
  }
  if (!params.has('p') && !params.has('o')) return { ok: false, reason: 'absent' };
  const modeId = params.get('m');
  const seed = params.get('s') ?? 'shared';
  const catalogVersion = params.get('c') ?? 'unknown';
  const purple = (params.get('p') ?? '').split('.');
  const orange = (params.get('o') ?? '').split('.');
  const validRoster = (r: string[]) =>
    r.length === TEAM_SIZE &&
    r.every((s) => SLUG.test(s) && s.length <= 48) &&
    new Set(r).size === TEAM_SIZE;
  if (
    // a mode removed on 2026-12-15 still opens: the lineup is what matters (toModeId below)
    !isKnownModeId(modeId) ||
    !isValidSeed(seed) ||
    !VERSION.test(catalogVersion) ||
    !validRoster(purple) ||
    !validRoster(orange)
  ) {
    return { ok: false, reason: 'invalid' };
  }
  const context: Record<string, string> = {};
  const rule = params.get('r');
  if (rule && SLUG.test(rule)) context.rule = rule;
  return {
    ok: true,
    payload: {
      modeId: toModeId(modeId),
      seed,
      catalogVersion,
      purple,
      orange,
      teamNames: {
        purple: sanitizeTeamName(params.get('pn')),
        orange: sanitizeTeamName(params.get('on')),
      },
      context,
    },
  };
}

export function shareUrl(payload: SharePayload, base: string): string {
  const url = new URL(base);
  url.search = encodeShare(payload);
  url.hash = '';
  return url.toString();
}

export function payloadFrom(
  result: GenerationResult,
  teamNames?: { purple?: string; orange?: string },
): SharePayload {
  const context: Record<string, string> = {};
  for (const k of CONTEXT_KEYS) if (result.context[k]) context[k] = result.context[k]!;
  return {
    modeId: result.modeId as ModeId,
    seed: result.seed,
    catalogVersion: result.catalogVersion,
    purple: result.purple,
    orange: result.orange,
    teamNames,
    context,
  };
}

export interface ShareTextInput {
  header: string;
  purpleLabel: string;
  orangeLabel: string;
  purple: string[];
  orange: string[];
  modeLine: string;
  footer: string;
  url?: string;
}

export function buildShareText(i: ShareTextInput): string {
  return [
    i.header,
    '',
    `${i.purpleLabel}:`,
    ...i.purple,
    '',
    `${i.orangeLabel}:`,
    ...i.orange,
    '',
    i.modeLine,
    '',
    i.footer,
    ...(i.url ? [i.url] : []),
  ].join('\n');
}

/** Discord-friendly markdown (bold headers, lists render nicely in chat). */
export function buildDiscordText(i: ShareTextInput): string {
  const list = (names: string[]) => names.map((n) => `• ${n}`).join('\n');
  return [
    `**${i.header}**`,
    '',
    `🟣 **${i.purpleLabel}**`,
    list(i.purple),
    '',
    `🟠 **${i.orangeLabel}**`,
    list(i.orange),
    '',
    `*${i.modeLine}*`,
    ...(i.url ? [`<${i.url}>`] : []),
  ].join('\n');
}

export function whatsappUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export async function copyText(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    /* fall back */
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    ta.remove();
    return ok;
  } catch {
    return false;
  }
}
