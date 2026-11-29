import { expect, test } from '@playwright/test';
import { PAGES, ready, trackErrors } from './helpers';

test.describe('pages', () => {
  for (const path of PAGES) {
    test(`${path} opens without console errors`, async ({ page }) => {
      const errors = trackErrors(page);
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator('h1')).toHaveCount(1);
      if (path.endsWith('/') && !path.includes('about') && !path.includes('sources')) await ready(page);
      expect(errors).toEqual([]);
    });
  }

  test('404 page is styled and links home in every language', async ({ page }) => {
    const res = await page.goto('/no-such-page');
    expect(res?.status()).toBe(404);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('.langs a')).toHaveCount(3);
  });

  test('every fact footnote points to an existing source entry', async ({ page }) => {
    await page.goto('/');
    const ids = await page.locator('[data-fact]').evaluateAll((els) => els.map((e) => e.getAttribute('data-fact')));
    await page.goto('/sources/');
    for (const id of new Set(ids)) await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
  });
});
