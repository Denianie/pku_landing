import type { CharacterRig } from './relief';

/**
 * Brings a 3D figure to life on the stage, with the same habits as the 2D rig: it breathes,
 * sways a little, follows the visitor's pointer (with its head when it has one, else leaning),
 * drops onto the podium when its mode arrives, and squashes and hops when tapped. Time comes in
 * as dt, so it pauses and sleeps with the rest of the 3D decor. Pure three.js objects, no DOM.
 */

const GRAVITY = 2600; // design px / s²
const DROP_FROM = 320;
/** A turned figure, left alone this long, comes back to face the visitor (s). */
const SPIN_SETTLE_AFTER = 2.2;
const TAU = Math.PI * 2;

export class Puppet {
  private readonly rig: CharacterRig;
  private t = 0;
  private readonly phase: number;
  private gx = 0;
  private gy = 0;
  private y = 0;
  private vy = 0;
  private airborne = false;
  private sq = 0;
  private sqV = 0;
  private dropAt: number | null = null;
  private nextBlink: number;
  private blinkT = -1;
  /** Turn given by the visitor (full figures): angle, angular speed, the drag since the last frame. */
  private spinA = 0;
  private spinV = 0;
  private dragged = 0;
  private dragging = false;
  private idle = 0;
  private blend = 0;

  constructor(rig: CharacterRig, seed = 1) {
    this.rig = rig;
    this.phase = (seed % 97) / 15;
    this.nextBlink = 1.5 + (seed % 5) * 0.4;
  }

  /** Falls onto the podium `delay` s from now (it lands about 0.5 s later). */
  drop(delay: number): void {
    this.dropAt = this.t + delay;
    this.rig.root.visible = false;
  }

  /** Appears standing, without an entrance. */
  stand(): void {
    this.dropAt = null;
    this.airborne = false;
    this.y = 0;
    this.vy = 0;
    this.rig.root.visible = true;
  }

  /** The visitor takes hold of a full figure to turn it. */
  grab(): void {
    if (!this.rig.turns) return;
    this.dragging = true;
    this.dragged = 0;
    this.spinV = 0;
  }

  /** Turns it by `rad` (the visitor's drag); it follows at once. */
  turn(rad: number): void {
    if (!this.dragging) return;
    this.spinA += rad;
    this.dragged += rad;
  }

  /** Let go: it keeps spinning with the drag's speed, slows down, and later faces the visitor again. */
  release(): void {
    this.dragging = false;
    this.idle = 0;
  }

  /** The visitor's turn (radians), for tests and the debug handle. */
  get spin(): number {
    return this.spinA;
  }

  /**
   * 0 facing the visitor, 1 once turned ~25° away or more. A figure that has both shows its exact
   * front (the relief of the official render) at 0 and its full figure at 1.
   */
  get turnBlend(): number {
    return this.blend;
  }

  /** Tapped: a squash and a small hop. */
  boop(): void {
    this.sqV += 3.4;
    if (!this.airborne) {
      this.airborne = true;
      this.vy = 420;
    }
  }

  update(dt: number, mx: number, my: number): void {
    const { root, body, upper, eyes, pupils } = this.rig;
    this.t += dt;
    const t = this.t;

    // drop-in
    if (this.dropAt !== null && t >= this.dropAt) {
      this.dropAt = null;
      root.visible = true;
      this.airborne = true;
      this.y = DROP_FROM;
      this.vy = 0;
    }
    if (this.airborne) {
      this.vy -= GRAVITY * dt;
      this.y += this.vy * dt;
      if (this.y <= 0) {
        // landing: the harder the fall, the bigger the squash
        this.sqV += Math.min(4.5, -this.vy / 260);
        this.y = 0;
        this.vy = 0;
        this.airborne = false;
      }
    }
    this.sqV += (-170 * this.sq - 10 * this.sqV) * dt;
    this.sq += this.sqV * dt;
    if (Math.abs(this.sq) < 1e-4 && Math.abs(this.sqV) < 1e-3) this.sq = this.sqV = 0;
    const s = Math.max(-0.25, Math.min(0.3, this.sq));
    root.position.y = this.y;
    root.scale.set(1 + s * 0.45, 1 - s, 1 + s * 0.45);

    // breathing (belly) and a slow, slightly dizzy sway of the head
    const breath = Math.sin(t * 2 * Math.PI * 0.28 + this.phase);
    body.scale.set(1 - breath * 0.006, 1 + breath * 0.013, 1 - breath * 0.006);

    // gaze: the head leads, the body follows a little; smoothed like the 2D rig's head spring
    const k = Math.min(1, dt * 5);
    this.gx += (mx - this.gx) * k;
    this.gy += (my - this.gy) * k;
    // the visitor's turn: follows the drag, then coasts and slows; after a while alone it comes back
    // to face them by the shortest way (to the nearest whole turn, so it never unwinds)
    if (this.dragging) {
      if (dt > 0) this.spinV += (this.dragged / dt - this.spinV) * 0.5;
      this.dragged = 0;
    } else if (this.spinA !== 0 || this.spinV !== 0) {
      this.spinA += this.spinV * dt;
      this.spinV *= Math.exp(-2.6 * dt);
      this.idle += dt;
      if (this.idle > SPIN_SETTLE_AFTER && Math.abs(this.spinV) < 0.6) {
        const home = Math.round(this.spinA / TAU) * TAU;
        this.spinA += (home - this.spinA) * (1 - Math.exp(-3 * dt));
        this.spinV *= Math.exp(-6 * dt);
        if (Math.abs(home - this.spinA) < 1e-3 && Math.abs(this.spinV) < 1e-3) {
          this.spinA = 0;
          this.spinV = 0;
        }
      }
    }
    // how far it is turned from facing the visitor (any whole number of turns faces them again):
    // the exact front stays for the first few degrees, then the full figure takes over by ~25°
    const away = Math.abs(this.spinA - Math.round(this.spinA / TAU) * TAU);
    const fade = Math.min(1, Math.max(0, (away - 0.05) / (0.45 - 0.05)));
    this.blend = fade * fade * (3 - 2 * fade);
    // the visitor's turn goes on the figure's own turntable when it has one (a figure standing at
    // the render's angle turns about its own up axis, like on a turntable), else on the root
    const table = this.rig.turntable;
    if (table) table.rotation.y = this.spinA;
    const spinOnRoot = table ? 0 : this.spinA;
    if (upper) {
      root.rotation.y = this.gx * 0.22 + spinOnRoot;
      upper.rotation.y = this.gx * 0.42;
      upper.rotation.x = this.gy * 0.2 + Math.sin(t * 0.9 + this.phase) * 0.025;
      upper.rotation.z = Math.sin(t * 2 * Math.PI * 0.21 + this.phase) * 0.04;
    } else {
      // one piece: it leans towards the pointer — a relief has no back, so its turn stays small; a
      // full figure also turns as far as the visitor drags it — and sways a little on its feet
      root.rotation.y = this.gx * 0.32 + spinOnRoot;
      root.rotation.x = this.gy * 0.12;
      root.rotation.z = Math.sin(t * 2 * Math.PI * 0.21 + this.phase) * 0.03;
    }
    // the pupils drift towards the pointer inside the eye (their rest spot leans to the nose)
    for (const p of pupils ?? []) {
      const side = Math.sign(p.parent?.position.x ?? 1);
      p.position.x = -side * 3 + this.gx * 6;
      p.position.y = 2 - this.gy * 4;
    }

    // blinks every few seconds (sometimes a double)
    if (t >= this.nextBlink && this.blinkT < 0) {
      this.blinkT = 0;
      this.nextBlink = t + (Math.sin(t * 7.3 + this.phase) > 0.6 ? 0.3 : 2.4 + ((t * 13.7) % 2.6));
    }
    let lid = 1;
    if (this.blinkT >= 0) {
      this.blinkT += dt;
      lid = 1 - 0.9 * Math.sin(Math.min(1, this.blinkT / 0.13) * Math.PI);
      if (this.blinkT >= 0.13) this.blinkT = -1;
    }
    for (const e of eyes ?? []) e.scale.y = lid;
  }
}
