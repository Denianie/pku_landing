import { expect, test, type Page } from '@playwright/test';
import { collectConsoleErrors, cta, setSettings, spinAndWait } from './helpers';

/** Three modes only, and the best-of-3 All-Star series (2026-12-15). */
const lineup = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('#machine .reel')].map(
      (r) => r.dataset.pokemon ?? '',
    ),
  );

test.describe('Modes and the All-Star series', () => {
  test('only Equilibrado, Caos total and Meta are offered', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('.stage-tab')).toHaveText(['Equilibrado', 'Caos total', 'Meta']);
    await expect(page.locator('.mode-bar-pick')).toHaveText(['Equilibrado', 'Caos total', 'Meta']);
    await expect(page.getByRole('button', { name: 'Más modos' })).toHaveCount(0);
  });

  test('a saved removed mode falls back to Equilibrado and keeps the other settings', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      if (sessionStorage.getItem('__seeded')) return;
      sessionStorage.setItem('__seeded', '1');
      localStorage.setItem(
        'unitespin:v1:settings',
        JSON.stringify({
          locale: null,
          soundEnabled: false,
          volume: 0.4,
          hoverSound: false,
          speed: 'fast',
          motion: 'system',
          allowCrossTeamDuplicates: false,
          teamNames: { purple: 'Rayos', orange: null },
          bannedIds: [],
          modeId: 'mirror',
          draftRuleId: 'triple-attacker',
          custom: {
            allowedRoles: ['Attacker'],
            roleQuotas: {},
            requiredIds: [],
            balanceLevel: 'off',
          },
          streamer: false,
        }),
      );
    });
    await page.goto('/');
    // the saved team name shows once the settings are loaded (Equilibrado is also the default)
    await expect(page.getByText('Rayos').first()).toBeVisible();
    await expect(page.locator('.mode-bar-pick[aria-pressed="true"]')).toHaveText('Equilibrado');
    await expect(page.getByText('Algunos datos guardados estaban dañados')).toHaveCount(0);
    const saved = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('unitespin:v1:settings') ?? '{}'),
    );
    expect(saved.speed).toBe('fast');
    expect(saved.teamNames.purple).toBe('Rayos');
    expect(saved.modeId).toBe('balanced');
  });

  test('a best-of-3 series never repeats a Pokémon and survives a reload', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await setSettings(page, { speed: 'instant', soundEnabled: false });
    await page.goto('/');
    await page.getByRole('button', { name: 'Serie al mejor de 3' }).click();
    const bar = page.locator('#series');
    await expect(bar).toBeVisible();
    await expect(cta(page)).toHaveText('Generar partida 1');

    const played: string[] = [];
    const winners = ['Ganó Equipo morado', 'Ganó Equipo naranja', 'Ganó Equipo morado'];
    for (let game = 1; game <= 3; game++) {
      await spinAndWait(page);
      const ids = await lineup(page);
      expect(ids.filter(Boolean)).toHaveLength(10);
      for (const id of ids) expect(played, `game ${game}: ${id}`).not.toContain(id);
      played.push(...ids);
      await expect(bar).toContainText(`¿Quién ganó la partida ${game}?`);
      await bar.getByRole('button', { name: winners[game - 1] }).click();
      if (game < 3) {
        await expect(cta(page)).toHaveText(`Generar partida ${game + 1}`);
        await expect(bar).toContainText(`${game * 10} Pokémon vetados por la serie`);
      }
    }
    await expect(bar).toContainText('Equipo morado gana la serie 2–1');
    await expect(cta(page)).toHaveText('Empezar otra serie');

    await page.reload();
    await expect(page.locator('#series')).toContainText('Equipo morado gana la serie 2–1');
    await page.getByRole('button', { name: 'Salir de la serie' }).click();
    await expect(page.locator('#series')).toHaveCount(0);
    expect(errors).toEqual([]);
  });
});
