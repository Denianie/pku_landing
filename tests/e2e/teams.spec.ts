import { expect, test } from '@playwright/test';
import { collectConsoleErrors } from './helpers';

test.describe('Competitive teams and coach', () => {
  test('searches every role-valid team in a worker and explains each member', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    const chunks: string[] = [];
    page.on('request', (r) => {
      if (/(TeamsLab|finder\.worker)-.*\.js$/.test(r.url())) chunks.push(r.url());
    });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    expect(chunks).toEqual([]); // loads on demand only

    await page.goto('/equipos/');
    await expect(page.locator('#teams-title')).toContainText('Equipos competitivos');
    await expect(page.locator('.teams-card')).toHaveCount(5, { timeout: 60_000 });
    await expect(page.getByRole('status')).toContainText('equipos evaluados uno a uno');
    for (const card of await page.locator('.teams-card').all())
      await expect(card.locator('.teams-member')).toHaveCount(5);

    // Force Buzzwole in top: it must be in every team, in the top lane.
    const fields = page.locator('.teams-field select');
    await fields.nth(1).selectOption('buzzwole');
    await page.locator('.teams-go').click();
    await expect(page.getByRole('status')).toContainText('equipos evaluados uno a uno');
    await expect(page.locator('.teams-list[data-busy]')).toHaveCount(0, { timeout: 60_000 });
    for (const card of await page.locator('.teams-card').all())
      await expect(card.locator('.teams-member[data-mine] .teams-member-name')).toHaveText(
        'Buzzwole',
      );

    // Plan: five ordered steps and a playbook with sourced notes.
    const open = page.locator('.teams-card[data-open]');
    await expect(open.locator('.coach-steps > li')).toHaveCount(5);
    await expect(open.locator('.coach-book')).toContainText('Plan de Buzzwole');
    const notes = open.locator('.coach-book .coach-note');
    expect(await notes.count()).toBeGreaterThan(10);
    for (const n of await notes.all()) await expect(n.locator('.coach-src')).not.toBeEmpty();
    expect(errors).toEqual([]);
  });

  test('ranks the solo top, uses it in the team and opens the Buzzwole guide', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await page.goto('/equipos/');
    await expect(page.locator('.teams-lab')).toBeVisible({ timeout: 30_000 });
    await page.locator('.coach-tab', { hasText: 'Top en solitario' }).click();
    await expect(page.locator('.coach-top-row')).toHaveCount(15);
    await expect(page.locator('.coach-top')).toContainText('no está validada con resultados');
    await page
      .locator('.coach-top-row')
      .nth(2)
      .getByRole('button', { name: 'Usar en mi equipo' })
      .click();
    await expect(page.locator('.teams-card')).toHaveCount(5, { timeout: 60_000 });

    await page.locator('.coach-tab', { hasText: 'Guía de Buzzwole' }).click();
    await expect(page.locator('.coach-guide')).toContainText('Máximo 6 cargas');
    const sources = page.locator('.coach-guide .coach-src');
    expect(await sources.count()).toBeGreaterThan(25);
    // Text stays one tap away: open a section, then one of its sentences.
    const section = page.locator('.coach-guide .coach-sections > section').first();
    await expect(section.locator('.coach-lead')).toBeVisible();
    await expect(section.locator('.coach-note').first()).toBeHidden();
    await section.locator('.coach-full > summary').click();
    await expect(section.locator('.coach-note').first()).toBeVisible();
    await section.locator('.coach-note summary').first().click();
    await expect(section.locator('details q').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('no horizontal scroll in any tab (320 → 1440 px)', async ({ page }) => {
    test.setTimeout(120_000);
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      // A different URL each time: same-hash navigation would keep the previous tab.
      await page.goto(`/equipos/?w=${width}`);
      await expect(page.locator('.teams-card').first()).toBeVisible({ timeout: 60_000 });
      for (const tab of ['Crear equipo', 'Top en solitario', 'Guía de Buzzwole']) {
        await page.locator('.coach-tab', { hasText: tab }).first().click();
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
        );
        expect(overflow, `${width}px · ${tab}`).toBeLessThanOrEqual(0);
      }
    }
  });
});
