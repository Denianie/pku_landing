import { seeded } from './blizzard';
import { PROP_HIT, PROPS } from './xmas';

/**
 * How the winter props move (pure: no DOM, no images). Every frame it turns the scene's clock, wind
 * and pointer into poses that `components/hero/propsCanvas.ts` draws with the sculpted sprites:
 *
 *  - snowman: breathes, blinks, looks around (often at the Pokémon on the podium) and at the pointer,
 *    waves a mitten now and then; its scarf and the cap's bobble ride the wind;
 *  - reindeer: looks at the stage, at the visitor and at the pointer, lowers its head to sniff the
 *    snow, flicks its ears and tail; its breath steams;
 *  - firs: bend with each gust and shake on a tap;
 *  - a tap: a hop with squash and stretch and happy closed eyes; GENERAR (`cheer`): everyone hops
 *    and the snowman throws both arms up.
 */

export interface FigurePose {
  /** Hop height (design px, ≥ 0) and squash/stretch from the foot. */
  hop: number;
  sx: number;
  sy: number;
  /** Lean of the whole figure (radians). */
  lean: number;
  /** Head turn (radians, positive: to the visitor's right). */
  look: number;
  shut: boolean;
}
export interface SnowmanPose extends FigurePose {
  /** Arms raised from rest (radians, positive up). */
  armL: number;
  armR: number;
  /** How far the wind lifts the scarf's tail (radians) and the phase of its ripple. */
  scarf: number;
  ripple: number;
  bobble: number;
}
export interface ReindeerPose extends FigurePose {
  /** 0 head up … 1 nose to the snow. */
  dip: number;
  /** Flicks (radians). */
  earL: number;
  earR: number;
  tail: number;
  /** Seconds since its last breath came out. */
  breath: number;
}
export interface PropsPose {
  snowman: SnowmanPose;
  reindeer: ReindeerPose;
  /** Sideways bend of each fir's top (design px at scale 1). */
  firs: number[];
}

export interface PropsActor {
  /** t: seconds on the scene's clock; wind in px/s; pointer in design px (null when away). */
  update(
    t: number,
    dt: number,
    wind: number,
    pointer: { x: number; y: number } | null,
    narrow: boolean,
  ): PropsPose;
  /** A tap at a design point: true when it hit a prop (which hops or shakes). */
  tap(x: number, y: number, narrow: boolean): boolean;
  cheer(): void;
}

/** The head turns the sprites cover and the step between them (scripts/build-xmas-props.ts). */
export const LOOK = { snowman: [-0.66, 0.66], reindeer: [-0.8, 0.2] } as const;
export const LOOK_STEP = { snowman: 0.066, reindeer: 0.05 } as const;
/** Gazes rest on a turn that has its own sprite: between two, the face would be a blend of both. */
const onSprite = (look: number, step: number) => Math.round(look / step) * step;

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

export function createPropsActor(seed = 1225): PropsActor {
  const rnd = seeded(seed);
  const pick = (list: readonly number[]) => list[Math.floor(rnd() * list.length)]!;

  const hops = { snowman: -99, reindeer: -99 };
  const heights = { snowman: 0, reindeer: 0 };
  let cheerAt = -99;
  let now = 0;

  const manLook = spring(-0.2, 5.5);
  const deerLook = spring(0, 5);
  let manGaze = -0.2;
  let deerGaze = 0;
  const manLooks = habit(rnd, 1.2, 2.4, 3.2);
  const deerLooks = habit(rnd, 1.8, 2.2, 3);
  const manBlink = habit(rnd, 1, 2.2, 3.4);
  const deerBlink = habit(rnd, 1.6, 2, 3.2);
  const wave = habit(rnd, 3, 7, 5);
  const sniff = habit(rnd, 5, 8, 6);
  const earL = habit(rnd, 2, 2.6, 4);
  const earR = habit(rnd, 3, 3.1, 4);
  const tail = habit(rnd, 1.5, 2, 3.5);
  const breath = habit(rnd, 0.8, 3.2, 0.6);
  let bobble = 0;
  let bobbleV = 0;
  let ripple = 0;
  let scarf = 0.12;
  const bends: number[] = PROPS.firs.map(() => 0);
  const shakes: number[] = PROPS.firs.map(() => -99);

  const spotOf = (narrow: boolean) => (narrow ? PROPS.snowman.narrow : PROPS.snowman);

  return {
    update(t, dt, wind, pointer, narrow) {
      now = t;
      const cheering = t - cheerAt;

      // ── snowman
      const at = spotOf(narrow);
      if (manLooks.since(t) === 0) {
        const next = pick([-0.55, -0.44, -0.22, 0, 0, 0.33]);
        if (Math.abs(next - manGaze) > 0.35) manBlink.begin(t); // one blinks as one looks away
        manGaze = next;
      }
      const manGoal = pointer
        ? clamp((pointer.x - at.x) / 420, -1, 1) * LOOK.snowman[1]
        : cheering < 1.6
          ? 0
          : manGaze;
      const hs = t - hops.snowman;
      const hp = hopPose(hs, heights.snowman);
      const happy = (hs > 0 && hs < 0.95) || (cheering > 0.2 && cheering < 1.5);
      const look = clamp(manLook(onSprite(manGoal, LOOK_STEP.snowman), dt), ...LOOK.snowman);
      const w = wave.since(t);
      const lift = w >= 0 && w < 1.9 ? ease(w / 0.28) * ease((1.9 - w) / 0.35) : 0;
      const up = cheering < 1.7 ? ease(cheering / 0.2) * ease((1.7 - cheering) / 0.4) : 0;
      const air = hp.hop / 60;
      const step = Math.min(dt, 0.03);
      const windy = clamp(0.1 + wind * 0.0042, 0.05, 0.95);
      scarf += (windy + hp.hop * 0.006 - scarf) * Math.min(1, dt * 3.5);
      ripple += dt * (4 + wind / 26);
      const pull = clamp((wind - 50) * 0.0012, -0.1, 0.3) - look * 0.12;
      const kick = hs > 0.1 && hs < 0.2 ? 14 : 0;
      bobbleV += ((pull - bobble) * 160 - bobbleV * 7 - kick) * step;
      bobble = clamp(bobble + bobbleV * step, -0.5, 0.5);
      const snowman: SnowmanPose = {
        hop: hp.hop,
        sx: hp.sx * (1 - 0.005 * Math.sin(t * 1.7)),
        sy: hp.sy * (1 + 0.009 * Math.sin(t * 1.7)),
        lean: 0.012 * Math.sin(t * 0.9) + look * 0.03 + clamp((wind - 60) * 0.00012, 0, 0.03),
        look,
        shut: happy || manBlink.since(t) < 0.13,
        armL:
          0.06 * Math.sin(t * 1.1 + 1) + air * 0.9 + up * (1.75 + 0.2 * Math.sin(cheering * 17)),
        // (it rests up: it waves outwards, clear of the cap's tip)
        armR:
          0.04 * Math.sin(t * 1.3) +
          lift * (-0.16 + 0.22 * Math.sin(w * 11)) +
          up * (-0.12 + 0.2 * Math.sin(cheering * 17 + 1.4)),
        scarf,
        ripple,
        bobble,
      };

      // ── reindeer
      const deer = PROPS.reindeer;
      if (deerLooks.since(t) === 0) {
        const next = pick([0, 0, 0.1, -0.4, -0.6, -0.7]);
        if (Math.abs(next - deerGaze) > 0.3) deerBlink.begin(t);
        deerGaze = next;
      }
      const sniffing = sniff.since(t);
      const s = cheering < 2 ? 99 : sniffing;
      // down, nose in the snow with little nods, and up again
      const down = s < 3.4 ? ease(s / 0.7) * ease((3.4 - s) / 0.75) : 0;
      const nod = down > 0.95 ? 0.006 * Math.sin(t * 13) : 0;
      const deerGoal =
        down > 0.01 || s < 0.4
          ? 0
          : pointer
            ? clamp((pointer.x - deer.x - 60) / 600, -1, 1) * 0.5 - 0.3
            : cheering < 1.6
              ? -0.55
              : deerGaze;
      const hd = t - hops.reindeer;
      const hpd = hopPose(hd, heights.reindeer);
      const turn = clamp(deerLook(onSprite(deerGoal, LOOK_STEP.reindeer), dt), ...LOOK.reindeer);
      const flick = (since: number, time: number, size: number, beats: number) =>
        since >= 0 && since < time
          ? Math.sin((since / time) * Math.PI * beats) * size * (1 - since / time)
          : 0;
      const reindeer: ReindeerPose = {
        hop: hpd.hop,
        sx: hpd.sx * (1 - 0.004 * Math.sin(t * 1.5 + 2)),
        sy: hpd.sy * (1 + 0.008 * Math.sin(t * 1.5 + 2)),
        lean: 0.006 * Math.sin(t * 0.7) - hpd.hop * 0.0012 + nod,
        look: turn,
        // the neck only goes down once the head faces forward
        dip: clamp(down * (1 - clamp(Math.abs(turn) * 5 - 0.3, 0, 1)), 0, 1),
        shut:
          (hd > 0 && hd < 0.85) || (cheering > 0.2 && cheering < 1.3) || deerBlink.since(t) < 0.13,
        earL: flick(earL.since(t), 0.5, 0.55, 5) - hpd.hop * 0.012,
        earR: flick(earR.since(t), 0.5, 0.5, 5) + hpd.hop * 0.012,
        tail: flick(tail.since(t), 0.6, 0.5, 6),
        breath: breath.since(t),
      };

      // ── firs: they follow the gusts with some lag
      const firs = bends.map((b, i) => {
        const goal = (wind - 34) * 0.075 + Math.sin(t * 1.2 + i * 1.7) * 1.1;
        bends[i] = b + (goal - b) * Math.min(1, dt * 2.2);
        const since = t - shakes[i]!;
        const shake =
          since >= 0 && since < 1.4 ? Math.sin(since * 21) * 13 * Math.exp(-since * 3.4) : 0;
        return bends[i]! + shake;
      });
      return { snowman, reindeer, firs };
    },

    tap(x, y, narrow) {
      const hit = (s: { x: number; y: number; k: number }, h: { cy: number; r: number }) =>
        Math.hypot(x - s.x, y - (s.y + h.cy * s.k)) < h.r * s.k;
      if (hit(spotOf(narrow), PROP_HIT.snowman)) {
        hops.snowman = now;
        heights.snowman = 24;
        wave.begin(now + 0.25);
        return true;
      }
      if (narrow) return false;
      if (hit(PROPS.reindeer, PROP_HIT.reindeer)) {
        hops.reindeer = now;
        heights.reindeer = 28;
        tail.begin(now);
        earL.begin(now + 0.1);
        return true;
      }
      const i = PROPS.firs.findIndex((s) => hit(s, PROP_HIT.fir));
      if (i >= 0) shakes[i] = now;
      return i >= 0;
    },

    cheer() {
      cheerAt = now;
      hops.reindeer = now + 0.05;
      heights.reindeer = 32;
      hops.snowman = now + 0.25;
      heights.snowman = 28;
      tail.begin(now);
      shakes.forEach((_, i) => (shakes[i] = now + 0.1 * i));
    },
  };
}
