import { useState } from 'react';
import { FUNCTIONAL_ROLES, type FunctionalRole } from '@/types/domain';
import { useLocale } from '@/hooks/useT';
import { useDraftT } from './useDraftT';
import { format } from '@/i18n';

/**
 * Post-match review: turns raw replay numbers into impact indicators for newcomers. Nothing is
 * looked up or invented: every value comes from the fields, and the level targets are the team's
 * own (editable) reference.
 */
type Field =
  | 'level2'
  | 'level5Team'
  | 'level5Enemy'
  | 'objSecured'
  | 'objContested'
  | 'kos'
  | 'teamKos'
  | 'cc'
  | 'mitigated'
  | 'deaths'
  | 'scored'
  | 'attempts'
  | 'deadTime';
const FIELDS: Field[] = [
  'level2',
  'level5Team',
  'level5Enemy',
  'objSecured',
  'objContested',
  'kos',
  'teamKos',
  'cc',
  'mitigated',
  'deaths',
  'scored',
  'attempts',
  'deadTime',
];
const MATCH_SECONDS = 600;

export function MatchReview() {
  const t = useDraftT();
  const locale = useLocale();
  const r = t.draft.review;
  const [role, setRole] = useState<FunctionalRole>('carry');
  const [targets, setTargets] = useState({ damage: '13-14', support: '11-12' });
  const [v, setV] = useState<Partial<Record<Field, string>>>({});
  const num = (f: Field) => {
    const x = Number.parseFloat((v[f] ?? '').replace(',', '.'));
    return Number.isFinite(x) ? x : null;
  };
  const pc = (x: number) => `${Math.round(x * 100).toLocaleString(locale)} %`;
  const n1 = (x: number) => (Math.round(x * 10) / 10).toLocaleString(locale);

  const out: { text: string; hint?: string; tone: 'good' | 'bad' | 'info' }[] = [];
  const lv = num('level2');
  if (lv !== null) {
    const range = (role === 'support' || role === 'tank' ? targets.support : targets.damage)
      .split('-')
      .map((x) => Number.parseFloat(x));
    const [lo, hi] = [range[0] ?? 0, range[1] ?? range[0] ?? 15];
    out.push({
      text: `${r.level2}: ${lv}`,
      hint: lv < lo ? r.levelLow : lv > hi ? r.levelHigh : r.levelOk,
      tone: lv < lo ? 'bad' : 'good',
    });
  }
  const l5 = num('level5Team');
  const l5e = num('level5Enemy');
  if (l5 !== null && l5e !== null) {
    const diff = l5 - l5e;
    out.push({
      text: format(r.levelDiff, { d: `${diff > 0 ? '+' : ''}${n1(diff)}` }),
      hint: r.levelDiffHint,
      tone: diff >= 0 ? 'good' : 'bad',
    });
  }
  const sec = num('objSecured');
  const con = num('objContested');
  if (sec !== null && con)
    out.push({
      text: format(r.secure, { p: pc(sec / con) }),
      tone: sec / con >= 0.5 ? 'good' : 'bad',
    });
  const kos = num('kos');
  const team = num('teamKos');
  if (kos !== null && team) {
    const kp = kos / team;
    out.push({
      text: format(r.kp, { p: pc(kp) }),
      hint: role === 'support' ? r.kpSupport : undefined,
      tone: role === 'support' ? (kp >= 0.7 ? 'good' : 'bad') : 'info',
    });
  }
  const cc = num('cc');
  if (cc !== null) out.push({ text: format(r.ccMin, { v: n1(cc / 10) }), tone: 'info' });
  const mit = num('mitigated');
  const deaths = num('deaths');
  if (mit !== null && deaths !== null)
    out.push({
      text: format(r.perDeath, { v: Math.round(mit / Math.max(1, deaths)).toLocaleString(locale) }),
      tone: 'info',
    });
  const scored = num('scored');
  const att = num('attempts');
  if (scored !== null && att)
    out.push({ text: format(r.scoring, { p: n1(scored / att) }), tone: 'info' });
  const dead = num('deadTime');
  if (dead !== null)
    out.push({
      text: format(r.dead, { p: pc(dead / MATCH_SECONDS) }),
      hint: r.deadHint,
      tone: dead / MATCH_SECONDS > 0.15 ? 'bad' : 'good',
    });

  return (
    <details className="draft-details">
      <summary>{r.title}</summary>
      <p className="draft-note">{r.lead}</p>
      <div className="draft-form">
        <label>
          <span>{r.role}</span>
          <select value={role} onChange={(e) => setRole(e.target.value as FunctionalRole)}>
            {FUNCTIONAL_ROLES.map((x) => (
              <option key={x} value={x}>
                {t.functional[x].label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span>{r.targetDamage}</span>
          <input
            value={targets.damage}
            inputMode="numeric"
            onChange={(e) => setTargets({ ...targets, damage: e.target.value })}
          />
        </label>
        <label>
          <span>{r.targetSupport}</span>
          <input
            value={targets.support}
            inputMode="numeric"
            onChange={(e) => setTargets({ ...targets, support: e.target.value })}
          />
        </label>
        {FIELDS.map((f) => (
          <label key={f}>
            <span>{r[f]}</span>
            <input
              inputMode="decimal"
              value={v[f] ?? ''}
              onChange={(e) => setV({ ...v, [f]: e.target.value })}
            />
          </label>
        ))}
      </div>
      {out.length ? (
        <ul className="draft-review">
          {out.map((o) => (
            <li key={o.text} data-tone={o.tone}>
              <strong>{o.text}</strong>
              {o.hint && <span className="block text-sm text-ink-2">{o.hint}</span>}
            </li>
          ))}
        </ul>
      ) : (
        <p className="draft-note">{r.empty}</p>
      )}
    </details>
  );
}
