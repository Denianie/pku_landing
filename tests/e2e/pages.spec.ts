import { expect } from '@playwright/test';
import { collectConsoleErrors, test } from './helpers';

/** The site is split in pages: the generator alone at /, competitive teams and the draft apart. */
test.describe('Pages', () => {
  test('the generator page holds only the modes and the machine', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await page.goto('/');
    await expect(page.locator('#machine .machine')).toBeVisible();
    await expect(page.getByRole('group', { name: 'Modalidad', exact: true })).toBeVisible();
    await expect(page.locator('#equipos, #draft')).toHaveCount(0);
    // The header links to the other pages.
    await expect(page.locator('a[href="/equipos/"]').first()).toBeVisible();
    await expect(page.locator('a[href="/draft/"]').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  for (const [path, title, heading] of [
    ['/equipos/', 'Equipos competitivos y entrenador — UNITE Spin', 'Equipos competitivos'],
    ['/draft/', 'Draft de torneo y counterpicks — UNITE Spin', 'Draft de torneo'],
  ] as const) {
    test(`${path} is a page of its own, prerendered and linked back to the generator`, async ({
      page,
      request,
    }) => {
      // The served HTML already has the page (indexable, painted before any script runs).
      const html = await (await request.get(path)).text();
      expect(html).toContain(`<title>${title}</title>`);
      expect(html).toMatch(new RegExp(`<h1[^>]*>${heading}`));
      expect(html).not.toContain('id="machine"');

      const errors = collectConsoleErrors(page);
      await page.goto(path);
      await expect(page).toHaveTitle(title);
      await expect(page.locator('h1')).toContainText(heading);
      await expect(page.locator('#machine')).toHaveCount(0);
      await expect(page.locator(`a[href="${path}"][aria-current="page"]`)).toHaveCount(1);
      await page.getByRole('link', { name: 'Ir al generador de equipos' }).click();
      await expect(page).toHaveURL(/\/$/);
      await expect(page.locator('#machine .machine')).toBeVisible();
      expect(errors).toEqual([]);
    });
  }

  test('old links to the sections open their page', async ({ page }) => {
    await page.goto('/#equipos');
    await expect(page).toHaveURL(/\/equipos\/$/);
    await expect(page.locator('h1')).toContainText('Equipos competitivos');
    await page.goto('/#draft');
    await expect(page).toHaveURL(/\/draft\/$/);
    await expect(page.locator('h1')).toContainText('Draft de torneo');
  });

  test('language and title follow the setting on every page', async ({ page }) => {
    await page.goto('/draft/');
    await page.getByRole('button', { name: /Idioma/ }).click();
    await expect(page).toHaveTitle('Tournament draft and counterpicks — UNITE Spin');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await page.goto('/equipos/');
    await expect(page).toHaveTitle('Competitive teams and coach — UNITE Spin');
  });
});
