# Karvon — инструкции для Claude Code

Интерактивный скроллителлинг-лонгрид о Шёлковом пути и Самарканде.
Проект для личного портфолио: качество визуала, производительность и доступность важнее скорости.

## Документы

- Продукт: docs/PRD.md
- Техника: docs/SPEC.md — источник правды по архитектуре, бюджетам и фазам
- Архитектурные решения: docs/adr/

## Команды

- pnpm dev — дев-сервер (в .claude/launch.json родительской папки — порт 5260)
- pnpm build && pnpm preview — прод-сборка
- pnpm lint · pnpm check · pnpm test · pnpm test:e2e · pnpm lhci
- pnpm лежит в ~/.local/bin

## Как работаем

1. Коммиты — прямо в `main`, без веток и PR; push в `main` публикует сайт на Vercel и демо на Pages.
2. Перед коммитом: `pnpm lint && pnpm check && pnpm test && pnpm build`, для заметных изменений — ещё `pnpm test:e2e`.
3. Работаем без остановок; спрашиваем владельца только о визуальном направлении и на сдаче.

## Правила кода

- TypeScript strict, без any.
- Анимируем только transform/opacity (исключения — SPEC §5.4).
- Каждая сцена реализует контракт Scene (SPEC §2.3): очистка через gsap.context / matchMedia, мобильный вариант, setStatic.
- Факты и даты — только из src/data/facts.ts с источником. Не придумывай факты.
- Строки интерфейса — только через src/i18n/ui.ts. Языки: ru (по умолчанию), en, uz (латиница, ʻ = U+02BB).
- Новые зависимости — только с обоснованием.

## Деплой

- Прод: Vercel (push в main), адрес karvon-uz.vercel.app.
- Демо: GitHub Pages (сборка с DEPLOY_TARGET=pages, base /karvon).
