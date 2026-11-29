import { expect, test } from '@playwright/test';
import { ready } from './helpers';

test('chapter link updates the hash, scrolls the chapter into view and marks it current', async ({
  page,
  isMobile,
}) => {
  await page.goto('/');
  await ready(page);
  if (isMobile) await page.locator('[data-chapter-menu] summary').click();
  const scope = isMobile ? page.locator('[data-chapter-menu]') : page.locator('[data-chapter-nav]');
  await scope.locator('[data-chapter-link="timur"]').click();
  await expect(page).toHaveURL(/#timur$/);
  await expect(page.locator('#timur-title')).toBeInViewport({ timeout: 10_000 });
  await expect(page.locator('[data-chapter-link="timur"][aria-current="location"]').first()).toBeAttached();
});

test('motion toggle remembers the choice after reload', async ({ page }) => {
  await page.goto('/');
  await ready(page);
  const toggle = page.locator('[data-motion-toggle]');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await toggle.click();
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('html')).toHaveClass(/motion-off/);
  await page.reload();
  await ready(page);
  await expect(page.locator('html')).toHaveClass(/motion-off/);
  await expect(page.locator('[data-motion-toggle]')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('.pin-spacer')).toHaveCount(0);
});

test('language switch keeps the current chapter', async ({ page }) => {
  await page.goto('/#registan');
  await ready(page);
  await page.locator('[data-lang-link][hreflang="en"]').click();
  await expect(page).toHaveURL(/\/en\/#registan$/);
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
});
