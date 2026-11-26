import { AnimationEngine } from '@/features/animation-engine/AnimationEngine';
import { AudioEngine } from '@/features/audio-engine/AudioEngine';
import type { TeamId } from '@/types/domain';

/** App-wide engine singletons. Both are inert until the first user interaction. */
export const animationEngine = new AnimationEngine();
export const audioEngine = new AudioEngine();

/**
 * What each reel shows during a spin. Written by the spin controller right before
 * AnimationEngine.start(); read by reel views in begin(). Plain data, no React.
 */
export const reelContent: {
  previous: (string | null)[];
  targets: (string | null)[];
  filler: Record<TeamId, string[]>;
} = {
  previous: Array(10).fill(null),
  targets: Array(10).fill(null),
  filler: { purple: [], orange: [] },
};

declare global {
  interface Window {
    __UNITE_SPIN_DEBUG__?: {
      visual: () => unknown;
      audio: () => unknown;
      frames: () => readonly number[];
    };
  }
}

if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('debug')) {
  window.__UNITE_SPIN_DEBUG__ = {
    visual: () => animationEngine.lastLog(),
    audio: () => audioEngine.lastSchedule(),
    frames: () => animationEngine.lastFrameTimes(),
  };
}
