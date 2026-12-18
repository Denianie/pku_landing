import type { DraftT } from './useDraftT';
import { format, type UiLocale } from '@/i18n';
import { catalog } from '@/services/data';
import { FUNCTIONAL_ROLES } from '@/types/domain';
import type { DraftData } from '@/features/draft/types';
import {
  filledRole,
  other,
  type DraftState,
  type KitReason,
  type Scored,
  type Side,
} from '@/features/draft/engine';

export interface Why {
  text: string;
  /** Verbatim unite-db sentence behind a kit reason. */
  evidence?: string;
  tone: 'data' | 'kit' | 'warn';
}

export const nameOf = (id: string, locale: UiLocale) => catalog.displayName(id, locale);

export function pct(x: number, locale: UiLocale): string {
  return `${(Math.round(x * 10) / 10).toLocaleString(locale)} %`;
}
const times = (x: number, locale: UiLocale) => (Math.round(x * 10) / 10).toLocaleString(locale);

/** One kit reason in plain words (also used by the balance panel's threats, components/teams/threats.ts). */
export function kitText(r: KitReason, t: DraftT, locale: UiLocale) {
  const name = nameOf(r.vs, locale);
  const w = t.draft.why;
  switch (r.rule) {
    case 'lockdown':
      return format(w.lockdown, {
        move: r.move ?? '',
        kind: r.kind ? t.draft.cc[r.kind] : '',
        secs: r.seconds ? format(t.draft.secs, { s: times(r.seconds, locale) }) : '',
        name,
      });
    case 'aimedLock':
      return format(w.aimedLock, {
        move: r.move ?? '',
        kind: r.kind ? t.draft.cc[r.kind] : '',
        secs: r.seconds ? format(t.draft.secs, { s: times(r.seconds, locale) }) : '',
        name,
      });
    case 'antiHeal':
      return format(w.antiHeal, { move: r.move ?? '', name });
    case 'dive':
      return format(w.dive, { name });
    case 'unstoppable':
      return format(w.unstoppable, { move: r.move ?? '', name });
    case 'poke':
      return format(w.poke, { name });
    case 'laneBully':
      return format(w.laneBully, { name });
    case 'peel':
      return format(w.peel, { move: r.move ?? '', name });
    case 'cleanse':
      return format(w.cleanse, { move: r.move ?? '', name });
  }
}

/** Plain-language reasons for a scored candidate, strongest first (max `limit`). */
export function explain(
  s: Scored,
  side: Side,
  state: DraftState,
  data: DraftData,
  t: DraftT,
  locale: UiLocale,
  limit = 4,
  category?: 'safe' | 'counter' | 'deny',
): Why[] {
  const p = data.pokemon[s.id];
  if (!p) return [];
  const w = t.draft.why;
  const out: Why[] = [];
  const mine = state.picks[side];
  const theirs = state.picks[other(side)];

  // Pick-deny: the opponent's favourite partner leads the reasons.
  let bestDeny: [string, number] | null = null;
  for (const e of theirs) {
    const l = data.pokemon[e]?.syn[s.id] ?? data.pokemon[s.id]?.syn[e] ?? 1;
    if (l >= 1.3 && (!bestDeny || l > bestDeny[1])) bestDeny = [e, l];
  }
  if (bestDeny && category === 'deny')
    out.push({
      text: format(w.deny, { name: nameOf(bestDeny[0], locale), lift: times(bestDeny[1], locale) }),
      tone: 'kit',
    });
  // Mechanical counters first: they are the "why" players can act on.
  const seen = new Set<string>();
  for (const r of s.reasons) {
    const key = `${r.rule}:${r.vs}`;
    if (seen.has(key)) continue;
    seen.add(key);
    out.push({ text: kitText(r, t, locale), evidence: r.evidence, tone: 'kit' });
    if (out.length >= 3) break;
  }
  // Pros answer this enemy pick with the candidate.
  let bestAns: [string, number] | null = null;
  for (const e of theirs) {
    const l = data.pokemon[e]?.answeredBy[s.id] ?? 1;
    if (l >= 1.2 && (!bestAns || l > bestAns[1])) bestAns = [e, l];
  }
  if (bestAns)
    out.push({
      text: format(w.answer, { name: nameOf(bestAns[0], locale), lift: times(bestAns[1], locale) }),
      tone: 'data',
    });
  let bestSyn: [string, number] | null = null;
  for (const a of mine) {
    const l = data.pokemon[a]?.syn[s.id] ?? data.pokemon[s.id]?.syn[a] ?? 1;
    if (l >= 1.2 && (!bestSyn || l > bestSyn[1])) bestSyn = [a, l];
  }
  if (bestSyn)
    out.push({
      text: format(w.syn, { name: nameOf(bestSyn[0], locale), lift: times(bestSyn[1], locale) }),
      tone: 'data',
    });
  const role = filledRole(s.id, mine, data);
  if (role !== null && s.fit >= 0.5)
    out.push({
      text: format(w.role, { role: t.functional[FUNCTIONAL_ROLES[role]!].label }),
      tone: 'data',
    });
  if ((p.banRate ?? 0) >= 15)
    out.push({ text: format(w.contest, { pct: pct(p.banRate!, locale) }), tone: 'data' });
  else if (p.priorSource === 'pro' && p.pickShare >= 0.08)
    out.push({ text: format(w.prior, { pct: pct(p.pickShare * 100, locale) }), tone: 'data' });
  const patch = data.patch.changes[s.id];
  if (patch)
    out.push({
      text: format(patch.dir === 'nerf' ? w.nerf : w.buff, {
        patch: data.patch.name,
        note: locale === 'es' ? patch.es : patch.en,
      }),
      tone: patch.dir === 'nerf' ? 'warn' : 'data',
    });
  if (p.priorSource !== 'pro') out.push({ text: w.noPro, tone: 'warn' });
  return out.slice(0, limit);
}
