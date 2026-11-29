# Karvon

Интерактивный лонгрид о Шёлковом пути и Самарканде. Караван идёт по карте из Чанъаня на запад, гирих собирается из точек, здания Тимура достраиваются по скроллу, а над Регистаном наступает ночь — и вместе с небом темнеет вся страница.

**Сайт:** https://karvon-uz.vercel.app · [English](https://karvon-uz.vercel.app/en/) · [Oʻzbekcha](https://karvon-uz.vercel.app/uz/)
**Демо на GitHub Pages:** https://alexlojkov-code.github.io/karvon/

![Lighthouse Performance 100](https://img.shields.io/badge/Performance-100-0f1636?labelColor=c99a2e)
![Lighthouse Accessibility 100](https://img.shields.io/badge/Accessibility-100-0f1636?labelColor=c99a2e)
![Lighthouse Best Practices 100](https://img.shields.io/badge/Best%20Practices-100-0f1636?labelColor=c99a2e)
![Lighthouse SEO 100](https://img.shields.io/badge/SEO-100-0f1636?labelColor=c99a2e)

Lighthouse, мобильный профиль, медиана трёх прогонов: LCP ≈ 1,05 с, CLS 0, JS на главной 67 КБ gzip.

## Что внутри

- 9 глав: пролог, дорога, Мараканда, что везли, бумага, эпоха Тимура, Улугбек, Регистан, эпилог.
- Три языка: русский, английский, узбекский (латиница).
- Каждая дата — из реестра фактов (`src/data/facts.ts`) со ссылкой на источник; спорные факты помечены.
- Работает без JavaScript и с `prefers-reduced-motion`; кнопка «Анимации: вкл/выкл» запоминает выбор.

## Стек

Astro 7 (static) · TypeScript strict · GSAP (ScrollTrigger, DrawSVG, MotionPath, SplitText) · Lenis · d3-geo (только при сборке) · SVG + Canvas 2D · Vitest · Playwright + axe · Lighthouse CI

## Запуск

```bash
pnpm install
pnpm dev          # http://localhost:4321 (в launch.json — порт 5260)
pnpm build && pnpm preview
pnpm lint && pnpm check && pnpm test && pnpm test:e2e && pnpm lhci
```

`?debug` — маркеры триггеров, FPS и подписи сцен.

## Документы

[PRD](docs/PRD.md) · [SPEC](docs/SPEC.md) · [ADR](docs/adr/) · страница [«Как это сделано»](https://karvon-uz.vercel.app/about/)

## Лицензии

Код — MIT. Фотографии — Wikimedia Commons (CC0, CC BY 2.0, CC BY-SA 4.0), авторы перечислены на странице [«Источники»](https://karvon-uz.vercel.app/sources/#credits). Шрифты Fira — SIL OFL 1.1. Карта — Natural Earth (public domain).
