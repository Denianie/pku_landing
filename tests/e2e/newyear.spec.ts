import { expect, type Locator, type Page } from '@playwright/test';
import { collectConsoleErrors, setSettings, test } from './helpers';

/** What a canvas shows: how much of it is inked and its highest inked row (0–1). */
const look = (canvas: Locator) =>
  canvas.evaluate((c: HTMLCanvasElement) => {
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
const changes = (canvas: Locator, ms: number) =>
  canvas.evaluate(async (c: HTMLCanvasElement, wait) => {
    const read = () => c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data;
    const before = read();
    await new Promise((done) => setTimeout(done, wait));
    const after = read();
    let n = 0;
    for (let i = 0; i < before.length; i++) if (Math.abs(before[i]! - after[i]!) > 12) n++;
    return n;
  }, ms);

const SLIDE = '.stage-slide[data-role="current"]';
/** A point of the design frame (1440 × 900) on screen. */
const onScreen = (page: Page, x: number, y: number) =>
  page.evaluate(
    ([dx, dy, slide]) => {
      const r = document.querySelector(`${slide} > .stage-frame`)!.getBoundingClientRect();
      const u = r.width / 1440;
      return { x: r.left + (dx as number) * u, y: r.top + (dy as number) * u };
    },
    [x, y, SLIDE] as const,
  );

/** New Year on the stage (2026-12-30; features/hero/newyear.ts). Forced with ?newyear=1 / ?newyear=0;
 *  `countdown=0` opens with the party already going, `countdown=1` plays the countdown. */
test.describe('New Year', () => {
  test('out of season (?newyear=0) nothing of it is there, and nothing of Christmas is left', async ({
    page,
  }) => {
    await page.goto('/?newyear=0');
    await page.waitForTimeout(800);
    await expect(page.locator('.ny-confetti, .ny-sky, .ny-balloon')).toHaveCount(0);
    await expect(page.locator('[data-layer="props"], [data-layer="ground"]')).toHaveCount(0);
    await expect(page.locator('.ny-trail, .ny-plaza, .ncard')).toHaveCount(0);
    await expect(page.locator('[class*="xmas"], [class*="snow"]')).toHaveCount(0);
    // the whole cast is there and the header is in dark ink
    const slide = page.locator(SLIDE);
    await expect(slide.locator('.stage-piece[data-kind="fruit"]')).toHaveCount(5);
    await expect(slide.locator('.stage-piece[data-kind="corner"]')).toHaveCount(2);
    await expect(page.locator('.stage-tab[aria-pressed="true"]')).toHaveCSS(
      'color',
      'rgb(27, 21, 48)',
    );
  });

  test('the whole scene is New Year’s Eve: night, city, balloons, props, fireworks (2D)', async ({
    page,
  }) => {
    const errors = collectConsoleErrors(page);
    await setSettings(page, { motion: 'full', soundEnabled: false, modeId: 'meta' });
    await page.goto('/?newyear=1&countdown=0&3d=0');
    const slide = page.locator(SLIDE);
    await expect(slide.locator('.ny-sky')).toBeVisible();
    await expect(slide.locator('.ny-city')).toHaveCount(3); // far, near and the plaza
    await expect(slide.locator('.ny-wheel')).toBeVisible();
    await expect(slide.locator('.ny-paper')).toBeVisible();
    await expect(page.locator('.stage-tab[aria-pressed="true"]')).toHaveCSS(
      'color',
      'rgb(255, 255, 255)',
    );
    // the subject under four Pokémon that hang from the year; no blurred corners
    await page.mouse.move(720, 300);
    await expect(slide.locator('.stage-piece[data-arch] .ny-balloon img')).toHaveCount(4);
    const year = await slide.locator('.ny-balloon img').evaluateAll((all) =>
      all
        .map((e) => ({ x: e.getBoundingClientRect().x, src: (e as HTMLImageElement).src }))
        .sort((a, b) => a.x - b.x)
        .map((e) => /digit-(\d)/.exec(e.src)![1])
        .join(''),
    );
    expect(year).toBe('2027');
    await expect(slide.locator('.stage-piece[data-kind="corner"]')).toHaveCount(0);
    // the props are drawn, and JavaScript moves them on their own
    for (const name of ['clock', 'cannon', 'volcano', 'suitcase']) {
      const prop = slide.locator(`[data-prop="${name}"]`);
      await expect(prop).toHaveAttribute('data-ready', '');
      expect((await look(prop)).ink, name).toBeGreaterThan(0.03);
    }
    await expect
      .poll(() => changes(slide.locator('[data-prop="clock"]'), 400), { timeout: 5000 })
      .toBeGreaterThan(100);
    // fireworks go up in the sky behind the word, paper drifts down in front
    const sky = slide.locator('.ny-fireworks');
    await expect.poll(() => changes(sky, 300), { timeout: 9000 }).toBeGreaterThan(300);
    expect((await look(page.locator('.stage > .ny-confetti'))).ink).toBeGreaterThan(0.0004);
    expect(errors).toEqual([]);
  });

  test('a tap on the sky sends a firework up; the cannon and the clock answer', async ({
    page,
  }) => {
    await setSettings(page, { motion: 'full', soundEnabled: false });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?newyear=1&countdown=0&3d=0');
    const clock = page.locator(`${SLIDE} [data-prop="clock"]`);
    await expect(clock).toHaveAttribute('data-ready', '');
    /** Inked pixels of the sky round a design point. */
    const lit = (x: number, y: number) =>
      page.locator(`${SLIDE} .ny-fireworks`).evaluate(
        (c: HTMLCanvasElement, [px, py]) => {
          const k = c.width / c.clientWidth;
          const d = c
            .getContext('2d')!
            .getImageData((px! - 90) * k, (py! - 90) * k, 180 * k, 180 * k);
          let n = 0;
          for (let i = 3; i < d.data.length; i += 4) if (d.data[i]! > 150) n++;
          return n;
        },
        [x, y],
      );
    const spot = await onScreen(page, 640, 150);
    const before = await lit(spot.x, spot.y);
    await page.mouse.click(spot.x, spot.y);
    await expect
      .poll(() => lit(spot.x, spot.y), { timeout: 4000, intervals: [40] })
      .toBeGreaterThan(before + 400);
    // the cannon: much more paper in the air
    const paper = page.locator('.stage > .ny-confetti');
    const calm = (await look(paper)).ink;
    const cannon = await onScreen(page, 296, 720);
    await page.mouse.click(cannon.x, cannon.y);
    await expect
      .poll(async () => (await look(paper)).ink, { timeout: 3000, intervals: [60] })
      .toBeGreaterThan(calm * 1.8);
    // the clock hops
    const rest = (await look(clock)).top;
    const at = await onScreen(page, 1232, 690);
    await page.mouse.click(at.x, at.y);
    await expect
      .poll(async () => rest - (await look(clock)).top, { timeout: 2500, intervals: [30] })
      .toBeGreaterThan(0.03);
  });

  test('the balloon stays when the idle shuffle brings another Pokémon', async ({ page }) => {
    await setSettings(page, { motion: 'full', soundEnabled: false });
    await page.goto('/?newyear=1&countdown=0&3d=0');
    const slide = page.locator(SLIDE);
    await expect(slide.locator('.stage-piece[data-arch]')).toHaveCount(4);
    const ids = () =>
      slide
        .locator('.stage-piece[data-arch]')
        .evaluateAll((all) => all.map((e) => (e as HTMLElement).dataset.id).join());
    const first = await ids();
    await expect.poll(ids, { timeout: 15_000 }).not.toBe(first);
    await expect(slide.locator('.ny-balloon img')).toHaveCount(4);
    for (const b of await slide.locator('.ny-balloon').all()) await expect(b).toBeVisible();
  });

  test('on a phone the year, the clock and the cannon fit the screen', async ({ browser }) => {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    await page.goto('/?newyear=1&countdown=0&card=0');
    const slide = page.locator(SLIDE);
    await expect(slide.locator('[data-prop="volcano"]')).toBeHidden();
    await expect(slide.locator('[data-prop="suitcase"]')).toBeHidden();
    const clock = slide.locator('[data-prop="clock"]');
    await expect(clock).toHaveAttribute('data-ready', '');
    expect((await look(clock)).ink).toBeGreaterThan(0.05);
    await expect(slide.locator('.ny-balloon img')).toHaveCount(4, { timeout: 10_000 });
    await page.waitForTimeout(1800); // (the pieces pop in and the stage slides into place)
    const tabs = (await page.locator('.stage-tabs').boundingBox())!;
    for (const img of await slide.locator('.ny-balloon img').all()) {
      const b = (await img.boundingBox())!;
      expect(b.x).toBeGreaterThanOrEqual(-4);
      expect(b.x + b.width).toBeLessThanOrEqual(394);
      expect(b.y).toBeGreaterThan(tabs.y + tabs.height - 12);
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
    await page.close();
  });

  test('the 3D stage runs with it, without errors', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await setSettings(page, { motion: 'full', soundEnabled: false });
    await page.goto('/?newyear=1&countdown=0&debug');
    const stage = page.locator('.stage');
    await expect(stage).toHaveAttribute('data-scene', 'live', { timeout: 15_000 });
    await expect(stage.locator(`${SLIDE} .ny-floor`)).toBeVisible();
    await page.locator('#cta-hero').click();
    await expect(page.locator('#cta-hero')).toHaveAttribute('data-busy', 'true');
    expect(errors).toEqual([]);
  });

  test('with reduced motion it is a still picture, fireworks in bloom', async ({ page }) => {
    await setSettings(page, { motion: 'reduce', soundEnabled: false });
    await page.goto('/?newyear=1');
    await expect(page.locator('.stage')).toHaveAttribute('data-party', 'in');
    await expect(page.locator('.ny-count')).toHaveCount(0);
    const clock = page.locator(`${SLIDE} [data-prop="clock"]`);
    const sky = page.locator(`${SLIDE} .ny-fireworks`);
    await expect(clock).toHaveAttribute('data-ready', '');
    await expect.poll(async () => (await look(sky)).ink).toBeGreaterThan(0.002);
    const [a, b] = await Promise.all([changes(clock, 1200), changes(sky, 1200)]);
    expect([a, b]).toEqual([0, 0]);
  });

  test.describe('the countdown', () => {
    /** Opens the page with its countdown under the test's clock. */
    const open = async (page: Page, query = '&3d=0') => {
      await setSettings(page, { motion: 'full', soundEnabled: false });
      await page.goto(`/?newyear=1&countdown=1&debug${query}`);
    };
    type Clock = {
      state: string;
      END: number;
      BEATS: { first: number; beat: number; midnight: number };
      seek(t: number): void;
    };
    const playing = (page: Page) =>
      page.waitForFunction(
        () => (window as unknown as { __COUNTDOWN__?: Clock }).__COUNTDOWN__?.state === 'playing',
        null,
        { timeout: 20_000 },
      );
    const seek = (page: Page, t: number) =>
      page.evaluate(
        (to) => (window as unknown as { __COUNTDOWN__: Clock }).__COUNTDOWN__.seek(to),
        t,
      );
    const beats = (page: Page) =>
      page.evaluate(() => {
        const { BEATS, END } = (window as unknown as { __COUNTDOWN__: Clock }).__COUNTDOWN__;
        return { ...BEATS, END };
      });

    test('opens as always; night falls, 3-2-1, and the four rise with the year', async ({
      page,
    }) => {
      const errors = collectConsoleErrors(page);
      await open(page);
      const stage = page.locator('.stage');
      const now = page.locator(SLIDE);
      await expect(stage).toHaveAttribute('data-party', 'before');
      await expect(now.locator('.stage-piece[data-kind="fruit"]')).toHaveCount(5);
      await expect(now.locator('.stage-piece[data-kind="corner"]')).toHaveCount(2);
      // nothing gives the night away
      await expect(now.locator('.ny-sky')).toHaveCSS('opacity', '0');
      await expect(now.locator('[data-prop="clock"]')).toBeHidden();
      await expect(now.locator('.ny-balloon').first()).toBeHidden();
      const piece = now.locator('.stage-piece[data-slot="2"]');
      const before = (await piece.boundingBox())!;

      await playing(page);
      const at = await beats(page);
      const shown = () =>
        page.locator('.ny-count img').evaluateAll((all) =>
          all
            .filter((e) => Number(getComputedStyle(e).opacity) > 0.9)
            .map((e) => /count-(\d)/.exec((e as HTMLImageElement).src)![1])
            .join(),
        );
      for (const [i, n] of ['3', '2', '1'].entries()) {
        await seek(page, at.first + (i + 0.5) * at.beat);
        expect(await shown()).toBe(n);
      }
      await expect(now.locator('[data-prop="clock"]')).toBeVisible();
      await expect(now.locator('.ny-sky')).toHaveCSS('opacity', '1');
      await seek(page, at.midnight + 0.1);
      expect(await shown()).toBe('');

      await seek(page, 60);
      await expect(stage).toHaveAttribute('data-party', 'in');
      await expect(now.locator('.stage-piece[data-kind="fruit"]')).toHaveCount(4);
      await expect(now.locator('.stage-piece[data-kind="corner"]')).toHaveCount(0);
      const after = (await piece.boundingBox())!;
      expect(before.y - after.y).toBeGreaterThan(100);
      // nothing left behind
      await expect(page.locator('.ny-count')).toHaveCount(0);
      await expect(stage).not.toHaveAttribute('data-dusk', '');
      expect(
        await now
          .locator('.stage-piece, .ny-balloon')
          .evaluateAll((all) =>
            all
              .map((e) => (e as HTMLElement).style.transform + (e as HTMLElement).style.scale)
              .filter(Boolean),
          ),
      ).toEqual([]);
      expect(errors).toEqual([]);
    });

    for (const [width, height] of [
      [1280, 720],
      [768, 1024],
    ] as const)
      test(`the last frame and the page’s own layout agree: nobody jumps (${width}×${height})`, async ({
        page,
      }) => {
        await page.setViewportSize({ width, height });
        await open(page);
        await playing(page);
        const places = () =>
          page.locator(`${SLIDE} .stage-piece[data-slot]:not([data-slot="4"])`).evaluateAll((all) =>
            all.map((e) => {
              const r = e.getBoundingClientRect();
              return [r.left + r.width / 2, r.top + r.height / 2];
            }),
          );
        const { END } = await beats(page);
        await seek(page, END - 0.02);
        const last = await places();
        await seek(page, END + 1);
        const rest = await places();
        expect(last).toHaveLength(4);
        last.forEach(([x, y], i) => {
          expect(Math.abs(x! - rest[i]![0]!)).toBeLessThan(1);
          expect(Math.abs(y! - rest[i]![1]!)).toBeLessThan(1);
        });
      });

    test('GENERAR in the middle of it jumps to midnight and spins', async ({ page }) => {
      await open(page);
      await playing(page);
      await seek(page, 2.2);
      await page.locator('#cta-hero').click();
      await expect(page.locator('.stage')).toHaveAttribute('data-party', 'in');
      await expect(page.locator('.ny-count')).toHaveCount(0);
      await expect(page.locator('#cta-hero')).toHaveAttribute('data-busy', 'true');
    });

    test('changing the mode in the middle of it keeps the party', async ({ page }) => {
      await open(page);
      await playing(page);
      await seek(page, 3);
      await page.locator('.stage-arrow').last().click();
      await expect(page.locator('.stage')).toHaveAttribute('data-party', 'in');
      await expect(page.locator('.stage-slide')).toHaveCount(1); // the wipe is over
      await expect(page.locator(`${SLIDE} .ny-balloon img`)).toHaveCount(4);
      await expect(page.locator('.ny-count')).toHaveCount(0);
      // the fireworks follow to the new slide
      await expect
        .poll(() => changes(page.locator(`${SLIDE} .ny-fireworks`), 300), { timeout: 9000 })
        .toBeGreaterThan(300);
    });

    test('coming back from another page finds the party already going', async ({ page }) => {
      await setSettings(page, { motion: 'full', soundEnabled: false });
      await page.goto('/equipos/');
      await page.evaluate(() => (location.href = '/?newyear=1'));
      await expect(page.locator('.stage')).toHaveAttribute('data-party', 'in');
    });
  });

  test.describe('the machine', () => {
    test('stands on the plaza with paper falling behind it, clear of its text and button', async ({
      page,
    }) => {
      const errors = collectConsoleErrors(page);
      await page.setViewportSize({ width: 1440, height: 900 });
      await setSettings(page, { motion: 'full', speed: 'instant', soundEnabled: false });
      await page.goto('/?newyear=1&countdown=0&3d=0');
      await expect(page.locator('.ny-trail')).toHaveAttribute('data-ready', '');
      await expect(page.locator('.ny-plaza-floor')).toHaveCSS('opacity', '1');
      await expect(page.locator('.ny-bunch')).toHaveCount(2);
      // the balloons are at its sides, never over the reels
      const cabinet = (await page.locator('#machine .machine').boundingBox())!;
      for (const team of ['purple', 'orange']) {
        const b = (await page.locator(`.ny-bunch[data-team="${team}"]`).boundingBox())!;
        if (team === 'purple') expect(b.x + b.width / 2).toBeLessThan(cabinet.x);
        else expect(b.x + b.width / 2).toBeGreaterThan(cabinet.x + cabinet.width);
      }
      // everything decorative is under the content
      for (const what of ['.ny-trail', '.ny-plaza-floor', '.ny-bunch'])
        await expect(page.locator(what).first()).toHaveCSS('z-index', '-1');
      await page.locator('#cta-main').click();
      await expect(page.locator('#cta-main')).not.toHaveAttribute('data-busy', 'true');
      expect(errors).toEqual([]);
    });

    test('nothing of it shows below the stage before midnight', async ({ page }) => {
      await setSettings(page, { motion: 'full', soundEnabled: false });
      await page.goto('/?newyear=1&countdown=1&debug&3d=0');
      const clock = () =>
        page.evaluate(
          () => (window as unknown as { __COUNTDOWN__?: { state: string } }).__COUNTDOWN__?.state,
        );
      await expect.poll(clock, { timeout: 20_000 }).toBe('playing');
      await expect(page.locator('.ny-trail')).toHaveCSS('opacity', '0');
      await expect(page.locator('.ny-plaza-floor')).toHaveCSS('opacity', '0');
      await page.evaluate(() =>
        (window as unknown as { __COUNTDOWN__: { seek(t: number): void } }).__COUNTDOWN__.seek(4.4),
      );
      await expect(page.locator('.ny-plaza-floor')).toHaveCSS('opacity', '1');
    });

    test('no caps and no lights on the VS line (owner, 2026-12-21)', async ({ page }) => {
      const errors = collectConsoleErrors(page);
      await setSettings(page, { motion: 'full', speed: 'cinematic', soundEnabled: false });
      await page.goto('/?newyear=1&countdown=0&3d=0');
      await page.waitForTimeout(1200); // the stage settles (the jump needs its artwork decoded)
      await page.locator('#cta-hero').click();
      await expect(page.locator('.machine-host[data-show]')).toBeVisible({ timeout: 5_000 });
      await expect(page.locator('.stage-hat, .vs-lights, .vs-bulb')).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  });
});

/** The card that greets whoever enters (components/hero/NewYearCard.tsx). */
test.describe('New Year card', () => {
  const card = (page: Page) => page.getByRole('dialog', { name: /Feliz Año Nuevo|Happy New Year/ });

  test('greets on entering, once per visit; the countdown waits for it', async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
    const page = await context.newPage();
    const errors = collectConsoleErrors(page);
    await page.goto('/?newyear=1&3d=0');
    await expect(card(page)).toBeVisible({ timeout: 10_000 });
    await expect(card(page)).toContainText('Año nuevo, mismo equipo');
    await page.waitForTimeout(3000);
    await expect(page.locator('.stage')).toHaveAttribute('data-party', 'before');
    await expect(page.locator('.ny-count')).toHaveCount(0);
    await card(page).getByRole('button', { name: '¡A jugar!' }).click();
    await expect(card(page)).toHaveCount(0);
    await expect(page.locator('.stage')).toHaveAttribute('data-party', 'in', { timeout: 25_000 });
    // reloading, or coming back from another page, is the same visit
    await page.reload();
    await page.waitForTimeout(2500);
    await expect(card(page)).toHaveCount(0);
    // entering again is not
    const again = await context.newPage();
    await again.goto('/?newyear=1&3d=0');
    await expect(card(again)).toBeVisible({ timeout: 10_000 });
    expect(errors).toEqual([]);
    await context.close();
  });

  test('keyboard: the page behind is out of reach, and Esc closes it', async ({ page }) => {
    await page.goto('/?newyear=1&card=1&countdown=0&3d=0');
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
      await page.goto('/?newyear=1&card=1&countdown=0&3d=0');
      await expect(card(page)).toBeVisible({ timeout: 10_000 });
      await page.waitForTimeout(2200); // landed, and its balloons blown up
      const play = (await page.getByRole('button', { name: '¡A jugar!' }).boundingBox())!;
      expect(play.y + play.height, `${width}×${height}`).toBeLessThanOrEqual(height);
      expect(play.height).toBeGreaterThanOrEqual(44);
      // the year is whole, inside the screen
      for (const img of await page.locator('.ncard-year img').all()) {
        const b = (await img.boundingBox())!;
        expect(b.y, `${width}×${height}`).toBeGreaterThanOrEqual(-6);
        expect(b.x).toBeGreaterThanOrEqual(0);
        expect(b.x + b.width).toBeLessThanOrEqual(width);
      }
      expect(await card(page).evaluate((d) => d.scrollWidth - d.clientWidth)).toBeLessThanOrEqual(
        8,
      );
      await page.mouse.click(4, height - 4);
      await expect(card(page)).toHaveCount(0);
    }
  });

  test('out of season there is none', async ({ page }) => {
    await page.goto('/?newyear=0&card=1&3d=0');
    await page.waitForTimeout(1500);
    await expect(page.locator('.ncard')).toHaveCount(0);
  });

  test('with reduced motion it is simply there, its fireworks in bloom', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/?newyear=1&card=1&3d=0');
    await expect(card(page)).toBeVisible({ timeout: 10_000 });
    const moving = await card(page).evaluate(
      (d) => d.getAnimations({ subtree: true }).filter((a) => a.playState === 'running').length,
    );
    expect(moving).toBe(0);
    const sky = page.locator('.ncard-fireworks');
    expect((await look(sky)).ink).toBeGreaterThan(0.004);
    expect(await changes(sky, 800)).toBe(0);
  });
});
