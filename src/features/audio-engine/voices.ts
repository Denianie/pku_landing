import type { TeamId } from '@/types/domain';

/**
 * Synthesised voice recipes. All original: oscillators, filtered noise and envelopes.
 * Tonal material uses D major pentatonic so overlapping stops/reveals never clash.
 * Deliberately avoids coin/jackpot/casino idioms.
 */
export interface VoiceContext {
  ctx: AudioContext;
  dest: AudioNode;
  noise: AudioBuffer;
  track: (node: AudioScheduledSourceNode) => void;
}

export type UiSound =
  | 'select'
  | 'hover'
  | 'lock'
  | 'unlock'
  | 'share'
  | 'error'
  | 'open'
  | 'swipe'
  | 'swipe-back'
  | 'pop'
  | 'hop'
  | 'land'
  | 'dusk'
  | 'count'
  | 'midnight'
  | 'inflate'
  | 'lights'
  | 'firework'
  | 'popper'
  | 'ring'
  | 'fizz';

const PENTA = [293.66, 329.63, 369.99, 440.0, 493.88]; // D4 E4 F#4 A4 B4

function note(step: number, octave = 0): number {
  const len = PENTA.length;
  const o = Math.floor(step / len);
  return PENTA[((step % len) + len) % len]! * 2 ** (o + octave);
}

function gainEnv(
  vc: VoiceContext,
  when: number,
  attack: number,
  peak: number,
  decay: number,
  dest = vc.dest,
): GainNode {
  const g = vc.ctx.createGain();
  g.gain.setValueAtTime(0.0001, when);
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), when + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, when + attack + decay);
  g.connect(dest);
  return g;
}

function tone(
  vc: VoiceContext,
  when: number,
  freq: number,
  opts: {
    type?: OscillatorType;
    attack?: number;
    peak?: number;
    decay?: number;
    glideTo?: number;
    glide?: number;
    detune?: number;
  },
) {
  const {
    type = 'sine',
    attack = 0.004,
    peak = 0.2,
    decay = 0.2,
    glideTo,
    glide = 0.08,
    detune = 0,
  } = opts;
  const osc = vc.ctx.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, when);
  osc.detune.value = detune;
  if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, when + glide);
  const g = gainEnv(vc, when, attack, peak, decay);
  osc.connect(g);
  osc.start(when);
  osc.stop(when + attack + decay + 0.05);
  vc.track(osc);
}

function noiseBurst(
  vc: VoiceContext,
  when: number,
  opts: {
    filter: BiquadFilterType;
    freq: number;
    freqTo?: number;
    q?: number;
    attack?: number;
    peak: number;
    decay: number;
  },
) {
  const src = vc.ctx.createBufferSource();
  src.buffer = vc.noise;
  const f = vc.ctx.createBiquadFilter();
  f.type = opts.filter;
  f.frequency.setValueAtTime(opts.freq, when);
  if (opts.freqTo)
    f.frequency.exponentialRampToValueAtTime(
      opts.freqTo,
      when + (opts.attack ?? 0.005) + opts.decay,
    );
  f.Q.value = opts.q ?? 1;
  const g = gainEnv(vc, when, opts.attack ?? 0.003, opts.peak, opts.decay);
  src.connect(f).connect(g);
  const offset = (when * 7.31) % 0.8; // vary the noise segment
  const length = (opts.attack ?? 0.003) + opts.decay + 0.05;
  src.loop = length > 0.95; // longer than the second of noise there is
  src.start(when, offset, length);
  vc.track(src);
}

/** A firework bursting far away: a soft low thud and its crackle. */
function boom(vc: VoiceContext, when: number, k: number) {
  tone(vc, when, 88, { peak: 0.16 * k, attack: 0.004, decay: 0.34, glideTo: 40, glide: 0.24 });
  noiseBurst(vc, when, { filter: 'lowpass', freq: 1100, freqTo: 180, peak: 0.13 * k, decay: 0.3 });
  for (let i = 0; i < 7; i++)
    noiseBurst(vc, when + 0.16 + i * 0.055 + (i % 3) * 0.018, {
      filter: 'bandpass',
      freq: 2600 + (i % 4) * 700,
      q: 5,
      peak: 0.026 * k * (1 - i / 9),
      decay: 0.028,
    });
}

export const voices = {
  /** The strongest pick of the spin: a soft low hit under its reveal, plus a short glassy ring. */
  accent(vc: VoiceContext, when: number) {
    tone(vc, when, 92, { peak: 0.26, attack: 0.004, decay: 0.32, glideTo: 46, glide: 0.22 });
    noiseBurst(vc, when, { filter: 'lowpass', freq: 900, freqTo: 180, peak: 0.12, decay: 0.16 });
    tone(vc, when + 0.03, note(9, 1), { peak: 0.035, attack: 0.002, decay: 0.42 });
    tone(vc, when + 0.03, note(11, 1), { peak: 0.02, attack: 0.002, decay: 0.36, detune: 7 });
  },
  /** 0.0–0.3 s: rising energy charge. */
  activation(vc: VoiceContext, when: number, scale = 1) {
    const dur = 0.3 * scale;
    const osc = vc.ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(110, when);
    osc.frequency.exponentialRampToValueAtTime(440, when + dur);
    const lp = vc.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.Q.value = 6;
    lp.frequency.setValueAtTime(300, when);
    lp.frequency.exponentialRampToValueAtTime(3200, when + dur);
    const g = vc.ctx.createGain();
    g.gain.setValueAtTime(0.0001, when);
    g.gain.exponentialRampToValueAtTime(0.09, when + dur * 0.7);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur + 0.12);
    osc.connect(lp).connect(g).connect(vc.dest);
    osc.start(when);
    osc.stop(when + dur + 0.15);
    vc.track(osc);
    tone(vc, when, 73.42, { peak: 0.22, attack: 0.01, decay: 0.28, glideTo: 55, glide: 0.25 }); // D2 sub
  },

  /** Futuristic mechanical spin-up. */
  reelStart(vc: VoiceContext, when: number) {
    noiseBurst(vc, when, {
      filter: 'bandpass',
      freq: 700,
      freqTo: 2600,
      q: 2.5,
      attack: 0.02,
      peak: 0.12,
      decay: 0.22,
    });
    tone(vc, when, 146.83, {
      type: 'triangle',
      peak: 0.12,
      decay: 0.12,
      glideTo: 293.66,
      glide: 0.1,
    });
  },

  /** Rhythmic pulse; pitch and level follow reel speed (falls during deceleration). */
  tick(vc: VoiceContext, when: number, intensity: number) {
    const i = Math.max(0.15, Math.min(1, intensity));
    tone(vc, when, 900 + 900 * i, {
      type: 'triangle',
      attack: 0.001,
      peak: 0.035 + 0.04 * i,
      decay: 0.028,
    });
  },

  /** Short digital impact when a reel locks in. Pitch rises through the stop cascade. */
  stop(vc: VoiceContext, when: number, order: number, total: number) {
    const gain = total > 1 ? 0.75 : 1;
    tone(vc, when, 180, {
      peak: 0.24 * gain,
      attack: 0.002,
      decay: 0.09,
      glideTo: 70,
      glide: 0.08,
    });
    noiseBurst(vc, when, { filter: 'highpass', freq: 2800, peak: 0.06 * gain, decay: 0.03 });
    tone(vc, when + 0.004, note(order), { type: 'triangle', peak: 0.07 * gain, decay: 0.12 });
  },

  /** Brief confirmation as a Pokémon's name and role appear, with a small sparkle on top. */
  reveal(vc: VoiceContext, when: number, order: number, team: TeamId, total: number) {
    const idx = total > 1 ? order % 5 : 2;
    const step = (team === 'purple' ? 5 : 6) + idx;
    const f = note(step);
    tone(vc, when, f, { peak: 0.085, attack: 0.005, decay: 0.2 });
    tone(vc, when, f * 1.5, { peak: 0.03, attack: 0.008, decay: 0.16 });
    tone(vc, when + 0.01, f * 4, { peak: 0.012, attack: 0.003, decay: 0.08 });
    // sparkle (2026-12-15): three quick high glints and a breath of airy noise
    [0, 1, 2].forEach((k) =>
      tone(vc, when + 0.025 + k * 0.03, note(step + k * 2, 2), {
        peak: 0.011,
        attack: 0.001,
        decay: 0.05,
      }),
    );
    noiseBurst(vc, when + 0.02, {
      filter: 'bandpass',
      freq: 7200,
      q: 1.4,
      peak: 0.009,
      decay: 0.07,
    });
  },

  /**
   * The mode's Pokémon strikes the machine and that team's reels start (2026-12-15): a short rising
   * charge into the hit, a deep thump, a snap and an energy ring tinted per team (purple lower,
   * orange higher). Original synthesis, no game samples.
   */
  strike(vc: VoiceContext, when: number, team: TeamId) {
    const pre = Math.max(vc.ctx.currentTime + 0.005, when - 0.12);
    if (when - pre > 0.03) {
      tone(vc, pre, 220, {
        type: 'triangle',
        attack: when - pre - 0.005,
        peak: 0.035,
        decay: 0.02,
        glideTo: 880,
        glide: when - pre,
      });
      noiseBurst(vc, pre, {
        filter: 'bandpass',
        freq: 600,
        freqTo: 3200,
        q: 1.8,
        attack: when - pre - 0.005,
        peak: 0.05,
        decay: 0.03,
      });
    }
    // the hit: a deeper, longer thump, a mid "body" that small laptop speakers can reproduce, and
    // a harder snap, plus a sub boom for headphones (15 dec 2026: the owner asked twice for a
    // stronger hit)
    tone(vc, when, 130, { peak: 0.5, attack: 0.003, decay: 0.38, glideTo: 40, glide: 0.24 });
    tone(vc, when, 58, { peak: 0.22, attack: 0.006, decay: 0.42, glideTo: 36, glide: 0.3 });
    tone(vc, when, 200, { peak: 0.14, attack: 0.002, decay: 0.12, glideTo: 90, glide: 0.1 });
    noiseBurst(vc, when, { filter: 'lowpass', freq: 3400, freqTo: 360, peak: 0.3, decay: 0.12 });
    const ring = team === 'purple' ? note(2, 1) : note(4, 1);
    tone(vc, when + 0.006, ring, { type: 'triangle', peak: 0.05, attack: 0.004, decay: 0.3 });
    tone(vc, when + 0.006, ring * 1.5, { peak: 0.018, attack: 0.004, decay: 0.22, detune: 6 });
  },

  /** The glass comes down over a reel: a short glassy clink (inharmonic partials), soft. */
  clink(vc: VoiceContext, when: number, order: number) {
    const f = 2350 + (order % 5) * 135;
    tone(vc, when, f, { peak: 0.026, attack: 0.001, decay: 0.12 });
    tone(vc, when, f * 2.76, { peak: 0.011, attack: 0.001, decay: 0.07 });
    noiseBurst(vc, when, { filter: 'highpass', freq: 6000, peak: 0.012, decay: 0.012 });
  },

  /** Final tension: a low lub-dub heartbeat that grows a little with each beat. */
  heartbeat(vc: VoiceContext, when: number, order: number) {
    const k = Math.min(1.3, 0.85 + order * 0.15);
    tone(vc, when, 64, { peak: 0.2 * k, attack: 0.006, decay: 0.12, glideTo: 48, glide: 0.1 });
    noiseBurst(vc, when, { filter: 'lowpass', freq: 200, peak: 0.04 * k, decay: 0.08 });
    tone(vc, when + 0.16, 56, {
      peak: 0.15 * k,
      attack: 0.006,
      decay: 0.14,
      glideTo: 42,
      glide: 0.12,
    });
  },

  /** Original technological chord when a team's five reveals finish. */
  teamComplete(vc: VoiceContext, when: number, team: TeamId) {
    const chord =
      team === 'purple' ? [146.83, 220.0, 293.66, 369.99] : [196.0, 246.94, 293.66, 440.0];
    chord.forEach((f, i) =>
      tone(vc, when + i * 0.012, f, { type: 'triangle', peak: 0.05, attack: 0.02, decay: 0.5 }),
    );
  },

  /** Final stinger: quick arpeggio into a bright resolved chord with a soft noise swell. */
  finale(vc: VoiceContext, when: number, scale = 1) {
    const arp = [293.66, 369.99, 440.0, 587.33];
    arp.forEach((f, i) =>
      tone(vc, when + i * 0.045 * scale, f, { type: 'triangle', peak: 0.08 * scale, decay: 0.25 }),
    );
    const pad = [293.66, 369.99, 440.0, 554.37];
    const t = when + 0.18 * scale;
    pad.forEach((f) =>
      tone(vc, t, f, { peak: 0.05 * scale, attack: 0.03, decay: 0.8 * scale, detune: 4 }),
    );
    noiseBurst(vc, when, {
      filter: 'bandpass',
      freq: 1800,
      freqTo: 6000,
      q: 0.8,
      attack: 0.12,
      peak: 0.03 * scale,
      decay: 0.35,
    });
  },

  uiConfirm(vc: VoiceContext, when: number) {
    tone(vc, when, 587.33, { type: 'triangle', peak: 0.07, decay: 0.12 });
    tone(vc, when + 0.06, 880, { type: 'triangle', peak: 0.06, decay: 0.16 });
  },

  ui(vc: VoiceContext, when: number, sound: UiSound) {
    switch (sound) {
      case 'select':
        tone(vc, when, 659.25, { type: 'triangle', peak: 0.06, decay: 0.06 });
        tone(vc, when + 0.05, 880, { type: 'triangle', peak: 0.055, decay: 0.1 });
        break;
      case 'hover':
        tone(vc, when, 1760, { type: 'sine', peak: 0.012, attack: 0.002, decay: 0.03 });
        break;
      case 'lock':
        noiseBurst(vc, when, { filter: 'bandpass', freq: 1600, q: 4, peak: 0.07, decay: 0.03 });
        tone(vc, when, 1174.66, { type: 'square', peak: 0.025, decay: 0.04 });
        tone(vc, when + 0.055, 783.99, { type: 'square', peak: 0.025, decay: 0.06 });
        tone(vc, when + 0.055, 110, { peak: 0.12, decay: 0.08, glideTo: 70 });
        break;
      case 'unlock':
        tone(vc, when, 783.99, { type: 'square', peak: 0.02, decay: 0.04 });
        tone(vc, when + 0.05, 1174.66, { type: 'square', peak: 0.02, decay: 0.06 });
        noiseBurst(vc, when + 0.05, { filter: 'highpass', freq: 3000, peak: 0.03, decay: 0.03 });
        break;
      case 'share':
        tone(vc, when, 587.33, { peak: 0.06, decay: 0.15 });
        tone(vc, when + 0.07, 880, { peak: 0.05, decay: 0.2 });
        break;
      case 'open':
        noiseBurst(vc, when, {
          filter: 'bandpass',
          freq: 900,
          freqTo: 2200,
          q: 1.2,
          attack: 0.02,
          peak: 0.025,
          decay: 0.12,
        });
        break;
      case 'error':
        tone(vc, when, 220, { type: 'triangle', peak: 0.07, decay: 0.12 });
        tone(vc, when + 0.09, 207.65, { type: 'triangle', peak: 0.06, decay: 0.16 });
        break;
      case 'swipe':
      case 'swipe-back': {
        // Stage wipe (970 ms): an airy sweep that follows the panel, then the new scene lands.
        const fwd = sound === 'swipe';
        noiseBurst(vc, when, {
          filter: 'bandpass',
          freq: fwd ? 520 : 2600,
          freqTo: fwd ? 2600 : 520,
          q: 1.4,
          attack: 0.22,
          peak: 0.05,
          decay: 0.38,
        });
        tone(vc, when + 0.04, fwd ? note(3) : note(5), {
          type: 'triangle',
          attack: 0.03,
          peak: 0.035,
          decay: 0.3,
          glideTo: fwd ? note(5) : note(3),
          glide: 0.32,
        });
        // landing: soft body + a bright pentatonic chime as the subject settles
        tone(vc, when + 0.6, 98, {
          peak: 0.09,
          attack: 0.006,
          decay: 0.16,
          glideTo: 62,
          glide: 0.12,
        });
        tone(vc, when + 0.62, note(fwd ? 7 : 6), { type: 'sine', peak: 0.045, decay: 0.32 });
        tone(vc, when + 0.66, note(fwd ? 9 : 8), { type: 'sine', peak: 0.022, decay: 0.28 });
        break;
      }
      case 'pop':
        // Booping a floating Pokémon: a rubbery upward blip.
        tone(vc, when, 392, {
          type: 'sine',
          peak: 0.08,
          attack: 0.003,
          decay: 0.12,
          glideTo: 880,
          glide: 0.07,
        });
        tone(vc, when + 0.05, 1318.5, { type: 'triangle', peak: 0.018, decay: 0.08 });
        break;
      case 'hop':
        // The stage Pokémon takes off from its podium (stageJump.ts): a springy rise and air.
        tone(vc, when, 196, {
          type: 'sine',
          peak: 0.07,
          attack: 0.004,
          decay: 0.16,
          glideTo: 587.33,
          glide: 0.12,
        });
        noiseBurst(vc, when + 0.02, {
          filter: 'bandpass',
          freq: 700,
          freqTo: 2400,
          q: 1.3,
          attack: 0.05,
          peak: 0.03,
          decay: 0.3,
        });
        break;
      case 'land':
        // ...and lands in the machine: a soft body thump and a short metallic touch of the cabinet.
        tone(vc, when, 120, { peak: 0.12, attack: 0.004, decay: 0.14, glideTo: 58, glide: 0.1 });
        noiseBurst(vc, when, { filter: 'lowpass', freq: 900, peak: 0.05, decay: 0.07 });
        tone(vc, when + 0.015, note(8), { type: 'triangle', peak: 0.02, decay: 0.12 });
        break;
      /* New Year: the countdown (features/hero/countdown.ts) and the props' taps (party.ts) */
      case 'dusk':
        // night falls: a low chord that opens, and the city's first lights
        [0, 2, 4].forEach((n, i) =>
          tone(vc, when + i * 0.05, note(n, -1), {
            type: 'triangle',
            attack: 0.5,
            peak: 0.035,
            decay: 0.9,
          }),
        );
        [9, 11, 14].forEach((n, i) =>
          tone(vc, when + 0.45 + i * 0.13, note(n), { peak: 0.014, attack: 0.003, decay: 0.35 }),
        );
        break;
      case 'count':
        // one second of the countdown: a drum and the clock's bell
        tone(vc, when, 104, { peak: 0.24, attack: 0.003, decay: 0.24, glideTo: 52, glide: 0.16 });
        noiseBurst(vc, when, { filter: 'lowpass', freq: 1500, freqTo: 260, peak: 0.1, decay: 0.09 });
        tone(vc, when, note(7), { type: 'triangle', peak: 0.075, attack: 0.002, decay: 0.34 });
        tone(vc, when, note(7) * 2.76, { peak: 0.018, attack: 0.001, decay: 0.16 });
        break;
      case 'midnight': {
        // the stroke of twelve: the big bell, the fireworks over the city, a bright chord
        for (const [ratio, peak, decay] of [
          [0.5, 0.08, 1.9],
          [1, 0.1, 1.6],
          [1.19, 0.045, 1.2],
          [1.5, 0.05, 1.1],
          [2, 0.04, 0.9],
          [2.74, 0.02, 0.6],
        ] as const)
          tone(vc, when, note(0) * ratio, { peak, attack: 0.003, decay });
        [0, 0.13, 0.26, 0.39, 0.52].forEach((d, i) => boom(vc, when + d, i ? 0.6 : 1));
        [5, 7, 9, 10, 12].forEach((n, i) =>
          tone(vc, when + 0.1 + i * 0.06, note(n), {
            type: 'triangle',
            peak: 0.045,
            attack: 0.004,
            decay: 0.8,
          }),
        );
        break;
      }
      case 'inflate':
        // a foil balloon swelling: air, and a note that stretches upwards
        noiseBurst(vc, when, {
          filter: 'bandpass',
          freq: 900,
          freqTo: 2800,
          q: 1.8,
          attack: 0.16,
          peak: 0.035,
          decay: 0.2,
        });
        tone(vc, when, 247, {
          type: 'triangle',
          attack: 0.05,
          peak: 0.035,
          decay: 0.34,
          glideTo: 494,
          glide: 0.34,
        });
        break;
      case 'firework':
        // it whistles up (0.5 s) and bursts
        tone(vc, when, 620, {
          attack: 0.05,
          peak: 0.014,
          decay: 0.42,
          glideTo: 1750,
          glide: 0.46,
        });
        boom(vc, when + 0.5, 0.75);
        break;
      case 'popper':
        // the confetti cannon: a round pop and the paper leaving
        tone(vc, when, 210, { peak: 0.26, attack: 0.002, decay: 0.16, glideTo: 66, glide: 0.1 });
        noiseBurst(vc, when, { filter: 'lowpass', freq: 2600, freqTo: 300, peak: 0.18, decay: 0.1 });
        noiseBurst(vc, when + 0.03, {
          filter: 'highpass',
          freq: 3800,
          attack: 0.02,
          peak: 0.035,
          decay: 0.5,
        });
        break;
      case 'ring':
        // the alarm clock's two bells, one after the other, quickly
        for (let i = 0; i < 12; i++) {
          const f = i % 2 ? 1244.5 : 1046.5;
          const fade = 1 - i / 14;
          tone(vc, when + i * 0.062, f, { type: 'triangle', peak: 0.05 * fade, decay: 0.09 });
          tone(vc, when + i * 0.062, f * 2.76, { peak: 0.014 * fade, attack: 0.001, decay: 0.05 });
        }
        break;
      case 'fizz':
        // the volcano: a rush of sparks
        noiseBurst(vc, when, {
          filter: 'highpass',
          freq: 4200,
          freqTo: 6400,
          attack: 0.25,
          peak: 0.04,
          decay: 1.5,
        });
        for (let i = 0; i < 9; i++)
          noiseBurst(vc, when + 0.2 + i * 0.15 + (i % 3) * 0.03, {
            filter: 'bandpass',
            freq: 3000 + (i % 4) * 900,
            q: 6,
            peak: 0.03,
            decay: 0.03,
          });
        break;
      case 'lights':
        // the four balloons are up: 2, 0, 2, 7
        [5, 7, 8, 10, 12].forEach((n, i) =>
          tone(vc, when + i * 0.085, note(n), {
            type: 'sine',
            peak: 0.03,
            attack: 0.004,
            decay: 0.45,
          }),
        );
        break;
    }
  },
};
