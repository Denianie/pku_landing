import { expect, type Locator, type Page } from '@playwright/test';
import { collectConsoleErrors, setSettings, test } from './helpers';

/** What a prop's canvas shows: how much of it is inked and its highest inked row (0–1). */
const look = (prop: Locator) =>
  prop.evaluate((c: HTMLCanvasElement) => {
    const { data, width, height } = c.getContext('2d')!.getImageData(0, 0, c.width, c.height);
    let ink = 0;
    let top = height;
    for (let i = 3; i < data.length; i += 4)
      if (data[i]! > 200) {
        ink++;
        top = Math.min(top, Math.floor(i / 4 / width));
      }
    return { ink: ink / (width * height), top: top / height };
  });

/** How many of its pixels visibly change in `ms` (a redraw alone may round a level up or down). */
const changes = (prop: Locator, ms: number) =>
  prop.evaluate(async (c: HTMLCanvasElement, wait) => {
    const read = () => c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    const before = read();
    await new Promise((done) => setTimeout(done, wait));
    const after = read();
    let n = 0;
    for (let i = 0; i < before.length; i++) if (Math.abs(before[i]! - after[i]!) > 12) n++;
    return n;
  }, ms);

/** Christmas on the stage (2026-12-18; features/hero/xmas.ts). Forced with ?xmas=1 / ?xmas=0;
 *  `arrival=0` opens with the winter already there, `arrival=1` plays its arrival. */
test.describe('Christmas', () => {
  test('out of season (?xmas=0) there is no snow and no winter scene', async ({ page }) => {
    await page.goto('/?xmas=0');
    await page.waitForTimeout(800);
    await expect(page.locator('.xmas-blizzard')).toHaveCount(0);
    await expect(page.locator('[data-layer="props"], [data-layer="ground"]')).toHaveCount(0);
    // nor below it: no snow down the page
    await expect(page.locator('.xmas-trail, .xmas-bank')).toHaveCount(0);
    // and the whole cast is back
    const slide = page.locator('.stage-slide[data-role="current"]');
    await expect(slide.locator('.stage-piece[data-kind="fruit"]')).toHaveCount(5);
    await expect(slide.locator('.stage-piece[data-kind="corner"]')).toHaveCount(2);
  });

  test('the whole scene dresses for winter: floor, light, garland, props, blizzard (2D)', async ({
    page,
  }) => {
    const errors = collectConsoleErrors(page);
    await setSettings(page, { motion: 'full', soundEnabled: false, modeId: 'meta' });
    await page.goto('/?xmas=1&arrival=0&3d=0');
    const slide = page.locator('.stage-slide[data-role="current"]');
    // the big fir by the podium was removed (owner, 2026-12-18)
    await expect(page.locator('.xmas-tree, [data-layer="xmas"]')).toHaveCount(0);
    // the scene: evening light, snowy floor, garland, the snowman, the reindeer and the firs
    await expect(slide.locator('.xmas-dusk')).toBeAttached();
    await expect(slide.locator('.xmas-drift')).toBeVisible();
    await expect(slide.locator('.xmas-garland[data-fit="wide"] .xmas-bulb')).toHaveCount(20);
    await expect(slide.locator('.xmas-garland[data-fit="narrow"]')).toBeHidden();
    await expect(slide.locator('[data-prop="snowman"]')).toBeVisible();
    await expect(slide.locator('[data-prop="reindeer"]')).toBeVisible();
    await expect(slide.locator('[data-prop="fir"]')).toHaveCount(3);
    // the subject under an arch of four Pokémon; no blurred corners
    await page.mouse.move(720, 300);
    await expect(slide.locator('.stage-piece[data-kind="fruit"]')).toHaveCount(4);
    await expect(slide.locator('.stage-piece[data-arch]')).toHaveCount(4);
    // the Christmas caps were removed (owner, 2026-12-21)
    await expect(page.locator('.stage-hat')).toHaveCount(0);
    await expect(slide.locator('.stage-piece[data-kind="corner"]')).toHaveCount(0);
    // no snow on the giant word any more (the owner did not want the letters in relief)
    await expect(page.locator('.stage-word-snow')).toHaveCount(0);
    // the blizzard: far snow inside the slide, near snow over the stage, both drawing
    const back = slide.locator('canvas.xmas-blizzard[data-depth="back"]');
    const front = page.locator('.stage > canvas.xmas-blizzard[data-depth="front"]');
    await expect(back).toBeAttached();
    await expect(front).toBeAttached();
    await page.waitForTimeout(600);
    const inked = await front.evaluate((c: HTMLCanvasElement) => {
      const d = c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
      let n = 0;
      for (let i = 3; i < d.length; i += 4 * 7) if (d[i]! > 0) n++;
      return n;
    });
    expect(inked).toBeGreaterThan(50);
    // the sculpted props are drawn, and JavaScript moves them on their own
    for (const name of ['snowman', 'reindeer', 'fir']) {
      const prop = slide.locator(`[data-prop="${name}"]`).first();
      await expect(prop).toHaveAttribute('data-ready', '');
      expect((await look(prop)).ink, name).toBeGreaterThan(0.08);
      await expect.poll(() => changes(prop, 500), { timeout: 5000 }).toBeGreaterThan(100);
    }
    await page.locator('#cta-hero').click();
    await expect(page.locator('.stage')).toHaveAttribute('data-cheer', '');
    expect(errors).toEqual([]);
  });

  test('a tap on the snowman makes it hop', async ({ page }) => {
    await setSettings(page, { motion: 'full', soundEnabled: false });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?xmas=1&arrival=0&3d=0');
    const snowman = page.locator('.stage-slide[data-role="current"] [data-prop="snowman"]');
    await expect(snowman).toHaveAttribute('data-ready', '');
    const rest = (await look(snowman)).top;
    const at = await page.evaluate(() => {
      const r = document
        .querySelector('.stage-slide[data-role="current"] > .stage-frame')!
        .getBoundingClientRect();
      const u = r.width / 1440;
      return { x: r.left + 1252 * u, y: r.top + 690 * u };
    });
    await page.mouse.click(at.x, at.y);
    // the first tap also wakes the stage (floating Pokémon load), so frames may be slow at first
    await expect
      .poll(async () => rest - (await look(snowman)).top, { timeout: 2500, intervals: [30] })
      .toBeGreaterThan(0.03);
  });

  test('on a phone only the snowman stays, inside the visible stage', async ({ browser }) => {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    await page.goto('/?xmas=1&arrival=0&card=0');
    const slide = page.locator('.stage-slide[data-role="current"]');
    const snowman = slide.locator('[data-prop="snowman"]');
    await expect(snowman).toBeVisible();
    await expect(slide.locator('[data-prop="reindeer"]')).toBeHidden();
    // its foot stands inside the screen (the canvas is wider: it has room for its shadow); it slides
    // in with the stage's entrance, so wait until it has settled
    await expect(snowman).toHaveAttribute('data-ready', '');
    await expect
      .poll(async () => {
        const box = (await snowman.boundingBox())!;
        const k = box.width / 304; // PROP_BOX.snowman
        return box.x + (104 - 86) * k >= 0 && box.x + (104 + 86) * k <= 390;
      })
      .toBe(true);
    expect((await look(snowman)).ink).toBeGreaterThan(0.08);
    await page.close();
  });

  test('the 3D stage runs with the winter scene, without errors', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await setSettings(page, { motion: 'full', soundEnabled: false });
    await page.goto('/?xmas=1&arrival=0&debug');
    const stage = page.locator('.stage');
    await expect(stage).toHaveAttribute('data-scene', 'live', { timeout: 15_000 });
    await expect(stage.locator('.stage-slide[data-role="current"] .xmas-drift')).toBeVisible();
    await page.locator('#cta-hero').click();
    await expect(stage).toHaveAttribute('data-cheer', '');
    expect(errors).toEqual([]);
  });

  test('with reduced motion the props stand still, drawn', async ({ page }) => {
    await setSettings(page, { motion: 'reduce', soundEnabled: false });
    await page.goto('/?xmas=1&arrival=0');
    const snowman = page.locator('.stage-slide[data-role="current"] [data-prop="snowman"]');
    await expect(snowman).toHaveAttribute('data-ready', '');
    expect((await look(snowman)).ink).toBeGreaterThan(0.08);
    expect(await changes(snowman, 1500)).toBe(0);
  });

  test.describe('the winter arrives', () => {
    const slide = '.stage-slide[data-role="current"]';
    /** Opens the page with its arrival under the test's clock. */
    const open = async (page: Page, query = '&3d=0') => {
      await setSettings(page, { motion: 'full', soundEnabled: false });
      await page.goto(`/?xmas=1&arrival=1&debug${query}`);
    };
    type Clock = { state: string; END: number; seek(t: number): void };
    const playing = (page: Page) =>
      page.waitForFunction(
        () => (window as unknown as { __ARRIVAL__?: Clock }).__ARRIVAL__?.state === 'playing',
        null,
        { timeout: 20_000 },
      );
    const seek = (page: Page, t: number) =>
      page.evaluate((to) => (window as unknown as { __ARRIVAL__: Clock }).__ARRIVAL__.seek(to), t);

    test('opens without a trace of snow, then it covers everyone and four rise into the arch', async ({
      page,
    }) => {
      const errors = collectConsoleErrors(page);
      await open(page);
      const stage = page.locator('.stage');
      const now = page.locator(slide);
      await expect(stage).toHaveAttribute('data-winter', 'before');
      await expect(now.locator('.stage-piece[data-kind="fruit"]')).toHaveCount(5);
      await expect(now.locator('.stage-piece[data-kind="corner"]')).toHaveCount(2);
      for (const what of ['.xmas-drift', '[data-prop="snowman"]', '.xmas-garland[data-fit="wide"]'])
        await expect(now.locator(what)).toBeHidden();
      const piece = now.locator('.stage-piece[data-slot="2"]');
      const before = (await piece.boundingBox())!;

      await playing(page);
      await seek(page, 2.9); // the snow has settled
      await expect(now.locator('.xmas-drift')).toBeVisible();
      await expect(now.locator('[data-prop="snowman"]')).toBeVisible();
      await expect(now.locator('.snow-cap')).toHaveCount(5); // the subject and the four
      await expect(now.locator('.stage-piece[data-slot="4"]')).toBeHidden();

      await seek(page, 60);
      await expect(stage).toHaveAttribute('data-winter', 'in');
      await expect(now.locator('.stage-piece[data-kind="fruit"]')).toHaveCount(4);
      await expect(now.locator('.stage-piece[data-kind="corner"]')).toHaveCount(0);
      const after = (await piece.boundingBox())!;
      expect(before.y - after.y).toBeGreaterThan(120);
      // nothing left behind
      await expect(page.locator('.xmas-avalanche, .snow-cap')).toHaveCount(0);
      await expect(stage).not.toHaveAttribute('data-snowed', '');
      expect(
        await now
          .locator('.stage-piece')
          .evaluateAll((all) => all.map((e) => (e as HTMLElement).style.transform).filter(Boolean)),
      ).toEqual([]);
      expect(errors).toEqual([]);
    });

    test('the last frame and the page’s own layout agree: nobody jumps', async ({ page }) => {
      await open(page);
      await playing(page);
      const places = () =>
        page.locator(`${slide} .stage-piece[data-slot]:not([data-slot="4"])`).evaluateAll((all) =>
          all.map((e) => {
            const r = e.getBoundingClientRect();
            return [r.left + r.width / 2, r.top + r.height / 2];
          }),
        );
      const end = await page.evaluate(
        () => (window as unknown as { __ARRIVAL__: Clock }).__ARRIVAL__.END,
      );
      await seek(page, end - 0.02);
      const last = await places();
      await seek(page, end + 1);
      const rest = await places();
      expect(last).toHaveLength(4);
      last.forEach(([x, y], i) => {
        expect(Math.abs(x! - rest[i]![0]!)).toBeLessThan(1);
        expect(Math.abs(y! - rest[i]![1]!)).toBeLessThan(1);
      });
    });

    test('GENERAR in the middle of it jumps to its end and spins', async ({ page }) => {
      await open(page);
      await playing(page);
      await seek(page, 1.5); // everything is white
      await page.locator('#cta-hero').click();
      await expect(page.locator('.stage')).toHaveAttribute('data-winter', 'in');
      await expect(page.locator('.xmas-avalanche')).toHaveCount(0);
      await expect(page.locator('#cta-hero')).toHaveAttribute('data-busy', 'true');
    });

    test('changing the mode in the middle of it keeps the winter', async ({ page }) => {
      await open(page);
      await playing(page);
      await seek(page, 3.4);
      await page.locator('.stage-arrow').last().click();
      await expect(page.locator('.stage')).toHaveAttribute('data-winter', 'in');
      await expect(page.locator('.stage-slide')).toHaveCount(1); // the wipe is over
      await expect(page.locator(`${slide} .stage-piece[data-arch]`)).toHaveCount(4);
      await expect(page.locator('.xmas-avalanche, .snow-cap')).toHaveCount(0);
    });

    test('coming back from another page finds the winter there', async ({ page }) => {
      await setSettings(page, { motion: 'full', soundEnabled: false });
      await page.goto('/equipos/');
      await page.evaluate(() => (location.href = '/?xmas=1'));
      await expect(page.locator('.stage')).toHaveAttribute('data-winter', 'in');
    });

    test('with reduced motion the winter is simply there', async ({ page }) => {
      await setSettings(page, { motion: 'reduce', soundEnabled: false });
      await page.goto('/?xmas=1');
      await expect(page.locator('.stage')).toHaveAttribute('data-winter', 'in');
      await expect(page.locator(`${slide} .xmas-drift`)).toBeVisible();
      await expect(page.locator('.xmas-avalanche')).toHaveCount(0);
    });
  });

  /** The machine dresses for winter too (2026-12-21, owner's pick: snow, VS lights, host's cap). */
  test.describe('the machine in winter', () => {
    test('the snow goes on down the page and the machine stands on a snow bank', async ({
      page,
    }) => {
      const errors = collectConsoleErrors(page);
      await setSettings(page, { motion: 'full', speed: 'instant', soundEnabled: false });
      await page.goto('/?xmas=1&arrival=0&3d=0');
      await expect(page.locator('.xmas-trail')).toHaveAttribute('data-ready', '');
      const snow = page.locator('.xmas-trail-snow');
      await expect(snow).toHaveCSS('opacity', '1');
      await expect(page.locator('.xmas-bank-crest')).toBeVisible();
      await page.locator('#cta-main').click();
      await expect(page.locator('#cta-main')).not.toHaveAttribute('data-busy', 'true');
      // its crest stays under the last row's text and above the button
      const fit = await page.evaluate(() => {
        const crest = document.querySelector('.xmas-bank-crest')!.getBoundingClientRect();
        const panel = document.querySelector('.team-panel[data-team="orange"]')!;
        let text = 0;
        for (const el of panel.querySelectorAll('*')) {
          const r = el.getBoundingClientRect();
          if (r.height && !el.children.length && getComputedStyle(el).visibility !== 'hidden')
            text = Math.max(text, r.bottom);
        }
        const cta = document.querySelector('#cta-main')!.getBoundingClientRect();
        return { crestTop: crest.top, text, line: crest.bottom, cta: cta.top };
      });
      expect(fit.crestTop).toBeGreaterThan(fit.text);
      expect(fit.line).toBeLessThan(fit.cta);
      expect(errors).toEqual([]);
    });

    test('nothing of it shows below the stage before the winter has arrived', async ({ page }) => {
      await setSettings(page, { motion: 'full', soundEnabled: false });
      await page.goto('/?xmas=1&arrival=1&debug&3d=0');
      const clock = () =>
        page.evaluate(
          () => (window as unknown as { __ARRIVAL__?: { state: string } }).__ARRIVAL__?.state,
        );
      await expect.poll(clock, { timeout: 20_000 }).toBe('playing');
      await expect(page.locator('.xmas-trail-snow')).toHaveCSS('opacity', '0');
      await expect(page.locator('.xmas-bank-crest')).toHaveCSS('opacity', '0');
      await page.evaluate(() =>
        (window as unknown as { __ARRIVAL__: { seek(t: number): void } }).__ARRIVAL__.seek(2.2),
      );
      await expect(page.locator('.xmas-trail-snow')).toHaveCSS('opacity', '1');
    });

    test('no caps and no lights on the VS line (owner, 2026-12-21), in the jump either', async ({
      page,
    }) => {
      const errors = collectConsoleErrors(page);
      await setSettings(page, { motion: 'full', speed: 'cinematic', soundEnabled: false });
      await page.goto('/?xmas=1&arrival=0&3d=0');
      await page.waitForTimeout(1200); // the stage settles (the jump needs its artwork decoded)
      await page.locator('#cta-hero').click();
      await expect(page.locator('.machine-host[data-show]')).toBeVisible({ timeout: 5_000 });
      await expect(page.locator('.stage-hat, .vs-lights, .vs-bulb')).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  });
});

/** The card that greets whoever enters (owner, 2026-12-24; components/hero/XmasCard.tsx). */
test.describe('Christmas card', () => {
  const card = (page: Page) => page.getByRole('dialog', { name: /Feliz Navidad|Merry Christmas/ });

  test('greets on entering, once per visit; the winter waits for it', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    const errors = collectConsoleErrors(page);
    await page.goto('/?xmas=1&3d=0');
    await expect(card(page)).toBeVisible({ timeout: 10_000 });
    await expect(card(page)).toContainText('Que la unión haga esta Navidad inolvidable');
    await page.waitForTimeout(3000);
    await expect(page.locator('.stage')).toHaveAttribute('data-winter', 'before');
    await expect(page.locator('.xmas-avalanche')).toHaveCount(0);
    await card(page).getByRole('button', { name: '¡A jugar!' }).click();
    await expect(card(page)).toHaveCount(0);
    await expect(page.locator('.stage')).toHaveAttribute('data-winter', 'in', { timeout: 25_000 });
    // reloading, or coming back from another page, is the same visit
    await page.reload();
    await page.waitForTimeout(2500);
    await expect(card(page)).toHaveCount(0);
    // entering again is not
    const again = await context.newPage();
    await again.goto('/?xmas=1&3d=0');
    await expect(card(again)).toBeVisible({ timeout: 10_000 });
    expect(errors).toEqual([]);
    await context.close();
  });

  test('keyboard: the page behind is out of reach, and Esc closes it', async ({ page }) => {
    await page.goto('/?xmas=1&card=1&arrival=0&3d=0');
    await expect(card(page)).toBeVisible({ timeout: 10_000 });
    await expect(card(page)).toBeFocused();
    await page.keyboard.press('Space'); // (the page's shortcut for GENERAR)
    await page.keyboard.press('PageDown');
    expect(await page.evaluate(() => scrollY)).toBe(0);
    await expect(page.locator('#cta-main')).toHaveAttribute('data-busy', 'false');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: '¡A jugar!' })).toBeFocused();
    await page.keyboard.press('Tab');
    await expect(page.getByRole('button', { name: 'Cerrar la tarjeta' })).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(card(page)).toHaveCount(0);
    // and the page answers again
    await page.keyboard.press('Space');
    await expect(page.locator('#cta-main')).toHaveAttribute('data-busy', 'true');
  });

  test('fits every screen, and a tap outside closes it', async ({ page }) => {
    for (const [width, height] of [
      [320, 568],
      [390, 844],
      [812, 375],
      [1366, 650],
    ] as const) {
      await page.setViewportSize({ width, height });
      await page.goto('/?xmas=1&card=1&arrival=0&3d=0');
      await expect(card(page)).toBeVisible({ timeout: 10_000 });
      await page.waitForTimeout(900); // landed
      const play = (await page.getByRole('button', { name: '¡A jugar!' }).boundingBox())!;
      expect(play.y + play.height, `${width}×${height}`).toBeLessThanOrEqual(height);
      expect(play.height).toBeGreaterThanOrEqual(44);
      expect(await card(page).evaluate((d) => d.scrollWidth - d.clientWidth)).toBeLessThanOrEqual(8);
      await page.mouse.click(4, height - 4);
      await expect(card(page)).toHaveCount(0);
    }
  });

  test('out of season there is none', async ({ page }) => {
    await page.goto('/?xmas=0&card=1&3d=0');
    await page.waitForTimeout(1500);
    await expect(page.locator('.xcard')).toHaveCount(0);
  });

  test('with reduced motion it is simply there', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?xmas=1&card=1&3d=0');
    await expect(card(page)).toBeVisible({ timeout: 10_000 });
    const moving = await card(page).evaluate(
      (d) => d.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length,
    );
    expect(moving).toBe(0);
  });
});
