import type { Channel, Pose } from './pose';

/**
 * Reactions ("moves"): short pose-to-pose clips layered on top of the state's idle motion.
 * Authored like key poses in an animation tool: [time s, value, ease into this key]. Clips are
 * additive (a reaction never cancels breathing), and their output goes through the rig's springs,
 * so snappy keys still get overshoot and follow-through (see rig.ts).
 *
 * What they borrow from the reference (docs/research/drunken-goddess-motion.md): strong
 * anticipation → snap → hold → settle, exaggerated squash & stretch on impacts, a woozy pendulum
 * after "drinking" (here: after coming out from under the shot glass), looking at what matters.
 */
export type Ease = 'linear' | 'in' | 'out' | 'inOut' | 'back' | 'hold';
export type Key = readonly [t: number, value: number, ease?: Ease];

export type MoveName =
  | 'pop'
  | 'power'
  | 'cheer'
  | 'flinch'
  | 'startle'
  | 'boop'
  | 'land'
  | 'hop'
  | 'blink'
  | 'tipsy'
  | 'stomp'
  | 'pounce'
  | 'bounce'
  | 'aim'
  | 'flex'
  | 'strike'
  | 'strikeUp'
  | 'think'
  | 'point';

export interface Move {
  duration: number;
  tracks?: Partial<Record<Channel, readonly Key[]>>;
  /** Procedural layer: adds to `out` at time t (s) since the start. */
  fn?: (t: number, out: Pose, phase: number) => void;
  /** Lateral channels follow `dir` (−1 / +1): flinch away from, look towards. */
}

/** Channels mirrored by a move's direction. */
export const LATERAL: readonly Channel[] = ['x', 'lean', 'bend', 'lag', 'turn'];

export function ease(kind: Ease | undefined, s: number): number {
  switch (kind) {
    case 'in':
      return s * s * s;
    case 'out': {
      const u = 1 - s;
      return 1 - u * u * u;
    }
    case 'inOut':
      return s < 0.5 ? 4 * s * s * s : 1 - Math.pow(-2 * s + 2, 3) / 2;
    case 'back': {
      const c1 = 1.70158;
      const c3 = c1 + 1;
      return 1 + c3 * Math.pow(s - 1, 3) + c1 * Math.pow(s - 1, 2);
    }
    case 'hold':
      return s < 1 ? 0 : 1;
    default:
      return s;
  }
}

/** Value of a key track at time t (clamped to the first / last key outside its range). */
export function sampleTrack(keys: readonly Key[], t: number): number {
  const first = keys[0];
  if (!first) return 0;
  if (t <= first[0]) return first[1];
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i]!;
    if (t < k[0]) {
      const p = keys[i - 1]!;
      const s = (t - p[0]) / Math.max(1e-6, k[0] - p[0]);
      return p[1] + (k[1] - p[1]) * ease(k[2], s);
    }
  }
  return keys[keys.length - 1]![1];
}

const smooth = (a: number, b: number, x: number) => {
  const s = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return s * s * (3 - 2 * s);
};

export const MOVES: Record<MoveName, Move> = {
  /** Out from under the glass: compressed → springs up looking up → lands → settles. */
  pop: {
    duration: 0.6,
    tracks: {
      squash: [
        [0, 0.2],
        [0.08, -0.17, 'out'],
        [0.26, 0.13, 'in'],
        [0.4, -0.05, 'out'],
        [0.58, 0, 'inOut'],
      ],
      y: [
        [0, 0.02],
        [0.09, -0.05, 'out'],
        [0.17, -0.085, 'out'],
        [0.26, 0, 'in'],
      ],
      nod: [
        [0, 0.3],
        [0.12, -0.55, 'out'],
        [0.45, 0, 'inOut'],
      ],
    },
  },
  /** The strongest pick: deep crouch (held), big jump, proud chest-out hold, release. */
  power: {
    duration: 1.7,
    tracks: {
      squash: [
        [0, 0.22],
        [0.12, 0.27, 'inOut'],
        [0.22, -0.24, 'out'],
        [0.44, 0.17, 'in'],
        [0.58, -0.06, 'out'],
        [0.8, 0, 'inOut'],
      ],
      y: [
        [0, 0.03],
        [0.12, 0.04],
        [0.22, -0.06, 'out'],
        [0.33, -0.15, 'out'],
        [0.44, 0, 'in'],
      ],
      nod: [
        [0, 0.35],
        [0.12, 0.5],
        [0.3, -0.8, 'out'],
        [1.15, -0.7],
        [1.6, 0, 'inOut'],
      ],
      lean: [
        [0.44, 0],
        [0.6, -0.06, 'out'],
        [1.15, -0.05],
        [1.6, 0, 'inOut'],
      ],
      breath: [
        [0.44, 0],
        [0.62, 1, 'out'],
        [1.15, 0.8],
        [1.6, 0, 'inOut'],
      ],
    },
  },
  /** Team complete: a small hop, staggered along the row (a wave). */
  cheer: {
    duration: 0.6,
    tracks: {
      squash: [
        [0, 0],
        [0.07, 0.1, 'out'],
        [0.17, -0.13, 'out'],
        [0.3, 0.08, 'in'],
        [0.43, -0.03, 'out'],
        [0.58, 0, 'inOut'],
      ],
      y: [
        [0.07, 0],
        [0.17, -0.06, 'out'],
        [0.24, -0.075, 'out'],
        [0.3, 0, 'in'],
      ],
      nod: [
        [0, 0],
        [0.17, -0.35, 'out'],
        [0.56, 0, 'inOut'],
      ],
    },
  },
  /** A neighbour just landed: head snaps towards it, body recoils a little, then eases back. */
  flinch: {
    duration: 1.1,
    tracks: {
      turn: [
        [0, 0],
        [0.1, 0.65, 'out'],
        [0.65, 0.35],
        [1.1, 0, 'inOut'],
      ],
      squash: [
        [0, 0],
        [0.06, 0.06, 'out'],
        [0.22, 0, 'inOut'],
      ],
      lean: [
        [0, 0],
        [0.08, -0.035, 'out'],
        [0.45, 0, 'inOut'],
      ],
    },
  },
  /** The machine starts: a jolt upwards, eyes up. */
  startle: {
    duration: 0.8,
    tracks: {
      squash: [
        [0, 0],
        [0.06, -0.09, 'out'],
        [0.2, 0.05, 'inOut'],
        [0.36, 0, 'inOut'],
      ],
      nod: [
        [0, 0],
        [0.08, -0.45, 'out'],
        [0.45, -0.2],
        [0.8, 0, 'inOut'],
      ],
    },
  },
  /** Tapped: squashed flat, springs back, a little wobble. */
  boop: {
    duration: 0.5,
    tracks: {
      squash: [
        [0, 0],
        [0.05, 0.22, 'out'],
        [0.14, -0.13, 'out'],
        [0.27, 0.06, 'inOut'],
        [0.42, 0, 'inOut'],
      ],
      lag: [
        [0, 0],
        [0.12, 0.04, 'out'],
        [0.3, -0.02, 'inOut'],
        [0.48, 0, 'inOut'],
      ],
    },
  },
  /** Arrives on stage from above: falls in stretched, lands squashed, settles. */
  land: {
    duration: 0.5,
    tracks: {
      y: [
        [0, -0.14],
        [0.11, 0, 'in'],
      ],
      squash: [
        [0, -0.14],
        [0.11, 0.15, 'in'],
        [0.24, -0.05, 'out'],
        [0.4, 0, 'inOut'],
      ],
    },
  },
  /** GENERATE pressed: crouch, jump, look down at the machine. */
  hop: {
    duration: 0.8,
    tracks: {
      squash: [
        [0, 0.04],
        [0.08, 0.14, 'inOut'],
        [0.18, -0.16, 'out'],
        [0.36, 0.11, 'in'],
        [0.5, -0.03, 'out'],
        [0.7, 0, 'inOut'],
      ],
      y: [
        [0.08, 0],
        [0.18, -0.06, 'out'],
        [0.27, -0.1, 'out'],
        [0.36, 0, 'in'],
      ],
      nod: [
        [0, 0.3],
        [0.2, -0.5, 'out'],
        [0.8, 0, 'inOut'],
      ],
    },
  },
  /**
   * The host Pokémon in the VS spot starts a team's reels (2026-12-15): wind-up crouch looking up,
   * a short hop, and the stomp lands at 0.12 s — timeline STRIKE_WINDUP — looking down at the
   * orange row below it.
   */
  strike: {
    duration: 0.6,
    tracks: {
      squash: [
        [0, 0],
        [0.08, 0.19, 'inOut'],
        [0.105, -0.16, 'out'],
        [0.12, 0.31, 'in'],
        [0.28, -0.07, 'out'],
        [0.55, 0, 'inOut'],
      ],
      y: [
        [0, 0],
        [0.08, 0.03],
        [0.1, -0.11, 'out'],
        [0.12, 0.018, 'in'],
        [0.22, 0, 'out'],
      ],
      nod: [
        [0, 0],
        [0.08, -0.55, 'out'],
        [0.12, 0.92, 'out'],
        [0.55, 0, 'inOut'],
      ],
    },
  },

  /** Same strike, upwards: the host in the VS spot leaps into the purple row above it. */
  strikeUp: {
    duration: 0.6,
    tracks: {
      squash: [
        [0, 0],
        [0.08, 0.22, 'inOut'],
        [0.12, -0.32, 'out'],
        [0.3, 0.16, 'in'],
        [0.42, -0.04, 'out'],
        [0.58, 0, 'inOut'],
      ],
      y: [
        [0, 0],
        [0.08, 0.03],
        [0.12, -0.26, 'out'],
        [0.22, -0.2],
        [0.3, 0, 'in'],
      ],
      nod: [
        [0, 0],
        [0.08, 0.45, 'out'],
        [0.12, -0.95, 'out'],
        [0.55, 0, 'inOut'],
      ],
    },
  },

  /** Final tension: head tilted down and to one side, as if thinking (with the 🤔 prop). */
  think: {
    duration: 1.2,
    tracks: {
      nod: [
        [0, 0],
        [0.2, 0.25, 'out'],
        [0.95, 0.22],
        [1.2, 0, 'inOut'],
      ],
      lean: [
        [0, 0],
        [0.2, 0.05, 'out'],
        [0.95, 0.05],
        [1.2, 0, 'inOut'],
      ],
      turn: [
        [0, 0],
        [0.2, -0.3, 'out'],
        [0.95, -0.3],
        [1.2, 0, 'inOut'],
      ],
    },
  },
  /** Points at the strongest pick (with the 👉 prop): leans and turns that way (dir), a jab. */
  point: {
    duration: 0.95,
    tracks: {
      lean: [
        [0, 0],
        [0.12, 0.07, 'out'],
        [0.6, 0.06],
        [0.95, 0, 'inOut'],
      ],
      turn: [
        [0, 0],
        [0.12, 0.65, 'out'],
        [0.6, 0.5],
        [0.95, 0, 'inOut'],
      ],
      x: [
        [0, 0],
        [0.12, 0.02, 'out'],
        [0.3, 0.008, 'inOut'],
        [0.42, 0.02, 'out'],
        [0.95, 0, 'inOut'],
      ],
      squash: [
        [0, 0],
        [0.08, -0.06, 'out'],
        [0.2, 0.03, 'inOut'],
        [0.35, 0, 'inOut'],
      ],
    },
  },

  /* Team complete, by functional role (choreography.ts ROLE_CHEER) ─────────────────────── */

  /** Tank: plants its feet — a heavy crouch, a short hop and a ground-shaking landing. */
  stomp: {
    duration: 0.7,
    tracks: {
      squash: [
        [0, 0],
        [0.1, 0.13, 'inOut'],
        [0.2, -0.07, 'out'],
        [0.31, 0.21, 'in'],
        [0.44, -0.04, 'out'],
        [0.66, 0, 'inOut'],
      ],
      y: [
        [0.1, 0],
        [0.2, -0.035, 'out'],
        [0.31, 0, 'in'],
      ],
      lean: [
        [0.31, 0],
        [0.35, 0.02],
        [0.39, -0.018],
        [0.43, 0.01],
        [0.5, 0, 'out'],
      ],
      nod: [
        [0, 0],
        [0.31, 0.25, 'in'],
        [0.66, 0, 'inOut'],
      ],
    },
  },
  /** Jungle: crouches low and lunges sideways (dir), like jumping a camp, then recovers. */
  pounce: {
    duration: 0.75,
    tracks: {
      squash: [
        [0, 0],
        [0.16, 0.15, 'inOut'],
        [0.26, -0.15, 'out'],
        [0.42, 0.07, 'in'],
        [0.58, 0, 'inOut'],
      ],
      x: [
        [0.16, -0.01],
        [0.27, 0.035, 'out'],
        [0.7, 0, 'inOut'],
      ],
      lean: [
        [0, 0],
        [0.16, -0.05, 'inOut'],
        [0.27, 0.08, 'out'],
        [0.7, 0, 'inOut'],
      ],
      y: [
        [0.16, 0],
        [0.26, -0.05, 'out'],
        [0.4, 0, 'in'],
      ],
    },
  },
  /** Support: two small, light hops. */
  bounce: {
    duration: 0.62,
    tracks: {
      y: [
        [0, 0],
        [0.11, -0.05, 'out'],
        [0.21, 0, 'in'],
        [0.33, -0.035, 'out'],
        [0.43, 0, 'in'],
      ],
      squash: [
        [0, 0],
        [0.05, 0.06, 'out'],
        [0.12, -0.08, 'out'],
        [0.21, 0.07, 'in'],
        [0.27, -0.05, 'out'],
        [0.43, 0.05, 'in'],
        [0.6, 0, 'inOut'],
      ],
      nod: [
        [0, 0],
        [0.12, -0.3, 'out'],
        [0.6, 0, 'inOut'],
      ],
    },
  },
  /** Carry: settles into a firing stance, holds still, a sharp recoil, back to rest. */
  aim: {
    duration: 0.95,
    tracks: {
      squash: [
        [0, 0],
        [0.14, 0.07, 'out'],
        [0.55, 0.07],
        [0.59, -0.09, 'out'],
        [0.8, 0, 'inOut'],
      ],
      nod: [
        [0, 0],
        [0.14, 0.3, 'out'],
        [0.55, 0.3],
        [0.6, -0.15, 'out'],
        [0.9, 0, 'inOut'],
      ],
      x: [
        [0.55, 0],
        [0.6, -0.025, 'out'],
        [0.9, 0, 'inOut'],
      ],
      lean: [
        [0.55, 0],
        [0.6, -0.05, 'out'],
        [0.9, 0, 'inOut'],
      ],
    },
  },
  /** Bruiser: puffs its chest out and leans back, holds it with a slight shiver, releases. */
  flex: {
    duration: 0.95,
    tracks: {
      breath: [
        [0, 0],
        [0.16, 1, 'out'],
        [0.62, 1],
        [0.9, 0, 'inOut'],
      ],
      squash: [
        [0, 0],
        [0.08, 0.06, 'out'],
        [0.18, -0.06, 'out'],
        [0.62, -0.05],
        [0.9, 0, 'inOut'],
      ],
      lean: [
        [0, 0],
        [0.18, -0.05, 'out'],
        [0.62, -0.045],
        [0.9, 0, 'inOut'],
      ],
      nod: [
        [0, 0],
        [0.18, -0.4, 'out'],
        [0.62, -0.35],
        [0.9, 0, 'inOut'],
      ],
    },
  },

  /** Stands in for a blink (the art has no separate eyelids): a tiny head dip. */
  blink: {
    duration: 0.18,
    tracks: {
      nod: [
        [0, 0],
        [0.05, 0.13, 'out'],
        [0.17, 0, 'inOut'],
      ],
      squash: [
        [0, 0],
        [0.05, 0.012, 'out'],
        [0.17, 0, 'inOut'],
      ],
    },
  },
  /** Woozy after the shot glass: a decaying pendulum, the top lagging behind the body. */
  tipsy: {
    duration: 2.2,
    fn: (t, out, phase) => {
      // Slow, decaying, slightly circular sway: lean and nod a quarter-cycle apart draw a small
      // ellipse with the head (the classic "dizzy" circle); the bend lags behind the lean.
      const env = Math.exp(-t / 0.75) * smooth(0, 0.15, t);
      const w = 2 * Math.PI * 1.15;
      out.lean += 0.15 * env * Math.sin(w * t + phase);
      out.nod += 0.3 * env * Math.cos(w * t + phase);
      out.bend += -0.07 * env * Math.sin(w * t + phase - 1.1);
      out.turn += 0.55 * env * Math.sin(w * 0.7 * t + phase * 1.7);
      out.x += 0.02 * env * Math.sin(w * 0.5 * t + phase);
      out.squash += 0.03 * env * Math.sin(2 * w * t + phase);
    },
  },
};

/** Adds a move's contribution at time t (s since its start) into `out`. */
export function sampleMove(
  move: Move,
  t: number,
  out: Pose,
  gain: number,
  dir: number,
  phase: number,
): void {
  if (move.tracks) {
    for (const ch in move.tracks) {
      const keys = move.tracks[ch as Channel]!;
      const sign = LATERAL.includes(ch as Channel) ? dir : 1;
      out[ch as Channel] += sampleTrack(keys, t) * gain * sign;
    }
  }
  if (move.fn) {
    if (gain === 1 && dir === 1) move.fn(t, out, phase);
    else {
      const tmp: Pose = {
        x: 0,
        y: 0,
        lean: 0,
        squash: 0,
        bend: 0,
        lag: 0,
        turn: 0,
        nod: 0,
        breath: 0,
        fy: 0,
        wag: 0,
      };
      move.fn(t, tmp, phase);
      for (const ch in tmp) {
        const sign = LATERAL.includes(ch as Channel) ? dir : 1;
        out[ch as Channel] += tmp[ch as Channel] * gain * sign;
      }
    }
  }
}
