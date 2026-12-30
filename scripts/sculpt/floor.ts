/**
 * What the night leaves on the floor (New Year, 2026-12-30): scraps of paper and curled streamers lying
 * in perspective, with the artwork's finish (clean shapes, a lit side, a shaded one, a thin deep
 * outline and a soft shadow). One strip that repeats sideways, transparent between them. Design px.
 */
export const FLOOR_MARGIN = 120;
const PERIOD = 1920;
const TALL = 100;

const COLORS = [
  ['#ffd24a', '#e8950f'],
  ['#8b5cf0', '#5b2fc4'],
  ['#ff9234', '#d95d0a'],
  ['#ff86b4', '#d64a84'],
  ['#62cdf5', '#2c8fc9'],
  ['#fff6e2', '#dcc7e6'],
] as const;

const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

export function floorSvg(width: number, height: number): string {
  const rnd = seeded(2027);
  const parts: { y: number; svg: string }[] = [];
  const n = (v: number) => v.toFixed(1);
  /** Things near the strip's edges are drawn again a period away, so it repeats without a seam. */
  const add = (x: number, y: number, svg: string) => {
    for (const dx of [-PERIOD, 0, PERIOD])
      if (x + dx > -FLOOR_MARGIN - 60 && x + dx < PERIOD + FLOOR_MARGIN + 60)
        parts.push({ y, svg: `<g transform="translate(${n(x + dx)} ${n(y)})">${svg}</g>` });
  };
  /** Clear of the text under the podium: only its far part has paper there. */
  const room = (x: number, y: number) => x < 770 || x > 1150 || y < 30;
  const paper = (x: number, y: number) => {
    if (!room(x, y)) return;
    const near = 0.55 + 0.6 * (y / TALL);
    const [light, deep] = COLORS[Math.floor(rnd() * COLORS.length)]!;
    const w = (7.5 + rnd() * 4.5) * near;
    const h = w * (0.36 + rnd() * 0.18);
    const a = rnd() * Math.PI;
    // a scrap lying on the floor, one end curling up
    const lift = (1.5 + rnd() * 4) * near;
    const c = Math.cos(a) * w;
    const s = Math.sin(a) * w * 0.42;
    const p = (u: number, v: number, up = 0) =>
      `${n(u * c - v * h * Math.sin(a) * 1.3)} ${n(u * s + v * h * 0.8 - up)}`;
    add(
      x,
      y,
      `<ellipse cx="1.5" cy="2.4" rx="${n(w * 1.05)}" ry="${n(h * 0.75)}" fill="#3a1a66" opacity=".22"/>` +
        `<path d="M${p(-1, -1)}Q${p(0, -1, -0.6)} ${p(1, -1, lift)}L${p(1, 1, lift)}Q${p(0, 1, -0.6)} ${p(-1, 1)}Z" fill="${light}" stroke="${deep}" stroke-width=".9" stroke-linejoin="round"/>` +
        `<path d="M${p(0.2, -1, 0.4)}Q${p(0.7, -1, lift * 0.6)} ${p(1, -1, lift)}L${p(1, 1, lift)}Q${p(0.7, 1, lift * 0.6)} ${p(0.2, 1, 0.4)}Z" fill="${deep}" opacity=".38"/>`,
    );
  };
  const streamer = (
    x: number,
    y: number,
    len: number,
    turns: number,
    kind: number,
    dir: number,
  ) => {
    const [light, deep] = COLORS[kind]!;
    const near = 0.6 + 0.55 * (y / TALL);
    const wide = 5.4 * near;
    // a paper ribbon still curled up: a coil lying on its side, its far halves in the deep colour and
    // its near ones in the light one, looser towards one end
    const r = 10.5 * near;
    const at = (q: number): [number, number] => {
      const k = q / turns;
      const own = r * (0.72 + 0.42 * k);
      const a = q * 2 * Math.PI;
      return [
        dir * (len * (0.86 * k + 0.14 * k * k) + own * 0.62 * Math.sin(a)),
        -own * 0.78 * (1 - Math.cos(a)) + 2 * near,
      ];
    };
    const half = (from: number) =>
      Array.from({ length: 13 }, (_, i) => at(from + i / 24))
        .map(([px, py], i) => `${i ? 'L' : 'M'}${n(px)} ${n(py)}`)
        .join('');
    const ribbon = (d: string, color: string) =>
      `<path d="${d}" fill="none" stroke="#43206e" stroke-opacity=".6" stroke-width="${n(wide + 1.5)}" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="${d}" fill="none" stroke="${color}" stroke-width="${n(wide)}" stroke-linecap="round" stroke-linejoin="round"/>`;
    const loops: string[] = [];
    // (a turn goes up on the far side and comes down on the near one)
    for (let i = 0; i < turns; i++) loops.push(ribbon(half(i), deep));
    for (let i = 0; i < turns; i++) loops.push(ribbon(half(i + 0.5), light));
    add(
      x,
      y,
      `<ellipse cx="${n((dir * len) / 2 + 3)}" cy="${n(5.5 * near)}" rx="${n(len * 0.6)}" ry="${n(4.6 * near)}" fill="#3a1a66" opacity=".2"/>${loops.join('')}`,
    );
  };
  const spots: [number, number, number, number, number, number][] = [
    [120, 66, 84, 5, 1, 1],
    [610, 40, 60, 4, 0, 1],
    [1215, 42, 62, 4, 3, 1],
    [1370, 82, 84, 5, 4, -1],
    [1800, 70, 84, 5, 2, -1],
  ];
  for (const s of spots) streamer(...s);
  for (let i = 0; i < 88; i++)
    paper((i + rnd() * 0.9) * (PERIOD / 88), 12 + rnd() ** 0.8 * (TALL - 24));
  parts.sort((a, b) => a.y - b.y);
  const w = PERIOD + 2 * FLOOR_MARGIN;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${-FLOOR_MARGIN} 0 ${w} ${TALL}">${parts.map((p) => p.svg).join('')}</svg>`;
}
