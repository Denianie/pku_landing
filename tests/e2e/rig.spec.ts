import { expect, test, type Page } from '@playwright/test';
import { collectConsoleErrors, setSettings, spinAndWait } from './helpers';

/** The character rig (docs/design/CHARACTER-RIG.md): alive with motion, absent without it. */
const tileTransforms = (page: Page, selector: string) =>
  page.evaluate(
    (sel) =>
      [...document.querySelectorAll<HTMLElement>(sel)].map((t) => t.style.transform).join('|'),
    selector,
  );

test.describe('Character rig', () => {
  test('after a spin every reel holds a living character, and nothing breaks', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await setSettings(page, { motion: 'full', soundEnabled: false, speed: 'cinematic' });
    await page.goto('/');
    await page.locator('#machine .machine').scrollIntoViewIfNeeded();
    await spinAndWait(page);
    await expect(page.locator('.reel-window[data-actor]')).toHaveCount(10);
    // the static artwork stays in the DOM underneath (hidden), the emblem badges stay visible
    await expect(
      page.locator('.reel-window[data-actor] .reel-cell:not([hidden]) .art-img'),
    ).toHaveCount(10);
    // alive: the tiles keep moving (breathing, drifting) after the spin
    const sel = '.reel-window[data-actor] .rig-tile';
    const a = await tileTransforms(page, sel);
    await page.mouse.move(400, 300);
    await page.waitForTimeout(400);
    const b = await tileTransforms(page, sel);
    expect(a.length).toBeGreaterThan(0);
    expect(b).not.toEqual(a);
    expect(errors).toEqual([]);
  });

  test('the mode Pokémon takes the VS spot and strikes each row, then leaves', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await setSettings(page, { motion: 'full', soundEnabled: false, speed: 'cinematic' });
    await page.goto('/?debug');
    await page.locator('#machine .machine').scrollIntoViewIfNeeded();
    await page.locator('#cta-main').click();
    await expect(page.locator('.machine-host[data-show]')).toHaveCount(1, { timeout: 2000 });
    await expect(page.locator('.team-panel[data-team="orange"][data-launch]')).toHaveCount(1, {
      timeout: 2000,
    });
    // purple strike first, orange half a second later (timeline team:launch)
    const launches = await page.evaluate(() => {
      type Ev = { type: string; team?: string; at: number };
      const dbg = (window as unknown as { __UNITE_SPIN_DEBUG__: { visual: () => Ev[] } })
        .__UNITE_SPIN_DEBUG__;
      return dbg
        .visual()
        .filter((e) => e.type === 'team:launch')
        .map((e) => [e.team ?? '', e.at] as const);
    });
    expect(launches.map(([team]) => team)).toEqual(['purple', 'orange']);
    expect(launches[1]![1] - launches[0]![1]).toBeCloseTo(0.5, 2);
    await expect(page.locator('.machine-host[data-show]')).toHaveCount(0, { timeout: 9000 });
    // not a one-off: every full spin brings it back, with both rows' fists
    await page.locator('#cta-main').click();
    await expect(page.locator('.machine-host[data-show]')).toHaveCount(1, { timeout: 2000 });
    await expect(page.locator('.host-prop[data-prop="fist-up"][data-go]')).toHaveCount(1);
    await expect(page.locator('.host-prop[data-prop="fist-down"][data-go]')).toHaveCount(1, {
      timeout: 2000,
    });
    await expect(page.locator('.machine-host[data-show]')).toHaveCount(0, { timeout: 9000 });
    expect(errors).toEqual([]);
  });

  test('the stage Pokémon comes alive once the page is idle', async ({ page }) => {
    await setSettings(page, { motion: 'full', soundEnabled: false });
    await page.goto('/');
    await expect(page.locator('.stage-piece[data-kind="center"][data-rig]')).toHaveCount(1, {
      timeout: 8000,
    });
  });

  test('reduced motion keeps the static artwork', async ({ page }) => {
    await setSettings(page, { motion: 'reduce', soundEnabled: false, speed: 'fast' });
    await page.goto('/');
    await spinAndWait(page);
    await expect(page.locator('.reel-window[data-actor]')).toHaveCount(0);
    await expect(page.locator('.rig-tile')).toHaveCount(0);
  });

  test('?rig=0 switches it off even with full motion (A/B measurements)', async ({ page }) => {
    await setSettings(page, { motion: 'full', soundEnabled: false, speed: 'fast' });
    await page.goto('/?rig=0');
    await spinAndWait(page);
    await page.waitForTimeout(1500);
    await expect(page.locator('.rig-tile')).toHaveCount(0);
    await expect(page.locator('.stage-piece[data-rig]')).toHaveCount(0);
  });

  test('the lab runs the real timeline on its simulated machine', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await page.goto('/laboratorio/');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      'content',
      'noindex,nofollow',
    );
    await expect(page.locator('.lab-card')).toHaveCount(10);
    await page.getByRole('button', { name: 'Girar', exact: true }).click();
    await expect(page.locator('.lab-mark').first()).toBeVisible();
    await page.waitForTimeout(5000);
    await expect(page.locator('.lab-card[data-moving]')).toHaveCount(0);
    await expect(page.getByText(/Estado:/)).toBeVisible();
    expect(errors).toEqual([]);
  });
});
