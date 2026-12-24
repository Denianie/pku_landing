import { test as base, type Page } from '@playwright/test';

/**
 * In December the Christmas card greets whoever enters (components/hero/greeting.ts): the tests
 * open the page as someone it has already greeted. `?card=1` brings it back.
 */
export const test = base.extend<{ greeted: void }>({
  greeted: [
    async ({ context }, use) => {
      await context.addInitScript(() => sessionStorage.setItem('unitespin:v1:xmas-card', '1'));
      await use();
    },
    { auto: true },
  ],
});

export async function setSettings(page: Page, patch: Record<string, unknown>) {
  await page.addInitScript((p) => {
    const key = 'unitespin:v1:settings';
    let current: Record<string, unknown> = {};
    try {
      current = JSON.parse(localStorage.getItem(key) ?? '{}');
    } catch {
      /* ignore */
    }
    if (!sessionStorage.getItem('__seeded')) {
      localStorage.setItem(key, JSON.stringify({ ...current, ...p }));
      sessionStorage.setItem('__seeded', '1');
    }
  }, patch);
}

export function collectConsoleErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(String(e)));
  return errors;
}

export const cta = (page: Page) => page.locator('#cta-main');

export async function spinAndWait(page: Page) {
  await cta(page).click();
  await page.waitForFunction(
    () => document.querySelector('#cta-main')?.getAttribute('data-busy') === 'false',
    null,
    { timeout: 15_000 },
  );
}
