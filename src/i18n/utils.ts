import { LANGS, type Lang } from '../data/facts';
import { DEFAULT_LANG, ui, type UiKey } from './ui';

export function t(lang: Lang, key: UiKey): string {
  return ui[lang][key];
}

export function isLang(value: string | undefined): value is Lang {
  return value !== undefined && (LANGS as readonly string[]).includes(value);
}

/** Убирает base-префикс (GitHub Pages отдаёт сайт из /karvon/). */
export function stripBase(pathname: string, base: string): string {
  const b = base.replace(/\/$/, '');
  return b && pathname.startsWith(b) ? pathname.slice(b.length) || '/' : pathname;
}

export function getLangFromPath(pathname: string, base = '/'): Lang {
  const [, first] = stripBase(pathname, base).split('/');
  return isLang(first) ? first : DEFAULT_LANG;
}

/** Путь страницы без языкового префикса: «/en/sources/» → «/sources/». */
export function unlocalizedPath(pathname: string, base = '/'): string {
  const p = stripBase(pathname, base);
  const parts = p.split('/');
  if (isLang(parts[1])) parts.splice(1, 1);
  const out = parts.join('/') || '/';
  return out.startsWith('/') ? out : `/${out}`;
}

/** Локализованный путь с учётом base: localizedPath('en', '/sources/') → «/en/sources/». */
export function localizedPath(lang: Lang, path = '/', base = '/'): string {
  const clean = path.startsWith('/') ? path : `/${path}`;
  const withLang = lang === DEFAULT_LANG ? clean : `/${lang}${clean === '/' ? '/' : clean}`;
  const b = base.replace(/\/$/, '');
  return `${b}${withLang}`;
}
