import { expect } from '@playwright/test';
import { collectConsoleErrors, setSettings, test } from './helpers';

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

  test('a Pokémon with a 3D figure stands on the podium instead of its 2D artwork', async ({
    page,
  }) => {
    const errors = collectConsoleErrors(page);
    await setSettings(page, { motion: 'full', soundEnabled: false, modeId: 'chaos' });
    await page.goto('/?debug');
    await expect(page.locator('.stage')).toHaveAttribute('data-scene', 'live', { timeout: 15_000 });
    const current = page.locator('.stage-slide[data-role="current"]');
    // Caos total's centre Pokémon (Psyduck) has a figure: its canvas sits above the giant word
    const centre = await current
      .locator('.stage-piece[data-kind="center"] img')
      .first()
      .getAttribute('src');
    const hasFigure = /psyduck/.test(centre ?? '');
    await expect(current.locator('[data-layer="figure"] > canvas')).toHaveCount(1);
    if (hasFigure) {
      // Psyduck stands as the relief of its official render (no full figure is published)
      await expect(current).toHaveAttribute('data-char3d', '', { timeout: 5000 });
      await expect(current.locator('.stage-piece[data-kind="center"] .stage-bob')).toHaveCSS(
        'opacity',
        '0',
      );
    }
    // a mode whose centre has no figure shows its 2D artwork again
    await page.keyboard.press('ArrowRight');
    await expect(page.locator('.stage-slide[data-role="leaving"]')).toHaveCount(0, {
      timeout: 3000,
    });
    const next = page.locator('.stage-slide[data-role="current"]');
    const nextCentre = await next
      .locator('.stage-piece[data-kind="center"] img')
      .first()
      .getAttribute('src');
    if (!/psyduck/.test(nextCentre ?? '')) await expect(next).not.toHaveAttribute('data-char3d');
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
