/**
 * Post-build step:
 *  1. SSR-builds src/entry-server.tsx and injects the idle landing markup into dist/index.html
 *     (indexable content + text LCP before JS runs).
 *  2. Preloads the two Latin variable fonts (prevents late font swaps / layout shift).
 *  3. If SITE_URL is set: canonical + og:url + absolute og:image, sitemap.xml and robots Sitemap line.
 *  4. Stamps the service worker with a build id and the precache list.
 */
import { build } from 'vite';
import { readFileSync, writeFileSync, readdirSync, rmSync, existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

const root = resolve('.');
const dist = join(root, 'dist');
const ssrOut = join(root, '.ssr');
const siteUrl = process.env.SITE_URL?.replace(/\/$/, '') ?? '';

await build({
  root,
  logLevel: 'warn',
  build: { ssr: 'src/entry-server.tsx', outDir: ssrOut, emptyOutDir: true, copyPublicDir: false },
});

const entry = readdirSync(ssrOut).find((f) => f.startsWith('entry-server') && f.endsWith('.js'));
if (!entry) throw new Error('SSR entry not found');
const { render } = (await import(pathToFileURL(join(ssrOut, entry)).href)) as {
  render: () => string;
};
const appHtml = render();

let html = readFileSync(join(dist, 'index.html'), 'utf8');
if (!html.includes('<!--app-html-->')) throw new Error('Missing <!--app-html--> placeholder');
html = html.replace('<!--app-html-->', appHtml);

const assets = readdirSync(join(dist, 'assets'));
const fonts = assets.filter((f) => /^(inter|space-grotesk)-latin-wght-normal.*\.woff2$/.test(f));
const preload = fonts
  .map((f) => `<link rel="preload" href="/assets/${f}" as="font" type="font/woff2" crossorigin />`)
  .join('\n    ');
html = html.replace(
  '<!--canonical-->',
  [
    preload,
    siteUrl
      ? `<link rel="canonical" href="${siteUrl}/" />\n    <meta property="og:url" content="${siteUrl}/" />`
      : '',
  ]
    .filter(Boolean)
    .join('\n    '),
);
if (siteUrl) html = html.replaceAll('content="/og-image.png"', `content="${siteUrl}/og-image.png"`);
writeFileSync(join(dist, 'index.html'), html);

const robots = ['User-agent: *', 'Allow: /', siteUrl ? `Sitemap: ${siteUrl}/sitemap.xml` : '']
  .filter(Boolean)
  .join('\n');
writeFileSync(join(dist, 'robots.txt'), `${robots}\n`);
if (siteUrl) {
  const today = new Date().toISOString().slice(0, 10);
  writeFileSync(
    join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url><loc>${siteUrl}/</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>1.0</priority></url>\n</urlset>\n`,
  );
}

const swPath = join(dist, 'sw.js');
if (existsSync(swPath)) {
  const precache = [
    '/',
    ...assets
      .filter((f) => /\.(js|css|woff2)$/.test(f) && !/(cyrillic|greek|vietnamese)/.test(f))
      .map((f) => `/assets/${f}`),
  ];
  const buildId = createHash('sha256')
    .update(html + precache.join())
    .digest('hex')
    .slice(0, 12);
  const sw = readFileSync(swPath, 'utf8')
    .replace('__BUILD_ID__', buildId)
    .replace('"__PRECACHE__"', JSON.stringify(precache));
  writeFileSync(swPath, sw);
}

rmSync(ssrOut, { recursive: true, force: true });
console.log(
  `✓ Prerendered ${(appHtml.length / 1024).toFixed(1)} KB of markup; fonts preloaded: ${fonts.length}; SITE_URL ${siteUrl || '(not set)'}`,
);
