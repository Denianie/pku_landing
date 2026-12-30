import { expect } from '@playwright/test';
import { collectConsoleErrors, cta, setSettings, spinAndWait, test } from './helpers';

test.describe('Core flow', () => {
  test('prerendered landing is meaningful before JS, and the tool is visible in the first viewport', async ({
    page,
  }) => {
    await page.route('**/*.js', (route) => route.abort());
    await page.goto('/');
    await expect(page.locator('h1')).toContainText('Equipos al azar, roles reales.');
    await expect(page.locator('#cta-hero')).toBeInViewport();
    await expect(page.locator('#machine')).toBeVisible();
  });

  test('first spin: 10 Pokémon, two teams of 5, no console errors', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await setSettings(page, { speed: 'fast' });
    await page.goto('/');
    await expect(cta(page)).toHaveText(/generar equipos/i);
    // A CTA is reachable without scrolling: the stage's, the machine's, or the docked copy.
    await expect
      .poll(() =>
        page.locator('#cta-hero, #cta-main, .cta-dock').evaluateAll(
          (els) =>
            els.filter((e) => {
              const r = e.getBoundingClientRect();
              return r.top >= 0 && r.bottom <= window.innerHeight;
            }).length,
        ),
      )
      .toBeGreaterThan(0);
    await spinAndWait(page);
    await expect(page.locator('#machine .reel[data-state="revealed"]')).toHaveCount(10);
    const names = await page.locator('#machine .reel-name').allTextContents();
    expect(new Set(names).size).toBe(10);
    // Each team's strength scoreboard is complete and its fill matches its number.
    const meters = page.locator('#machine .team-meter[data-full="true"]');
    await expect(meters).toHaveCount(2);
    for (const meter of await meters.all()) {
      const now = Number(await meter.getAttribute('aria-valuenow'));
      expect(now).toBeGreaterThan(0);
      await expect(meter.locator('.team-meter-value')).toHaveText(`${now}/50`);
    }
    // Every glass has been lifted.
    await expect(page.locator('#machine .reel-cap')).toHaveCount(10);
    for (const cap of await page.locator('#machine .reel-cap').all())
      await expect(cap).toBeHidden();
    await expect(cta(page)).toHaveText(/generar de nuevo/i);
    expect(errors).toEqual([]);
  });

  test('prevents concurrent spins and allows skipping (same result)', async ({ page }) => {
    await setSettings(page, { speed: 'cinematic', motion: 'full' });
    await page.goto('/');
    await cta(page).click();
    await expect(cta(page)).toHaveAttribute('data-busy', 'true');
    await cta(page).click({ force: true }); // ignored while busy
    await page.getByRole('button', { name: /omitir animación/i }).click();
    await expect(cta(page)).toHaveAttribute('data-busy', 'false', { timeout: 3000 });
    await expect(page.locator('#machine .reel[data-state="revealed"]')).toHaveCount(10);
    const history = await page.evaluate(() =>
      JSON.parse(localStorage.getItem('unitespin:v1:history') ?? '[]'),
    );
    expect(history).toHaveLength(1); // one spin, not two
  });

  test('keyboard: Space generates, Escape skips', async ({ page }) => {
    await setSettings(page, { speed: 'cinematic', motion: 'full' });
    await page.goto('/');
    await page.locator('body').click({ position: { x: 5, y: 5 } });
    await page.keyboard.press('Space');
    await expect(cta(page)).toHaveAttribute('data-busy', 'true');
    await page.keyboard.press('Escape');
    await expect(cta(page)).toHaveAttribute('data-busy', 'false', { timeout: 3000 });
  });

  test('mode change, lock, reroll and swap', async ({ page }) => {
    await setSettings(page, { speed: 'instant' });
    await page.goto('/');
    // the stage tabs (the mode bar above the machine has the same three modes)
    const tabs = page.getByRole('group', { name: 'Modalidad', exact: true });
    await tabs.getByRole('button', { name: 'Caos total' }).click();
    await expect(tabs.getByRole('button', { name: 'Caos total' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(
      page
        .getByRole('group', { name: 'Cambiar modalidad' })
        .getByRole('button', { name: 'Caos total' }),
    ).toHaveAttribute('aria-pressed', 'true');
    await spinAndWait(page);
    const first = await page.locator('#machine .reel-name').first().textContent();
    // Lock purple slot 1 through the card action sheet.
    await page.locator('#machine .reel button[aria-haspopup="dialog"]').first().click();
    await page.getByRole('dialog').getByRole('button', { name: 'Bloquear' }).click();
    await expect(page.locator('#machine .lock-badge')).toHaveCount(1);
    await spinAndWait(page);
    await expect(page.locator('#machine .reel-name').first()).toHaveText(first!);
    // Reroll orange slot 2 — only that slot changes.
    const before = await page.locator('#machine .reel-name').allTextContents();
    await page.locator('#machine .reel button[aria-haspopup="dialog"]').nth(6).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Cambiar este Pokémon' }).click();
    await expect(cta(page)).toHaveAttribute('data-busy', 'false');
    await expect
      .poll(async () => (await page.locator('#machine .reel-name').allTextContents())[6])
      .not.toBe(before[6]);
    const after = await page.locator('#machine .reel-name').allTextContents();
    expect(after.filter((n, i) => n !== before[i])).toHaveLength(1);
    // Swap column 3.
    await page.locator('#machine .reel button[aria-haspopup="dialog"]').nth(2).click();
    await page
      .getByRole('dialog')
      .getByRole('button', { name: 'Intercambiar con el otro equipo' })
      .click();
    const swapped = await page.locator('#machine .reel-name').allTextContents();
    expect(swapped[2]).toBe(after[7]);
    expect(swapped[7]).toBe(after[2]);
  });

  test('share modal: link reproduces the exact lineup', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);
    await setSettings(page, { speed: 'instant' });
    await page.goto('/');
    await spinAndWait(page);
    const names = await page.locator('#machine .reel-name').allTextContents();
    await page.getByRole('button', { name: 'Compartir' }).click();
    const link = await page.getByRole('dialog').locator('input[readonly]').inputValue();
    expect(link).toMatch(/\?m=balanced&p=/);
    await expect(
      page.getByRole('dialog').getByRole('img', { name: /vista previa/i }),
    ).toBeVisible();
    const fresh = await context.newPage();
    await fresh.goto(link);
    await expect(fresh.locator('#machine .reel[data-state="revealed"]')).toHaveCount(10);
    expect(await fresh.locator('#machine .reel-name').allTextContents()).toEqual(names);
  });

  test('history and favorites persist across reloads', async ({ page }) => {
    await setSettings(page, { speed: 'instant' });
    await page.goto('/');
    await spinAndWait(page);
    await page.getByRole('button', { name: 'Favoritos' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Guardar en favoritos' }).click();
    await page.keyboard.press('Escape');
    await page.reload();
    await page.getByRole('button', { name: 'Historial' }).click();
    await expect(page.getByRole('dialog').locator('li')).toHaveCount(1);
    await page.keyboard.press('Escape');
    await page.getByRole('button', { name: 'Favoritos' }).click();
    await expect(page.getByRole('dialog').locator('li')).toHaveCount(1);
  });

  test('corrupted local storage does not break the app', async ({ page }) => {
    const errors = collectConsoleErrors(page);
    await page.addInitScript(() => {
      localStorage.setItem('unitespin:v1:settings', '{broken');
      localStorage.setItem('unitespin:v1:history', '[{"nope":1}]');
    });
    await page.goto('/');
    await expect(cta(page)).toBeEnabled();
    await expect(page.getByRole('status').filter({ hasText: /dañados/ })).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('language switch keeps the lineup', async ({ page }) => {
    await setSettings(page, { speed: 'instant' });
    await page.goto('/');
    await spinAndWait(page);
    const ids = () =>
      page
        .locator('#machine .reel')
        .evaluateAll((els) => els.map((e) => e.getAttribute('data-pokemon')));
    const before = await ids();
    expect(before.every(Boolean)).toBe(true);
    await page.getByRole('button', { name: /idioma/i }).click();
    await expect(page.locator('h1')).toContainText('Random teams, real roles.');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(cta(page)).toHaveText(/generate again/i);
    expect(await ids()).toEqual(before);
  });

  test('reduced motion: fade reveal, no reel travel', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await cta(page).click();
    await expect(page.locator('#machine .reel[data-state="spinning"]').first()).toBeVisible();
    const transforms = await page
      .locator('#machine .reel-cell')
      .evaluateAll((els) => els.map((e) => (e as HTMLElement).style.transform));
    expect(
      transforms.every(
        (t) => t === '' || t === 'translate3d(0,0,0)' || t === 'translate3d(0px, 0px, 0px)',
      ),
    ).toBe(true);
    await expect(cta(page)).toHaveAttribute('data-busy', 'false', { timeout: 4000 });
  });

  test('every control of the header is on screen, clear of the rest, from 320 to 1440 px', async ({
    page,
  }) => {
    for (const url of ['/', '/equipos/', '/draft/'])
      for (const width of [320, 344, 360, 375, 390, 412, 430, 450, 768, 821, 1024, 1100, 1440]) {
        await page.setViewportSize({ width, height: 800 });
        await page.goto(url);
        const at = `${url} ${width}`;
        const boxes = await page.evaluate(() => {
          const header = document.querySelector('header')!;
          const box = (e: Element) => {
            const r = e.getBoundingClientRect();
            return { name: e.textContent || e.getAttribute('aria-label'), ...r.toJSON() };
          };
          return [...header.querySelectorAll('a, button')].map(box);
        });
        expect(boxes.length, at).toBeGreaterThanOrEqual(5);
        for (const b of boxes) {
          expect(b.left, `${at} ${b.name}`).toBeGreaterThanOrEqual(0);
          expect(b.right, `${at} ${b.name}`).toBeLessThanOrEqual(width);
          expect(b.width, `${at} ${b.name}`).toBeGreaterThanOrEqual(24);
        }
        boxes.forEach((a, i) =>
          boxes.slice(i + 1).forEach((b) => {
            const over =
              Math.min(a.right, b.right) - Math.max(a.left, b.left) > 0.5 &&
              Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 0.5;
            expect(over, `${at}: «${a.name}» over «${b.name}»`).toBe(false);
          }),
        );
      }
    // and the one that was out of reach opens on a phone
    await page.setViewportSize({ width: 360, height: 740 });
    await page.goto('/');
    await page.locator('header').getByRole('button', { name: 'Ajustes' }).click();
    await expect(page.getByRole('dialog', { name: 'Ajustes' })).toBeVisible();
  });

  test('no horizontal scroll from 320 to 1920 px', async ({ page }) => {
    for (const width of [320, 375, 390, 430, 768, 960, 1024, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto('/');
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `width ${width}`).toBeLessThanOrEqual(0);
    }
  });
});
