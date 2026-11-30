import { expect, test, type Page } from '@playwright/test';
import { collectConsoleErrors } from './helpers';

/** Choose a Pokémon in the simulator's grid by searching its name. */
async function choose(page: Page, name: string) {
  const search = page.locator('.draft-search input');
  await search.fill(name);
  await page.locator('.draft-tile:not([disabled])').first().click();
  await search.fill('');
}

test.describe('Tournament draft', () => {
  test('loads on demand, runs a full ban/pick phase and explains every suggestion', async ({
    page,
  }) => {
    const errors = collectConsoleErrors(page);
    const chunks: string[] = [];
    page.on('request', (r) => {
      if (/DraftLab-.*\.js$/.test(r.url())) chunks.push(r.url());
    });
    await page.goto('/');
    // The simulator is not part of the landing's initial load.
    await page.waitForLoadState('networkidle');
    expect(chunks).toEqual([]);

    await page.goto('/#draft');
    await expect(page.locator('#draft-title')).toHaveText('Draft de torneo y counterpicks');
    await expect(page.locator('#draft .draft-lab')).toBeVisible();

    // Opponent has first pick (Scenario B).
    await page.locator('.draft-seg-row button', { hasText: 'Rival' }).click();
    for (const n of ['Zacian', 'Snorlax', 'Mew', 'Hoopa', 'Urshifu', 'Machamp'])
      await choose(page, n);
    await expect(page.locator('.draft-ban:not(.draft-empty)')).toHaveCount(6);
    await choose(page, 'Comfey');
    await expect(page.locator('.draft-turn')).toContainText('Turno de Aliado: elige 2');
    await expect(page.locator('.draft-scenario')).toContainText('Escenario B');
    const cards = page.locator('.draft-advice .draft-card');
    await expect(cards).toHaveCount(3);
    for (const card of await cards.all()) {
      await expect(card.locator('.draft-whys li').first()).toBeVisible();
      await expect(card.locator('.draft-alert')).toContainText('posibles respuestas del rival');
    }
    await expect(page.locator('.draft-combo')).toContainText('Combo para tu doble pick');
    await expect(page.locator('.draft-reading')).toContainText('Soporte de curación');

    // Accept the suggestions until the draft is complete.
    for (let i = 0; i < 9; i++) {
      const own = page.locator('.draft-advice .draft-pick-btn').first();
      await own.click();
    }
    await expect(page.locator('.draft-turn')).toHaveText('Draft completo');
    await expect(page.locator('#draft .draft-pick[data-filled]')).toHaveCount(10);
    await expect(page.locator('#draft .draft-bar-val', { hasText: /^P\d+$/ })).toHaveCount(10);
    expect(errors).toEqual([]);
  });

  test('All-Star Draft discards the 10 Pokémon of the previous game', async ({ page }) => {
    await page.goto('/#draft');
    await page.locator('.draft-seg-row button', { hasText: 'All-Star' }).click();
    await page.getByRole('button', { name: 'Ir a los picks' }).click();
    for (let i = 0; i < 10; i++)
      await page.locator('.draft-advice .draft-pick-btn').first().click();
    const used = await page
      .locator('.draft-pick[data-filled] .text-sm.font-semibold')
      .allTextContents();
    await page.getByRole('button', { name: /Siguiente partida/ }).click();
    await expect(page.locator('.draft-game')).toContainText('Partida 2');
    await expect(page.locator('.draft-game')).toContainText('10 bloqueados');
    await page.locator('.draft-search input').fill(used[0]!);
    await expect(page.locator('.draft-tile').first()).toBeDisabled();
  });

  test('no horizontal scroll with the simulator open (320 → 1440 px)', async ({ page }) => {
    for (const width of [320, 390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/#draft');
      await expect(page.locator('#draft .draft-lab')).toBeVisible();
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${width}px`).toBeLessThanOrEqual(0);
    }
  });
});
