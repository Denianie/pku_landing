/**
 * The New Year card's lettering («¡Feliz Año Nuevo!», «Happy New Year!»), drawn for this project
 * (2026-12-24, first for the Christmas card; the New Year's letters on 2026-12-30): no font, so nothing to license or download. A joined brush script, heavy going down
 * and lighter going up. No points in the middle of a word, where one letter meets the next: there it
 * is all one stroke, or a round end; the last letter's tail does end in a fine point (owner, the same
 * day). Each letter is a few strokes, given as points a smooth path goes
 * through (Hobby's curves, the ones METAFONT draws with), and a letter that ends on the base line
 * runs on into the next one in the same stroke.
 *
 * Letters stand on y = 0, x-height 100, y up; they lean when written.
 */
type P = readonly [number, number];
interface Glyph {
  advance: number;
  strokes: P[][];
  /**
   * How the letter before reaches it: its stroke runs on into this letter's first one (`join`),
   * stops where it touches its bowl (a point), or does not reach it.
   */
  from?: 'join' | P;
  /** Its last stroke runs on into the next letter: from the base line, or from the top (v). */
  to?: 'low' | 'high';
  /** Dots and bars, written once the letter is done. */
  after?: P[][];
  /** Wider at the start than at the end (the exclamation marks): times its thickness at each. */
  swell?: [number, number];
}

const G: Record<string, Glyph> = {
  F: {
    advance: 122,
    strokes: [
      [
        [74, 194],
        [60, 120],
        [44, 42],
        [16, 3],
        [-16, 18],
      ],
      [
        [-14, 156],
        [2, 192],
        [50, 203],
        [104, 191],
        [152, 204],
      ],
      [
        [28, 104],
        [68, 107],
        [108, 113],
      ],
    ],
  },
  N: {
    advance: 182,
    strokes: [
      [
        [-22, 152],
        [-8, 188],
        [20, 198],
        [36, 170],
        [28, 84],
        [8, 4],
      ],
      [
        [36, 172],
        [64, 104],
        [96, 36],
        [120, 4],
      ],
      [
        [120, 4],
        [136, 90],
        [154, 172],
        [182, 205],
        [208, 184],
      ],
    ],
  },
  a: {
    advance: 130,
    from: [9, 38],
    to: 'low',
    strokes: [
      [
        [86, 84],
        [56, 100],
        [13, 54],
        [36, 1],
        [68, 24],
        [84, 60],
      ],
      [
        [90, 98],
        [80, 42],
        [102, 1],
      ],
    ],
  },
  e: {
    advance: 98,
    from: 'join',
    to: 'low',
    strokes: [
      [
        [36, 46],
        [68, 78],
        [46, 101],
        [13, 54],
        [44, 1],
      ],
    ],
  },
  i: {
    advance: 72,
    from: 'join',
    to: 'low',
    strokes: [
      [
        [16, 62],
        [34, 99],
      ],
      [
        [34, 99],
        [24, 42],
        [44, 1],
      ],
    ],
    after: [[[51, 147]]],
  },
  l: {
    advance: 72,
    from: 'join',
    to: 'low',
    strokes: [
      [
        [36, 90],
        [70, 176],
        [52, 207],
        [31, 166],
        [21, 56],
        [44, 1],
      ],
    ],
  },
  v: {
    advance: 116,
    from: 'join',
    to: 'high',
    strokes: [
      [
        [10, 72],
        [24, 99],
      ],
      [
        [24, 99],
        [30, 48],
        [46, 3],
      ],
      [
        [46, 3],
        [78, 50],
        [92, 99],
      ],
      [
        [92, 99],
        [112, 84],
      ],
    ],
  },
  z: {
    advance: 100,
    from: 'join',
    strokes: [
      [
        [10, 74],
        [32, 101],
        [58, 91],
        [86, 99],
      ],
      [
        [86, 99],
        [50, 54],
        [10, 4],
      ],
      [
        [10, 4],
        [38, 14],
        [68, 1],
        [116, 40],
      ],
    ],
  },
  r: {
    advance: 98,
    from: 'join',
    to: 'low',
    strokes: [
      [
        [10, 66],
        [26, 108],
      ],
      [
        [26, 108],
        [42, 90],
        [70, 90],
        [60, 42],
        [78, 1],
      ],
    ],
  },
  y: {
    advance: 110,
    from: 'join',
    strokes: [
      [
        [8, 72],
        [22, 99],
      ],
      [
        [22, 99],
        [20, 38],
        [44, 2],
        [74, 34],
        [92, 97],
      ],
      [
        [92, 97],
        [78, 14],
        [52, -74],
        [16, -88],
        [14, -54],
        [58, -16],
        [112, 26],
      ],
    ],
  },
  A: {
    advance: 150,
    strokes: [
      [
        [-14, 8],
        [38, 104],
        [82, 204],
      ],
      [
        [82, 204],
        [92, 104],
        [110, 4],
      ],
    ],
    after: [
      [
        [24, 72],
        [58, 77],
        [98, 79],
      ],
    ],
  },
  H: {
    advance: 172,
    to: 'low',
    strokes: [
      [
        [-20, 156],
        [-4, 192],
        [24, 194],
        [28, 104],
        [10, 4],
      ],
      [
        [142, 204],
        [126, 110],
        [120, 34],
        [144, 1],
      ],
    ],
    after: [
      [
        [20, 102],
        [70, 107],
        [128, 109],
      ],
    ],
  },
  Y: {
    advance: 128,
    strokes: [
      [
        [-20, 164],
        [2, 202],
        [24, 172],
        [34, 116],
        [72, 108],
        [104, 150],
        [122, 204],
      ],
      [
        [122, 204],
        [106, 116],
        [80, 34],
        [40, 0],
        [10, 18],
      ],
    ],
  },
  ñ: {
    advance: 126,
    from: 'join',
    to: 'low',
    strokes: [
      [
        [6, 72],
        [20, 99],
      ],
      [
        [20, 99],
        [16, 50],
        [10, 3],
      ],
      [
        [13, 34],
        [46, 88],
        [76, 92],
        [78, 44],
        [98, 1],
      ],
    ],
    after: [
      [
        [30, 140],
        [50, 156],
        [74, 143],
        [98, 159],
      ],
    ],
  },
  o: {
    advance: 116,
    from: [10, 40],
    to: 'high',
    strokes: [
      [
        [58, 99],
        [24, 84],
        [12, 40],
        [42, 1],
        [80, 40],
        [74, 86],
        [52, 99],
      ],
      [
        [58, 98],
        [84, 80],
        [112, 86],
      ],
    ],
  },
  u: {
    advance: 124,
    from: 'join',
    to: 'low',
    strokes: [
      [
        [8, 72],
        [22, 99],
      ],
      [
        [22, 99],
        [18, 36],
        [42, 1],
        [72, 34],
        [90, 98],
      ],
      [
        [90, 98],
        [80, 42],
        [100, 1],
      ],
    ],
  },
  p: {
    advance: 118,
    from: 'join',
    to: 'low',
    strokes: [
      [
        [10, 70],
        [28, 101],
      ],
      [
        [28, 101],
        [14, 10],
        [-2, -80],
      ],
      [
        [16, 44],
        [48, 96],
        [84, 66],
        [62, 6],
        [22, 12],
      ],
      [
        [58, 4],
        [92, 2],
      ],
    ],
  },
  w: {
    advance: 160,
    from: 'join',
    to: 'high',
    strokes: [
      [
        [10, 72],
        [24, 99],
      ],
      [
        [24, 99],
        [26, 44],
        [44, 3],
      ],
      [
        [44, 3],
        [72, 50],
        [84, 94],
      ],
      [
        [84, 94],
        [82, 44],
        [98, 3],
      ],
      [
        [98, 3],
        [126, 50],
        [138, 99],
      ],
      [
        [138, 99],
        [158, 84],
      ],
    ],
  },
  '!': {
    advance: 60,
    swell: [1.3, 0.6],
    strokes: [
      [
        [38, 206],
        [24, 72],
      ],
    ],
    after: [[[14, 6]]],
  },
  '¡': {
    advance: 60,
    swell: [0.6, 1.3],
    strokes: [
      [
        [24, 88],
        [10, -46],
      ],
    ],
    after: [[[32, 146]]],
  },
};
/** Pairs that need more or less room than their letters say. */
const KERN: Record<string, number> = { '¡F': 48, Fe: 4, iz: 22, li: -2, 'o!': 40, 'r!': 46 };

/** Hobby's algorithm: the smoothest curve through the points, as cubic Béziers. */
export function hobby(z: readonly P[]): [P, P, P, P][] {
  const n = z.length - 1;
  if (n < 1) return [];
  const d = z.slice(1).map((p, i) => Math.hypot(p[0] - z[i]![0], p[1] - z[i]![1]));
  const ang = z.slice(1).map((p, i) => Math.atan2(p[1] - z[i]![1], p[0] - z[i]![0]));
  const wrap = (a: number) => a - 2 * Math.PI * Math.round(a / (2 * Math.PI));
  const psi = z.map((_, i) => (i > 0 && i < n ? wrap(ang[i]! - ang[i - 1]!) : 0));
  // a tridiagonal system for the angle at which the curve leaves each point
  const A = new Array<number>(n + 1).fill(0);
  const B = new Array<number>(n + 1).fill(0);
  const C = new Array<number>(n + 1).fill(0);
  const D = new Array<number>(n + 1).fill(0);
  B[0] = 1;
  C[0] = 1;
  D[0] = -psi[1]!;
  for (let i = 1; i < n; i++) {
    A[i] = 1 / d[i - 1]!;
    B[i] = 2 / d[i - 1]! + 2 / d[i]!;
    C[i] = 1 / d[i]!;
    D[i] = -(2 * psi[i]!) / d[i - 1]! - psi[i + 1]! / d[i]!;
  }
  A[n] = 1;
  B[n] = 1;
  for (let i = 1; i <= n; i++) {
    const m = A[i]! / B[i - 1]!;
    B[i]! -= m * C[i - 1]!;
    D[i]! -= m * D[i - 1]!;
  }
  const theta = new Array<number>(n + 1).fill(0);
  theta[n] = Math.abs(B[n]!) < 1e-9 ? 0 : D[n]! / B[n]!;
  for (let i = n - 1; i >= 0; i--) theta[i] = (D[i]! - C[i]! * theta[i + 1]!) / B[i]!;
  const rho = (a: number, b: number) => {
    const [sa, sb, ca, cb] = [Math.sin(a), Math.sin(b), Math.cos(a), Math.cos(b)];
    return (
      (2 + Math.SQRT2 * (sa - sb / 16) * (sb - sa / 16) * (ca - cb)) /
      (1 + 0.5 * (Math.sqrt(5) - 1) * ca + 0.5 * (3 - Math.sqrt(5)) * cb) /
      3
    );
  };
  return z.slice(1).map((p3, i) => {
    const p0 = z[i]!;
    const t = theta[i]!;
    const phi = -psi[i + 1]! - theta[i + 1]!;
    const r = rho(t, phi) * d[i]!;
    const q = rho(phi, t) * d[i]!;
    return [
      p0,
      [p0[0] + r * Math.cos(ang[i]! + t), p0[1] + r * Math.sin(ang[i]! + t)],
      [p3[0] - q * Math.cos(ang[i]! - phi), p3[1] - q * Math.sin(ang[i]! - phi)],
      p3,
    ];
  });
}

/** The brush going down, and how much of it touches going up. */
const BRUSH = 33;
const LIGHT = 0.52;
const DOT = 40;
/** How long a word's last tail takes to thin out, and to what. */
const TAIL = 74;
const FINE = 0.14;
/** How far a corner between two strokes is filled in. */
const MELT = 9;

export interface Written {
  /** Filled outlines. */
  d: string;
  /** The brush's path, stroke after stroke, for writing it on screen. */
  pen: { d: string; length: number }[];
  box: [x: number, y: number, w: number, h: number];
}
interface Dab {
  x: number;
  y: number;
  r: number;
}

/** A word as SVG paths (y down), leaning by `lean`. */
export function write(word: string, lean = 0.17): Written {
  const written: { pts: P[]; swell?: [number, number]; tail?: boolean }[] = [];
  let at = 0;
  let open: P[] | null = null;
  let high = false;
  const here = (p: P): P => [at + p[0], p[1]];
  /** Where a word's last tail ends: up from the base line, or on from the top (o, w). */
  const flick = (end: P): P => (high ? [end[0] + 30, end[1] + 22] : [end[0] + 44, 42]);
  for (let c = 0; c < word.length; c++) {
    const g = G[word[c]!];
    if (!g) throw new Error(`no letter «${word[c]}»`);
    let strokes = g.strokes.map((s) => s.map(here));
    const last = !word[c + 1] || word[c + 1] === '!'; // of the word
    if (open) {
      const end: P = open[open.length - 1]!;
      if (high && g.from) {
        // from the top of a v: over to the next letter's top, which needs no way up; to a round one,
        // over to its shoulder
        const top = g.from === 'join' ? strokes[0]!.at(-1)! : here([30, 88]);
        written.push({ pts: [...open, top] });
        if (g.from === 'join') strokes = strokes.slice(1);
      } else if (g.from === 'join') strokes[0] = [...open, ...strokes[0]!];
      else if (g.from) written.push({ pts: [...open, here(g.from)] });
      else written.push({ pts: [...open, flick(end)], tail: true });
    } else if (g.from === 'join') strokes[0] = [here([20, 43]), ...strokes[0]!];
    open = g.to ? strokes.pop()! : null;
    high = g.to === 'high';
    strokes.forEach((pts, i) =>
      written.push({
        pts,
        swell: g.swell,
        tail: last && !g.to && !g.swell && i === strokes.length - 1,
      }),
    );
    for (const pts of g.after ?? []) written.push({ pts: pts.map(here) });
    at += g.advance + (KERN[word.slice(c, c + 2)] ?? 0);
  }
  if (open) written.push({ pts: [...open, flick(open.at(-1)!)], tail: true });

  const n0 = (v: number) => String(Math.round(v));
  const trails: Dab[][] = [];
  const pen: Written['pen'] = [];
  for (const { pts, swell, tail } of written) {
    const line = pts.map(([x, y]): P => [x + lean * y, -y]);
    if (line.length === 1) {
      const [x, y] = line[0]!;
      trails.push([{ x, y, r: DOT / 2 }]);
      pen.push({ d: `M${n0(x)} ${n0(y)}h.1`, length: 12 });
      continue;
    }
    const path = sample(line);
    // how much of the brush touches, from where it is going; it changes slowly
    let w = path.map((_, i) => {
      const a = path[Math.max(0, i - 1)]!;
      const b = path[Math.min(path.length - 1, i + 1)]!;
      const down = (b[1] - a[1]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1);
      const k = Math.min(1, Math.max(0, (down + 0.55) / 1.25));
      return LIGHT + (1 - LIGHT) * k * k * (3 - 2 * k);
    });
    for (let pass = 0; pass < 60; pass++)
      w = w.map((v, i) => (w[Math.max(0, i - 1)]! + 2 * v + w[Math.min(w.length - 1, i + 1)]!) / 4);
    trails.push(
      path.map(([x, y], i) => {
        const t = i / (path.length - 1);
        let k = swell ? swell[0] + (swell[1] - swell[0]) * t : 1;
        if (tail) {
          const left = Math.min(1, ((path.length - 1 - i) * STEP) / TAIL);
          k *= FINE + (1 - FINE) * Math.sin((left * Math.PI) / 2);
        }
        return { x, y, r: (BRUSH / 2) * w[i]! * k };
      }),
    );
    pen.push({
      d: `M${path
        .filter((_, i) => i % 5 === 0 || i === path.length - 1)
        .map((p) => `${n0(p[0])} ${n0(p[1])}`)
        .join('L')}`,
      length: Math.round((path.length - 1) * STEP),
    });
  }
  return { d: outline(trails), pen, box: boxOf(trails) };
}

/** Points along the curve, evenly spaced. */
const STEP = 3;
function sample(line: readonly P[]): P[] {
  const fine: P[] = [line[0]!];
  for (const [p0, p1, p2, p3] of hobby(line))
    for (let k = 1; k <= 60; k++) {
      const [u, v] = [k / 60, 1 - k / 60];
      const f = (j: 0 | 1) =>
        v * v * v * p0[j] + 3 * v * v * u * p1[j] + 3 * v * u * u * p2[j] + u * u * u * p3[j];
      fine.push([f(0), f(1)]);
    }
  const out: P[] = [fine[0]!];
  let run = 0;
  for (let i = 1; i < fine.length; i++) {
    run += Math.hypot(fine[i]![0] - fine[i - 1]![0], fine[i]![1] - fine[i - 1]![1]);
    if (run >= STEP) {
      out.push(fine[i]!);
      run = 0;
    }
  }
  out.push(fine.at(-1)!);
  return out;
}

function boxOf(trails: Dab[][]): Written['box'] {
  const all = trails.flat();
  const x0 = Math.min(...all.map((p) => p.x - p.r));
  const x1 = Math.max(...all.map((p) => p.x + p.r));
  const y0 = Math.min(...all.map((p) => p.y - p.r));
  const y1 = Math.max(...all.map((p) => p.y + p.r));
  return [Math.floor(x0), Math.floor(y0), Math.ceil(x1 - x0), Math.ceil(y1 - y0)];
}

/** Every stroke melted into one set of outlines: a distance field walked by marching squares. */
function outline(trails: Dab[][]): string {
  const [bx, by, bw, bh] = boxOf(trails);
  const pad = 6;
  const W = bw + 2 * pad + 1;
  const H = bh + 2 * pad + 1;
  const field = new Float32Array(W * H).fill(40);
  const own = new Float32Array(W * H);
  for (const s of trails) {
    own.fill(40);
    for (let i = 0; i < Math.max(1, s.length - 1); i++) {
      const a = s[i]!;
      const b = s[Math.min(s.length - 1, i + 1)]!;
      const R = Math.max(a.r, b.r) + MELT + 2;
      const [dx, dy] = [b.x - a.x, b.y - a.y];
      const inv = 1 / (dx * dx + dy * dy || 1);
      const lo = (v: number) => Math.max(0, Math.floor(v - R));
      const [j1, k1] = [Math.max(a.y, b.y) - by + pad + R, Math.max(a.x, b.x) - bx + pad + R];
      for (let j = lo(Math.min(a.y, b.y) - by + pad); j <= Math.min(H - 1, Math.ceil(j1)); j++)
        for (let k = lo(Math.min(a.x, b.x) - bx + pad); k <= Math.min(W - 1, Math.ceil(k1)); k++) {
          const [px, py] = [bx - pad + k - a.x, by - pad + j - a.y];
          const h = Math.min(1, Math.max(0, (px * dx + py * dy) * inv));
          const v = Math.hypot(px - dx * h, py - dy * h) - (a.r + (b.r - a.r) * h);
          const q = j * W + k;
          if (v < own[q]!) own[q] = v;
        }
    }
    // (strokes melt into each other: the corner between them fills in, round)
    for (let q = 0; q < field.length; q++) {
      const h = Math.max(0, MELT - Math.abs(field[q]! - own[q]!)) / MELT;
      field[q] = Math.min(field[q]!, own[q]!) - (h * h * MELT) / 4;
    }
  }
  // marching squares: each cell's crossings, joined by the edge they share
  const next = new Map<string, { to: string; p: P }>();
  const cross = (i: number, j: number, k: number, l: number): [string, P] => {
    const a = field[j * W + i]!;
    const t = a / (a - field[l * W + k]!);
    return [`${i},${j},${k},${l}`, [bx - pad + i + (k - i) * t, by - pad + j + (l - j) * t]];
  };
  for (let j = 0; j < H - 1; j++)
    for (let i = 0; i < W - 1; i++) {
      const v = [
        field[j * W + i]! < 0,
        field[j * W + i + 1]! < 0,
        field[(j + 1) * W + i + 1]! < 0,
        field[(j + 1) * W + i]! < 0,
      ];
      if (v.every(Boolean) || !v.some(Boolean)) continue;
      const side = [
        () => cross(i, j, i + 1, j),
        () => cross(i + 1, j, i + 1, j + 1),
        () => cross(i, j + 1, i + 1, j + 1),
        () => cross(i, j, i, j + 1),
      ];
      // round the corners clockwise: a contour goes in where the inside begins, out where it ends
      const enter: [string, P][] = [];
      const leave: [string, P][] = [];
      for (let q = 0; q < 4; q++) {
        if (!v[q] && v[(q + 1) % 4]) enter.push(side[q]!());
        if (v[q] && !v[(q + 1) % 4]) leave.push(side[q]!());
      }
      leave.forEach((from, q) => next.set(from[0], { to: enter[q]![0], p: from[1] }));
    }
  const mid = (a: P, b: P): P => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  let d = '';
  while (next.size) {
    const loop: P[] = [];
    let key = next.keys().next().value as string;
    for (let n = next.get(key); n; n = next.get(key)) {
      next.delete(key);
      loop.push(n.p);
      key = n.to;
    }
    if (loop.length < 24) continue; // a speck between two strokes
    // a point every few units, smoothed through the midpoints
    const count = Math.max(8, Math.round(loop.length / 8));
    const pts = Array.from({ length: count }, (_, i): P => {
      const c = Math.round((i * loop.length) / count);
      let [x, y] = [0, 0];
      for (let k = -1; k <= 1; k++) {
        const p = loop[(c + k + loop.length) % loop.length]!;
        x += p[0] / 3;
        y += p[1] / 3;
      }
      return [x, y];
    });
    // (each piece relative to where the one before ended, to a tenth: short numbers)
    const tenth = (v: number) => Math.round(v * 10) / 10;
    let from = mid(pts.at(-1)!, pts[0]!).map(tenth) as unknown as P;
    d += `M${from.join(' ')}q`;
    d += pts
      .map((p, i) => {
        const to = mid(p, pts[(i + 1) % count]!);
        const step = [p[0] - from[0], p[1] - from[1], to[0] - from[0], to[1] - from[1]].map(tenth);
        from = [tenth(from[0] + step[2]!), tenth(from[1] + step[3]!)];
        return step.map((v) => String(v).replace(/^(-?)0\./, '$1.')).join(' ');
      })
      .join(' ');
    d += 'Z';
  }
  return d;
}
