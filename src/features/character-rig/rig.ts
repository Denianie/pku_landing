import { SecondOrder, spring, type SpringParams } from './dynamics';
import { MOVES, sampleMove, type MoveName } from './moves';
import { clampPose, restPose, type Pose } from './pose';
import { STATES, blendSpec, type RigState, type StateSpec } from './states';

/**
 * One character's animation brain. Every frame it layers, in this order:
 *
 *   state base pose (cross-faded)          posture of the current behaviour
 * + breathing, posture drift, micro-noise  "never perfectly still"
 * + gaze (target + random glances)         eyes lead, head follows, torso follows the head
 * + reactions (moves.ts)                   anticipation → snap → hold → settle
 * → springs per body part                  head fast, torso slow, ears/hair slower and wobbly
 * + follow-through                         the top lags behind fast body motion (overlapping action)
 *
 * and returns a Pose for the lattice. Time comes in as dt (seconds), so it is frame-rate
 * independent, can be paused, slowed down or fast-forwarded. Pure TS, no DOM.
 */

export interface RigToggles {
  breath: boolean;
  sway: boolean;
  micro: boolean;
  gaze: boolean;
  blink: boolean;
  reactions: boolean;
  tipsy: boolean;
  followThrough: boolean;
  squash: boolean;
}

export interface RigSprings {
  /** turn, nod — the head leads. */
  head: SpringParams;
  /** lean, bend, x — the torso follows. */
  body: SpringParams;
  /** squash & stretch — bouncy flesh. */
  squash: SpringParams;
  /** follow-through of ears / hair / tails. */
  hair: SpringParams;
}

export interface RigSettings {
  /** 0…2 multiplier of every procedural amplitude and reaction. */
  intensity: number;
  toggles: RigToggles;
  springs: RigSprings;
  /** Bumped whenever springs change, so rigs re-read them. */
  version: number;
}

export const defaultSettings = (): RigSettings => ({
  intensity: 1,
  toggles: {
    breath: true,
    sway: true,
    micro: true,
    gaze: true,
    blink: true,
    reactions: true,
    tipsy: true,
    followThrough: true,
    squash: true,
  },
  springs: {
    head: spring(3.1, 0.72, 0),
    body: spring(1.55, 0.42, 0),
    squash: spring(4.6, 0.34, 1),
    hair: spring(2.3, 0.2, 0),
  },
  version: 0,
});

/* ───────── deterministic randomness (per actor seed) ───────── */

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hash1(i: number, seed: number): number {
  let x = Math.imul((i | 0) ^ seed, 0x27d4eb2d);
  x ^= x >>> 15;
  x = Math.imul(x, 0x85ebca6b);
  x ^= x >>> 13;
  return ((x >>> 0) / 4294967295) * 2 - 1;
}

/** Smooth 1-D value noise in −1…1 (two octaves). */
export function noise(t: number, seed: number): number {
  const layer = (x: number, s: number) => {
    const i = Math.floor(x);
    const f = x - i;
    const e = f * f * (3 - 2 * f);
    return hash1(i, s) + (hash1(i + 1, s) - hash1(i, s)) * e;
  };
  return layer(t, seed) * 0.68 + layer(t * 2.13 + 17.3, seed ^ 0x9e3779b9) * 0.32;
}

/* ───────── the rig ───────── */

interface ActiveMove {
  name: MoveName;
  t: number;
  gain: number;
  dir: number;
  phase: number;
  /** While delayed, hold the first key (e.g. squashed under the glass until it lifts). */
  hold: boolean;
}

const FADE = 0.4;

export class CharacterRig {
  readonly seed: number;
  /**
   * How far the character may rise above its box (hops and stretch), 0…1. Reel cards clip at the
   * window's top edge, so they use less than the hero.
   */
  reach = 1;
  private readonly settings: RigSettings;
  private readonly rand: () => number;
  private version = -1;

  private stateName: RigState = 'idle';
  private from: StateSpec = { ...STATES.idle };
  private to: StateSpec = STATES.idle;
  private fade = 1;
  private spec: StateSpec = { ...STATES.idle };

  private time = 0;
  private breathPhase: number;
  private swayPhase: number;
  private readonly breathJitter: number;

  private gazeX = 0;
  private gazeY = 0;
  private gazeWeight = 0;
  private stareX = 0;
  private stareY = 0;
  private stareUntil = 0;
  private glanceX = 0;
  private glanceY = 0;
  private glanceUntil = 0;
  private nextGlance: number;
  private nextBlink: number;

  private moves: ActiveMove[] = [];
  private readonly target: Pose = restPose();
  private readonly out: Pose = restPose();
  private prevTop = 0;
  private prevLift = 0;
  private readonly wagPhase: number;

  private readonly sTurn: SecondOrder;
  private readonly sNod: SecondOrder;
  private readonly sLean: SecondOrder;
  private readonly sBend: SecondOrder;
  private readonly sX: SecondOrder;
  private readonly sSquash: SecondOrder;
  private readonly sLag: SecondOrder;
  private readonly sFy: SecondOrder;

  constructor(seed: number, settings: RigSettings = defaultSettings()) {
    this.seed = seed >>> 0;
    this.settings = settings;
    this.rand = mulberry32(this.seed);
    this.breathPhase = this.rand() * Math.PI * 2;
    this.swayPhase = this.rand() * Math.PI * 2;
    this.breathJitter = 0.88 + this.rand() * 0.24;
    this.nextGlance = 1 + this.rand() * 3;
    this.nextBlink = 1.5 + this.rand() * 3;
    const sp = settings.springs;
    this.sTurn = new SecondOrder(sp.head);
    this.sNod = new SecondOrder(sp.head);
    this.sLean = new SecondOrder(sp.body);
    this.sBend = new SecondOrder(sp.body);
    this.sX = new SecondOrder(sp.body);
    this.sSquash = new SecondOrder(sp.squash);
    this.sLag = new SecondOrder(sp.hair);
    this.sFy = new SecondOrder(sp.hair);
    this.wagPhase = this.rand() * Math.PI * 2;
    this.version = settings.version;
  }

  get state(): RigState {
    return this.stateName;
  }

  /** Cross-fades to another behaviour (never jumps). */
  setState(next: RigState): void {
    if (next === this.stateName) return;
    this.from = { ...this.spec, base: { ...this.spec.base } };
    this.to = STATES[next];
    this.fade = 0;
    this.stateName = next;
  }

  /**
   * Plays a reaction. delay in seconds; dir mirrors lateral channels (−1 left / +1 right);
   * a move already playing restarts (no stacking of the same reaction).
   */
  play(
    name: MoveName,
    {
      delay = 0,
      dir = 1,
      gain = 1,
      hold = false,
    }: { delay?: number; dir?: number; gain?: number; hold?: boolean } = {},
  ): void {
    this.moves = this.moves.filter((m) => m.name !== name);
    this.moves.push({
      name,
      t: -delay,
      gain,
      dir: dir < 0 ? -1 : 1,
      phase: this.rand() * Math.PI * 2,
      hold,
    });
  }

  /** Drops every pending or playing reaction (skip / cancel). */
  clearMoves(): void {
    this.moves = [];
  }

  playing(): MoveName[] {
    return this.moves.filter((m) => m.t >= 0 || m.hold).map((m) => m.name);
  }

  /** Where to look: x, y in −1…1 relative to the character (+x right, +y down); weight 0…1. */
  look(x: number, y: number, weight = 1): void {
    this.gazeX = Math.max(-1, Math.min(1, x));
    this.gazeY = Math.max(-1, Math.min(1, y));
    this.gazeWeight = Math.max(0, Math.min(1, weight));
  }

  lookAway(): void {
    this.gazeWeight = 0;
    this.stareUntil = 0;
  }

  /**
   * Holds the gaze on a target for `seconds`, whatever else asks for the eyes meanwhile (the
   * pointer, glances), then lets go.
   */
  stare(x: number, y: number, seconds: number): void {
    this.stareX = Math.max(-1, Math.min(1, x));
    this.stareY = Math.max(-1, Math.min(1, y));
    this.stareUntil = this.time + seconds;
  }

  /** Back to the rest pose instantly (springs at rest, no reactions). */
  snapToRest(): void {
    this.moves = [];
    for (const s of [
      this.sTurn,
      this.sNod,
      this.sLean,
      this.sBend,
      this.sX,
      this.sSquash,
      this.sLag,
      this.sFy,
    ])
      s.reset(0);
    Object.assign(this.out, restPose());
    this.prevTop = 0;
    this.prevLift = 0;
  }

  /** True while a reaction is playing (or waiting in its pre-roll). */
  reacting(): boolean {
    return this.moves.length > 0;
  }

  /** True while a reaction plays or a spring is still moving. */
  busy(): boolean {
    return (
      this.moves.length > 0 ||
      !this.sTurn.settled() ||
      !this.sNod.settled() ||
      !this.sLean.settled() ||
      !this.sBend.settled() ||
      !this.sSquash.settled() ||
      !this.sLag.settled()
    );
  }

  get pose(): Pose {
    return this.out;
  }

  private syncSprings() {
    if (this.version === this.settings.version) return;
    this.version = this.settings.version;
    const sp = this.settings.springs;
    this.sTurn.set(sp.head);
    this.sNod.set(sp.head);
    this.sLean.set(sp.body);
    this.sBend.set(sp.body);
    this.sX.set(sp.body);
    this.sSquash.set(sp.squash);
    this.sLag.set(sp.hair);
    this.sFy.set(sp.hair);
  }

  update(dt: number): Pose {
    if (!(dt > 0)) return this.out;
    this.syncSprings();
    const { toggles, intensity: k } = this.settings;
    this.time += dt;

    // state cross-fade (smoothstep over FADE seconds)
    if (this.fade < 1) {
      this.fade = Math.min(1, this.fade + dt / FADE);
      const s = this.fade * this.fade * (3 - 2 * this.fade);
      blendSpec(this.from, this.to, s, this.spec);
    }
    const spec = this.spec;
    const T = this.target;
    Object.assign(T, restPose());
    for (const key in spec.base) T[key as keyof Pose] += (spec.base[key as keyof Pose] ?? 0) * k;

    // breathing: asymmetric cycle (quicker inhale, longer exhale)
    this.breathPhase += (dt * 2 * Math.PI) / (spec.breathPeriod * this.breathJitter);
    if (toggles.breath) {
      const s = Math.sin(this.breathPhase);
      T.breath += (s > 0 ? s : s * 0.8) * spec.breathAmp * k;
      T.y -= Math.max(0, s) * 0.004 * spec.breathAmp * k;
    }
    // posture drift (weight shifting from one foot to the other)
    this.swayPhase += (dt * 2 * Math.PI) / spec.swayPeriod;
    if (toggles.sway) {
      T.lean += Math.sin(this.swayPhase) * spec.swayAmp * k;
      T.x += Math.sin(this.swayPhase - 0.6) * spec.swayAmp * 0.25 * k;
    }
    // micro-movements and tremble
    if (toggles.micro) {
      const m = spec.micro * k;
      const ts = this.time * spec.microSpeed;
      T.turn += noise(ts, this.seed) * 0.13 * m;
      T.nod += noise(ts * 0.9, this.seed ^ 0x51) * 0.09 * m;
      T.lean += noise(ts * 0.7, this.seed ^ 0xa3) * 0.006 * m;
      T.x += noise(ts * 0.6, this.seed ^ 0x7c) * 0.003 * m;
      if (spec.tremble > 0) {
        T.x += noise(this.time * 13, this.seed ^ 0x33) * spec.tremble * k;
        T.squash += noise(this.time * 11, this.seed ^ 0x44) * spec.tremble * 1.5 * k;
      }
    }
    // gaze: target (pointer / reel in focus) + random glances; head leads, torso follows
    if (toggles.gaze) {
      if (spec.glances && this.time >= this.nextGlance) {
        const busyEyes = this.gazeWeight > 0.5;
        this.glanceX = (this.rand() * 2 - 1) * (busyEyes ? 0.35 : 0.85);
        this.glanceY = (this.rand() * 0.75 - 0.3) * (busyEyes ? 0.5 : 1);
        this.glanceUntil = this.time + 0.6 + this.rand() * 1.3;
        this.nextGlance = this.glanceUntil + 1.4 + this.rand() * 3.6;
      }
      const staring = this.time < this.stareUntil;
      const glancing = !staring && spec.glances && this.time < this.glanceUntil;
      const w = staring ? 1 : this.gazeWeight * spec.gaze;
      const tx = staring ? this.stareX : this.gazeX;
      const ty = staring ? this.stareY : this.gazeY;
      const gx = tx * w + (glancing ? this.glanceX : 0) * (1 - w * 0.6);
      const gy = ty * w + (glancing ? this.glanceY : 0) * (1 - w * 0.6);
      T.turn += gx * 0.85 * k;
      T.nod += gy * 0.6 * k;
      T.lean += gx * 0.028 * k;
      T.bend += gx * 0.022 * k;
    }
    // blink-dips at variable intervals (sometimes a double)
    if (toggles.blink && spec.blinks && this.time >= this.nextBlink) {
      this.play('blink', { gain: k });
      const double = this.rand() < 0.2;
      this.nextBlink = this.time + (double ? 0.28 : 2.2 + this.rand() * 4);
    }
    // reactions
    for (const m of this.moves) m.t += dt;
    this.moves = this.moves.filter((m) => m.t < MOVES[m.name].duration);
    for (const m of this.moves) {
      if (m.t < 0 && !m.hold) continue;
      if (
        m.name === 'blink'
          ? !toggles.blink
          : m.name === 'tipsy'
            ? !toggles.tipsy
            : !toggles.reactions
      )
        continue;
      sampleMove(
        MOVES[m.name],
        Math.max(0, m.t),
        T,
        m.gain * (m.name === 'blink' ? 1 : k),
        m.dir,
        m.phase,
      );
    }

    // springs per body part
    const O = this.out;
    O.turn = this.sTurn.update(dt, T.turn);
    O.nod = this.sNod.update(dt, T.nod);
    O.lean = this.sLean.update(dt, T.lean);
    O.bend = this.sBend.update(dt, T.bend);
    O.x = this.sX.update(dt, T.x);
    const sq = toggles.squash ? this.sSquash.update(dt, T.squash) : this.sSquash.update(dt, 0);
    O.squash = sq < 0 ? sq * this.reach : sq;
    O.y = T.y < 0 ? T.y * this.reach : T.y;
    O.breath = T.breath;
    // follow-through: the top lags behind the body's lateral speed, then wobbles back
    const top = O.x + O.bend + Math.sin(O.lean);
    const vel = (top - this.prevTop) / dt;
    this.prevTop = top;
    const lagTarget = toggles.followThrough ? Math.max(-0.08, Math.min(0.08, -vel * 0.05)) : 0;
    O.lag = this.sLag.update(dt, lagTarget + T.lag);
    // flexible zones (tails, wings): also lag behind hops and squashes, and wag slowly while awake
    // (as lively as the state's micro-movements: none at rest)
    const lift = O.y - O.squash * 0.5;
    const vy = (lift - this.prevLift) / dt;
    this.prevLift = lift;
    const fyTarget = toggles.followThrough ? Math.max(-0.08, Math.min(0.08, -vy * 0.05)) : 0;
    O.fy = this.sFy.update(dt, fyTarget + T.fy);
    O.wag = toggles.followThrough
      ? Math.sin(this.time * 2 * Math.PI * 0.55 + this.wagPhase) * 0.6 * k * spec.micro + T.wag
      : T.wag;
    return clampPose(O);
  }
}
