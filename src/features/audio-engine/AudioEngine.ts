import type { Timeline, TimelineEvent } from '@/features/animation-engine/timeline';
import type { TeamId } from '@/types/domain';
import { voices, type VoiceContext, type UiSound } from './voices';

export interface ScheduledSound {
  type: TimelineEvent['type'];
  reel?: number;
  /** performance.now() at which the matching visual event is due. */
  visualPerf: number;
  /** AudioContext time the sound was scheduled at. */
  contextTime: number;
  /** Estimated performance.now() at which the sound reaches the speakers. */
  expectedOutputPerf: number;
}

interface AudioCtor {
  new (options?: AudioContextOptions): AudioContext;
}

/**
 * Opening music level at full volume (the track is mastered at −14 LUFS, peaks ≤ −1.3 dBTP).
 * Measured at the default volume (OfflineAudioContext, BS.1770): a cinematic spin's effects are
 * −23.7 LUFS; at 0.6 the music was −20.7 LUFS, louder than the machine (owner: «muy fuerte»).
 * At 0.21 it sits about 6 dB under the effects, and 14 dB under them while ducked in a spin.
 */
export const MUSIC_LEVEL = 0.21;
/** Music level while a spin's sounds play (about −8 dB), so the reels stay in front. */
export const MUSIC_DUCK = 0.4;

/**
 * Original, fully synthesised sound design (Web Audio API — no samples). Every spin sound is
 * scheduled in advance on the AudioContext clock from the same timeline the AnimationEngine
 * renders, using getOutputTimestamp() to map performance.now() ↔ audio time.
 *
 * The one recorded track is the opening music (features/audio-engine/opening.ts, «Baby Bear» by
 * congusbongus, CC BY 4.0 — ASSET_LICENSES.md): it plays once on its own bus after the effects'
 * limiter (it is already mastered), follows volume and mute, and ducks under each spin.
 */
export class AudioEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private limiter: DynamicsCompressorNode | null = null;
  private spinBus: GainNode | null = null;
  private spinSources: AudioScheduledSourceNode[] = [];
  private noise: AudioBuffer | null = null;
  private volume = 0.7;
  private muted = false;
  private lastUi = new Map<string, number>();
  private schedule: ScheduledSound[] = [];
  private musicBus: GainNode | null = null;
  private music: AudioBufferSourceNode | null = null;
  /** Presentation delay of a frame drawn in rAF (≈ one 60 Hz frame). */
  visualLatencyMs = 16;

  get ready(): boolean {
    return !!this.ctx && this.ctx.state === 'running';
  }

  get isMuted(): boolean {
    return this.muted;
  }

  /** Must be called from a user gesture (autoplay policy). Safe to call repeatedly. */
  async unlock(): Promise<boolean> {
    if (typeof window === 'undefined') return false;
    if (!this.ctx) {
      const Ctor: AudioCtor | undefined =
        (window as unknown as { AudioContext?: AudioCtor }).AudioContext ??
        (window as unknown as { webkitAudioContext?: AudioCtor }).webkitAudioContext;
      if (!Ctor) return false;
      try {
        this.ctx = new Ctor({ latencyHint: 'interactive' });
      } catch {
        return false;
      }
      this.limiter = this.ctx.createDynamicsCompressor();
      this.limiter.threshold.value = -16;
      this.limiter.knee.value = 10;
      this.limiter.ratio.value = 8;
      this.limiter.attack.value = 0.002;
      this.limiter.release.value = 0.12;
      this.master = this.ctx.createGain();
      this.master.gain.value = this.targetGain();
      this.master.connect(this.limiter).connect(this.ctx.destination);
      this.noise = makeNoise(this.ctx);
    }
    if (this.ctx.state === 'suspended') {
      try {
        await this.ctx.resume();
      } catch {
        return false;
      }
    }
    return this.ctx.state === 'running';
  }

  private targetGain() {
    return this.muted ? 0 : this.volume * 0.62;
  }

  setVolume(volume: number): void {
    this.volume = Math.min(1, Math.max(0, volume));
    this.rampMaster();
    this.rampMusic(0.03);
  }

  setMuted(muted: boolean): void {
    this.muted = muted;
    this.rampMaster();
    if (muted) {
      this.cancelSpin(30);
      // an opening theme does not come back halfway through when the sound is turned on again
      this.stopMusic(150);
    }
  }

  get musicPlaying(): boolean {
    return !!this.music;
  }

  private musicGain() {
    return this.muted ? 0 : this.volume * MUSIC_LEVEL;
  }

  private rampMusic(timeConstant: number) {
    if (!this.ctx || !this.musicBus || !this.music) return;
    const t = this.ctx.currentTime;
    this.musicBus.gain.cancelScheduledValues(t);
    this.musicBus.gain.setTargetAtTime(this.musicGain(), t, timeConstant);
  }

  /**
   * Plays a recorded track once (fetched and decoded now). False when it cannot: no unlocked
   * context, muted, already playing, or the file failed to load or decode.
   */
  async playMusic(url: string): Promise<boolean> {
    if (!this.ctx || this.muted || this.ctx.state !== 'running' || this.music) return false;
    let buffer: AudioBuffer;
    try {
      const res = await fetch(url);
      if (!res.ok) return false;
      buffer = await this.ctx.decodeAudioData(await res.arrayBuffer());
    } catch {
      return false;
    }
    const ctx = this.ctx;
    if (!ctx || this.muted || this.music || ctx.state !== 'running') return false;
    if (!this.musicBus) {
      this.musicBus = ctx.createGain();
      this.musicBus.connect(ctx.destination);
    }
    const t = ctx.currentTime + 0.02;
    const level = this.musicGain() * (this.spinBus ? MUSIC_DUCK : 1);
    this.musicBus.gain.cancelScheduledValues(t);
    this.musicBus.gain.setValueAtTime(level, t);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.connect(this.musicBus);
    src.onended = () => {
      if (this.music === src) this.music = null;
      src.disconnect();
    };
    src.start(t);
    this.music = src;
    return true;
  }

  /** Fades the music out and stops it. */
  stopMusic(fadeMs = 250): void {
    const src = this.music;
    const bus = this.musicBus;
    this.music = null;
    if (!src || !bus || !this.ctx) return;
    const t = this.ctx.currentTime;
    bus.gain.cancelScheduledValues(t);
    bus.gain.setValueAtTime(bus.gain.value, t);
    bus.gain.linearRampToValueAtTime(0, t + fadeMs / 1000);
    try {
      src.stop(t + fadeMs / 1000 + 0.02);
    } catch {
      /* already stopped */
    }
  }

  private rampMaster() {
    if (!this.ctx || !this.master) return;
    const t = this.ctx.currentTime;
    this.master.gain.cancelScheduledValues(t);
    this.master.gain.setTargetAtTime(this.targetGain(), t, 0.03);
  }

  /** Map a performance.now() timestamp to the AudioContext clock (output-latency aware). */
  perfToContext(perf: number): number {
    const ctx = this.ctx!;
    const ts = typeof ctx.getOutputTimestamp === 'function' ? ctx.getOutputTimestamp() : null;
    if (ts && ts.performanceTime && ts.contextTime !== undefined && ts.performanceTime > 0) {
      return ts.contextTime + (perf - ts.performanceTime) / 1000;
    }
    const latency =
      (ctx as AudioContext & { outputLatency?: number }).outputLatency ?? ctx.baseLatency ?? 0;
    return ctx.currentTime + (perf - performance.now()) / 1000 - latency;
  }

  contextToPerf(contextTime: number): number {
    const ctx = this.ctx!;
    const ts = typeof ctx.getOutputTimestamp === 'function' ? ctx.getOutputTimestamp() : null;
    if (ts && ts.performanceTime && ts.contextTime !== undefined && ts.performanceTime > 0) {
      return ts.performanceTime + (contextTime - ts.contextTime) * 1000;
    }
    const latency =
      (ctx as AudioContext & { outputLatency?: number }).outputLatency ?? ctx.baseLatency ?? 0;
    return performance.now() + (contextTime - ctx.currentTime + latency) * 1000;
  }

  /** Schedules every sound of a spin in advance. Returns the schedule (for sync measurement). */
  scheduleTimeline(timeline: Timeline, t0Perf: number): ScheduledSound[] {
    this.cancelSpin(0);
    this.schedule = [];
    if (!this.ctx || !this.master || this.muted || this.ctx.state !== 'running')
      return this.schedule;
    const bus = this.ctx.createGain();
    bus.connect(this.master);
    this.spinBus = bus;
    const vc = this.voiceContext(bus, this.spinSources);
    const minStart = this.ctx.currentTime + 0.005;
    // the opening music steps back while the spin plays and comes back as it ends
    if (this.music && this.musicBus) {
      const from = Math.max(minStart, this.perfToContext(t0Perf + this.visualLatencyMs));
      const g = this.musicBus.gain;
      g.cancelScheduledValues(from);
      g.setTargetAtTime(this.musicGain() * MUSIC_DUCK, from, 0.08);
      g.setTargetAtTime(this.musicGain(), from + Math.max(timeline.duration, 0.3), 0.35);
    }
    // one spin-up sound per team (full spins start each team with its own strike)
    const startedReelSound = new Set<string>();

    for (const ev of timeline.events) {
      const visualPerf = t0Perf + ev.at * 1000;
      const when = Math.max(minStart, this.perfToContext(visualPerf + this.visualLatencyMs));
      let scheduled = true;
      switch (ev.type) {
        case 'spin:start':
          if (timeline.style === 'none') scheduled = false;
          else voices.activation(vc, when, timeline.speed === 'fast' ? 0.6 : 1);
          break;
        case 'reel:accelerate': {
          const key = timeline.events.some((e) => e.type === 'team:launch')
            ? (ev.team ?? 'all')
            : 'all';
          if (startedReelSound.has(key)) scheduled = false;
          else {
            voices.reelStart(vc, when);
            startedReelSound.add(key);
          }
          break;
        }
        case 'team:launch':
          voices.strike(vc, when, ev.team as TeamId);
          break;
        case 'reel:cover':
          voices.clink(vc, when, ev.order ?? 0);
          break;
        case 'spin:heartbeat':
          voices.heartbeat(vc, when, ev.order ?? 0);
          break;
        case 'reel:tick':
          voices.tick(vc, when, ev.intensity ?? 1);
          break;
        case 'reel:stop':
          voices.stop(vc, when, ev.order ?? 0, timeline.reels.length);
          break;
        case 'pokemon:reveal':
          if (timeline.style === 'none') scheduled = false;
          else
            voices.reveal(vc, when, ev.order ?? 0, ev.team as TeamId, timeline.reels.length || 10);
          break;
        case 'pokemon:accent':
          if (timeline.style === 'none') scheduled = false;
          else voices.accent(vc, when);
          break;
        case 'team:complete':
          if (
            timeline.style === 'none' ||
            (timeline.reels.length > 0 && timeline.reels.length < 10)
          )
            scheduled = false;
          else voices.teamComplete(vc, when, ev.team as TeamId);
          break;
        case 'spin:complete':
          if (timeline.reels.length > 0 && timeline.reels.length < 10) voices.uiConfirm(vc, when);
          else voices.finale(vc, when, timeline.style === 'none' ? 0.55 : 1);
          break;
        default:
          scheduled = false;
      }
      if (scheduled) {
        this.schedule.push({
          type: ev.type,
          reel: ev.reel,
          visualPerf,
          contextTime: when,
          expectedOutputPerf: this.contextToPerf(when),
        });
      }
    }
    return this.schedule;
  }

  lastSchedule(): readonly ScheduledSound[] {
    return this.schedule;
  }

  /** Skip: fade the pending spin sounds out and land with a short finale. */
  skipSpin(): void {
    this.cancelSpin(40);
    if (!this.ctx || !this.master || this.muted || this.ctx.state !== 'running') return;
    const vc = this.voiceContext(this.master, []);
    voices.finale(vc, this.ctx.currentTime + 0.02, 0.6);
  }

  /** Fade and stop every scheduled spin sound. */
  cancelSpin(fadeMs = 40): void {
    const ctx = this.ctx;
    const bus = this.spinBus;
    const sources = this.spinSources;
    this.spinBus = null;
    this.spinSources = [];
    if (!ctx || !bus) return;
    this.rampMusic(0.2);
    const t = ctx.currentTime;
    bus.gain.cancelScheduledValues(t);
    bus.gain.setValueAtTime(bus.gain.value, t);
    bus.gain.linearRampToValueAtTime(0, t + fadeMs / 1000);
    const stopAt = t + fadeMs / 1000 + 0.01;
    for (const s of sources) {
      try {
        s.stop(stopAt);
      } catch {
        /* already stopped */
      }
    }
    setTimeout(() => bus.disconnect(), fadeMs + 60);
  }

  /** Immediate interface sounds, rate-limited so rapid input never stacks into noise. */
  play(sound: UiSound): void {
    if (!this.ctx || !this.master || this.muted || this.ctx.state !== 'running') return;
    const now = performance.now();
    const minGap = sound === 'hover' ? 70 : 45;
    if (now - (this.lastUi.get(sound) ?? 0) < minGap) return;
    this.lastUi.set(sound, now);
    const vc = this.voiceContext(this.master, []);
    voices.ui(vc, this.ctx.currentTime + 0.005, sound);
  }

  private voiceContext(dest: AudioNode, track: AudioScheduledSourceNode[]): VoiceContext {
    return { ctx: this.ctx!, dest, noise: this.noise!, track: (n) => track.push(n) };
  }

  async dispose(): Promise<void> {
    this.cancelSpin(0);
    this.stopMusic(0);
    this.musicBus = null;
    if (this.ctx) {
      try {
        await this.ctx.close();
      } catch {
        /* ignore */
      }
    }
    this.ctx = null;
    this.master = null;
    this.limiter = null;
  }
}

function makeNoise(ctx: AudioContext): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * 1);
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 22222;
  for (let i = 0; i < length; i++) {
    seed = (seed * 16807) % 2147483647;
    data[i] = (seed / 2147483647) * 2 - 1;
  }
  return buffer;
}
