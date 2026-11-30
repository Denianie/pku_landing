/**
 * Plays the tournament clips from the real address of the site, as a visitor would.
 *
 *   npm run check:clips -- --origin http://<name>:8080         # one clip per broadcast
 *   npm run check:clips -- --origin http://<name>:8080 --all   # every clip
 *
 * `build:clips` asks YouTube's oEmbed, which does not know where the page lives. YouTube also decides
 * by the address: on a bare IP it refuses most of these broadcasts (error 150) although they play on a
 * name and on localhost. So this has to run against the published address. Retries like the page does.
 */
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from '@playwright/test';
import type { ClipData } from '@/features/clips/types';
import { START_WAIT, embedUrl } from '@/components/clips/useYouTubeClip';

interface Probe {
  error: number | null;
  playing: boolean;
  t: number;
}

async function main() {
  const at = process.argv.indexOf('--origin');
  const origin = at > 0 ? process.argv[at + 1]?.replace(/\/$/, '') : undefined;
  if (!origin) {
    console.error('Usage: npm run check:clips -- --origin http://<name>:8080 [--all]');
    process.exit(2);
  }
  const data = JSON.parse(readFileSync(resolve('src/data/clips.json'), 'utf8')) as ClipData;
  const clips = process.argv.includes('--all')
    ? data.clips
    : [...new Map(data.clips.map((c) => [c.video, c])).values()];

  const browser = await chromium.launch({ channel: 'chrome', headless: true });
  const page = await browser.newPage({ viewport: { width: 1100, height: 700 } });
  await page.goto(`${origin}/`, { waitUntil: 'domcontentloaded' });
  const host = new URL(page.url()).origin;
  if (host !== origin) console.log(`(the site sends this address to ${host})`);

  const failed: string[] = [];
  let retried = 0;
  for (const clip of clips) {
    let last: Probe = { error: null, playing: false, t: 0 };
    let ok = false;
    for (const [n, wait] of START_WAIT.entries()) {
      if (n) retried++;
      await page.evaluate(
        (src) => {
          document.body.replaceChildren();
          const f = document.createElement('iframe');
          f.width = '960';
          f.height = '540';
          f.allow = 'autoplay; encrypted-media';
          f.referrerPolicy = 'strict-origin-when-cross-origin';
          f.src = src;
          const w = window as unknown as { probe: Probe; hello?: number };
          const probe: Probe = (w.probe = { error: null, playing: false, t: 0 });
          let heard = false;
          window.onmessage = (e) => {
            if (e.source !== f.contentWindow) return;
            heard = true;
            const m = JSON.parse(String(e.data)) as {
              event: string;
              info?: number | { playerState?: number; currentTime?: number };
            };
            if (m.event === 'onError') probe.error = Number(m.info);
            if (typeof m.info !== 'object') return;
            if (m.info.playerState === 1) probe.playing = true;
            if (m.info.currentTime) probe.t = m.info.currentTime;
          };
          window.clearInterval(w.hello);
          w.hello = window.setInterval(() => {
            if (!heard)
              f.contentWindow?.postMessage('{"event":"listening","id":1,"channel":"widget"}', '*');
          }, 400);
          document.body.append(f);
        },
        embedUrl(clip.video, clip.start, host),
      );
      const until = Date.now() + wait;
      while (Date.now() < until) {
        await page.waitForTimeout(200);
        last = await page.evaluate(() => (window as unknown as { probe: Probe }).probe);
        ok = last.playing && last.t > clip.start && last.t < clip.end;
        if (ok || last.error !== null) break;
      }
      if (ok || last.error === 100 || last.error === 101 || last.error === 150) break;
    }
    if (ok) continue;
    failed.push(clip.id);
    console.log(`✗ ${clip.id}: ${last.error === null ? 'did not start' : `error ${last.error}`}`);
  }
  await browser.close();
  console.log(
    `${clips.length - failed.length}/${clips.length} clips play at their mark; ${retried} extra tries`,
  );
  process.exit(failed.length ? 1 : 0);
}

void main();
