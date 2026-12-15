/**
 * Provider-agnostic product analytics. Ships with NO external provider: events go to an in-memory
 * buffer (and the console in development). A provider can be registered later — only after the
 * applicable privacy/consent conditions are configured. No fingerprinting, no personal data.
 */
export type AnalyticsEvent =
  | 'page_view'
  | 'first_spin_started'
  | 'mode_selected'
  | 'spin_started'
  | 'spin_completed'
  | 'spin_skipped'
  | 'spin_failed'
  | 'pokemon_locked'
  | 'pokemon_rerolled'
  | 'pokemon_excluded'
  | 'team_swapped'
  | 'team_shared'
  | 'team_saved'
  | 'history_opened'
  | 'audio_toggled'
  | 'animation_speed_changed'
  | 'series_started'
  | 'series_game_recorded'
  | 'series_finished'
  | 'session_returned';

export type AnalyticsProps = Record<string, string | number | boolean | null>;

export interface AnalyticsProvider {
  name: string;
  track(event: AnalyticsEvent, props: AnalyticsProps, timestamp: number): void;
}

interface Entry {
  event: AnalyticsEvent;
  props: AnalyticsProps;
  t: number;
}

const BUFFER_LIMIT = 200;

class Analytics {
  private providers: AnalyticsProvider[] = [];
  private buffer: Entry[] = [];
  private sessionStart = typeof performance !== 'undefined' ? performance.now() : 0;
  private firstSpinSent = false;

  register(provider: AnalyticsProvider): void {
    this.providers.push(provider);
  }

  track(event: AnalyticsEvent, props: AnalyticsProps = {}): void {
    const t = Date.now();
    const entry = { event, props, t };
    this.buffer.push(entry);
    if (this.buffer.length > BUFFER_LIMIT) this.buffer.shift();
    if (import.meta.env?.DEV) console.debug('[analytics]', event, props);
    for (const p of this.providers) {
      try {
        p.track(event, props, t);
      } catch {
        /* a provider must never break the app */
      }
    }
  }

  /** Emits first_spin_started once per session with time-to-first-spin (key activation metric). */
  spinStarted(props: AnalyticsProps): void {
    if (!this.firstSpinSent) {
      this.firstSpinSent = true;
      const ms = Math.round(
        (typeof performance !== 'undefined' ? performance.now() : 0) - this.sessionStart,
      );
      this.track('first_spin_started', { ...props, msSinceLoad: ms });
    }
    this.track('spin_started', props);
  }

  recent(): readonly Entry[] {
    return this.buffer;
  }
}

export const analytics = new Analytics();
