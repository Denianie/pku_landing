import { expect, test, type Page } from '@playwright/test';
import { collectConsoleErrors, setSettings } from './helpers';

/** The opening theme (features/audio-engine/opening.ts): first interaction, once, never muted. */
test.describe('Opening music', () => {
  const requests = (page: Page) => {
    const urls: string[] = [];
    page.on('request', (r) => {
      if (/\/audio\/opening\.(webm|m4a)$/.test(r.url())) urls.push(r.url());
    });
    return urls;
  };
  /** A click on the stage's background: a user gesture that changes nothing else. */
  const touchStage = (page: Page) => page.mouse.click(40, 320);

  test('loads only after the first interaction, once per visit', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    const urls = requests(page);
    await setSettings(page, { soundEnabled: true, music: true });
    await page.goto('/');
    await page.waitForTimeout(1200);
    expect(urls).toHaveLength(0);
    await touchStage(page);
    await expect.poll(() => urls.length, { timeout: 5000 }).toBe(1);
    // Opus where the browser plays it (Chrome)
    expect(urls[0]).toMatch(/opening\.webm$/);
    await touchStage(page);
    await page.waitForTimeout(600);
    expect(urls).toHaveLength(1);
    // a reload in the same tab is the same visit: no second opening
    await page.reload();
    await page.waitForTimeout(800);
    await touchStage(page);
    await page.waitForTimeout(800);
    expect(urls).toHaveLength(1);
    expect(errors).toEqual([]);
  });

  for (const [name, patch] of [
    ['sound off', { soundEnabled: false, music: true }],
    ['music off', { soundEnabled: true, music: false }],
  ] as const) {
    test(`stays silent with ${name}`, async ({ page }) => {
      const urls = requests(page);
      await setSettings(page, patch);
      await page.goto('/');
      await page.waitForTimeout(800);
      await touchStage(page);
      await page.waitForTimeout(1000);
      expect(urls).toHaveLength(0);
    });
  }

  test('the setting is in Ajustes and greys out with the sound', async ({ page }) => {
    await setSettings(page, { soundEnabled: true, music: true });
    await page.goto('/');
    await page.getByRole('button', { name: 'Ajustes' }).first().click();
    const music = page.getByRole('switch', { name: 'Música de apertura' });
    await expect(music).toHaveAttribute('aria-checked', 'true');
    await expect(music).toBeEnabled();
    await page.getByRole('switch', { name: 'Efectos de sonido' }).click();
    await expect(music).toBeDisabled();
  });
});
