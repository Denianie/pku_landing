import { PROP_HIT, PROPS } from '@/features/hero/xmas';
import { seeded } from '@/features/hero/blizzard';

/**
 * Animates the winter props of the current slide (markup: XmasProps.tsx) with JavaScript, driven by
 * the blizzard's loop (components/hero/blizzard.ts) so the whole scene shares one clock and one wind:
 *
 *  - snowman: breathes, blinks at odd intervals, waves its branch now and then, its eyes and head
 *    follow the pointer, the scarf's tail and the cap's bobble ride the wind;
 *  - reindeer: breathes, lowers its head to sniff the snow and looks up again, twitches an ear,
 *    flicks its tail, turns its head a little towards the pointer;
 *  - firs: lean with each gust and sway back;
 *  - a tap on any of them: a hop with squash and stretch (the snow puffs out from the same tap);
 *  - GENERAR (`cheer`): everyone hops in turn and the snowman waves.
 *
 * Only `transform` attributes on small SVG groups: cheap, and nothing to lay out again.
 */

export interface PropsAnimator {
  /** t: seconds on the scene's clock; wind in px/s; pointer in design px (null when away). */
  update(t: number, dt: number, wind: number, pointer: { x: number; y: number } | null): void;
  /** A tap at a design point: true when it hit a prop (which hops). */
  tap(x: number, y: number): boolean;
  cheer(): void;
}

interface Hop {
  at: number;
  height: number;
}

const HOP_TIME = 0.55;

/** Height and squash of a hop `since` seconds after it started (squash on take-off and landing). */
function hopPose(since: number, height: number): { y: number; sx: number; sy: number } {
  if (since < 0) return { y: 0, sx: 1, sy: 1 };
  if (since < 0.08) {
    const k = since / 0.08; // crouch
    return { y: 0, sx: 1 + 0.1 * k, sy: 1 - 0.12 * k };
  }
  const p = (since - 0.08) / HOP_TIME;
  if (p < 1) {
    const stretch = 0.08 * Math.sin(p * Math.PI);
    return { y: -height * 4 * p * (1 - p), sx: 1 - stretch, sy: 1 + stretch };
  }
  const q = (p - 1) * HOP_TIME; // landing squash, settling
  if (q < 0.25) {
    const k = Math.exp(-q * 14) * Math.cos(q * 30);
    return { y: 0, sx: 1 + 0.12 * k, sy: 1 - 0.14 * k };
  }
  return { y: 0, sx: 1, sy: 1 };
}

export function animateProps(root: SVGSVGElement, narrow: () => boolean): PropsAnimator {
  const rnd = seeded(1225);
  const part = (prop: string, name: string, i = 0) =>
    root.querySelectorAll<SVGGElement>(`[data-prop="${prop}"] [data-part="${name}"]`)[i] ?? null;
  const set = (el: SVGGElement | null, transform: string) =>
    el?.setAttribute('transform', transform);

  const snow = {
    body: part('snowman', 'body'),
    head: part('snowman', 'head'),
    eyes: part('snowman', 'eyes'),
    armL: part('snowman', 'arm-l'),
    armR: part('snowman', 'arm-r'),
    scarf: part('snowman', 'scarf'),
    bobble: part('snowman', 'bobble'),
  };
  const deer = {
    body: part('reindeer', 'body'),
    head: part('reindeer', 'head'),
    ear: part('reindeer', 'ear'),
    tail: part('reindeer', 'tail'),
  };
  const firs = PROPS.firs.map((_, i) => part('fir', 'sway', i));

  const hops = {
    snowman: null as Hop | null,
    reindeer: null as Hop | null,
    firs: [] as (Hop | null)[],
  };
  let nextBlink = 1.5 + rnd() * 2;
  let blinkAt = -10;
  let nextWave = 4 + rnd() * 4;
  let waveAt = -10;
  let nextSniff = 3 + rnd() * 3;
  let sniffAt = -10;
  let nextTwitch = 2 + rnd() * 3;
  let twitchAt = -10;
  let nextFlick = 1.5 + rnd() * 3;
  let flickAt = -10;
  let now = 0;
  let look = 0; // smoothed head turn towards the pointer, -1..1
  let lookY = 0;
  let deerLook = 0;
  let bobble = 0;
  let bobbleV = 0;
  const firLean = firs.map(() => 0);
  const firShake: (Hop | null)[] = firs.map(() => null);

  const spot = (s: {
    x: number;
    y: number;
    k: number;
    narrow: { x: number; y: number; k: number } | null;
  }) => (narrow() && s.narrow ? s.narrow : s);

  const update: PropsAnimator['update'] = (t, dt, wind, pointer) => {
    now = t;
    // ── snowman
    if (t > nextBlink) {
      blinkAt = t;
      nextBlink = t + 2.2 + rnd() * 3.5;
    }
    if (t > nextWave) {
      waveAt = t;
      nextWave = t + 7 + rnd() * 5;
    }
    const sm = spot(PROPS.snowman);
    const target = pointer
      ? Math.max(-1, Math.min(1, (pointer.x - sm.x) / 400))
      : Math.sin(t * 0.35) * 0.25;
    const targetY = pointer
      ? Math.max(-1, Math.min(1, (pointer.y - (sm.y - 150 * sm.k)) / 300))
      : 0;
    look += (target - look) * Math.min(1, dt * 4);
    lookY += (targetY - lookY) * Math.min(1, dt * 4);
    const hs = hops.snowman ? t - hops.snowman.at : 99;
    const hp = hopPose(hs, hops.snowman?.height ?? 0);
    if (hs > HOP_TIME + 0.4) hops.snowman = null;
    const breath = 1 + 0.012 * Math.sin(t * 1.7);
    set(
      snow.body,
      `translate(0 ${hp.y.toFixed(2)}) scale(${hp.sx.toFixed(3)} ${(hp.sy * breath).toFixed(3)})`,
    );
    const headTilt = look * 8 + Math.sin(t * 0.9) * 2 + (wind - 60) * 0.012;
    set(snow.head, `rotate(${headTilt.toFixed(2)} 0 -128)`);
    const sinceBlink = t - blinkAt;
    const lid = sinceBlink < 0.16 ? Math.max(0.08, Math.abs(1 - sinceBlink / 0.08)) : 1;
    set(
      snow.eyes,
      `translate(${(look * 2.4).toFixed(2)} ${(-156 + lookY * 1.6).toFixed(2)}) scale(1 ${lid.toFixed(2)}) translate(0 156)`,
    );
    const sinceWave = t - waveAt;
    const waving = sinceWave >= 0 && sinceWave < 1.6;
    const lift = waving
      ? Math.sin(Math.min(1, sinceWave / 0.25) * (Math.PI / 2)) *
        (1 - Math.max(0, sinceWave - 1.3) / 0.3)
      : 0;
    const armR = -lift * (48 + 16 * Math.sin(sinceWave * 14)) + Math.sin(t * 1.3) * 3;
    set(snow.armR, `rotate(${armR.toFixed(2)} 26 -104)`);
    set(snow.armL, `rotate(${(Math.sin(t * 1.1 + 1) * 3 + hp.y * -0.1).toFixed(2)} -26 -104)`);
    const scarf = 6 + Math.min(45, wind * 0.16) + Math.sin(t * (6 + wind / 40)) * (3 + wind / 30);
    set(snow.scarf, `rotate(${(-scarf).toFixed(2)} 11 -124)`);
    // the bobble: a little spring pushed by the hop and the wind
    const pull = (wind - 60) * 0.05 + hp.y * -0.6;
    bobbleV += (pull - bobble) * dt * 40 - bobbleV * dt * 6;
    bobble += bobbleV * dt;
    set(snow.bobble, `rotate(${bobble.toFixed(2)} 0 -186)`);

    // ── reindeer
    if (t > nextSniff) {
      sniffAt = t;
      nextSniff = t + 6 + rnd() * 5;
    }
    if (t > nextTwitch) {
      twitchAt = t;
      nextTwitch = t + 2.5 + rnd() * 4;
    }
    if (t > nextFlick) {
      flickAt = t;
      nextFlick = t + 1.8 + rnd() * 3.5;
    }
    const rd = PROPS.reindeer;
    const deerTarget = pointer ? Math.max(-1, Math.min(1, (pointer.y - (rd.y - 110)) / 300)) : 0;
    deerLook += (deerTarget - deerLook) * Math.min(1, dt * 3);
    const sniff = t - sniffAt;
    const down = sniff >= 0 && sniff < 2.6 ? Math.sin(Math.min(1, sniff / 2.6) * Math.PI) : 0;
    const nibble = down > 0.6 ? Math.sin(t * 18) * 1.5 : 0;
    const hd = hops.reindeer ? t - hops.reindeer.at : 99;
    const hpd = hopPose(hd, hops.reindeer?.height ?? 0);
    if (hd > HOP_TIME + 0.4) hops.reindeer = null;
    set(
      deer.body,
      `translate(0 ${hpd.y.toFixed(2)}) scale(${hpd.sx.toFixed(3)} ${(hpd.sy * (1 + 0.01 * Math.sin(t * 1.5 + 2))).toFixed(3)})`,
    );
    const headAngle =
      down * 32 + nibble + deerLook * 10 + Math.sin(t * 0.8) * 2 - (hpd.y < -2 ? 8 : 0);
    set(deer.head, `rotate(${headAngle.toFixed(2)} 26 -74)`);
    const tw = t - twitchAt;
    set(
      deer.ear,
      `rotate(${(tw >= 0 && tw < 0.3 ? Math.sin((tw / 0.3) * Math.PI * 2) * 22 : 0).toFixed(2)} 30 -118)`,
    );
    const fl = t - flickAt;
    set(
      deer.tail,
      `rotate(${(fl >= 0 && fl < 0.45 ? Math.sin((fl / 0.45) * Math.PI * 3) * 25 : 0).toFixed(2)} -38 -70)`,
    );

    // ── firs: lean with the gusts, with a little lag, and shake on a tap
    firs.forEach((el, i) => {
      const goal = (wind - 34) * 0.03 + Math.sin(t * 1.2 + i * 1.7) * 0.8;
      firLean[i]! += (goal - firLean[i]!) * Math.min(1, dt * 2.2);
      const sh = firShake[i];
      const s = sh ? t - sh.at : 99;
      const shake = s < 1.2 ? Math.sin(s * 22) * 7 * Math.exp(-s * 3.5) : 0;
      if (s >= 1.2) firShake[i] = null;
      set(el, `rotate(${(firLean[i]! + shake).toFixed(2)} 0 0)`);
    });
  };

  const hit = (
    x: number,
    y: number,
    s: { x: number; y: number; k: number },
    h: { cy: number; r: number },
  ) => Math.hypot(x - s.x, y - (s.y + h.cy * s.k)) < h.r * s.k;

  return {
    update,
    tap: (x, y) => {
      if (hit(x, y, spot(PROPS.snowman), PROP_HIT.snowman)) {
        hops.snowman = { at: now, height: 26 };
        waveAt = now + 0.2;
        return true;
      }
      if (!narrow() && hit(x, y, PROPS.reindeer, PROP_HIT.reindeer)) {
        hops.reindeer = { at: now, height: 30 };
        flickAt = now;
        return true;
      }
      if (!narrow()) {
        const i = PROPS.firs.findIndex((s) => hit(x, y, s, PROP_HIT.fir));
        if (i >= 0) {
          firShake[i] = { at: now, height: 0 };
          return true;
        }
      }
      return false;
    },
    cheer: () => {
      hops.reindeer = { at: now + 0.05, height: 34 };
      hops.snowman = { at: now + 0.25, height: 30 };
      waveAt = now + 0.35;
      firShake.forEach((_, i) => (firShake[i] = { at: now + 0.1 * i, height: 0 }));
    },
  };
}
