import { describe, expect, it } from 'vitest';
import raw from '@/data/clips.json';
import catalogRaw from '@/data/pokemon.json';
import coachEs from '@/i18n/locales/coach.es';
import coachEn from '@/i18n/locales/coach.en';
import { boundary, embedUrl, errorReason, isIpHost } from '@/components/clips/useYouTubeClip';
import { clipOfMission, clipsOf, clipsOfTopic, clock, youtubeUrl } from '@/features/clips/select';
import {
  CLIP_EVENTS,
  CLIP_KINDS,
  CLIP_STAGES,
  type Clip,
  type ClipData,
} from '@/features/clips/types';
import { MISSIONS } from '@/features/teams/coach';
import { checkPick, clipProblems, teamKey, type LpGame } from '../../scripts/build-clips';

const data = raw as unknown as ClipData;
const ids = new Set((catalogRaw as { pokemon: { id: string }[] }).pokemon.map((p) => p.id));

describe('tournament clips data', () => {
  it('has only well-formed clips with both languages', () => {
    expect(data.clips.length).toBeGreaterThan(50);
    for (const c of data.clips) expect(clipProblems(c, ids), c.id).toEqual([]);
    expect(new Set(data.clips.map((c) => c.id)).size).toBe(data.clips.length);
  });

  it('only uses broadcasts whose embed was confirmed by YouTube', () => {
    expect(data.checkedAt).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    for (const c of data.clips) expect(data.videos[c.video]?.title, c.id).toBeTruthy();
  });

  it('never names an event, stage, kind or language without a label', () => {
    for (const t of [coachEs.clips, coachEn.clips]) {
      for (const e of CLIP_EVENTS) expect(t.events[e] && t.eventsShort[e]).toBeTruthy();
      for (const s of CLIP_STAGES) expect(t.stages[s]).toBeTruthy();
      for (const k of CLIP_KINDS) expect(t.kinds[k]).toBeTruthy();
      for (const c of data.clips) expect(t.langs[c.lang], c.id).toBeTruthy();
    }
  });

  it('covers every mission, the lane, and Buzzwole with several kinds', () => {
    for (const m of MISSIONS) expect(clipOfMission(data, m)?.kind).toBe(m);
    expect(data.clips.some((c) => c.kind === 'lane')).toBe(true);
    const buzz = clipsOf(data, 'buzzwole');
    expect(buzz.length).toBeGreaterThanOrEqual(6);
    expect(new Set(buzz.map((c) => c.kind)).size).toBeGreaterThanOrEqual(3);
  });

  it('points Buzzwole topics at sections that exist', () => {
    const sections = Object.keys(coachEs.guide.sections);
    for (const c of data.clips)
      for (const topic of c.topics ?? []) expect(sections, c.id).toContain(topic);
    expect(clipsOfTopic(data, 'buzzwole', 'top').length).toBeGreaterThan(0);
    expect(clipsOfTopic(data, 'buzzwole', 'mistakes').length).toBeGreaterThan(0);
  });
});

const clip = (p: Partial<Clip>): Clip => ({
  id: 'x',
  pokemon: 'buzzwole',
  kind: 'damage',
  video: 'pOsGMaeuKco',
  start: 100,
  end: 115,
  lang: 'en',
  event: 'worlds26',
  stage: 'semifinal',
  teams: ['IGZIST', 'ZETA DIVISION'],
  game: 3,
  team: 'ZETA DIVISION',
  color: 'orange',
  replay: false,
  moments: [{ t: 104, es: 'Entra', en: 'Goes in' }],
  see: { es: 'Entra en segundo lugar.', en: 'Goes in second, not first.' },
  confidence: 'high',
  pick: 'liquipedia',
  ...p,
});

describe('clip selection', () => {
  const list: ClipData = {
    generatedAt: '',
    checkedAt: null,
    videos: {},
    clips: [
      clip({ id: 'mistake', kind: 'mistake' }),
      clip({ id: 'medium', kind: 'engage', confidence: 'medium' }),
      clip({ id: 'lane', kind: 'lane', event: 'latam26' }),
      clip({ id: 'dmg-naic', kind: 'damage', event: 'naic26' }),
      clip({ id: 'dmg-worlds', kind: 'damage', event: 'worlds26' }),
      clip({ id: 'other', kind: 'peel', pokemon: 'blissey' }),
    ],
  };
  const get = (want: Parameters<typeof clipsOf>[2]) =>
    clipsOf(list, 'buzzwole', want).map((c) => c.id);

  it('puts the wanted kind first, the best event before, and mistakes last', () => {
    expect(get('damage')).toEqual(['dmg-worlds', 'dmg-naic', 'medium', 'lane', 'mistake']);
    expect(get('lane')[0]).toBe('lane');
    expect(get(null).at(-1)).toBe('mistake');
    expect(get('engage')[0]).toBe('medium');
  });

  it('never mixes Pokémon, and finds another one for a mission', () => {
    expect(get('peel')).not.toContain('other');
    expect(clipOfMission(list, 'peel')?.id).toBe('other');
    expect(clipOfMission(list, 'front')).toBeNull();
  });

  it('formats links and times', () => {
    expect(clock(75)).toBe('1:15');
    expect(clock(0.4)).toBe('0:00');
    expect(youtubeUrl(clip({}))).toBe('https://www.youtube.com/watch?v=pOsGMaeuKco&t=100s');
  });
});

describe('clip validation', () => {
  it('rejects bad marks, teams and texts', () => {
    expect(clipProblems(clip({}), ids)).toEqual([]);
    expect(clipProblems(clip({ end: 160 }), ids).join()).toContain('length 60');
    expect(clipProblems(clip({ team: 'REJECT' }), ids).join()).toContain('not one of the two');
    expect(clipProblems(clip({ pokemon: 'missingno' }), ids).join()).toContain('unknown pokemon');
    expect(
      clipProblems(clip({ moments: [{ t: 300, es: 'Tarde', en: 'Late' }] }), ids).join(),
    ).toContain('outside the clip');
    expect(clipProblems(clip({ see: { es: '', en: 'Only English here.' } }), ids).join()).toContain(
      'see.es',
    );
  });

  it('checks the line-up against Liquipedia', () => {
    const game: LpGame = {
      page: 'Pokemon UNITE World Championship/2026/Playoffs',
      teams: ['igzist', 'zetadivision'],
      n: 3,
      picks: [
        ['sirfetchd', 'blastoise', 'mewtwo-y', 'zacian', 'espeon'],
        ['snorlax', 'buzzwole', 'zoroark', 'latias', 'latios'],
      ],
    };
    expect(checkPick(clip({}), [game])).toBe('liquipedia');
    // Same teams in the other order, accents and capitals.
    expect(
      checkPick(clip({ teams: ['ZETA Division', 'Igzist'], team: 'ZETA Division' }), [game]),
    ).toBe('liquipedia');
    expect(checkPick(clip({ team: 'IGZIST' }), [game])).toBe('wrong');
    expect(checkPick(clip({ pokemon: 'blissey' }), [game])).toBe('wrong');
    // Another event or a game Liquipedia does not list: not a contradiction.
    expect(checkPick(clip({ event: 'naic26' }), [game])).toBe('broadcast');
    expect(checkPick(clip({ game: 5 }), [game])).toBe('broadcast');
    expect(teamKey('KOMAÏ')).toBe('komai');
  });
});

describe('player', () => {
  it('keeps playback inside the clip', () => {
    expect(boundary(110, 100, 115, true)).toBe('ok');
    expect(boundary(115, 100, 115, true)).toBe('restart');
    expect(boundary(115, 100, 115, false)).toBe('stop');
    expect(boundary(20, 100, 115, false)).toBe('restart');
    // YouTube starts on the previous keyframe: not a reason to jump.
    expect(boundary(98, 100, 115, true)).toBe('ok');
  });

  it('embeds without cookies, muted, and only with ids and marks', () => {
    const u = new URL(embedUrl('pOsGMaeuKco', 100.7, 'http://localhost:8080'));
    expect(u.origin).toBe('https://www.youtube-nocookie.com');
    expect(u.pathname).toBe('/embed/pOsGMaeuKco');
    expect(u.searchParams.get('start')).toBe('100');
    expect(u.searchParams.get('mute')).toBe('1');
    expect(u.searchParams.get('origin')).toBe('http://localhost:8080');
  });

  it('tells a page opened by number from a broadcast that refuses to be embedded', () => {
    for (const ip of ['203.0.113.10', '127.0.0.1', '[2001:db8::1]'])
      expect(isIpHost(ip), ip).toBe(true);
    for (const name of [
      'localhost',
      'vps203.example.net',
      '203-0-113-10.example.net',
      '1.2.3.4.example',
    ])
      expect(isIpHost(name), name).toBe(false);
    expect(errorReason(150, '203.0.113.10')).toBe('address');
    expect(errorReason(101, 'unite.example.com')).toBe('blocked');
    expect(errorReason(100, '203.0.113.10')).toBe('gone');
    // Anything else may be temporary: the player is opened again.
    expect(errorReason(5, 'unite.example.com')).toBe('stuck');
  });
});
