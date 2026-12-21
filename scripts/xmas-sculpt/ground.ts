/**
 * The snowy floor, drawn with the finish of the official artwork (the figures' rules: a thin ochre
 * outline, a cream rim light inside it, clean shapes that fall into cool shade): calm rounded drifts,
 * each ending in a soft shoulder on the side the wind blows to. One strip that repeats sideways.
 * Design px; y down from the strip's top.
 */
export const PERIOD = 1920;
export const MARGIN = 120;

/** Each drift: where its shoulder falls, how high its crest is and how low the next one starts. */
const DRIFTS = [
  { tip: 96, crest: 12, hollow: 54 },
  { tip: 742, crest: 20, hollow: 58 },
  { tip: 1290, crest: 24, hollow: 60 },
] as const;

const path = () => {
  const last = DRIFTS[DRIFTS.length - 1]!;
  let x = last.tip + 70 - PERIOD;
  let y: number = last.hollow;
  let d = `M ${x} ${y}`;
  for (const { tip, crest: c, hollow } of [
    ...DRIFTS,
    ...DRIFTS.map((r) => ({ ...r, tip: r.tip + PERIOD })),
  ]) {
    const l = tip - x;
    // the long slope, a broad crest, its rounded shoulder, the next drift's start
    d +=
      ` C ${x + l * 0.22} ${y - 2}, ${tip - 150 - l * 0.3} ${c}, ${tip - 120} ${c}` +
      ` C ${tip - 66} ${c}, ${tip - 30} ${c + 3}, ${tip - 8} ${c + 11}` +
      ` C ${tip + 12} ${c + 18}, ${tip + 14} ${hollow - 4}, ${tip + 70} ${hollow}`;
    x = tip + 70;
    y = hollow;
  }
  return d;
};

export function groundSvg(width: number, height: number, flat: string): string {
  // drawn with a margin at both sides, which the caller cuts off: the blurs need what is beyond
  const w = PERIOD + 2 * MARGIN;
  const h = (height / width) * w;
  const back = path();
  const closed = `${back} L ${PERIOD * 2} ${h + 40} L -700 ${h + 40} Z`;
  const front =
    'M -490 78 C -300 80, -160 96, 0 94 C 170 92, 270 74, 440 76 C 620 78, 780 98, 960 97' +
    ` C 1150 96, 1280 75, 1440 77 C 1620 79, 1760 96, 1920 94 C 2090 92, 2190 74, 2360 76`;
  const frontClosed = `${front} L 2360 ${h + 40} L -490 ${h + 40} Z`;
  const hollows = [...DRIFTS, { ...DRIFTS[0], tip: DRIFTS[0].tip + PERIOD }]
    .map(
      ({ tip, crest: c }) =>
        `<ellipse cx="${tip + 4}" cy="${c + 45}" rx="70" ry="13" fill="#a3aee0" opacity="0.6"/>` +
        // the windward side keeps the light; past the crest it turns
        `<ellipse cx="${tip - 110}" cy="${c + 62}" rx="210" ry="17" fill="#bcc6ee" opacity="0.6"/>`,
    )
    .join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${-MARGIN} 0 ${w} ${h}">
<defs>
  <linearGradient id="b" x1="0" y1="0" x2="0" y2="1" gradientUnits="objectBoundingBox">
    <stop offset="0" stop-color="#f3f5fe"/><stop offset="0.3" stop-color="#e6ebf9"/><stop offset="0.62" stop-color="#d6ddf5"/><stop offset="1" stop-color="#d0d8f3"/>
  </linearGradient>
  <linearGradient id="f" x1="0" y1="72" x2="0" y2="${h}" gradientUnits="userSpaceOnUse">
    <stop offset="0" stop-color="#f7f8ff"/><stop offset="0.7" stop-color="${flat}"/><stop offset="1" stop-color="${flat}"/>
  </linearGradient>
  <filter id="s1" x="-20%" y="-60%" width="140%" height="220%"><feGaussianBlur stdDeviation="1.5"/></filter>
  <filter id="s9" x="-40%" y="-120%" width="180%" height="340%"><feGaussianBlur stdDeviation="10 6"/></filter>
  <filter id="s5" x="-10%" y="-60%" width="120%" height="220%"><feGaussianBlur stdDeviation="5"/></filter>
  <clipPath id="cb"><path d="${closed}"/></clipPath>
  <clipPath id="cf"><path d="${frontClosed}"/></clipPath>
</defs>
<path d="${back}" fill="none" stroke="#a8743a" stroke-width="2.6" stroke-linejoin="round"/>
<path d="${closed}" fill="url(#b)"/>
<g clip-path="url(#cb)">
  <g filter="url(#s9)">${hollows}</g>
  <path d="${back}" fill="none" stroke="#fff8ea" stroke-width="9" filter="url(#s1)"/>
  <path d="${front}" fill="none" stroke="#a3aee0" stroke-width="13" opacity="0.4" filter="url(#s5)"/>
</g>
<path d="${frontClosed}" fill="url(#f)"/>
<g clip-path="url(#cf)"><path d="${front}" fill="none" stroke="#fffaf0" stroke-width="8" filter="url(#s1)"/></g>
</svg>`;
}
