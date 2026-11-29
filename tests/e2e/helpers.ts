import type { ConsoleMessage, Page } from '@playwright/test';

export const PAGES = [
  '/',
  '/en/',
  '/uz/',
  '/about/',
  '/en/about/',
  '/uz/about/',
  '/sources/',
  '/en/sources/',
  '/uz/sources/',
];
export const SCENES = [
  'prologue',
  'road',
  'marakanda',
  'goods',
  'paper',
  'timur',
  'ulugbek',
  'registan',
  'epilogue',
] as const;

/** Собирает ошибки консоли и неперехваченные исключения страницы */
export function trackErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('console', (m: ConsoleMessage) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  page.on('pageerror', (e) => errors.push(e.message));
  return errors;
}

/** Ждёт, пока motion-система запустится */
export async function ready(page: Page): Promise<void> {
  await page.waitForFunction(() => document.documentElement.classList.contains('motion-ready'));
}
