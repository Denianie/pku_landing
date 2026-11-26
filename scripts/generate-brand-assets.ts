/**
 * Generates PWA icons and the social preview (og-image.png) from original SVG artwork.
 *   npx tsx --tsconfig tsconfig.node.json scripts/generate-brand-assets.ts
 */
import sharp from 'sharp';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const pub = resolve('public');
mkdirSync(join(pub, 'icons'), { recursive: true });
const favicon = readFileSync(join(pub, 'favicon.svg'));

await sharp(favicon, { density: 600 })
  .resize(192, 192)
  .png()
  .toFile(join(pub, 'icons/icon-192.png'));
await sharp(favicon, { density: 1200 })
  .resize(512, 512)
  .png()
  .toFile(join(pub, 'icons/icon-512.png'));
// Maskable: artwork inside the 80 % safe zone on a full-bleed background.
const inner = await sharp(favicon, { density: 1200 }).resize(360, 360).png().toBuffer();
await sharp({ create: { width: 512, height: 512, channels: 4, background: '#0B0F19' } })
  .composite([{ input: inner, left: 76, top: 76 }])
  .png()
  .toFile(join(pub, 'icons/icon-maskable-512.png'));

const tile = (x: number, y: number, team: 'p' | 'o') => {
  const card = team === 'p' ? '#26203B' : '#352819';
  const line = team === 'p' ? '#60439C' : '#8A5B23';
  const glyph = team === 'p' ? '#C4B5FD' : '#FCD34D';
  return `<g transform="translate(${x} ${y})">
    <rect width="120" height="150" rx="16" fill="${card}" stroke="${line}" stroke-width="2"/>
    <circle cx="60" cy="70" r="40" fill="none" stroke="${line}" stroke-dasharray="5 6" stroke-width="2"/>
    <text x="60" y="86" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="44" font-weight="600" fill="${glyph}" fill-opacity="0.75">?</text>
  </g>`;
};
const row = (y: number, team: 'p' | 'o') =>
  [0, 1, 2, 3, 4].map((i) => tile(516 + i * 128, y, team)).join('');
const og = `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <radialGradient id="g1" cx="0.15" cy="0.2" r="0.7"><stop offset="0" stop-color="#8B5CF6" stop-opacity="0.35"/><stop offset="1" stop-color="#0B0F19" stop-opacity="0"/></radialGradient>
    <radialGradient id="g2" cx="0.9" cy="0.9" r="0.6"><stop offset="0" stop-color="#F59E0B" stop-opacity="0.22"/><stop offset="1" stop-color="#0B0F19" stop-opacity="0"/></radialGradient>
  </defs>
  <rect width="1200" height="630" fill="#0B0F19"/>
  <rect width="1200" height="630" fill="url(#g1)"/>
  <rect width="1200" height="630" fill="url(#g2)"/>
  <g transform="translate(64 64) scale(2.2)">${readFileSync(join(pub, 'favicon.svg'), 'utf8')
    .replace(/<\/?svg[^>]*>/g, '')
    .replace(/<defs>[\s\S]*?<\/defs>/, '')
    .replaceAll('url(#p)', '#8B5CF6')
    .replaceAll('url(#o)', '#F59E0B')}</g>
  <text x="150" y="112" font-family="Segoe UI, Arial, sans-serif" font-size="40" font-weight="700" letter-spacing="5" fill="#F8FAFC">UNITE <tspan fill="#C4B5FD">SPIN</tspan></text>
  <text x="64" y="268" font-family="Segoe UI, Arial, sans-serif" font-size="58" font-weight="700" fill="#F8FAFC">El azar decide.</text>
  <text x="64" y="330" font-family="Segoe UI, Arial, sans-serif" font-size="34" font-weight="500" fill="#94A3B8">Tu equipo hace el resto.</text>
  <text x="64" y="400" font-family="Segoe UI, Arial, sans-serif" font-size="22" font-weight="700" letter-spacing="4" fill="#C4B5FD">10 POKÉMON · 2 EQUIPOS · 5V5</text>
  <text x="64" y="560" font-family="Segoe UI, Arial, sans-serif" font-size="18" fill="#64748B">Pokémon UNITE team randomizer · herramienta no oficial</text>
  ${row(120, 'p')}
  <text x="832" y="312" text-anchor="middle" font-family="Segoe UI, Arial, sans-serif" font-size="30" font-weight="700" fill="#F8FAFC">VS</text>
  ${row(340, 'o')}
</svg>`;
await sharp(Buffer.from(og)).png({ compressionLevel: 9 }).toFile(join(pub, 'og-image.png'));
console.log('✓ icons/ and og-image.png generated');
