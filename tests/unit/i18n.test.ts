import { describe, expect, it } from 'vitest';
import { getLangFromPath, localizedPath, unlocalizedPath, t } from '../../src/i18n/utils';
import { ui } from '../../src/i18n/ui';

describe('i18n utils', () => {
  it('detects the language from the path', () => {
    expect(getLangFromPath('/')).toBe('ru');
    expect(getLangFromPath('/en/')).toBe('en');
    expect(getLangFromPath('/uz/sources/')).toBe('uz');
    expect(getLangFromPath('/karvon/en/', '/karvon/')).toBe('en');
    expect(getLangFromPath('/enigma/')).toBe('ru');
  });

  it('builds localized paths with and without a base', () => {
    expect(localizedPath('ru', '/')).toBe('/');
    expect(localizedPath('en', '/')).toBe('/en/');
    expect(localizedPath('uz', '/sources/')).toBe('/uz/sources/');
    expect(localizedPath('en', '/sources/', '/karvon/')).toBe('/karvon/en/sources/');
  });

  it('strips the language from a path', () => {
    expect(unlocalizedPath('/en/sources/')).toBe('/sources/');
    expect(unlocalizedPath('/uz/')).toBe('/');
    expect(unlocalizedPath('/karvon/uz/sources/', '/karvon/')).toBe('/sources/');
  });

  it('has the same keys in every language and no empty strings', () => {
    const keys = Object.keys(ui.ru).sort();
    for (const lang of ['en', 'uz'] as const) {
      expect(Object.keys(ui[lang]).sort()).toEqual(keys);
      for (const k of keys) expect(t(lang, k as keyof typeof ui.ru)).not.toBe('');
    }
  });
});
