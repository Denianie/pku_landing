import { expect, test } from '@playwright/test';
import { collectConsoleErrors, setSettings } from './helpers';

/** Christmas on the stage (2026-12-18; features/hero/xmas.ts). Forced with ?xmas=1 / ?xmas=0. */
test.describe('Christmas', () => {
  test('out of season (?xmas=0) there is no snow and no winter scene', async ({ page }) => {
    await page.goto('/?xmas=0');
    await page.waitForTimeout(800);
    await expect(page.locator('.xmas-blizzard')).toHaveCount(0);
    await expect(page.locator('[data-layer="props"], [data-layer="ground"]')).toHaveCount(0);
  });

  test('the whole scene dresses for winter: floor, light, garland, props, blizzard (2D)', async ({
    page,
  }) => {
    const errors = collectConsoleErrors(page);
    await setSettings(page, { motion: 'full', soundEnabled: false, modeId: 'meta' });
    await page.goto('/?xmas=1&3d=0');
    const slide = page.locator('.stage-slide[data-role="current"]');
    // the big fir by the podium was removed (owner, 2026-12-18)
    await expect(page.locator('.xmas-tree, [data-layer="xmas"]')).toHaveCount(0);
    // the scene: evening light, snowy floor, garland, the snowman, the reindeer and the firs
    await expect(slide.locator('.xmas-dusk')).toBeAttached();
    await expect(slide.locator('.xmas-drift')).toBeVisible();
    expect(await slide.locator('.xmas-garland .xmas-bulb').count()).toBeGreaterThan(30);
    await expect(slide.locator('[data-prop="snowman"]')).toBeVisible();
    await expect(slide.locator('[data-prop="reindeer"]')).toBeVisible();
    await expect(slide.locator('[data-prop="fir"]')).toHaveCount(3);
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
    // the props are animated by JavaScript: the snowman's head moves on its own
    const head = slide.locator('[data-prop="snowman"] [data-part="head"]');
    const a = await head.getAttribute('transform');
    await page.waitForTimeout(400);
    expect(await head.getAttribute('transform')).not.toBe(a);
    await page.locator('#cta-hero').click();
    await expect(page.locator('.stage')).toHaveAttribute('data-cheer', '');
    expect(errors).toEqual([]);
  });

  test('a tap on the snowman makes it hop', async ({ page }) => {
    await setSettings(page, { motion: 'full', soundEnabled: false });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?xmas=1&3d=0');
    const body = page.locator(
      '.stage-slide[data-role="current"] [data-prop="snowman"] [data-part="body"]',
    );
    await expect(body).toHaveAttribute('transform', /translate/);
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
      .poll(
        async () =>
          Number(
            /translate\(0 (-?[\d.]+)\)/.exec((await body.getAttribute('transform')) ?? '')?.[1],
          ),
        { timeout: 2500, intervals: [40] },
      )
      .toBeLessThan(-5);
  });

  test('on a phone only the snowman stays, inside the visible stage', async ({ browser }) => {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    });
    await page.goto('/?xmas=1');
    const slide = page.locator('.stage-slide[data-role="current"]');
    const snowman = slide.locator('[data-prop="snowman"]');
    await expect(snowman).toBeVisible();
    await expect(slide.locator('[data-prop="reindeer"]')).toBeHidden();
    // it slides in with the stage's entrance: wait until it has settled
    await expect
      .poll(async () => {
        const box = (await snowman.boundingBox())!;
        return box.x >= 0 && box.x + box.width <= 390;
      })
      .toBe(true);
    await page.close();
  });

  test('the 3D stage runs with the winter scene, without errors', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await setSettings(page, { motion: 'full', soundEnabled: false });
    await page.goto('/?xmas=1&debug');
    const stage = page.locator('.stage');
    await expect(stage).toHaveAttribute('data-scene', 'live', { timeout: 15_000 });
    await expect(stage.locator('.stage-slide[data-role="current"] .xmas-drift')).toBeVisible();
    await page.locator('#cta-hero').click();
    await expect(stage).toHaveAttribute('data-cheer', '');
    expect(errors).toEqual([]);
  });
});
