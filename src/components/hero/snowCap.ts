/**
 * The snow that lies on a Pokémon after the avalanche (winterArrival.ts): one soft mantle over every
 * edge of its artwork that faces up, found in the silhouette itself, so it fits any of them. It is
 * shaded like the sculpted figures (scripts/xmas-sculpt/render.ts): light from the upper left, cool
 * shade, a cream rim, a thin ochre outline. It comes off in lumps as its Pokémon shakes.
 */
export interface Lump {
  /** Middle and radius as shares of the artwork's box. */
  x: number;
  y: number;
  r: number;
}
export interface SnowCap {
  /** The mantle; its box reaches `SPILL` of the artwork's box beyond it on every side. */
  canvas: HTMLCanvasElement;
  /** Takes lumps off until `bare` (0–1) of the snow is gone; returns the ones that just came off. */
  loosen(bare: number): Lump[];
}
/** Room around the artwork's box: the snow rises over the top of the head. */
export const SPILL = 0.2;

const SUN = [-0.4258, 0.6742, 0.6032] as const;
const BACK = [0.65, 0.69, -0.31] as const;
const step = (a: number, b: number, v: number) => {
  const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Smooth noise along a line, 0–1. */
const noise = (x: number, seed: number) => {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return hash(i + seed * 57) * (1 - u) + hash(i + 1 + seed * 57) * u;
};

/** Distance (px) from every pixel to the nearest one where `on` is false (two-pass chamfer). */
function distance(on: Uint8Array, w: number, h: number): Float32Array {
  const d = new Float32Array(w * h);
  const D = Math.SQRT2;
  for (let i = 0; i < d.length; i++) d[i] = on[i] ? 1e6 : 0;
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      if (d[i]!)
        d[i] = Math.min(d[i]!, d[i - 1]! + 1, d[i - w]! + 1, d[i - w - 1]! + D, d[i - w + 1]! + D);
    }
  for (let y = h - 2; y > 0; y--)
    for (let x = w - 2; x > 0; x--) {
      const i = y * w + x;
      if (d[i]!)
        d[i] = Math.min(d[i]!, d[i + 1]! + 1, d[i + w]! + 1, d[i + w + 1]! + D, d[i + w - 1]! + D);
    }
  return d;
}
/** Two box blurs. */
function soften(a: Float32Array, w: number, h: number, r: number): Float32Array {
  let from = a;
  for (let pass = 0; pass < 2; pass++) {
    const across = new Float32Array(w * h);
    for (let y = 0; y < h; y++) {
      let s = 0;
      for (let x = -r; x < w; x++) {
        s += x + r < w ? from[y * w + x + r]! : 0;
        if (x - r - 1 >= 0) s -= from[y * w + x - r - 1]!;
        if (x >= 0) across[y * w + x] = s / (2 * r + 1);
      }
    }
    const out = new Float32Array(w * h);
    for (let x = 0; x < w; x++) {
      let s = 0;
      for (let y = -r; y < h; y++) {
        s += y + r < h ? across[(y + r) * w + x]! : 0;
        if (y - r - 1 >= 0) s -= across[(y - r - 1) * w + x]!;
        if (y >= 0) out[y * w + x] = s / (2 * r + 1);
      }
    }
    from = out;
  }
  return from;
}

/**
 * `box`: the side of the mantle's artwork box in px of the result (the artwork is contained in it and
 * stands on its bottom edge, as on the stage). `thick`: how deep the snow is, as a share of the box;
 * `line`: the outline's width in px.
 */
export function makeSnowCap(
  img: HTMLImageElement,
  box: number,
  thick: number,
  line: number,
  seed: number,
): SnowCap {
  const pad = Math.round(box * SPILL);
  const w = Math.round(box) + 2 * pad;
  const h = w;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext('2d', { willReadFrequently: true })!;
  const k = Math.min(box / img.naturalWidth, box / img.naturalHeight);
  const iw = img.naturalWidth * k;
  const ih = img.naturalHeight * k;
  g.drawImage(img, pad + (box - iw) / 2, pad + box - ih, iw, ih);
  const art = g.getImageData(0, 0, w, h).data;
  const solid = (x: number, y: number) => art[(y * w + x) * 4 + 3]! > 120;

  /* the edges that face up: solid below, a good stretch of nothing above */
  const T = thick * box;
  const open = Math.max(3, Math.round(T * 0.55));
  const body = Math.max(3, Math.round(T * 0.4));
  const tops: { x: number; y: number }[] = [];
  for (let x = pad; x < w - pad; x += 2) {
    let clear = open;
    for (let y = 1; y < h - pad * 0.9; y++) {
      if (!solid(x, y)) {
        clear++;
        continue;
      }
      if (clear >= open) {
        let deep = 1;
        while (deep < body && y + deep < h && solid(x, y + deep)) deep++;
        if (deep >= body) tops.push({ x, y });
      }
      clear = 0;
    }
  }
  /* runs of neighbouring tops: the snow thins towards both ends of each */
  const runs: { x: number; y: number }[][] = [];
  for (const p of tops) {
    const run = runs.find((r) => {
      const q = r[r.length - 1]!;
      return p.x - q.x === 2 && Math.abs(p.y - q.y) < 2 + T * 0.5;
    });
    if (run) run.push(p);
    else runs.push([p]);
  }
  const mask = document.createElement('canvas');
  mask.width = w;
  mask.height = h;
  const m = mask.getContext('2d', { willReadFrequently: true })!;
  const lumps: Lump[] = [];
  m.beginPath();
  runs.forEach((run, n) => {
    const wide = run.length * 2;
    // (nothing holds on a sliver, or on a side as steep as a leg)
    const drop = Math.abs(run[run.length - 1]!.y - run[0]!.y);
    if (wide < T * 0.8 || drop > wide * 1.6) return;
    let next = 0;
    run.forEach((p, i) => {
      const a = run[Math.max(0, i - 4)]!;
      const b = run[Math.min(run.length - 1, i + 4)]!;
      const slope = Math.abs(b.y - a.y) / Math.max(2, b.x - a.x);
      const end = Math.min(i, run.length - 1 - i) * 2;
      const at = p.x / (T * 1.35);
      const r =
        T *
        (0.5 + 0.42 * noise(at, seed + n) + 0.2 * noise(at * 2.7, seed + n + 9)) *
        Math.min(1, 0.36 + 0.64 * Math.sqrt(Math.min(1, end / (T * 1.5)))) *
        (1 - 0.5 * step(0.8, 2.6, slope)) *
        Math.min(1, 0.45 + (0.55 * wide) / (T * 3));
      // heaped over the edge, and hanging a little over it in lobes of uneven length
      m.moveTo(p.x + r, p.y - r * 0.42);
      m.arc(p.x, p.y - r * 0.42, r, 0, Math.PI * 2);
      const drip = r * (0.28 + 0.75 * noise(at * 1.9, seed + n + 23) ** 2);
      m.moveTo(p.x + r * 0.5, p.y + drip);
      m.arc(p.x, p.y + drip, r * 0.5, 0, Math.PI * 2);
      if (p.x >= next) {
        lumps.push({ x: (p.x - pad) / box, y: (p.y - r * 0.3 - pad) / box, r: r / box });
        next = p.x + r * 1.15;
      }
    });
  });
  m.fill();

  /* light it */
  const edge = m.getImageData(0, 0, w, h);
  const alpha = edge.data;
  const on = new Uint8Array(w * h);
  const off = new Uint8Array(w * h);
  for (let i = 0; i < on.length; i++) {
    on[i] = alpha[i * 4 + 3]! > 127 ? 1 : 0;
    off[i] = on[i] ? 0 : 1;
  }
  const inside = distance(on, w, h);
  const away = distance(off, w, h);
  const R = T * 0.95;
  for (let i = 0; i < inside.length; i++) {
    const q = 1 - Math.min(1, inside[i]! / R);
    inside[i] = R * Math.sqrt(Math.max(0, 1 - q * q));
  }
  const tall = soften(inside, w, h, Math.max(1, Math.round(T * 0.12)));
  const out = g.createImageData(w, h);
  const px = out.data;
  const SNOW = [0.86, 0.9, 0.975];
  const SHADE = [0.36, 0.36, 0.56];
  const LIGHT = [0.98, 0.94, 0.9];
  const RIM = [1, 0.94, 0.82];
  const srgb = (c: number) => {
    const v = Math.min(1, Math.max(0, c));
    return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055);
  };
  for (let y = 1; y < h - 1; y++)
    for (let x = 1; x < w - 1; x++) {
      const i = y * w + x;
      const a = alpha[i * 4 + 3]! / 255;
      const ink = Math.min(1, Math.max(0, line + 0.5 - away[i]!)) * (1 - a);
      const cover = a + ink;
      if (cover <= 0.004) continue;
      const nx = (tall[i - 1]! - tall[i + 1]!) / 2;
      const ny = -(tall[i - w]! - tall[i + w]!) / 2;
      const l = Math.hypot(nx, ny, 0.9);
      const n = [nx / l, ny / l, 0.9 / l];
      const lit = step(
        0.02,
        0.86,
        (n[0]! * SUN[0] + n[1]! * SUN[1] + n[2]! * SUN[2] + 0.38) / 1.38,
      );
      const up = 0.5 + 0.5 * n[1]!;
      const rim =
        step(0.42, 0.9, 1 - n[2]!) *
        (0.2 + 0.8 * step(-0.1, 0.62, n[0]! * BACK[0] + n[1]! * BACK[1] + n[2]! * BACK[2])) *
        (0.25 + 0.75 * step(0.1, 0.5, up));
      const t = Math.min(1, Math.max(0, (y - pad) / box));
      const tint = [0.584 - 0.446 * t, 0.254 - 0.212 * t, 0.027 - 0.011 * t];
      for (let c = 0; c < 3; c++) {
        const dark = Math.pow(SNOW[c]!, 1.22) * SHADE[c]! * 1.28;
        let v = dark + (SNOW[c]! * LIGHT[c]! - dark) * lit;
        v += (RIM[c]! - v) * Math.min(0.95, rim);
        px[i * 4 + c] = (srgb(v) * a + srgb(tint[c]!) * ink) / cover;
      }
      px[i * 4 + 3] = 255 * Math.min(1, cover);
    }
  g.putImageData(out, 0, 0);

  /* in the order they come off: shuffled, the same every time */
  const left = lumps
    .map((lump, i) => ({ lump, order: hash(i + seed) }))
    .sort((a, b) => a.order - b.order)
    .map((q) => q.lump);
  const total = left.length;
  return {
    canvas,
    loosen(bare) {
      const keep = Math.round(total * (1 - Math.min(1, Math.max(0, bare))));
      const gone = left.splice(keep);
      if (gone.length) {
        g.globalCompositeOperation = 'destination-out';
        g.beginPath();
        for (const q of gone) {
          const [x, y, r] = [pad + q.x * box, pad + q.y * box, q.r * box * 1.9];
          g.moveTo(x + r, y);
          g.arc(x, y, r, 0, Math.PI * 2);
        }
        g.fill();
        g.globalCompositeOperation = 'source-over';
      }
      if (!left.length) g.clearRect(0, 0, w, h);
      return gone;
    },
  };
}
