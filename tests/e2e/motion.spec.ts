import { expect, test } from '@playwright/test';
import { SCENES, ready } from './helpers';

test.describe('reduced motion', () => {
  test.use({ reducedMotion: 'reduce' });
  test('no pinning and every chapter heading is visible', async ({ page }) => {
    await page.goto('/');
    await ready(page);
    await expect(page.locator('.pin-spacer')).toHaveCount(0);
    for (const id of SCENES) {
      const h = page.locator(`#${id}-title`);
      await h.scrollIntoViewIfNeeded();
      await expect(h).toBeVisible();
    }
    await expect(page.locator('[data-star-count]')).toHaveText('1018');
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('text and illustrations are shown in their final state', async ({ page }) => {
    await page.goto('/');
    for (const id of SCENES) await expect(page.locator(`#${id}-title`)).toBeVisible();
    await expect(page.locator('#road-route')).toBeVisible();
    await expect(page.locator('[data-city]')).toHaveCount(8);
    await expect(page.locator('[data-building]')).toHaveCount(2);
    await expect(page.locator('[data-rise]')).toHaveCount(3);
    await expect(page.locator('[data-panel]').first()).toBeVisible();
  });
});

test('scenes can be seeked to 0 / 50 / 100 % for screenshots', async ({ page }, info) => {
  test.slow();
  await page.goto('/');
  await ready(page);
  const exposed = await page.evaluate(() => (window as unknown as { __karvon: { scenes: string[] } }).__karvon.scenes);
  expect(exposed.length).toBeGreaterThanOrEqual(7);
  for (const id of exposed) {
    for (const p of [0, 0.5, 1]) {
      const ok = await page.evaluate(
        ([s, v]) =>
          (window as unknown as { __karvon: { seek(s: string, p: number): boolean } }).__karvon.seek(
            s as string,
            v as number,
          ),
        [id, p] as const,
      );
      expect(ok, `${id}@${p}`).toBe(true);
      await page.waitForTimeout(150);
      await page.screenshot({ path: info.outputPath(`${id}-${p * 100}.png`) });
    }
  }
});
