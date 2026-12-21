/**
 * Post-build step, for every page (src/pages/routes.ts: index.html, equipos/, draft/):
 *  1. SSR-builds src/entry-server.tsx and injects each page's first markup into its HTML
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
  render: (page: 'home' | 'teams' | 'draft') => string;
};

const PAGES = [
  { id: 'home', file: 'index.html', path: '/' },
  { id: 'teams', file: 'equipos/index.html', path: '/equipos/' },
  { id: 'draft', file: 'draft/index.html', path: '/draft/' },
] as const;

const assets = readdirSync(join(dist, 'assets'));
const fonts = assets.filter((f) => /^(inter|space-grotesk)-latin-wght-normal.*\.woff2$/.test(f));
const preload = fonts
  .map((f) => `<link rel="preload" href="/assets/${f}" as="font" type="font/woff2" crossorigin />`)
  .join('\n    ');
const sizes: string[] = [];
const pageHtml: string[] = [];

for (const page of PAGES) {
  const file = join(dist, page.file);
  const appHtml = render(page.id);
  let html = readFileSync(file, 'utf8');
  if (!html.includes('<!--app-html-->')) throw new Error(`Missing <!--app-html--> in ${page.file}`);
  html = html.replace('<!--app-html-->', appHtml);

  // Paint first, then run the app: the module entry would otherwise evaluate (and hydrate) before
  // the first rendering opportunity whenever it arrives quickly, holding back the prerendered page
  // and its LCP image on slow CPUs. A tiny external boot module (CSP: no inline scripts) waits one
  // frame (only when visible; background tabs load right away; a 300 ms timer covers browsers that
  // throttle frames of visible-but-occluded windows), while modulepreload keeps the download early.
  const entryTag = html.match(
    /<script type="module" crossorigin src="(\/assets\/[^"]+\.js)"><\/script>/,
  );
  if (!entryTag) throw new Error(`Module entry <script> not found in ${page.file}`);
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

  // The stage subject is the generator's LCP element: request it first, ahead of fonts and the app.
  const lcpImg = appHtml.match(/<img srcSet="([^"]+)" sizes="([^"]+)"[^>]*fetchPriority="high"/i);
  if (lcpImg) {
    html = html.replace(
      '<meta charset="UTF-8" />',
      `<meta charset="UTF-8" />
    <link rel="preload" as="image" imagesrcset="${lcpImg[1]}" imagesizes="${lcpImg[2]}" fetchpriority="high" />`,
    );
  }

  html = html.replace(
    '<!--canonical-->',
    [
      preload,
      siteUrl
        ? `<link rel="canonical" href="${siteUrl}${page.path}" />\n    <meta property="og:url" content="${siteUrl}${page.path}" />`
        : '',
    ]
      .filter(Boolean)
      .join('\n    '),
  );
  if (siteUrl)
    html = html.replaceAll('content="/og-image.png"', `content="${siteUrl}/og-image.png"`);
  writeFileSync(file, html);
  pageHtml.push(html);
  sizes.push(`${page.path} ${(appHtml.length / 1024).toFixed(1)} KB`);
}

const robots = ['User-agent: *', 'Allow: /', siteUrl ? `Sitemap: ${siteUrl}/sitemap.xml` : '']
  .filter(Boolean)
  .join('\n');
writeFileSync(join(dist, 'robots.txt'), `${robots}\n`);
if (siteUrl) {
  const today = new Date().toISOString().slice(0, 10);
  writeFileSync(
    join(dist, 'sitemap.xml'),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PAGES.map(
      (p) =>
        `  <url><loc>${siteUrl}${p.path}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>${p.id === 'home' ? '1.0' : '0.8'}</priority></url>`,
    ).join('\n')}\n</urlset>\n`,
  );
}

const swPath = join(dist, 'sw.js');
if (existsSync(swPath)) {
  const precache = [
    ...PAGES.map((p) => p.path),
    ...assets
      .filter(
        (f) =>
          /\.(js|css|woff2)$/.test(f) &&
          // (latin-ext is only fetched for characters Spanish and English never use)
          !/(cyrillic|greek|vietnamese|latin-ext)/.test(f) &&
          // Heavy optional tools (draft, teams, their English texts), the desktop-only 3D worker
          // and the unlinked lab are cached when used, not downloaded up front (they were half of
          // the ~690 KB gzip precache, 2026-12-21).
          !/^(DraftLab|TeamsLab|useDraftT|finder\.worker|draft\.en|stage3d\.worker|laboratorio)-/.test(
            f,
          ),
      )
      .map((f) => `/assets/${f}`),
  ];
  const buildId = createHash('sha256')
    .update(pageHtml.join() + precache.join())
    .digest('hex')
    .slice(0, 12);
  const sw = readFileSync(swPath, 'utf8')
    .replace('__BUILD_ID__', buildId)
    .replace('"__PRECACHE__"', JSON.stringify(precache));
  writeFileSync(swPath, sw);
}

rmSync(ssrOut, { recursive: true, force: true });
console.log(
  `✓ Prerendered ${sizes.join(', ')} of markup; fonts preloaded: ${fonts.length}; SITE_URL ${siteUrl || '(not set)'}`,
);
