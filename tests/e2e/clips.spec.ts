import { expect, test, type Page } from '@playwright/test';
import { collectConsoleErrors } from './helpers';

/** Stand-in for the YouTube player: same postMessage protocol, no network. */
const PLAYER = `<!doctype html><title>player</title><script>
  let t = Number(new URL(location.href).searchParams.get('start')) || 0, state = 1, rate = 1;
  const log = [];
  const send = (m) => parent.postMessage(JSON.stringify(m), '*');
  const info = () => send({ event: 'infoDelivery', info: { currentTime: t, playerState: state } });
  addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.event === 'listening') { send({ event: 'initialDelivery', info: {} }); return; }
    log.push(m.func + ':' + m.args.join('|'));
    document.title = log.join(',');
    if (m.func === 'seekTo') t = m.args[0];
    if (m.func === 'pauseVideo') state = 2;
    if (m.func === 'playVideo') state = 1;
    if (m.func === 'setPlaybackRate') rate = m.args[0];
    info();
  });
  setInterval(() => { if (state === 1) t += 0.25 * rate; info(); }, 250);
</script>`;

/** Embedding refused, and a player that answers but never starts (YouTube's stuck start). */
const REFUSED = `<script>addEventListener('message', () => parent.postMessage(JSON.stringify({ event: 'onError', info: 150 }), '*'))</script>`;
const STUCK = `<script>addEventListener('message', () => parent.postMessage(JSON.stringify({ event: 'infoDelivery', info: { playerState: -1 } }), '*'))</script>`;

async function mockYouTube(page: Page, body = PLAYER) {
  const requests: string[] = [];
  await page.route(/youtube|ytimg|googlevideo/, async (route) => {
    requests.push(route.request().url());
    if (route.request().url().includes('/embed/'))
      await route.fulfill({ contentType: 'text/html', body });
    else await route.abort();
  });
  return requests;
}

async function openGuide(page: Page) {
  await page.goto('/#equipos');
  await expect(page.locator('.teams-lab')).toBeVisible({ timeout: 30_000 });
  await page.locator('.coach-tab', { hasText: 'Guía de Buzzwole' }).click();
}

const commands = (page: Page) =>
  page
    .frames()
    .find((f) => f.url().includes('/embed/'))!
    .title();

test.describe('Tournament clips', () => {
  test('loads nothing from YouTube until pressed, then plays only that stretch', async ({
    page,
  }) => {
    const errors = collectConsoleErrors(page);
    const requests = await mockYouTube(page);
    await openGuide(page);
    const deck = page.locator('.coach-guide .clip-deck').first();
    await expect(deck.locator('.clip-item')).toHaveCount(9);
    expect(requests).toEqual([]);

    await deck.locator('.clip-poster').click();
    const frame = deck.locator('iframe');
    await expect(frame).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/[\w-]{11}\?/);
    await expect(frame).toHaveAttribute('title', /Buzzwole/);
    await expect(deck.locator('.clip-btn').first()).toHaveText('Pausa');
    expect(requests).toHaveLength(1);

    // A moment jumps there; slow motion and pause reach the player.
    const moment = deck.locator('.clip-moments button').nth(2);
    await moment.click();
    await expect(deck.locator('.clip-moments li').nth(2)).toHaveAttribute('data-now', 'true');
    await deck.locator('.clip-btn', { hasText: '0,5×' }).click();
    await expect(deck.locator('.clip-btn', { hasText: '0,5×' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await deck.locator('.clip-btn', { hasText: 'Pausa' }).click();
    await expect(deck.locator('.clip-btn').first()).toHaveText('Seguir');
    const log = await commands(page);
    expect(log).toContain('seekTo:');
    expect(log).toContain('setPlaybackRate:0.5');
    expect(log).toContain('pauseVideo');

    // Another clip replaces it: never two players.
    await deck.locator('.clip-item').nth(3).click();
    await expect(page.locator('iframe')).toHaveCount(1);
    await page.locator('.coach-tab', { hasText: 'Crear equipo' }).first().click();
    await expect(page.locator('iframe')).toHaveCount(0);
    await page.locator('.coach-tab', { hasText: 'Guía de Buzzwole' }).click();
    await expect(page.locator('iframe')).toHaveCount(0);
    expect(errors).toEqual([]);
  });

  test('repeats the stretch, or stops at its end', async ({ page }) => {
    test.setTimeout(60_000);
    await mockYouTube(page);
    await openGuide(page);
    const deck = page.locator('.coach-guide .clip-deck').first();
    await deck.locator('.clip-poster').click();
    await expect(deck.locator('.clip-btn').first()).toHaveText('Pausa');
    const last = deck.locator('.clip-moments button').last();
    await last.click();
    const before = (await commands(page)).split('seekTo').length;
    await expect
      .poll(async () => (await commands(page)).split('seekTo').length, { timeout: 15_000 })
      .toBeGreaterThan(before);
    await deck.locator('.clip-btn', { hasText: 'Repetir' }).click();
    await last.click();
    await expect(deck.locator('.clip-btn').first()).toHaveText('Seguir', { timeout: 15_000 });
  });

  test('the script of a team opens the play of each member', async ({ page }) => {
    await mockYouTube(page);
    await page.goto('/#equipos');
    await expect(page.locator('.teams-card')).toHaveCount(5, { timeout: 60_000 });
    const open = page.locator('.teams-card[data-open]');
    const watch = open.locator('.coach-steps .clip-watch');
    expect(await watch.count()).toBeGreaterThan(2);
    for (const i of [0, 1]) {
      await watch.nth(i).click();
      await expect(open.locator('.coach-book iframe')).toHaveCount(1);
      await expect(open.locator('.coach-book .clip-caption strong')).not.toBeEmpty();
    }
    // Short first, the rest on demand.
    await expect(open.locator('.coach-short li')).not.toHaveCount(0);
    await expect(open.locator('.coach-book .coach-sections')).toBeHidden();
    await open.locator('.coach-book .coach-full > summary').click();
    await expect(open.locator('.coach-book .coach-sections')).toBeVisible();
  });

  test('explains a blocked video and offers the match on YouTube', async ({ page }) => {
    await mockYouTube(page, REFUSED);
    await openGuide(page);
    const deck = page.locator('.coach-guide .clip-deck').first();
    await deck.locator('.clip-poster').click();
    const alert = deck.locator('.clip-error');
    await expect(alert).toContainText('no permite ver esta transmisión');
    await expect(alert.locator('a')).toHaveAttribute(
      'href',
      /youtube\.com\/watch\?v=[\w-]{11}&t=\d+s/,
    );
    await expect(alert.locator('button')).toHaveCount(0);
  });

  test('says when the numeric address is the problem', async ({ page, baseURL }) => {
    const origin = 'http://203.0.113.10';
    await page.route(`${origin}/**`, async (route) => {
      const url = new URL(route.request().url());
      await route.fulfill({
        response: await page.request.get(`${baseURL}${url.pathname}${url.search}`),
      });
    });
    await mockYouTube(page, REFUSED);
    await page.goto(`${origin}/#equipos`);
    await expect(page.locator('.teams-lab')).toBeVisible({ timeout: 30_000 });
    await page.locator('.coach-tab', { hasText: 'Guía de Buzzwole' }).click();
    const deck = page.locator('.coach-guide .clip-deck').first();
    await deck.locator('.clip-poster').click();
    await expect(deck.locator('.clip-error')).toContainText('dirección numérica');
  });

  test('opens the player again when YouTube gets stuck, and offers to retry', async ({ page }) => {
    test.setTimeout(90_000);
    let opened = 0;
    let plays = (_n: number) => false;
    await page.route(/youtube|ytimg|googlevideo/, async (route) => {
      opened++;
      await route.fulfill({ contentType: 'text/html', body: plays(opened) ? PLAYER : STUCK });
    });
    // The second player works: the viewer does nothing.
    plays = (n) => n === 2;
    await openGuide(page);
    const deck = page.locator('.coach-guide .clip-deck').first();
    await deck.locator('.clip-poster').click();
    await expect(deck.locator('.clip-status')).toContainText('otra vez', { timeout: 9_000 });
    await expect(deck.locator('.clip-btn').first()).toHaveText('Pausa', { timeout: 5_000 });
    expect(opened).toBe(2);
    await expect(deck.locator('.clip-error')).toHaveCount(0);

    // Never works: three tries, then a button that starts over.
    opened = 0;
    plays = () => false;
    await deck.locator('.clip-item').nth(2).click();
    const alert = deck.locator('.clip-error');
    await expect(alert).toContainText('no respondió', { timeout: 40_000 });
    expect(opened).toBe(3);
    plays = () => true;
    await alert.locator('button').click();
    await expect(deck.locator('.clip-btn').first()).toHaveText('Pausa');
    await expect(page.locator('iframe')).toHaveCount(1);
  });

  test('no horizontal scroll with a clip open (320 → 1440 px)', async ({ page }) => {
    test.setTimeout(90_000);
    await mockYouTube(page);
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(`/?c=${width}#equipos`);
      await expect(page.locator('.teams-lab')).toBeVisible({ timeout: 30_000 });
      await page.locator('.coach-tab', { hasText: 'Top en solitario' }).click();
      await page.locator('.coach-top-row .clip-watch').first().click();
      await expect(page.locator('.coach-top-clips iframe')).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${width}px`).toBeLessThanOrEqual(0);
    }
  });
});
