import lettering from '@/data/xmas-lettering.json';

/** Each language's lettering, with when the pen starts each stroke (0–1) and how long it takes. */
export function letteringOf(locale: 'es' | 'en') {
  const { box, lines } = lettering[locale];
  const total = lines.reduce((s, l) => s + l.pen.reduce((a, p) => a + p.length, 0), 0);
  let run = 0;
  return {
    box: box as [x: number, y: number, w: number, h: number],
    lines: lines.map((l) => ({
      d: l.d,
      move: `translate(${l.at[0]} ${l.at[1]})`,
      pen: l.pen.map((p) => {
        const at = run / total;
        run += p.length;
        return { d: p.d, at, len: p.length / total };
      }),
    })),
  };
}
