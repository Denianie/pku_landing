import type {
  DraftData,
  DraftPokemon,
  HardCcFact,
  KitFact,
  KitTags,
  MobilityFact,
  Moveset,
  TargetFact,
} from '@/features/draft/types';
import { setTags } from '@/features/draft/engine';
import type { Lane, TeamResult } from './finder';
import { lateScaler, soloTop } from './top';

/**
 * Coach (pure): turns a team and each member's kit into a fight plan and a personal playbook.
 *
 * Every note says where it comes from:
 *  - kit:       a mechanic of the move, with the verbatim unite-db sentence;
 *  - guide:     community guide research (pre-patch, see docs/research/playstyle.research.json);
 *  - data:      pro-game statistics;
 *  - principle: general play reasoning, not a sourced fact. The UI labels it as such.
 * Nothing here predicts the result of a match.
 */

export const MISSIONS = ['engage', 'front', 'damage', 'peel', 'secure'] as const;
export type Mission = (typeof MISSIONS)[number];
export type NoteSource = 'kit' | 'guide' | 'data' | 'principle';

/** Params starting with "@" are Pokémon ids (the UI localises them); "#cc:" is a CC kind. */
export interface Note {
  key: string;
  params?: Record<string, string | number>;
  src: NoteSource;
  move?: string;
  evidence?: string;
}

export interface MoveInfo {
  name: string;
  slot: KitFact['slot'];
  level: number | null;
  cc: HardCcFact | null;
  dash: MobilityFact | null;
  unstoppable: TargetFact | null;
  selfShield: TargetFact | null;
  selfHeal: TargetFact | null;
  allyShield: TargetFact | null;
  allyHeal: TargetFact | null;
  cleanseAlly: TargetFact | null;
  execute: KitFact | null;
  antiHeal: KitFact | null;
  untargetable: KitFact | null;
  slow: boolean;
}

const strength = (c: HardCcFact) => {
  const s = c.seconds ?? (c.kind === 'shove' || c.kind === 'pull' ? 0.4 : 0.6);
  const d =
    c.delivery === 'targeted'
      ? 1.25
      : c.delivery === 'area'
        ? 1.1
        : c.delivery === 'skillshot'
          ? 0.9
          : 0.55;
  return s * d;
};

/** Moves of a moveset with their mechanics gathered by move. */
export function movesOf(p: DraftPokemon, set: Moveset): MoveInfo[] {
  const t: KitTags = setTags(p, set);
  const map = new Map<string, MoveInfo>();
  const at = (f: KitFact): MoveInfo => {
    let m = map.get(f.move);
    if (!m) {
      m = {
        name: f.move,
        slot: f.slot,
        level: f.level,
        cc: null,
        dash: null,
        unstoppable: null,
        selfShield: null,
        selfHeal: null,
        allyShield: null,
        allyHeal: null,
        cleanseAlly: null,
        execute: null,
        antiHeal: null,
        untargetable: null,
        slow: false,
      };
      map.set(f.move, m);
    }
    return m;
  };
  for (const c of t.hardCC) {
    const m = at(c);
    if (!m.cc || strength(c) > strength(m.cc)) m.cc = c;
  }
  for (const f of t.mobility) if (f.kind !== 'speed_buff') at(f).dash ??= f;
  for (const f of t.unstoppable) if (f.target === 'self') at(f).unstoppable ??= f;
  for (const f of t.shield) {
    const m = at(f);
    if (f.target === 'self') m.selfShield ??= f;
    else m.allyShield ??= f;
  }
  for (const f of t.heal) {
    const m = at(f);
    if (f.target === 'self') m.selfHeal ??= f;
    else m.allyHeal ??= f;
  }
  for (const f of t.cleanse) if (f.target !== 'self') at(f).cleanseAlly ??= f;
  for (const f of t.execute) at(f).execute ??= f;
  for (const f of t.antiHeal) at(f).antiHeal ??= f;
  for (const f of t.untargetable) at(f).untargetable ??= f;
  for (const f of t.slow) at(f).slow = true;
  return [...map.values()];
}

/** Moves available for the job: no base moves (gone by mid game). */
const battle = (ms: MoveInfo[]) => ms.filter((m) => m.slot !== 'move1' && m.slot !== 'move2');
const unite = (ms: MoveInfo[]) => ms.find((m) => m.slot === 'unite') ?? null;

/** Movement that needs an enemy (leaps or teleports TO a target) is an attack, not an escape. */
const toTarget =
  /\b(to|toward|towards|at|onto|on)\b (the |a |an )?(target|designated (enemy|opposing|opponent)|enemy|enemies|opposing|opponent)|latch|to them\b|if this attack hits/i;
const freeMove = (f: KitFact) => !toTarget.test(f.evidence);

/** Best way this moveset starts a fight (a move with CC, a dash or unstoppable). */
export function engageMove(ms: MoveInfo[]): MoveInfo | null {
  // Walls and zones (trap) keep people out: they are for defending, not for opening a fight.
  const opener = (c: HardCcFact) =>
    strength({ ...c, seconds: c.seconds === null ? null : Math.min(c.seconds, 1.75) }) *
    (c.kind === 'trap' ? 0.2 : 1);
  const score = (m: MoveInfo) =>
    (m.cc ? opener(m.cc) : 0) + (m.unstoppable ? 0.5 : 0) + (m.dash ? 0.4 : 0);
  const list = battle(ms)
    .filter((m) => m.slot !== 'unite' && score(m) > 0)
    .sort((a, b) => score(b) - score(a));
  return list[0] ?? null;
}

// ───────────────────────── Missions ─────────────────────────

function missionScores(p: DraftPokemon, set: Moveset): Record<Mission, number> {
  const ms = battle(movesOf(p, set));
  const cc = Math.min(1, set.axes.cc);
  const unst = ms.some((m) => m.unstoppable);
  const dash = ms.some((m) => m.dash);
  const allyHelp = ms.filter((m) => m.allyShield || m.allyHeal || m.cleanseAlly).length;
  const [jg, tank, sup, carry, bru] = p.roles as [number, number, number, number, number];
  const tough = p.stats.endurance / 5;
  return {
    engage:
      0.45 * cc + (unst ? 0.12 : 0) + (dash ? 0.1 : 0) + 0.15 * tough + 0.15 * tank + 0.08 * bru,
    front: 0.45 * tough + 0.25 * Math.min(1, set.axes.sustain) + 0.2 * tank + 0.1 * bru,
    damage:
      0.45 * (p.stats.offense / 5) +
      0.25 * Math.min(1, set.axes.burst) +
      0.3 * carry +
      0.1 * bru +
      0.08 * jg,
    peel: 0.3 * Math.min(1, allyHelp / 2) + 0.5 * sup + 0.12 * cc,
    secure:
      0.35 * Math.min(1, set.axes.secure) +
      0.45 * jg +
      0.1 * carry +
      (ms.some((m) => m.execute) ? 0.15 : 0),
  };
}

/** One mission per member, maximising the total (brute force, 5!). */
export function assignMissions(members: { id: string; set: number }[], data: DraftData): Mission[] {
  const s = members.map((m) => {
    const p = data.pokemon[m.id]!;
    return missionScores(p, p.sets[m.set] ?? p.sets[0]!);
  });
  let best = -Infinity;
  let out: Mission[] = [...MISSIONS];
  const used = new Array<boolean>(5).fill(false);
  const cur: Mission[] = [];
  const walk = (k: number, v: number) => {
    if (k === members.length) {
      if (v > best) {
        best = v;
        out = cur.slice();
      }
      return;
    }
    MISSIONS.forEach((m, i) => {
      if (used[i]) return;
      used[i] = true;
      cur.push(m);
      walk(k + 1, v + s[k]![m]);
      cur.pop();
      used[i] = false;
    });
  };
  walk(0, 0);
  return out;
}

// ───────────────────────── Team plan ─────────────────────────

export interface FightStep {
  who: string;
  mission: Mission;
  note: Note;
}
export interface TeamPlan {
  missions: Mission[];
  steps: FightStep[];
  /** How this team wins, from its strongest axes. */
  win: Note[];
  /** What it lacks, from its weakest axes. */
  weak: Note[];
}

const ccNote = (key: string, m: MoveInfo, params: Record<string, string | number> = {}): Note => ({
  key,
  src: 'kit',
  move: m.name,
  evidence: m.cc?.evidence ?? m.unstoppable?.evidence ?? m.dash?.evidence,
  params: {
    move: m.name,
    kind: m.cc ? `#cc:${m.cc.kind}` : '',
    secs: m.cc?.seconds ?? '',
    ...params,
  },
});

export function planTeam(
  team: Pick<TeamResult, 'members' | 'pct' | 'damage'>,
  data: DraftData,
): TeamPlan {
  const missions = assignMissions(team.members, data);
  const byMission = Object.fromEntries(missions.map((m, i) => [m, team.members[i]!])) as Record<
    Mission,
    TeamResult['members'][number]
  >;
  const info = (m: TeamResult['members'][number]) => {
    const p = data.pokemon[m.id]!;
    return battle(movesOf(p, p.sets[m.set] ?? p.sets[0]!));
  };
  const steps: FightStep[] = [];
  const push = (mission: Mission, note: Note) =>
    steps.push({ who: byMission[mission].id, mission, note });

  // 1. Open.
  const open = engageMove(info(byMission.engage));
  if (open?.cc)
    push('engage', ccNote(open.cc.delivery === 'targeted' ? 'step_open_lock' : 'step_open', open));
  else if (open)
    push('engage', {
      key: 'step_open_weak',
      src: 'kit',
      move: open.name,
      params: { move: open.name },
    });
  else push('engage', { key: 'step_open_none', src: 'principle' });

  // 2. Front line follows.
  const frontMove = info(byMission.front).find((m) => m.unstoppable || m.selfShield || m.selfHeal);
  push(
    'front',
    frontMove
      ? {
          key: 'step_front',
          src: 'kit',
          move: frontMove.name,
          evidence:
            frontMove.unstoppable?.evidence ??
            frontMove.selfShield?.evidence ??
            frontMove.selfHeal?.evidence,
          params: { move: frontMove.name, engage: `@${byMission.engage.id}` },
        }
      : {
          key: 'step_front_plain',
          src: 'principle',
          params: { engage: `@${byMission.engage.id}` },
        },
  );

  // 3. Damage.
  const dmgP = data.pokemon[byMission.damage.id]!;
  push('damage', {
    key: dmgP.range === 'Ranged' ? 'step_damage_ranged' : 'step_damage_melee',
    src: 'principle',
    params: { front: `@${byMission.front.id}`, engage: `@${byMission.engage.id}` },
  });

  // 4. Peel.
  const peelMove = info(byMission.peel).find((m) => m.allyShield || m.allyHeal || m.cleanseAlly);
  push(
    'peel',
    peelMove
      ? {
          key: 'step_peel',
          src: 'kit',
          move: peelMove.name,
          evidence:
            peelMove.allyShield?.evidence ??
            peelMove.allyHeal?.evidence ??
            peelMove.cleanseAlly?.evidence,
          params: { move: peelMove.name, damage: `@${byMission.damage.id}` },
        }
      : { key: 'step_peel_body', src: 'principle', params: { damage: `@${byMission.damage.id}` } },
  );

  // 5. Secure.
  const exec = info(byMission.secure).find((m) => m.execute);
  push(
    'secure',
    exec
      ? {
          key: 'step_secure_exec',
          src: 'kit',
          move: exec.name,
          evidence: exec.execute?.evidence,
          params: { move: exec.name },
        }
      : { key: 'step_secure', src: 'principle' },
  );

  const win: Note[] = [];
  const weak: Note[] = [];
  const sorted = (Object.entries(team.pct) as [keyof typeof team.pct, number][]).sort(
    (a, b) => b[1] - a[1],
  );
  for (const [axis, p] of sorted.slice(0, 2))
    if (p >= 60) win.push({ key: `win_${axis}`, src: 'data', params: { p } });
  if (!win.length) win.push({ key: 'win_balanced', src: 'data' });
  for (const [axis, p] of sorted.slice().reverse().slice(0, 2))
    if (p <= 30) weak.push({ key: `weak_${axis}`, src: 'data', params: { p } });
  if (team.damage.physical === 0 || team.damage.special === 0)
    weak.push({ key: 'weak_damage', src: 'data' });
  return { missions, steps, win, weak };
}

// ───────────────────────── Personal playbook ─────────────────────────

export interface Playbook {
  id: string;
  set: number;
  lane: Lane;
  mission: Mission;
  notes: Record<'job' | 'lane' | 'entry' | 'target' | 'unite' | 'avoid' | 'duo', Note[]>;
}

export function playbook(
  team: Pick<TeamResult, 'members' | 'pct' | 'damage' | 'synergies'>,
  memberId: string,
  data: DraftData,
  opts: { soloTop: boolean },
): Playbook {
  const i = team.members.findIndex((m) => m.id === memberId);
  const member = team.members[i]!;
  const p = data.pokemon[memberId]!;
  const set = p.sets[member.set] ?? p.sets[0]!;
  const plan = planTeam(team, data);
  const mission = plan.missions[i]!;
  const ms = battle(movesOf(p, set));
  const all = movesOf(p, set);
  const of = (m: Mission) => team.members[plan.missions.indexOf(m)]?.id;
  const other = (m: Mission) => (of(m) && of(m) !== memberId ? `@${of(m)}` : '');
  const uniteMove = unite(all);
  const notes: Playbook['notes'] = {
    job: [],
    lane: [],
    entry: [],
    target: [],
    unite: [],
    avoid: [],
    duo: [],
  };
  const add = (k: keyof Playbook['notes'], n: Note) => notes[k].push(n);
  const kit = (
    key: string,
    m: MoveInfo,
    evidence: string | undefined,
    params: Note['params'] = {},
  ): Note => ({
    key,
    src: 'kit',
    move: m.name,
    evidence,
    params: { move: m.name, ...params },
  });

  // Job.
  add('job', {
    key: `job_${mission}`,
    src: 'principle',
    params: { damage: other('damage') || `@${memberId}` },
  });

  // Lane.
  if (member.lane === 'top' && opts.soloTop) {
    add('lane', { key: 'lane_top_solo', src: 'principle' });
    add('lane', { key: 'lane_top_1v2', src: 'principle' });
  } else if (member.lane === 'jungle') add('lane', { key: 'lane_jungle', src: 'principle' });
  else
    add('lane', { key: member.lane === 'top' ? 'lane_duo_top' : 'lane_bottom', src: 'principle' });
  const [a, b] = set.unlock;
  if (a !== null && b !== null) {
    const [first, second] =
      a <= b
        ? [
            { l: a, m: set.moves[0] },
            { l: b, m: set.moves[1] },
          ]
        : [
            { l: b, m: set.moves[1] },
            { l: a, m: set.moves[0] },
          ];
    add('lane', {
      key: 'lane_unlocks',
      src: 'kit',
      params: {
        a: first!.l,
        m1: first!.m,
        b: second!.l,
        m2: second!.m,
        u: p.uniteLevel ?? '–',
      },
    });
  }
  if (p.earlyGame) add('lane', { key: `lane_early_${p.earlyGame}`, src: 'guide' });
  if (lateScaler(p)) add('lane', { key: 'lane_late', src: 'guide' });
  const sustain = ms.find((m) => m.selfHeal || m.selfShield);
  if (sustain)
    add(
      'lane',
      kit('lane_sustain', sustain, sustain.selfHeal?.evidence ?? sustain.selfShield?.evidence),
    );
  const escape = ms.find(
    (m) => m.slot !== 'unite' && ((m.dash && freeMove(m.dash)) || m.untargetable),
  );
  if (escape)
    add('lane', kit('lane_escape', escape, escape.dash?.evidence ?? escape.untargetable?.evidence));
  else if (member.lane === 'top') add('lane', { key: 'lane_no_escape', src: 'principle' });
  add('lane', { key: 'lane_regis', src: 'principle' });

  // Entry into teamfights.
  const open = engageMove(all);
  if (mission === 'engage') {
    if (open?.cc)
      add(
        'entry',
        kit(
          open.cc.delivery === 'targeted' ? 'entry_open_lock' : 'entry_open',
          open,
          open.cc.evidence,
          { kind: `#cc:${open.cc.kind}`, secs: open.cc.seconds ?? '' },
        ),
      );
    if (open?.unstoppable) add('entry', kit('entry_unstoppable', open, open.unstoppable.evidence));
    else if (open?.dash) add('entry', kit('entry_dash', open, open.dash.evidence));
    add('entry', { key: 'entry_wait_team', src: 'principle', params: { front: other('front') } });
  } else {
    add('entry', {
      key: 'entry_after',
      src: 'principle',
      params: { engage: other('engage') || other('front') },
    });
    const reach = ms.find(
      (m) => m.slot !== 'unite' && (m.unstoppable || m.dash) && (m.cc || m.unstoppable),
    );
    if (reach && p.range === 'Melee')
      add(
        'entry',
        kit(
          reach.unstoppable ? 'entry_reach_unst' : 'entry_reach',
          reach,
          reach.unstoppable?.evidence ?? reach.dash?.evidence,
        ),
      );
    if (mission === 'damage')
      add('entry', {
        key: p.range === 'Ranged' ? 'entry_range' : 'entry_melee_damage',
        src: 'principle',
        params: { front: other('front') },
      });
    if (mission === 'peel')
      add('entry', { key: 'entry_peel', src: 'principle', params: { damage: other('damage') } });
    if (mission === 'front')
      add('entry', { key: 'entry_front', src: 'principle', params: { damage: other('damage') } });
    if (mission === 'secure') add('entry', { key: 'entry_secure', src: 'principle' });
    const hold = ms.find(
      (m) => m.slot !== 'unite' && m.cc && strength(m.cc) >= 0.45 && m !== reach,
    );
    if (hold?.cc)
      add(
        'entry',
        kit('entry_cc', hold, hold.cc.evidence, {
          kind: `#cc:${hold.cc.kind}`,
          secs: hold.cc.seconds ?? '',
        }),
      );
  }

  // Targets.
  const exec = ms.find((m) => m.execute);
  if (exec) add('target', kit('target_execute', exec, exec.execute?.evidence));
  const lock = ms.find((m) => m.cc?.delivery === 'targeted');
  if (lock?.cc)
    add(
      'target',
      kit('target_lock', lock, lock.cc.evidence, {
        kind: `#cc:${lock.cc.kind}`,
        secs: lock.cc.seconds ?? '',
      }),
    );
  const anti = ms.find((m) => m.antiHeal);
  if (anti) add('target', kit('target_antiheal', anti, anti.antiHeal?.evidence));
  if (p.stats.mobility >= 3.5 && p.stats.offense >= 3.5)
    add('target', { key: 'target_dive', src: 'principle' });
  if (mission === 'peel') add('target', { key: 'target_peel', src: 'principle' });
  if (mission === 'front' || mission === 'engage')
    add('target', { key: 'target_front', src: 'principle' });
  if (!notes.target.length) add('target', { key: 'target_safe', src: 'principle' });

  // Unite Move.
  if (uniteMove) {
    add('unite', {
      key: 'unite_level',
      src: 'kit',
      move: uniteMove.name,
      params: { move: uniteMove.name, lv: p.uniteLevel ?? '–' },
    });
    if (uniteMove.cc)
      add(
        'unite',
        kit('unite_cc', uniteMove, uniteMove.cc.evidence, {
          kind: `#cc:${uniteMove.cc.kind}`,
          secs: uniteMove.cc.seconds ?? '',
        }),
      );
    if (uniteMove.execute)
      add('unite', kit('unite_execute', uniteMove, uniteMove.execute.evidence));
    if (uniteMove.unstoppable)
      add('unite', kit('unite_unstoppable', uniteMove, uniteMove.unstoppable.evidence));
    if (uniteMove.untargetable)
      add('unite', kit('unite_untargetable', uniteMove, uniteMove.untargetable.evidence));
    if (uniteMove.allyHeal || uniteMove.allyShield)
      add(
        'unite',
        kit(
          'unite_ally',
          uniteMove,
          uniteMove.allyHeal?.evidence ?? uniteMove.allyShield?.evidence,
        ),
      );
    if (uniteMove.selfHeal || uniteMove.selfShield)
      add(
        'unite',
        kit(
          'unite_self',
          uniteMove,
          uniteMove.selfHeal?.evidence ?? uniteMove.selfShield?.evidence,
        ),
      );
  }

  // Avoid.
  if (p.range === 'Melee' && p.stats.mobility <= 2.5 && !ms.some((m) => m.dash))
    add('avoid', { key: 'avoid_melee_immobile', src: 'principle' });
  if (p.range === 'Ranged' && p.stats.endurance <= 2)
    add('avoid', { key: 'avoid_squishy', src: 'principle' });
  if (
    !ms.some(
      (m) =>
        m.slot !== 'unite' && ((m.dash && freeMove(m.dash)) || m.untargetable || m.unstoppable),
    )
  )
    add('avoid', { key: 'avoid_no_escape', src: 'kit', params: {} });
  if (open?.cc && mission === 'engage')
    add('avoid', { key: 'avoid_spend_cc', src: 'principle', params: { move: open.name } });
  if (lateScaler(p)) add('avoid', { key: 'avoid_early_fight', src: 'guide' });
  if (!notes.avoid.length) add('avoid', { key: 'avoid_plain', src: 'principle' });

  // Duos: what pros pair it with inside this team, and the CC chain.
  for (const s of team.synergies.filter((x) => x.a === memberId || x.b === memberId).slice(0, 2)) {
    const mate = s.a === memberId ? s.b : s.a;
    add('duo', {
      key: 'duo_pros',
      src: 'data',
      params: { mate: `@${mate}`, lift: s.lift, n: s.games },
    });
  }
  const ccMate = team.members.find((m) => m.id !== memberId && m.id === of('engage'));
  if (ccMate && mission !== 'engage') {
    const em = engageMove(
      movesOf(
        data.pokemon[ccMate.id]!,
        data.pokemon[ccMate.id]!.sets[ccMate.set] ?? data.pokemon[ccMate.id]!.sets[0]!,
      ),
    );
    if (em?.cc)
      add('duo', {
        key: 'duo_chain',
        src: 'kit',
        move: em.name,
        evidence: em.cc.evidence,
        params: {
          mate: `@${ccMate.id}`,
          move: em.name,
          kind: `#cc:${em.cc.kind}`,
          secs: em.cc.seconds ?? '',
        },
      });
  }
  return { id: memberId, set: member.set, lane: member.lane, mission, notes };
}

/** Best moveset index for a lone top, or 0. */
export const bestTopSet = (id: string, data: DraftData): number => soloTop(id, data)?.set ?? 0;
