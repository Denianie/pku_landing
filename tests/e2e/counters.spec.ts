import { expect } from '@playwright/test';
import { collectConsoleErrors, setSettings, spinAndWait, test } from './helpers';

/** Kit counters in the result (2026-12-18): the balance criterion and each Pokémon's threats. */
test.describe('Matchups in the result', () => {
  test('the balance panel shows «Enfrentamientos» and each Pokémon’s kit threats', async ({
    page,
  }) => {
    const errors = collectConsoleErrors(page);
    await setSettings(page, { speed: 'instant', modeId: 'meta', soundEnabled: false });
    await page.goto('/');
    await spinAndWait(page);
    await page.getByRole('button', { name: /equilibrio estimado/i }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByText('Enfrentamientos (counters por el kit)')).toBeVisible();
    // the threats load with the draft data once the panel is open
    await expect(dialog.getByText(/de 5 rivales por su kit/).first()).toBeVisible({
      timeout: 8000,
    });
    await expect(dialog.getByText(/^Cuidado con /).first()).toBeVisible();
    // every threat can show the unite-db sentence it comes from
    const source = dialog.locator('.balance-threats details').first();
    await source.locator('summary').click();
    await expect(source.locator('q')).not.toBeEmpty();
    expect(errors).toEqual([]);
  });
});
