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

// Paint first, then run the app: the module entry would otherwise evaluate (and hydrate) before
// the first rendering opportunity whenever it arrives quickly, holding back the prerendered stage
// and its LCP image on slow CPUs. A tiny external boot module (CSP: no inline scripts) waits one
// frame (only when visible; background tabs load right away; a 300 ms timer covers browsers that
// throttle frames of visible-but-occluded windows), while modulepreload keeps the download early.
const entryTag = html.match(
  /<script type="module" crossorigin src="(\/assets\/index-[^"]+\.js)"><\/script>/,
);
if (!entryTag) throw new Error('Module entry <script> not found in dist/index.html');
const entryUrl = entryTag[1]!;
const boot =
  `let started=0;const go=()=>{if(!started){started=1;import(${JSON.stringify(entryUrl)})}};` +
  `if(document.visibilityState==="visible"){requestAnimationFrame(()=>setTimeout(go,0));setTimeout(go,300)}else go();\n`;
const bootName = `boot-${createHash('sha256').update(boot).digest('hex').slice(0, 8)}.js`;
writeFileSync(join(dist, 'assets', bootName), boot);
html = html.replace(
  entryTag[0],
  `<link rel="modulepreload" crossorigin href="${entryUrl}" />
    <script type="module" crossorigin src="/assets/${bootName}"></script>`,
);

// The stage subject is the LCP element: request it first, ahead of fonts and the app module.
const lcpImg = appHtml.match(/<img srcSet="([^"]+)" sizes="([^"]+)"[^>]*fetchPriority="high"/i);
if (lcpImg) {
  html = html.replace(
    '<meta charset="UTF-8" />',
    `<meta charset="UTF-8" />
    <link rel="preload" as="image" imagesrcset="${lcpImg[1]}" imagesizes="${lcpImg[2]}" fetchpriority="high" />`,
  );
}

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
      .filter(
        (f) =>
          /\.(js|css|woff2)$/.test(f) &&
          !/(cyrillic|greek|vietnamese)/.test(f) &&
          // Heavy optional tools (draft, teams) are cached when used, not downloaded up front.
          !/^(DraftLab|TeamsLab|useDraftT|finder\.worker)-/.test(f),
      )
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
