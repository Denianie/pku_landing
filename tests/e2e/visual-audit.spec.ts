import { test, expect } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { setSettings, spinAndWait } from './helpers';

const WIDTHS = [320, 390, 768, 960, 1440];
const HEIGHT: Record<number, number> = { 320: 640, 390: 844, 768: 1024, 960: 800, 1440: 900 };
const OUT = 'docs/screenshots';

test.describe('Visual audit', () => {
  test.beforeAll(() => mkdirSync(OUT, { recursive: true }));

  for (const width of WIDTHS) {
    test(`${width}px — idle and result`, async ({ page }) => {
      await page.setViewportSize({ width, height: HEIGHT[width]! });
      await setSettings(page, { speed: 'instant' });
      await page.goto('/');
      await page.evaluate(() => document.fonts.ready);
      // let the stage entrance (≤ 1.6 s) and the floaters' arrival finish: audit the rest state
      await page.waitForTimeout(2200);
      await page.screenshot({ path: `${OUT}/${width}-idle.png` });
      await spinAndWait(page);
      await page.waitForTimeout(500);
      await page.locator('#machine').scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${OUT}/${width}-result.png` });
      await page.screenshot({ path: `${OUT}/${width}-result-full.png`, fullPage: true });

      // Basic layout assertions that a screenshot review would otherwise catch by eye.
      const cards = await page
        .locator('#machine .reel-window')
        .evaluateAll((els) => els.slice(0, 10).map((e) => e.getBoundingClientRect().width));
      expect(Math.min(...cards)).toBeGreaterThanOrEqual(48);
      const targets = await page.locator('button:visible').evaluateAll((els) =>
        els
          .map((e) => e.getBoundingClientRect())
          .filter((r) => r.width > 0 && r.height > 0)
          .map((r) => Math.min(r.width, r.height)),
      );
      expect(Math.min(...targets)).toBeGreaterThanOrEqual(24); // WCAG 2.2 AA 2.5.8 minimum
    });
  }

  test('mid-spin frame (1440px, cinematic)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await setSettings(page, { speed: 'cinematic', motion: 'full' });
    await page.goto('/');
    await page.locator('#cta-main').click();
    await page.waitForTimeout(1200);
    await page.screenshot({ path: `${OUT}/1440-spinning.png` });
    await page.waitForTimeout(3600);
  });

  test('panels (390px)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await setSettings(page, { speed: 'instant' });
    await page.goto('/');
    await spinAndWait(page);
    // the All-Star series bar (2026-12-15; the modes panel was removed with the extra modes)
    await page.getByRole('button', { name: 'Serie al mejor de 3' }).click();
    await page.waitForTimeout(300);
    await page.locator('#series').screenshot({ path: `${OUT}/390-series.png` });
    await page.locator('#machine .reel button[aria-haspopup="dialog"]').first().click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/390-card-actions.png` });
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Compartir' }).click();
    await page.waitForTimeout(800);
    await page.screenshot({ path: `${OUT}/390-share.png` });
  });

  test('panels (1440px)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await setSettings(page, { speed: 'instant' });
    await page.goto('/');
    await spinAndWait(page);
    await page.getByRole('button', { name: 'Ajustes' }).click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/1440-settings.png` });
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: /equilibrio estimado/i }).click();
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${OUT}/1440-balance.png` });
  });
});
