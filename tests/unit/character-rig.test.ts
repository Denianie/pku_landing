import { describe, expect, it } from 'vitest';
import { SecondOrder, spring } from '@/features/character-rig/dynamics';
import { project, squareToQuad, toMatrix3d } from '@/features/character-rig/homography';
import { deformLattice, vertexCount } from '@/features/character-rig/lattice';
import { MOVES, sampleTrack } from '@/features/character-rig/moves';
import { CHANNELS, LIMITS, restPose, type Pose } from '@/features/character-rig/pose';
import { CharacterRig, defaultSettings } from '@/features/character-rig/rig';
import {
  ReelChoreographer,
  ROLE_CHEER,
  STARE,
  type Cast,
} from '@/features/character-rig/choreography';
import { FUNCTIONAL_ROLES } from '@/types/domain';
import { buildTimeline } from '@/features/animation-engine/timeline';
import { artId, buildFlexField, type FlexZoneData } from '@/features/character-rig/flex';
import flexJson from '@/data/rig-flex.json';
import { analyse } from '../../scripts/build-rig-flex';

const run = (s: SecondOrder, target: number, seconds: number, fps: number) => {
  const dt = 1 / fps;
  let peak = -Infinity;
  for (let t = 0; t < seconds - 1e-9; t += dt) peak = Math.max(peak, s.update(dt, target));
  return { value: s.y, peak };
};

describe('second-order dynamics', () => {
  it('settles on the target and does not depend on the frame rate', () => {
    const results = [20, 60, 144].map((fps) => run(new SecondOrder(spring(2, 0.4, 0)), 1, 3, fps));
    for (const r of results) expect(r.value).toBeCloseTo(1, 2);
    // same overshoot at 20, 60 and 144 fps (within 2 % of the step)
    const peaks = results.map((r) => r.peak);
    expect(Math.max(...peaks) - Math.min(...peaks)).toBeLessThan(0.02);
    expect(peaks[1]).toBeGreaterThan(1.1); // z = 0.4 overshoots
  });

  it('anticipates with a negative initial response', () => {
    const s = new SecondOrder(spring(2, 0.6, -1.5));
    let min = 0;
    for (let i = 0; i < 30; i++) min = Math.min(min, s.update(1 / 60, 1));
    expect(min).toBeLessThan(-0.05);
  });

  it('survives a long hitch without blowing up', () => {
    const s = new SecondOrder(spring(6, 0.1, 2));
    s.update(0.5, 1);
    expect(Number.isFinite(s.y)).toBe(true);
    expect(Math.abs(s.y)).toBeLessThan(5);
  });
});

describe('homography (rectangle → quad)', () => {
  it('sends the unit square corners onto the quad corners', () => {
    const q = [10, 5, 120, 12, 110, 160, -4, 150] as const;
    const m = squareToQuad(...q)!;
    const corners: [number, number][] = [
      [0, 0],
      [1, 0],
      [1, 1],
      [0, 1],
    ];
    corners.forEach(([u, v], i) => {
      const [x, y] = project(m, u, v);
      expect(x).toBeCloseTo(q[i * 2]!, 6);
      expect(y).toBeCloseTo(q[i * 2 + 1]!, 6);
    });
  });

  it('is affine for parallelograms and prints a CSS matrix3d', () => {
    const m = squareToQuad(0, 0, 50, 0, 50, 80, 0, 80)!;
    expect(m[6]).toBe(0);
    expect(m[7]).toBe(0);
    expect(toMatrix3d(m, 50, 80)).toBe('matrix3d(1.000000,0,0,0,0,1.000000,0,0,0,0,1,0,0,0,0,1)');
  });
});

describe('lattice', () => {
  const spec = { cols: 3, rows: 4 };
  const W = 120;
  const H = 160;
  const out = new Float32Array(vertexCount(spec) * 2);

  it('the rest pose is the regular grid', () => {
    deformLattice(restPose(), spec, W, H, out);
    let i = 0;
    for (let r = 0; r <= spec.rows; r++)
      for (let c = 0; c <= spec.cols; c++) {
        expect(out[i++]).toBeCloseTo((c / spec.cols) * W, 4);
        expect(out[i++]).toBeCloseTo((r / spec.rows) * H, 4);
      }
  });

  it('keeps the feet planted when leaning, bending or turning', () => {
    const pose = { ...restPose(), lean: 0.2, bend: 0.1, turn: 0.8, nod: 0.5, lag: 0.05 };
    deformLattice(pose, spec, W, H, out);
    const feet = (spec.rows * (spec.cols + 1) + 0) * 2;
    // bottom row stays on the floor line, the head end moves
    for (let c = 0; c <= spec.cols; c++) expect(out[feet + c * 2 + 1]).toBeCloseTo(H, 3);
    expect(Math.abs(out[0]! - 0)).toBeGreaterThan(10);
  });

  it('squash & stretch roughly preserve the area', () => {
    for (const squash of [0.25, -0.25]) {
      deformLattice({ ...restPose(), squash }, spec, W, H, out);
      const cols = spec.cols + 1;
      const top = out[1]!;
      const width = out[(spec.rows * cols + spec.cols) * 2]! - out[spec.rows * cols * 2]!;
      const area = (H - top) * width;
      expect(area / (W * H)).toBeGreaterThan(0.9);
      expect(area / (W * H)).toBeLessThan(1.1);
    }
  });
});

describe('moves', () => {
  it('every reaction ends exactly at rest (no leftover pose)', () => {
    for (const [name, move] of Object.entries(MOVES)) {
      for (const [ch, keys] of Object.entries(move.tracks ?? {})) {
        expect(sampleTrack(keys!, move.duration + 1), `${name}.${ch}`).toBe(0);
      }
    }
  });

  it('hold keys step, eased keys interpolate', () => {
    const keys = [
      [0, 0],
      [1, 1, 'hold'],
      [2, 0, 'inOut'],
    ] as const;
    expect(sampleTrack(keys, 0.99)).toBe(0);
    expect(sampleTrack(keys, 1)).toBe(1);
    expect(sampleTrack(keys, 1.5)).toBeCloseTo(0.5, 5);
  });
});

const within = (p: Pose) => CHANNELS.every((k) => Math.abs(p[k]) <= LIMITS[k] + 1e-9);

describe('character rig', () => {
  it('is deterministic per seed and always inside the limits', () => {
    const a = new CharacterRig(42);
    const b = new CharacterRig(42);
    for (let i = 0; i < 600; i++) {
      if (i === 100) {
        a.play('power');
        b.play('power');
      }
      const pa = a.update(1 / 60);
      const pb = b.update(1 / 60);
      expect(within(pa)).toBe(true);
      expect(pa).toEqual(pb);
    }
  });

  it('is alive in idle and still in rest', () => {
    const rig = new CharacterRig(7);
    const seen = new Set<number>();
    for (let i = 0; i < 240; i++) seen.add(Math.round(rig.update(1 / 60).breath * 1000));
    expect(seen.size).toBeGreaterThan(20);
    rig.setState('rest');
    for (let i = 0; i < 600; i++) rig.update(1 / 60);
    const p = rig.pose;
    for (const k of CHANNELS) expect(Math.abs(p[k])).toBeLessThan(0.01);
    expect(rig.busy()).toBe(false);
  });

  it('a pop squashes, lifts and comes back to rest', () => {
    const settings = defaultSettings();
    settings.toggles = {
      ...settings.toggles,
      breath: false,
      sway: false,
      micro: false,
      blink: false,
    };
    const rig = new CharacterRig(3, settings);
    rig.setState('rest');
    rig.play('pop');
    let minY = 0;
    let maxSquash = 0;
    for (let i = 0; i < 30; i++) {
      const p = rig.update(1 / 60);
      minY = Math.min(minY, p.y);
      maxSquash = Math.max(maxSquash, p.squash);
    }
    expect(minY).toBeLessThan(-0.05);
    expect(maxSquash).toBeGreaterThan(0.05);
    for (let i = 0; i < 300; i++) rig.update(1 / 60);
    expect(Math.abs(rig.pose.squash)).toBeLessThan(0.005);
    expect(rig.busy()).toBe(false);
  });

  it('intensity 0 freezes every layer', () => {
    const settings = defaultSettings();
    settings.intensity = 0;
    const rig = new CharacterRig(9, settings);
    rig.play('power');
    for (let i = 0; i < 120; i++) rig.update(1 / 60);
    for (const k of CHANNELS) expect(Math.abs(rig.pose[k])).toBeLessThan(1e-6);
  });
});

describe('machine ↔ characters choreography', () => {
  const makeCast = (active: number[]) => {
    const rigs = new Map(active.map((s) => [s, new CharacterRig(s)]));
    const cast: Cast = {
      slots: 10,
      rig: (s) => rigs.get(s) ?? null,
      centre: (s) => ({ x: (s % 5) * 120, y: s < 5 ? 0 : 200 }),
    };
    return { rigs, cast };
  };

  it('follows the real timeline: hold before the results, pop, power, cheer, idle', () => {
    const { rigs, cast } = makeCast([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const choreo = new ReelChoreographer(cast);
    const tl = buildTimeline({ speed: 'cinematic', reducedMotion: false, accent: 7 });
    const seen: Record<string, string[]> = {};
    let held = false;
    for (const ev of tl.events) {
      if (ev.type === 'reel:tick') continue;
      choreo.onEvent(ev);
      if (ev.type === 'reel:decelerate' && rigs.get(0)!.state === 'hold') held = true;
      if (
        ev.type === 'pokemon:reveal' ||
        ev.type === 'pokemon:accent' ||
        ev.type === 'team:complete'
      )
        for (const [s, rig] of rigs)
          for (const m of rig.playing().concat()) (seen[s] ??= []).push(m);
      // pending moves (delayed) are not "playing" yet: count them through a short update
      if (ev.type === 'team:complete') for (const rig of rigs.values()) rig.update(0.9);
      if (ev.type === 'team:complete')
        for (const [s, rig] of rigs) (seen[s] ??= []).push(...rig.playing());
    }
    expect(held).toBe(true);
    expect(seen[7]).toContain('power');
    expect(seen[0]).toContain('pop');
    expect(seen[1]).toContain('cheer');
    expect(rigs.get(3)!.state).toBe('idle');
  });

  it('skip and instant spins never trigger reactions', () => {
    const { rigs, cast } = makeCast([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]);
    const choreo = new ReelChoreographer(cast);
    for (const ev of buildTimeline({ speed: 'instant', reducedMotion: false }).events)
      choreo.onEvent(ev);
    for (const rig of rigs.values()) {
      rig.update(0.016);
      expect(rig.playing().filter((m) => m !== 'blink')).toEqual([]);
    }
    choreo.onEvent({ type: 'spin:start', at: 0 });
    choreo.onEvent({ type: 'pokemon:reveal', at: 3.3, reel: 2, skipped: true });
    choreo.onEvent({ type: 'spin:skip', at: 3.3, skipped: true });
    for (const rig of rigs.values()) {
      rig.update(0.016);
      expect(rig.playing().filter((m) => m !== 'blink')).toEqual([]);
      expect(rig.state).toBe('idle');
    }
  });

  it('during a reroll the others look at the reel that spins', () => {
    const { rigs, cast } = makeCast([0, 1, 3, 4]);
    const choreo = new ReelChoreographer(cast);
    const tl = buildTimeline({ speed: 'fast', reducedMotion: false, reels: [2] });
    for (const ev of tl.events) {
      if (ev.type === 'reel:decelerate') {
        choreo.onEvent(ev);
        break;
      }
      choreo.onEvent(ev);
    }
    expect(choreo.focused).toBe(2);
    // slot 1 is left of 2 → looks right; slot 3 → looks left
    const p1 = rigs.get(1)!;
    const p3 = rigs.get(3)!;
    for (let i = 0; i < 60; i++) {
      p1.update(1 / 60);
      p3.update(1 / 60);
    }
    expect(p1.state).toBe('hold');
    expect(p1.pose.turn).toBeGreaterThan(0.2);
    expect(p3.pose.turn).toBeLessThan(-0.2);
  });
});

describe('role cheers and the staredown', () => {
  const roles = ['jungle', 'tank', 'support', 'carry', 'bruiser'] as const;
  const build = () => {
    const rigs = new Map(Array.from({ length: 10 }, (_, s) => [s, new CharacterRig(50 + s)]));
    const cast: Cast = {
      slots: 10,
      rig: (s) => rigs.get(s) ?? null,
      centre: (s) => ({ x: (s % 5) * 120, y: s < 5 ? 0 : 200 }),
      role: (s) => roles[s % 5]!,
      // slot 2 is the strongest purple, slot 7 the strongest overall (orange)
      power: (s) => (s === 7 ? 0.95 : s === 2 ? 0.9 : 0.3),
    };
    return { rigs, cast };
  };

  it('every functional role has its own celebration, and the moves end at rest', () => {
    expect(Object.keys(ROLE_CHEER).sort()).toEqual([...FUNCTIONAL_ROLES].sort());
    expect(new Set(Object.values(ROLE_CHEER)).size).toBe(FUNCTIONAL_ROLES.length);
  });

  it('team complete: each member celebrates in its role, the strongest keeps its jump', () => {
    const { rigs, cast } = build();
    const choreo = new ReelChoreographer(cast);
    for (const ev of buildTimeline({ speed: 'cinematic', reducedMotion: false, accent: 7 })
      .events) {
      if (ev.type === 'reel:tick') continue;
      choreo.onEvent(ev);
      if (ev.type === 'team:complete' && ev.team === 'orange') {
        for (const rig of rigs.values()) rig.update(0.9);
        for (const s of [5, 6, 8, 9])
          expect(rigs.get(s)!.playing()).toContain(ROLE_CHEER[roles[s % 5]!]);
        expect(rigs.get(7)!.playing()).not.toContain(ROLE_CHEER[roles[2]]);
      }
    }
  });

  it('series game won: the winners cheer in their roles, the others look up at them', () => {
    const { rigs, cast } = build();
    const choreo = new ReelChoreographer(cast);
    choreo.celebrate('purple');
    for (const rig of rigs.values()) rig.update(0.4);
    for (const s of [0, 1, 2, 3, 4])
      expect(rigs.get(s)!.playing()).toContain(ROLE_CHEER[roles[s]!]);
    let nod = 0;
    for (let i = 0; i < 30; i++) {
      for (const rig of rigs.values()) rig.update(1 / 60);
      nod += rigs.get(7)!.pose.nod / 30;
    }
    expect(rigs.get(7)!.playing()).toEqual([]);
    expect(nod).toBeLessThan(-0.05); // orange is the lower row: it looks up at purple
  });

  it('after the spin the strongest and the rival strongest look at each other', () => {
    const { rigs, cast } = build();
    const choreo = new ReelChoreographer(cast);
    for (const ev of buildTimeline({ speed: 'fast', reducedMotion: false, accent: 7 }).events)
      if (ev.type !== 'reel:tick') choreo.onEvent(ev);
    // a pointer over the machine must not steal the stare
    choreo.setPointer({ x: 600, y: 400 });
    // mean head pitch over the stare (their pops and wobbles are still playing on top)
    let up = 0;
    let down = 0;
    const frames = Math.floor(STARE * 60);
    for (let i = 0; i < frames; i++) {
      for (const rig of rigs.values()) rig.update(1 / 60);
      up += rigs.get(7)!.pose.nod / frames;
      down += rigs.get(2)!.pose.nod / frames;
    }
    // 7 (orange, below) looks up at 2 (purple, above, same column); 2 looks down at 7
    expect(up).toBeLessThan(-0.08);
    expect(down).toBeGreaterThan(0.08);
    // and lets go afterwards
    for (let i = 0; i < 150; i++) rigs.get(7)!.update(1 / 60);
    expect(rigs.get(7)!.pose.nod).toBeGreaterThan(-0.15);
  });
});

describe('flexible zones (tails, wings, ears)', () => {
  const spec = { cols: 4, rows: 6 };
  // a tail from the body's middle out to the upper right, like Pikachu's
  const TAIL: FlexZoneData[] = [[0.5, 0.6, 1, 0.2, 0.06]];

  it('weights grow from the root along the zone; the feet row never moves', () => {
    const field = buildFlexField(TAIL, spec, 1)!;
    expect(field).not.toBeNull();
    const w = field.weights[0]!;
    const at = (c: number, r: number) => w[r * (spec.cols + 1) + c]!;
    expect(at(4, 1)).toBeGreaterThan(0.3); // near the tip
    expect(at(0, 1)).toBe(0); // the far side of the body
    for (let c = 0; c <= spec.cols; c++) expect(at(c, spec.rows)).toBe(0);
    expect(buildFlexField(undefined, spec, 1)).toBeNull();
    expect(buildFlexField([], spec, 1)).toBeNull();
  });

  it('at rest the lattice is the exact grid; follow-through swings only the zone', () => {
    const field = buildFlexField(TAIL, spec, 1)!;
    const n = (spec.cols + 1) * (spec.rows + 1) * 2;
    const plain = deformLattice(restPose(), spec, 200, 200, new Float32Array(n));
    const rest = deformLattice(restPose(), spec, 200, 200, new Float32Array(n), field);
    expect([...rest]).toEqual([...plain]);
    const swung = deformLattice(
      { ...restPose(), lag: 0.05 },
      spec,
      200,
      200,
      new Float32Array(n),
      field,
    );
    const flat = deformLattice({ ...restPose(), lag: 0.05 }, spec, 200, 200, new Float32Array(n));
    const tip = (1 * (spec.cols + 1) + 4) * 2;
    const far = (1 * (spec.cols + 1) + 0) * 2;
    const moved = Math.hypot(swung[tip]! - flat[tip]!, swung[tip + 1]! - flat[tip + 1]!);
    expect(moved).toBeGreaterThan(2);
    expect(swung[far]).toBeCloseTo(flat[far]!, 6);
    expect(swung[far + 1]).toBeCloseTo(flat[far + 1]!, 6);
  });

  it('finds a tail on a synthetic silhouette and reads ids from artwork URLs', () => {
    // a disc (body) with a thin stalk out to the right
    const w = 72;
    const h = 72;
    const alpha = new Uint8Array(w * h);
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const body = (x - 26) ** 2 + (y - 44) ** 2 < 18 ** 2;
        const tail = x >= 40 && x <= 68 && Math.abs(y - 30) <= 2;
        alpha[y * w + x] = body || tail ? 255 : 0;
      }
    const zones = analyse(alpha, w, h);
    expect(zones.length).toBeGreaterThanOrEqual(1);
    const [z] = zones;
    expect(z!.tip[0]).toBeGreaterThan(0.85);
    expect(z!.root[0]).toBeLessThan(z!.tip[0]);
    expect(artId('/pokemon/mew-thumb.webp')).toBe('mew');
    expect(artId('http://x/pokemon/alolan-raichu-spin.webp')).toBe('alolan-raichu');
    expect(artId('/pokemon/sirfetchd.webp')).toBe('sirfetchd');
    expect(artId('/img/other.png')).toBeNull();
  });

  it('every flexible zone in the data stays off the feet and inside the image', () => {
    for (const zones of Object.values(
      (flexJson as unknown as { zones: Record<string, FlexZoneData[]> }).zones,
    ))
      for (const [ru, rv, tu, tv, thick] of zones) {
        for (const v of [ru, rv, tu, tv]) expect(v).toBeGreaterThanOrEqual(0);
        for (const v of [ru, rv, tu, tv]) expect(v).toBeLessThanOrEqual(1);
        expect(tv).toBeLessThan(0.88);
        expect(thick).toBeGreaterThan(0);
      }
  });
});
