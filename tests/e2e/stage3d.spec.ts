import { expect, test } from '@playwright/test';
import { collectConsoleErrors, setSettings } from './helpers';

/** The 3D stage decor (features/stage3d, components/hero/stage3d.ts). */
test.describe('3D stage decor', () => {
  test('assembles behind the stage, follows the mode, pauses during a spin', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await setSettings(page, { motion: 'full', soundEnabled: false, speed: 'cinematic' });
    await page.goto('/?debug');
    const stage = page.locator('.stage');
    await expect(stage).toHaveAttribute('data-scene', 'live', { timeout: 15_000 });
    // one canvas, in the current slide's scene layer (under the word and the Pokémon)
    const current = '.stage-slide[data-role="current"] > [data-layer="scene"] > canvas';
    await expect(page.locator(current)).toHaveCount(1);

    // mode change with the wipe: the canvas moves to the new slide; the old one's still copy goes
    const before = await page.evaluate(
      () => (window as never as { __STAGE3D__: { mode: string } }).__STAGE3D__.mode,
    );
    await page.keyboard.press('ArrowRight');
    await expect
      .poll(() =>
        page.evaluate(
          () => (window as never as { __STAGE3D__: { mode: string } }).__STAGE3D__.mode,
        ),
      )
      .not.toBe(before);
    await expect(page.locator('.stage-slide[data-role="leaving"]')).toHaveCount(0, {
      timeout: 3000,
    });
    await expect(page.locator('.stage-scene-canvas')).toHaveCount(1);
    await expect(page.locator(current)).toHaveCount(1);

    // GENERATE: the spin has the frame budget to itself
    await page.locator('#cta-hero').click();
    await expect(stage).toHaveAttribute('data-scene', 'paused', { timeout: 2000 });
    const frames = await page.evaluate(
      () => (window as never as { __STAGE3D__: { frames: number } }).__STAGE3D__.frames,
    );
    await page.waitForTimeout(1500);
    expect(
      await page.evaluate(
        () => (window as never as { __STAGE3D__: { frames: number } }).__STAGE3D__.frames,
      ),
    ).toBe(frames);
    expect(errors).toEqual([]);
  });

  test('stays 2D with ?3d=0 and with reduced motion', async ({ page }) => {
    await setSettings(page, { motion: 'full', soundEnabled: false });
    await page.goto('/?3d=0');
    await page.waitForTimeout(6000);
    await expect(page.locator('.stage-scene-canvas')).toHaveCount(0);

    await page.evaluate(() => {
      const key = 'unitespin:v1:settings';
      const s = JSON.parse(localStorage.getItem(key) ?? '{}');
      localStorage.setItem(key, JSON.stringify({ ...s, motion: 'reduce' }));
    });
    await page.goto('/');
    await page.waitForTimeout(6000);
    await expect(page.locator('.stage-scene-canvas')).toHaveCount(0);
  });
});
