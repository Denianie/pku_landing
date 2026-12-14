import type { TimelineEvent } from '@/features/animation-engine/timeline';
import type { CharacterRig } from './rig';

/**
 * Machine ↔ characters synchronisation. Translates the machine's real timeline events (the same
 * ones the reels and the sound use, timeline.ts) into behaviour for the characters on the reels:
 *
 *   spin:start        visible characters jolt (startle) and start watching
 *   reel:decelerate   their eyes follow the reel that is slowing down
 *   (last decelerate) everybody holds their breath until the first result (anticipation)
 *   pokemon:reveal    the revealed one pops out from under the glass and wobbles (tipsy);
 *                     neighbours flinch and look at it; eyes move on to the next reveal
 *   pokemon:accent    the strongest pick does the big jump + proud hold instead
 *   team:complete     that team cheers in a wave along the row
 *   spin:complete     back to idle; skip / cancel → idle at once, no reactions
 *
 * The geometry (where each reel is) comes from the caller, so this class has no DOM and is shared
 * by the real machine (components/roulette/reelRig.ts) and the lab's simulated machine.
 */
export interface Cast {
  /** The rig of the character currently shown on a reel, or null (reel spinning, empty, emblem). */
  rig(slot: number): CharacterRig | null;
  /** Centre of a reel in any fixed coordinate system (px), or null when unknown. */
  centre(slot: number): { x: number; y: number } | null;
  /** All slots. */
  readonly slots: number;
}

export interface ChoreoEvent extends Pick<TimelineEvent, 'type' | 'at' | 'reel' | 'team'> {
  skipped?: boolean;
}

const TEAM = 5;
/** Seconds the shot glass needs to clear the card at a reveal (machine.css: 300 ms lift). */
export const GLASS = 0.16;
const column = (slot: number) => slot % TEAM;
const teamOf = (slot: number) => (slot < TEAM ? 'purple' : 'orange');
/** Saturating direction: a reel next door already gets most of the head turn. */
const dir = (d: number, scale: number) => d / (Math.abs(d) + scale);

export class ReelChoreographer {
  private readonly cast: Cast;
  private pending = new Set<number>();
  private decelerating = new Set<number>();
  private focus: number | null = null;
  private running = false;
  private accent: number | null = null;
  private pointer: { x: number; y: number } | null = null;

  constructor(cast: Cast) {
    this.cast = cast;
  }

  /** The reel the characters are looking at (null: free). */
  get focused(): number | null {
    return this.focus;
  }

  onEvent(ev: ChoreoEvent): void {
    const quiet = !!ev.skipped;
    switch (ev.type) {
      case 'spin:start': {
        this.running = true;
        this.pending.clear();
        this.decelerating.clear();
        this.accent = null;
        this.focus = null;
        this.each((rig) => {
          rig.setState('watch');
          rig.play('startle', { gain: 0.8 });
        });
        break;
      }
      case 'reel:accelerate':
        if (ev.reel !== undefined) this.pending.add(ev.reel);
        break;
      case 'reel:decelerate':
        if (ev.reel === undefined) break;
        this.decelerating.add(ev.reel);
        this.setFocus(ev.reel);
        if (this.decelerating.size >= this.pending.size && this.pending.size > 0)
          this.each((rig) => rig.setState('hold'));
        break;
      case 'pokemon:reveal': {
        const r = ev.reel;
        if (r === undefined) break;
        this.pending.delete(r);
        // instant speed reveals everything at t = 0 (motion timelines never do): no reactions
        const instant = ev.at === 0;
        if (instant) this.each((x) => x.clearMoves());
        const rig = this.cast.rig(r);
        if (rig) {
          rig.setState(this.pending.size ? 'watch' : 'idle');
          if (!quiet && !instant) {
            // squashed under the glass until it has mostly lifted (300 ms, machine.css), then out
            rig.play('pop', { delay: GLASS, hold: true });
            rig.play('tipsy', { delay: GLASS + 0.42 });
          }
        }
        if (!quiet && !instant) this.neighboursReact(r);
        // eyes move on: the next reel to reveal (purple row first, then orange), else free
        const next = [...this.pending].sort((a, b) => a - b)[0];
        if (next !== undefined) {
          this.each((x) => x.setState('watch'), r);
          this.setFocus(next);
        } else {
          this.setFocus(null);
        }
        break;
      }
      case 'pokemon:accent': {
        if (ev.reel === undefined || quiet) break;
        this.accent = ev.reel;
        const rig = this.cast.rig(ev.reel);
        if (rig) {
          rig.clearMoves();
          rig.play('power', { delay: GLASS * 0.6, hold: true });
        }
        break;
      }
      case 'team:complete': {
        if (quiet || !ev.team) break;
        for (let s = 0; s < this.cast.slots; s++) {
          if (teamOf(s) !== ev.team || s === this.accent) continue;
          // after the last pop has landed, a wave along the row
          this.cast.rig(s)?.play('cheer', { delay: GLASS + 0.42 + column(s) * 0.07, gain: 0.85 });
        }
        break;
      }
      case 'spin:complete':
      case 'spin:skip':
      case 'spin:cancel': {
        this.running = false;
        this.pending.clear();
        this.decelerating.clear();
        this.setFocus(null);
        this.each((rig) => {
          if (ev.type !== 'spin:complete') rig.clearMoves();
          rig.setState('idle');
        });
        this.applyPointer();
        break;
      }
      default:
        break;
    }
  }

  /** The visitor's pointer over the machine (same coordinates as centre()); null when it leaves. */
  setPointer(p: { x: number; y: number } | null): void {
    this.pointer = p;
    if (!this.running) this.applyPointer();
  }

  /** Re-aims every character at the current focus (after a reel's actor appears, or a resize). */
  refreshGaze(): void {
    if (this.focus !== null) this.setFocus(this.focus);
    else this.applyPointer();
  }

  private each(fn: (rig: CharacterRig, slot: number) => void, except?: number) {
    for (let s = 0; s < this.cast.slots; s++) {
      if (s === except) continue;
      const rig = this.cast.rig(s);
      if (rig) fn(rig, s);
    }
  }

  private setFocus(slot: number | null) {
    this.focus = slot;
    const target = slot === null ? null : this.cast.centre(slot);
    this.each((rig, s) => {
      if (slot === null || !target || s === slot) {
        rig.lookAway();
        return;
      }
      const c = this.cast.centre(s);
      if (!c) return rig.lookAway();
      rig.look(dir(target.x - c.x, 150), dir(target.y - c.y, 150) * 0.8, 1);
    });
  }

  private applyPointer() {
    const p = this.pointer;
    this.each((rig, s) => {
      const c = this.cast.centre(s);
      if (!p || !c) return rig.lookAway();
      rig.look(dir(p.x - c.x, 220), dir(p.y - c.y, 220) * 0.8, 0.85);
    });
  }

  private neighboursReact(r: number) {
    const rc = this.cast.centre(r);
    this.each((rig, s) => {
      const near =
        (teamOf(s) === teamOf(r) && Math.abs(column(s) - column(r)) === 1) ||
        (teamOf(s) !== teamOf(r) && column(s) === column(r));
      if (!near) return;
      const c = this.cast.centre(s);
      const dx = rc && c ? rc.x - c.x : column(r) - column(s);
      // straight above / below: a jolt; beside: head snaps towards it, body recoils
      if (Math.abs(dx) < 8) rig.play('startle', { gain: 0.5 });
      else rig.play('flinch', { dir: Math.sign(dx), gain: 0.7 });
    }, r);
  }
}
