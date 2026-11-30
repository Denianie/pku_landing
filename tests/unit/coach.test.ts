import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import rawData from '@/data/draft-data.json';
import coachEs from '@/i18n/locales/coach.es';
import coachEn from '@/i18n/locales/coach.en';
import type { DraftData } from '@/features/draft/types';
import {
  MISSIONS,
  assignMissions,
  engageMove,
  movesOf,
  planTeam,
  playbook,
} from '@/features/teams/coach';
import { prepare, search } from '@/features/teams/finder';

const data = rawData as unknown as DraftData;
const team = search(
  {
    mine: 'buzzwole',
    myLane: 'top',
    lock: [],
    exclude: [],
    enemy: [],
    style: 'best',
    objective: 'groudon',
    formation: 'solo-top',
    limit: 1,
  },
  prepare(data),
).results[0]!;

describe('coach', () => {
  it('gives every member a different mission', () => {
    const missions = assignMissions(team.members, data);
    expect([...missions].sort()).toEqual([...MISSIONS].sort());
  });

  it('opens a fight with a real control move when the team has one', () => {
    const plan = planTeam(team, data);
    expect(plan.steps.map((s) => s.mission)).toEqual([
      'engage',
      'front',
      'damage',
      'peel',
      'secure',
    ]);
    for (const s of plan.steps) if (s.note.src === 'kit') expect(s.note.move).toBeTruthy();
  });

  it('every note key exists in both languages', () => {
    const keys = new Set<string>();
    for (const id of team.members.map((m) => m.id))
      for (const notes of Object.values(playbook(team, id, data, { soloTop: true }).notes))
        for (const n of notes) keys.add(n.key);
    for (const s of planTeam(team, data).steps) keys.add(s.note.key);
    const es = coachEs.notes as Record<string, string>;
    const en = coachEn.notes as Record<string, string>;
    for (const k of keys) {
      expect(es[k], `es ${k}`).toBeTruthy();
      expect(en[k], `en ${k}`).toBeTruthy();
    }
    expect(Object.keys(es).sort()).toEqual(Object.keys(en).sort());
  });

  it('never claims a kit fact without its sentence', () => {
    for (const id of Object.keys(data.pokemon)) {
      const p = data.pokemon[id]!;
      p.sets.forEach((set, i) => {
        const fake = {
          ...team,
          members: team.members.map((m, k) => (k === 4 ? { ...m, id, set: i } : m)),
        };
        for (const notes of Object.values(playbook(fake, id, data, { soloTop: false }).notes))
          for (const n of notes)
            if (n.src === 'kit' && n.evidence !== undefined)
              expect(n.evidence.length, `${id} ${n.key}`).toBeGreaterThan(0);
        void set;
      });
    }
  });

  it('builds a playbook for every Pokémon and moveset', () => {
    for (const id of Object.keys(data.pokemon)) {
      const p = data.pokemon[id]!;
      expect(engageMove(movesOf(p, p.sets[0]!))).not.toBeUndefined();
      const fake = {
        ...team,
        members: team.members.map((m, k) => (k === 4 ? { ...m, id, set: 0 } : m)),
      };
      const pb = playbook(fake, id, data, { soloTop: true });
      expect(pb.notes.job.length).toBe(1);
      expect(pb.notes.entry.length).toBeGreaterThan(0);
      expect(pb.notes.target.length).toBeGreaterThan(0);
      expect(pb.notes.avoid.length).toBeGreaterThan(0);
    }
  });
});

describe('Buzzwole guide', () => {
  const file = resolve('assets-src/unitedb/pokemon.json');
  it.skipIf(!existsSync(file))('every quote is verbatim unite-db text', () => {
    const list = JSON.parse(readFileSync(file, 'utf8')) as { name: string }[];
    const text = JSON.stringify(list.find((x) => x.name === 'Buzzwole'))
      .replace(/\\n/g, ' ')
      .replace(/\s+/g, ' ');
    const quotes = [coachEs, coachEn].flatMap((l) =>
      Object.values(l.guide.items).flatMap((items) =>
        (items as { t: string; s: string; q?: string }[]).flatMap((x) => (x.q ? [x.q] : [])),
      ),
    );
    expect(quotes.length).toBeGreaterThan(20);
    for (const q of quotes)
      expect(text.includes(q.replace(/"/g, '\\"')) || text.includes(q), q).toBe(true);
  });

  it('marks every kit point with a quote and every item with a source', () => {
    for (const l of [coachEs, coachEn])
      for (const items of Object.values(l.guide.items))
        for (const x of items as { t: string; s: string; q?: string }[]) {
          expect(['kit', 'guide', 'principle']).toContain(x.s);
          if (x.s === 'kit') expect(x.q, x.t).toBeTruthy();
        }
  });
});
