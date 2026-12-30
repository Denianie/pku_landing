import { PROP_HIT, PROPS, type PropName } from './newyear';
import { seeded } from './random';

/**
 * How the New Year's props move (pure: no DOM, no images). Every frame it turns the scene's clock and
 * pointer into poses that `components/hero/partyCanvas.ts` draws with the sculpted sprites:
 *
 *  - clock: breathes, blinks, looks around (often at the Pokémon on the podium) and at the pointer and
 *    waves now and then; it rings with every beat of the countdown and for a while at midnight;
 *  - cannon: waits; when it fires, the barrel kicks back and the wheels roll;
 *  - volcano: throws its fountain of sparks now and then;
 *  - suitcase: gives a little hop now and then, eager to travel;
 *  - a tap: the clock rings, the cannon fires, the volcano erupts, the suitcase hops; GENERAR
 *    (`cheer`) and midnight: everything at once.
 */
export interface ClockPose {
  hop: number;
  sx: number;
  sy: number;
  lean: number;
  /** Turn of its case (radians, positive: to the visitor's right). */
  look: number;
  shut: boolean;
  /** Arms turned about the shoulders (radians, positive up). */
  armL: number;
  armR: number;
  /** Minutes before twelve its hands show. */
  left: number;
  /** 0–1: the bells are ringing. */
  ring: number;
}
export interface CannonPose {
  /** How far the barrel has kicked back (its own units) and how much it swells. */
  recoil: number;
  swell: number;
  /** How far it has rolled back (radians of its wheels). */
  roll: number;
  /** Seconds since it last fired. */
  fired: number;
}
export interface PartyPose {
  clock: ClockPose;
  cannon: CannonPose;
  /** How strongly the volcano is throwing sparks, 0–1. */
  volcano: number;
  suitcase: { hop: number; sx: number; sy: number; lean: number };
}
export interface PartyActor {
  update(
    t: number,
    dt: number,
    pointer: { x: number; y: number } | null,
    narrow: boolean,
  ): PartyPose;
  /** A tap at a design point: the prop it hit, if any. */
  tap(x: number, y: number, narrow: boolean): PropName | null;
  /** Fires the cannon (the scene throws the confetti). */
  fire(): void;
  cheer(): void;
  /** A beat of the countdown. */
  beat(): void;
  /** Minutes before twelve on the clock (0 once it is midnight). */
  setTime(left: number): void;
}

/** The turns the clock's sprites cover and the step between them (scripts/build-party.ts). */
export const LOOK = [-0.6, 0.6] as const;
export const LOOK_STEP = 0.075;
/** Gazes rest on a turn that has its own sprite: between two, the face would be a blend of both. */
const onSprite = (look: number) => Math.round(look / LOOK_STEP) * LOOK_STEP;

export const HOP_TIME = 0.55;
/** Height and squash of a hop `since` seconds after it started (crouch, arc, landing, settling). */
export function hopPose(since: number, height: number): { hop: number; sx: number; sy: number } {
  if (since < 0) return { hop: 0, sx: 1, sy: 1 };
  if (since < 0.1) {
    const k = since / 0.1;
    return { hop: 0, sx: 1 + 0.07 * k, sy: 1 - 0.1 * k };
  }
  const p = (since - 0.1) / HOP_TIME;
  if (p < 1) {
    const stretch = 0.05 * Math.sin(p * Math.PI);
    return { hop: height * 4 * p * (1 - p), sx: 1 - stretch, sy: 1 + stretch };
  }
  const q = (p - 1) * HOP_TIME;
  if (q < 0.4) {
    const k = Math.exp(-q * 12) * Math.cos(q * 26);
    return { hop: 0, sx: 1 + 0.09 * k, sy: 1 - 0.11 * k };
  }
  return { hop: 0, sx: 1, sy: 1 };
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const ease = (v: number) => {
  const t = clamp(v, 0, 1);
  return t * t * (3 - 2 * t);
};
/** A critically damped spring: eases to its goal without overshooting, whatever the frame rate. */
const spring = (value: number, stiffness: number) => {
  let v = 0;
  return (goal: number, dt: number) => {
    const n = Math.max(1, Math.ceil(dt / 0.02));
    const h = dt / n;
    for (let i = 0; i < n; i++) {
      v += ((goal - value) * stiffness * stiffness - 2 * stiffness * v) * h;
      value += v * h;
    }
    return value;
  };
};
/** Something that happens now and then: `since(t)` is the time since it last began. */
const habit = (rnd: () => number, first: number, every: number, spread: number) => {
  let at = -99;
  let next = first + rnd() * spread * 0.5;
  const begin = (t: number) => {
    at = t;
    next = t + every + rnd() * spread;
  };
  return {
    since(t: number) {
      if (t >= next) begin(t);
      return t - at;
    },
    begin,
  };
};

export function createPartyActor(seed = 2027): PartyActor {
  const rnd = seeded(seed);
  const pick = (list: readonly number[]) => list[Math.floor(rnd() * list.length)]!;
  let now = 0;
  let cheerAt = -99;
  let beatAt = -99;
  let firedAt = -99;
  let ringAt = -99;
  let ringFor = 0;
  let left = 0;
  const hop = { at: -99, height: 0 };
  const jump = { at: -99, height: 0 };
  let gaze = -0.3;
  const turn = spring(-0.3, 5.5);
  const looks = habit(rnd, 1.2, 2.6, 3.4);
  const blinks = habit(rnd, 1, 2.3, 3.4);
  const waves = habit(rnd, 3, 7, 5);
  const erupts = habit(rnd, 2.4, 9, 5);
  const eager = habit(rnd, 6, 11, 7);
  const ringOut = (seconds: number) => {
    ringAt = now;
    ringFor = seconds;
  };

  return {
    update(t, dt, pointer, narrow) {
      now = t;
      const spot = narrow ? PROPS.clock.narrow : PROPS.clock;
      const cheering = t - cheerAt;
      const beaten = t - beatAt;

      // ── the clock
      if (looks.since(t) === 0) {
        const next = pick([-0.525, -0.45, -0.3, 0, 0, 0.3]);
        if (Math.abs(next - gaze) > 0.35) blinks.begin(t); // one blinks as one looks away
        gaze = next;
      }
      const busy = cheering < 1.9 || beaten < 1;
      const goal = busy ? 0 : pointer ? clamp((pointer.x - spot.x) / 420, -1, 1) * LOOK[1] : gaze;
      const h = hopPose(t - hop.at, hop.height);
      const rung = t - ringAt;
      const ring = rung < ringFor ? ease((ringFor - rung) / 0.3) : 0;
      const w = waves.since(t);
      const lift = w >= 0 && w < 1.9 ? ease(w / 0.28) * ease((1.9 - w) / 0.35) : 0;
      const up = cheering < 1.9 ? ease(cheering / 0.18) * ease((1.9 - cheering) / 0.4) : 0;
      const tick = beaten < 0.35 ? Math.exp(-beaten / 0.08) : 0;
      const clock: ClockPose = {
        hop: h.hop,
        sx: h.sx * (1 - 0.005 * Math.sin(t * 1.7) + 0.05 * tick),
        sy: h.sy * (1 + 0.009 * Math.sin(t * 1.7) - 0.07 * tick),
        lean: 0.014 * Math.sin(t * 0.9) + 0.055 * ring * Math.sin(t * 78),
        look: clamp(turn(onSprite(goal), dt), ...LOOK),
        shut: (cheering > 0.2 && cheering < 1.7) || blinks.since(t) < 0.13,
        armL: 0.06 * Math.sin(t * 1.1 + 1) + h.hop * 0.012 + up * (2.05 + 0.2 * Math.sin(t * 17)),
        // (it rests up: it waves)
        armR:
          0.04 * Math.sin(t * 1.3) +
          lift * (-0.12 + 0.26 * Math.sin(w * 11)) +
          up * 0.2 * Math.sin(t * 17 + 1.4),
        left,
        ring,
      };

      // ── the cannon
      const fired = t - firedAt;
      const kick = fired < 0.06 ? fired / 0.06 : Math.exp(-(fired - 0.06) / 0.16);
      const back = fired < 0.12 ? ease(fired / 0.12) : 1 - ease((fired - 0.25) / 0.9);
      const cannon: CannonPose = {
        recoil:
          fired < 3 ? 13 * kick * (0.55 + 0.45 * Math.cos(Math.max(0, fired - 0.06) * 24)) : 0,
        swell: fired < 0.5 ? 0.1 * Math.exp(-fired / 0.07) : 0,
        roll: fired < 3 ? -0.42 * back : 0,
        fired,
      };

      // ── the volcano: a couple of seconds of sparks, now and then
      const e = erupts.since(t);
      const volcano = e < 2.6 ? ease(e / 0.3) * ease((2.6 - e) / 0.8) : 0;

      if (eager.since(t) === 0 && t - jump.at > 2) Object.assign(jump, { at: t, height: 9 });
      const j = hopPose(t - jump.at, jump.height);
      return {
        clock,
        cannon,
        volcano,
        suitcase: { ...j, lean: j.hop * 0.004 * Math.sin((t - jump.at) * 9) },
      };
    },

    tap(x, y, narrow) {
      for (const name of ['clock', 'cannon', 'volcano', 'suitcase'] as const) {
        const p = narrow ? PROPS[name].narrow : PROPS[name];
        if (!p) continue;
        const { cy, r } = PROP_HIT[name];
        if (Math.hypot(x - p.x, y - (p.y + cy * p.k)) >= r * p.k) continue;
        if (name === 'clock') {
          Object.assign(hop, { at: now, height: 20 });
          ringOut(0.9);
          waves.begin(now + 0.2);
        } else if (name === 'cannon') firedAt = now;
        else if (name === 'volcano') erupts.begin(now);
        else Object.assign(jump, { at: now, height: 26 });
        return name;
      }
      return null;
    },
    fire() {
      firedAt = now;
    },
    cheer() {
      cheerAt = now;
      firedAt = now;
      ringOut(1.5);
      erupts.begin(now + 0.1);
      Object.assign(hop, { at: now + 0.05, height: 26 });
      Object.assign(jump, { at: now + 0.2, height: 22 });
    },
    beat() {
      beatAt = now;
      ringOut(0.28);
      Object.assign(jump, { at: now, height: 7 });
    },
    setTime(m) {
      left = m;
    },
  };
}
