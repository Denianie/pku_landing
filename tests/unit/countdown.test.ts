/**
 * Midnight (features/hero/countdown.ts, 2026-12-30): its timeline, the rise of the four Pokémon into the
 * arch (features/hero/newyear.ts) and how the props move (partyPose.ts).
 */
import { describe, expect, it } from 'vitest';
import {
  BEATS,
  COMPLETE,
  END,
  archPose,
  countAt,
  digitPose,
  freshVisit,
  liftsAt,
  minutesLeft,
  nightAt,
  startOf,
  subjectPose,
} from '@/features/hero/countdown';
import { PROPS } from '@/features/hero/newyear';
import {
  HOP_TIME,
  LOOK,
  createPartyActor,
  hopPose,
  type PartyPose,
} from '@/features/hero/partyPose';

describe('the countdown', () => {
  it('waits for the night, says 3, 2, 1 and nothing after midnight', () => {
    expect(nightAt(0)).toBe(0);
    expect(nightAt(BEATS.first)).toBe(1);
    expect(countAt(BEATS.first - 0.01)).toBeNull();
    expect([0.1, 1.1, 2.1].map((q) => countAt(BEATS.first + q * BEATS.beat)!.digit)).toEqual([
      3, 2, 1,
    ]);
    expect(countAt(BEATS.midnight)).toBeNull();
    expect(BEATS.midnight).toBeCloseTo(BEATS.first + 3 * BEATS.beat);
  });
  it('each digit lands full size, can be read for half a second and leaves', () => {
    expect(digitPose(0).alpha).toBe(0);
    let seen = 0;
    for (let k = 0; k < 1; k += 0.01) {
      const { scale, alpha } = digitPose(k);
      expect(scale).toBeLessThan(1.7);
      if (alpha === 1 && Math.abs(scale - 1) < 0.15) seen += 0.01 * BEATS.beat;
    }
    expect(seen).toBeGreaterThan(0.45);
    expect(digitPose(1).alpha).toBe(0);
  });
  it('the clock’s hand jumps a minute a beat and is at twelve at midnight', () => {
    expect(minutesLeft(0)).toBe(3);
    expect(minutesLeft(BEATS.first + 1.5 * BEATS.beat)).toBeCloseTo(2, 2);
    expect(minutesLeft(BEATS.first + 2.5 * BEATS.beat)).toBeCloseTo(1, 2);
    expect(minutesLeft(BEATS.midnight + 0.5)).toBeCloseTo(0, 2);
  });
  it('never strobes: beats are nearly a second apart (WCAG 2.3.1)', () => {
    expect(BEATS.beat).toBeGreaterThan(1 / 3);
  });
  it('is over in less than eight seconds, after the year is complete', () => {
    expect(COMPLETE).toBeLessThan(END);
    expect(END).toBeLessThan(8);
    expect(startOf(0)).toBeGreaterThan(BEATS.midnight);
  });
});

describe('the Pokémon', () => {
  it('each ends in its place in the arch, upright, its own size, under its balloon', () => {
    for (let k = 0; k < 4; k++)
      for (const side of [-1, 1]) {
        const p = archPose(END, k, side);
        expect(p.across).toBeCloseTo(1, 5);
        expect(p.up).toBeCloseTo(1, 5);
        expect(p.balloon).toBe(1);
        for (const v of [p.rot, p.dy]) expect(Math.abs(v)).toBeLessThan(0.05);
        for (const v of [p.sx, p.sy]) expect(Math.abs(v - 1)).toBeLessThan(0.005);
      }
    const s = subjectPose(END);
    expect([s.across, s.up]).toEqual([0, 0]);
    expect(Math.abs(s.dy)).toBeLessThan(0.01);
    expect(Math.abs(s.sy - 1)).toBeLessThan(0.005);
  });
  it('nobody leaves the ground for good before their balloon is blown up', () => {
    for (let k = 0; k < 4; k++)
      for (let t = 0; t < liftsAt(k); t += 1 / 60) {
        const p = archPose(t, k, 1);
        expect(p.up).toBe(0);
        if (t < startOf(k)) expect(p.balloon).toBe(0);
      }
  });
  it('move without jumps from one frame to the next', () => {
    for (let k = 0; k < 4; k++) {
      let last = archPose(0, k, -1);
      for (let t = 1 / 60; t < END; t += 1 / 60) {
        const p = archPose(t, k, -1);
        expect(Math.abs(p.up - last.up)).toBeLessThan(0.09);
        expect(Math.abs(p.dy - last.dy)).toBeLessThan(6);
        expect(Math.abs(p.rot - last.rot)).toBeLessThan(4);
        last = p;
      }
    }
    let last = subjectPose(0);
    for (let t = 1 / 60; t < END; t += 1 / 60) {
      const p = subjectPose(t);
      expect(Math.abs(p.dy - last.dy)).toBeLessThan(10);
      last = p;
    }
  });
});

describe('a visit', () => {
  it('coming back from another page of the site finds the party already going', () => {
    const home = 'https://example.test';
    expect(freshVisit('navigate', '', home)).toBe(true);
    expect(freshVisit('navigate', 'https://search.test/', home)).toBe(true);
    expect(freshVisit('reload', `${home}/draft/`, home)).toBe(true);
    expect(freshVisit('navigate', `${home}/draft/`, home)).toBe(false);
    expect(freshVisit('back_forward', '', home)).toBe(false);
  });
});

describe('the props', () => {
  const run = (
    actor: ReturnType<typeof createPartyActor>,
    from: number,
    seconds: number,
    pointer: { x: number; y: number } | null = null,
  ) => {
    const out: PartyPose[] = [];
    for (let t = from; t < from + seconds; t += 1 / 60)
      out.push(actor.update(t, 1 / 60, pointer, false));
    return out;
  };
  it('a hop crouches, rises to its height and lands back at rest', () => {
    expect(hopPose(-1, 30)).toEqual({ hop: 0, sx: 1, sy: 1 });
    expect(hopPose(0.1 - 1e-6, 30).sy).toBeLessThan(0.92);
    expect(hopPose(0.1 + HOP_TIME / 2, 30).hop).toBeCloseTo(30);
    expect(hopPose(2, 30)).toEqual({ hop: 0, sx: 1, sy: 1 });
  });
  it('on their own, live inside what the sprites cover', () => {
    const poses = run(createPartyActor(), 0, 60);
    for (const { clock, cannon, volcano } of poses) {
      expect(clock.look).toBeGreaterThanOrEqual(LOOK[0]);
      expect(clock.look).toBeLessThanOrEqual(LOOK[1]);
      expect(cannon.recoil).toBe(0); // it only fires when somebody fires it
      expect(volcano).toBeGreaterThanOrEqual(0);
      expect(volcano).toBeLessThanOrEqual(1);
    }
    expect(poses.some((p) => p.clock.shut)).toBe(true);
    expect(poses.some((p) => p.volcano > 0.9)).toBe(true);
    expect(poses.some((p) => p.suitcase.hop > 4)).toBe(true);
    const still = poses.filter((p) => p.volcano === 0).length / poses.length;
    expect(still).toBeGreaterThan(0.6); // sparks now and then, not all the time
  });
  it('the clock looks at the pointer', () => {
    const { x } = PROPS.clock;
    expect(run(createPartyActor(), 0, 2, { x: x - 500, y: 400 }).at(-1)!.clock.look).toBeLessThan(
      -0.5,
    );
    expect(
      run(createPartyActor(), 0, 2, { x: x + 500, y: 400 }).at(-1)!.clock.look,
    ).toBeGreaterThan(0.5);
  });
  it('answer a tap: the clock rings, the cannon kicks, the suitcase hops', () => {
    const actor = createPartyActor();
    run(actor, 0, 1);
    const at = (name: 'clock' | 'cannon' | 'suitcase') => {
      const p = PROPS[name];
      return actor.tap(p.x, p.y - 45 * p.k, false);
    };
    expect(at('clock')).toBe('clock');
    expect(at('cannon')).toBe('cannon');
    expect(at('suitcase')).toBe('suitcase');
    expect(actor.tap(720, 300, false)).toBeNull();
    const poses = run(actor, 1, 0.8);
    expect(Math.max(...poses.map((p) => p.clock.ring))).toBeGreaterThan(0.9);
    expect(Math.max(...poses.map((p) => p.cannon.recoil))).toBeGreaterThan(8);
    expect(Math.max(...poses.map((p) => p.suitcase.hop))).toBeGreaterThan(20);
  });
  it('GENERAR and midnight set everything off, and it calms down', () => {
    const actor = createPartyActor();
    run(actor, 0, 1);
    actor.cheer();
    const poses = run(actor, 1, 1.2);
    expect(Math.max(...poses.map((p) => p.clock.armL))).toBeGreaterThan(1.8);
    expect(poses.some((p) => p.clock.shut && p.volcano > 0.5)).toBe(true);
    const after = run(actor, 2.2, 4).at(-1)!;
    expect(after.clock.ring).toBe(0);
    expect(after.cannon.recoil).toBe(0);
  });
  it('its hands show the time it is told', () => {
    const actor = createPartyActor();
    actor.setTime(2);
    expect(actor.update(0, 0, null, false).clock.left).toBe(2);
  });
});
