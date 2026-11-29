import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { PAGES } from './helpers';

const serious = <T extends { impact?: string | null }>(v: T[]): T[] =>
  v.filter((x) => x.impact === 'serious' || x.impact === 'critical');

for (const motion of ['no-preference', 'reduce'] as const) {
  test.describe(`axe (${motion})`, () => {
    test.use({ reducedMotion: motion });
    for (const path of PAGES) {
      test(`${path} has no serious or critical violations`, async ({ page }) => {
        await page.goto(path);
        await page.waitForLoadState('networkidle');
        const res = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
        const bad = serious(res.violations);
        expect(bad.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`)).toEqual([]);
      });
    }
  });
}
