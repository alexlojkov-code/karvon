# SPEC — «Karvon»: техническая спецификация

| Поле                   | Значение                                                                      |
| ---------------------- | ----------------------------------------------------------------------------- |
| Версия                 | 0.2                                                                           |
| Дата                   | 29.11.2026                                                                    |
| Продуктовые требования | [PRD.md](./PRD.md)                                                            |
| Назначение             | Источник правды по архитектуре, бюджетам и фазам для реализации в Claude Code |

---

## 0. Как пользоваться документом в Claude Code

1. Положи `PRD.md` и `SPEC.md` в `docs/`, шаблон из **Приложения A** — в корень репозитория как `CLAUDE.md`.
2. Работай по фазам (§14): одна фаза = одна ветка = один PR. Фазы идут без остановок на согласование; остановка — только на выборе визуального направления и на сдаче.
3. Фаза закрыта, когда чек-лист §14.2 выполнен.

---

## 1. Стек

| Слой              | Выбор                                                                                                      | Почему                                                                                                                         |
| ----------------- | ---------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| Фреймворк         | **Astro 7.x**, `output: 'static'`                                                                          | Контентный сайт: HTML по умолчанию, JS только где нужен; встроенные i18n-роутинг, content collections, оптимизация изображений |
| Язык              | **TypeScript** (strict)                                                                                    |                                                                                                                                |
| Анимации          | **GSAP 3.x**: core, ScrollTrigger, SplitText, DrawSVGPlugin, MotionPathPlugin                              | Стандарт индустрии для scroll-анимаций; все плагины бесплатны, включая коммерческое использование                              |
| Плавный скролл    | **Lenis** (MIT)                                                                                            | Лёгкий, есть официальная схема синхронизации со ScrollTrigger                                                                  |
| Стили             | Нативный CSS: custom properties, `@layer`, scoped-стили Astro, `clamp()`, container queries                | Уникальная художественная вёрстка; заодно показывает знание CSS                                                                |
| Карта             | `d3-geo`, `d3-shape`, `topojson-client`, `world-atlas` (данные Natural Earth) — **только на этапе сборки** | В HTML попадает готовый SVG, 0 КБ рантайма                                                                                     |
| Графика           | Inline SVG + Canvas 2D                                                                                     |                                                                                                                                |
| Тесты             | Vitest, Playwright, `@axe-core/playwright`, `@lhci/cli`                                                    |                                                                                                                                |
| Качество          | ESLint (+ `eslint-plugin-astro`), Prettier, `astro check`                                                  |                                                                                                                                |
| Пакетный менеджер | pnpm                                                                                                       |                                                                                                                                |
| CI/CD             | GitHub Actions + Vercel (preview на каждый PR)                                                             |                                                                                                                                |

**Версии** фиксируются в фазе P0 (последние стабильные на момент установки). Node.js — актуальная LTS; минимальную версию сверить с документацией Astro. Импортировать только используемые плагины GSAP.

---

## 2. Архитектура

### 2.1 Модель рендеринга

- Все страницы — статический HTML, собранный на этапе build.
- Тексты глав — content collections (Markdown); факты — типизированный реестр (§9).
- Иллюстрации — inline SVG прямо в разметке (чтобы анимировать отдельные пути). Карта и орнаменты генерируются при сборке, здания рисуются вручную.
- JS — motion-система (`src/scripts/motion/*`) и модули сцен, подключённые через `<script>` в Astro-компонентах (Vite бандлит и дедуплицирует).
- **Все ScrollTrigger создаются при старте в порядке сверху вниз** — от этого зависят расчёт pin-spacing и позиции нижних сцен. **Тяжёлая инициализация** (canvas, генерация звёзд) — лениво, через IntersectionObserver с запасом в один экран.

### 2.2 Схема

```
BUILD (Astro)
  content/chapters/{ru,en,uz}/*.md ┐
  data/facts.ts, data/cities.ts ──┼──► views/*.astro ──► статический HTML + inline SVG
  lib/map  (d3-geo → SVG paths) ──┤
  lib/girih (орнамент → SVG paths)┘

BROWSER
  inline <head>-скрипт: класс .js, чтение настройки анимаций
        ↓
  motion/boot.ts → prefs (reduced motion / кнопка) → Lenis ⇄ ScrollTrigger
        ↓
  registry: scene.init(ctx) для каждой <section data-scene>  →  ChapterNav
```

### 2.3 Контракт сцены

```ts
// src/scripts/motion/types.ts
import type { gsap } from 'gsap';

export type SceneId =
  'prologue' | 'road' | 'marakanda' | 'goods' | 'paper' | 'timur' | 'ulugbek' | 'registan' | 'epilogue';

export interface SceneContext {
  root: HTMLElement; // <section data-scene="road">
  mm: gsap.MatchMedia; // общий matchMedia (брейкпоинты + reduced motion)
  debug: boolean;
}

export interface Scene {
  id: SceneId;
  /** Создаёт таймлайны и триггеры. Возвращает функцию очистки. */
  init(ctx: SceneContext): () => void;
  /** Мгновенно выставляет финальное состояние (анимации выключены). */
  setStatic(root: HTMLElement): void;
}
```

Правила:

- Все твины и триггеры сцены создаются внутри `mm.add()` или `gsap.context()` — очистка автоматическая.
- Селекторы только внутри `root`; никаких глобальных переменных.
- У каждой сцены есть мобильный вариант и `setStatic`.

### 2.4 Последовательность загрузки

1. **Inline-скрипт в `<head>`** (до отрисовки): добавить `<html class="js">`; если в `localStorage['karvon:motion'] === 'off'` — добавить `motion-off`. Скрытые начальные состояния применяются только под `.js:not(.motion-off)` — без вспышки контента.
2. `document.fonts.ready` → только после этого SplitText (иначе неверная разбивка на строки).
3. Если анимации включены: Lenis (desktop) + синхронизация со ScrollTrigger (§5.1).
4. Registry инициализирует сцены в порядке DOM; если анимации выключены — вызывает `setStatic` для всех.
5. `ScrollTrigger.refresh()` после загрузки изображений.
6. Переключение кнопки анимаций: revert всех сцен → повторная инициализация в новом режиме (без перезагрузки страницы).

### 2.5 Без JS

Под `html:not(.js)` всё видимо в финальном состоянии: текст, иллюстрации, все города на карте, все здания. Навигация по главам работает обычными якорями.

---

## 3. Структура репозитория

```
karvon/
├─ CLAUDE.md
├─ docs/
│  ├─ PRD.md
│  ├─ SPEC.md
│  └─ adr/                   # короткие записи архитектурных решений
├─ public/
│  ├─ og/                    # OG-картинки по локалям
│  └─ favicon.svg
├─ src/
│  ├─ assets/                # растровые изображения (astro:assets) + credits.json
│  ├─ components/
│  │  ├─ layout/             # BaseLayout, Header, ChapterNav, LangSwitch, MotionToggle, Footer, SkipLink
│  │  ├─ ui/                 # FactCard, Footnote, ScrollHint
│  │  └─ scenes/
│  │     ├─ 00-prologue/     # Prologue.astro + prologue.ts (+ стили внутри .astro)
│  │     ├─ 01-road/
│  │     ├─ 02-marakanda/
│  │     ├─ 03-goods/
│  │     ├─ 04-paper/
│  │     ├─ 05-timur/
│  │     ├─ 06-ulugbek/
│  │     ├─ 07-registan/
│  │     └─ 08-epilogue/
│  ├─ content/
│  │  └─ chapters/{ru,en,uz}/*.md
│  ├─ content.config.ts
│  ├─ data/
│  │  ├─ facts.ts            # реестр фактов
│  │  └─ cities.ts           # города маршрута
│  ├─ i18n/
│  │  ├─ ui.ts               # словари строк интерфейса
│  │  └─ utils.ts            # t(), getLangFromUrl(), localizedPath()
│  ├─ lib/
│  │  ├─ girih/              # генератор орнаментов (чистые функции)
│  │  ├─ map/                # сборка SVG-карты на этапе build
│  │  └─ random.ts           # сидированный PRNG
│  ├─ views/                 # общие представления: Home.astro, About.astro, Sources.astro
│  ├─ pages/
│  │  ├─ index.astro         # тонкие обёртки: <Home lang="ru" />
│  │  ├─ about.astro
│  │  ├─ sources.astro
│  │  ├─ 404.astro
│  │  ├─ en/{index,about,sources}.astro
│  │  └─ uz/{index,about,sources}.astro
│  ├─ scripts/motion/
│  │  ├─ boot.ts
│  │  ├─ lenis.ts
│  │  ├─ prefs.ts
│  │  ├─ registry.ts
│  │  ├─ chapter-nav.ts
│  │  ├─ debug.ts
│  │  └─ types.ts
│  └─ styles/
│     ├─ tokens.css
│     ├─ base.css
│     └─ utilities.css
├─ tests/
│  ├─ unit/                  # Vitest
│  └─ e2e/                   # Playwright
├─ astro.config.mjs
├─ lighthouserc.json
├─ playwright.config.ts
└─ vitest.config.ts
```

---

## 4. Дизайн-токены

```css
/* src/styles/tokens.css */
@layer tokens {
  :root {
    /* Палитра (стартовая, утверждается в P0) */
    --c-sand: #f4ecdd;
    --c-clay: #b4553c;
    --c-turquoise: #1e9aa0;
    --c-lapis: #1d3f8a;
    --c-gold: #c99a2e; /* только декор и крупный текст */
    --c-night: #0d1330;
    --c-ink: #1c1a17;

    /* Семантические токены — их меняет сцена Регистана (день → ночь) */
    --bg: var(--c-sand);
    --fg: var(--c-ink);
    --accent: var(--c-turquoise);
    --muted: color-mix(in oklab, var(--fg) 60%, var(--bg));

    /* Типографика (шрифты финализируются в P0) */
    --font-display: 'Cormorant Garamond', Georgia, serif;
    --font-body: 'Manrope', system-ui, sans-serif;
    --fs-hero: clamp(3rem, 8vw + 1rem, 9rem);
    --fs-h2: clamp(2rem, 4vw + 1rem, 4.5rem);
    --fs-body: clamp(1rem, 0.3vw + 0.95rem, 1.2rem);
    --measure: 62ch;

    /* Отступы */
    --space-s: clamp(0.75rem, 1vw, 1rem);
    --space-m: clamp(1.5rem, 3vw, 2.5rem);
    --space-l: clamp(3rem, 8vw, 8rem);

    /* Движение (для CSS-переходов UI; сцены используют GSAP-изинги) */
    --ease-out: cubic-bezier(0.22, 1, 0.36, 1);
    --dur-fast: 200ms;
    --dur-base: 400ms;

    /* Слои */
    --z-nav: 50;
    --z-overlay: 100;
  }
}
```

- Высоты экранов — `svh`/`dvh`, а не `vh` (адресная строка iOS).
- Контраст пар `--fg`/`--bg` проверяется для начального, промежуточного и финального состояний Регистана.

---

## 5. Motion-система

### 5.1 Lenis + ScrollTrigger

```ts
// src/scripts/motion/lenis.ts
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function createSmoothScroll(): Lenis {
  const lenis = new Lenis(); // на тач-устройствах Lenis по умолчанию оставляет нативную прокрутку
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add((time) => lenis.raf(time * 1000)); // один общий цикл кадров
  gsap.ticker.lagSmoothing(0);
  return lenis;
}
```

- Якорные ссылки (навигация по главам) — через `lenis.scrollTo(target)`.
- Подключить рекомендованный CSS Lenis.
- `ScrollTrigger.config({ ignoreMobileResize: true })` — не пересчитывать при скрытии адресной строки.

### 5.2 Брейкпоинты и matchMedia

```ts
mm.add(
  {
    isDesktop: '(min-width: 1200px)',
    isTablet: '(min-width: 768px) and (max-width: 1199px)',
    isMobile: '(max-width: 767px)',
    reduce: '(prefers-reduced-motion: reduce)',
  },
  (ctx) => {
    const { isDesktop, isMobile, reduce } = ctx.conditions!;
    if (reduce) return scene.setStatic(root);
    // ...
  },
);
```

### 5.3 Уровни движения

| Уровень  | Когда                                                            | Что происходит                                                                                           |
| -------- | ---------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Полный   | По умолчанию                                                     | Pin, scrub, параллакс, плавный скролл на desktop                                                         |
| Выключен | `prefers-reduced-motion: reduce` **или** кнопка «Анимации: выкл» | Нет pin, scrub, параллакса и плавного скролла; всё в финальном состоянии; допустимы только fade ≤ 200 мс |
| Без JS   | JS не загрузился                                                 | CSS показывает финальные состояния (§2.5)                                                                |

### 5.4 Правила производительности анимаций

- Анимируем `transform` и `opacity`. Исключения: `stroke-dashoffset` (DrawSVG), CSS-переменные палитры (только сцена Регистана), `clip-path` на небольших элементах.
- Никогда не анимируем `width`, `height`, `top`, `left`, `filter`, `box-shadow`.
- `will-change` — только на время активной анимации.
- Без вложенных pin. Для значений, зависящих от размеров, — `invalidateOnRefresh: true` и функции в `end`/`x`.
- `ease: 'none'` для таймлайнов со `scrub` (изинг задаёт скролл), выразительные изинги — внутри шагов.
- Canvas и тяжёлые циклы останавливаются вне вьюпорта и на скрытой вкладке.

### 5.5 Навигация по главам

- Одна общая ScrollTrigger на `<main>`: `onUpdate(self.progress)` → `scaleX` прогресс-бара.
- Для каждой главы — `onToggle` → `aria-current="location"` на активной ссылке.
- Клик по ссылке → `lenis.scrollTo('#id')` (или нативный якорь, если анимации выключены); URL-хеш обновляется.

### 5.6 Debug и тестовый хук

- `?debug` (и всегда в dev): `markers: true`, FPS-оверлей, подписи сцен.
- Если `import.meta.env.PUBLIC_TEST_HOOKS === 'true'`: `window.__karvon = { seek(sceneId, progress), scenes }` — детерминированно выставляет прогресс таймлайна сцены для скриншот-тестов. В прод-сборку не попадает.

---

## 6. Спецификация сцен

Для каждой сцены: разметка, триггер, таймлайн, мобильный вариант, вариант «анимации выключены» и критерии приёмки. Общие критерии для **всех** сцен:

- Прокрутка назад полностью отматывает анимацию.
- Нет ошибок в консоли; нет сдвигов вёрстки (CLS) при инициализации.
- `setStatic` показывает весь смысл сцены без движения.
- ≥ 50 fps на мобильном профиле (DevTools, CPU ×4) и на реальном Android.

### S0 — Пролог

- **Разметка:** `<section id="prologue" data-scene="prologue">`: `h1`, подзаголовок, inline SVG орнамента (из `lib/girih`, `aria-hidden="true"`), подсказка «листайте».
- **При загрузке (не по скроллу):** линии орнамента рисуются DrawSVG от центра к краям (stagger по «кольцам», ~1,6 с); затем ячейки проявляются по `opacity`; SplitText заголовка по символам (`y: 30% → 0`, stagger 0.03, всего ≤ 0,8 с).
- **По скроллу (scrub):** орнамент медленно вращается (0 → 15°) и масштабируется (1 → 1.2); заголовок уходит вверх с параллаксом.
- **LCP:** `h1` — вероятный LCP-элемент. Его начальное состояние **не** `opacity: 0`: буквы стартуют с частичной прозрачности и смещения. Проверять LCP в Lighthouse после каждой правки.
- **Mobile:** орнамент с меньшим числом ячеек, без вращения.
- **Выключено:** орнамент и заголовок статичны.
- **Приёмка:** hero анимирован ≤ 2 с на 4G-троттлинге; LCP ≤ 2,5 с; ресайз окна не ломает анимацию.

### S1 — Дорога

- **Разметка:** `<figure>` с inline SVG карты (собирается при build, §8): `path.land`, `path#route`, группа городов (кружки в SVG); подписи городов — HTML-оверлей с позицией в процентах (лучше типографика и i18n). Иконка каравана. Три текстовые панели. `<figcaption>` с текстовым описанием маршрута для скринридеров.
- **Триггер:** pin секции, `end: '+=300%'`, `scrub: 1`.
- **Таймлайн:**
  - `#route` — DrawSVG 0 → 100% (`ease: 'none'`);
  - караван — MotionPathPlugin по `#route` синхронно с линией (`alignOrigin: [0.5, 0.5]`, без поворота — иконка всегда вертикальна);
  - каждый город появляется в позиции таймлайна `data-at` (доля длины маршрута, вычисленная при сборке, §8) — кружок `scale 0 → 1`, подпись `opacity`;
  - Самарканд: увеличенный пульс и панель «Сердце пути»;
  - текстовые панели сменяются на 0–33 / 33–66 / 66–100%.
- **Mobile:** кадрирование viewBox на участок Кашгар–Мерв + мини-обзорная карта; pin `+=200%`; текст под картой.
- **Выключено:** маршрут нарисован целиком, все города видны, без pin.
- **Приёмка:** город загорается, когда караван его достигает (±1% прогресса); вес SVG в бюджете §10.

### S2 — Мараканда

- **Разметка:** 5 слоёв параллакса (небо, дальние горы, холм Афрасиаб, руины стен, передний план) как отдельные SVG; текст; факт-карточки (`alexander`, `sogdian-letters`, `afrasiab`); счётчик возраста.
- **Триггер:** без pin; слои `yPercent` с разной скоростью (scrub).
- **Счётчик:** «2750 → 3000», запускается один раз при входе (`toggleActions: 'play none none reverse'`), `snap: 1`; под ним сноска о пересчёте возраста в 2025 г. (`age`).
- **Mobile:** 3 слоя вместо 5.
- **Выключено:** статичная композиция, счётчик сразу показывает итог с пояснением.

### S3 — Что везли

- **Разметка:** `<ul>` карточек (SVG-иконка, название, одна фраза).
- **Desktop:** pin; трек сдвигается по `x: () => -(track.scrollWidth - innerWidth)`, `end: () => '+=' + (track.scrollWidth - innerWidth)`, `invalidateOnRefresh: true`. Внутренний параллакс карточек — через `containerAnimation`.
- **Клавиатура:** фокус на карточке → прокрутка к прогрессу, при котором карточка видна.
- **Mobile:** без pin; нативный горизонтальный скролл со `scroll-snap`; у контейнера `data-lenis-prevent`.
- **Выключено:** обычная сетка карточек.

### S4 — Бумага

- **Разметка:** две вкладки — «Легенда» и «Что говорят историки» (`role="tablist"`, настоящие кнопки); лист бумаги (CSS + статичный SVG-фильтр `feTurbulence` для фактуры волокон — фильтр **не** анимируется).
- **Поведение:** первая половина прокрутки — легенда (`talas`), вторая — факты (`mugh`); активная вкладка синхронизирована с прогрессом; клик по вкладке прокручивает к нужной точке. Текст «проявляется» через `clip-path: inset()`.
- **Выключено:** обе версии показаны подряд, вкладки работают как обычные табы.

### S5 — Эпоха Тимура

- **Ассеты:** стилизованные контурные SVG портала и купола Биби-Ханым и рифлёного купола Гур-Эмира. Каждый слой — отдельная группа с id: `ground`, `walls`, `portal`, `dome-outline`, `dome-fill`, `tiles`. Линии — `stroke` с `vector-effect: non-scaling-stroke`.
- **Триггер:** pin `+=200%`, scrub.
- **Таймлайн:** линия земли → стены (DrawSVG) → портал → контур купола → заливка купола бирюзой (`opacity` слоя заливки) → узор плитки на портале (паттерн из `lib/girih`, обрезанный `clipPath`). Даты (`bibi-khanym`, `gur-emir`) — подписи со счётчиками.
- **Mobile:** здания идут друг за другом, без pin: отрисовка по scrub, пока здание во вьюпорте (`start: 'top 80%'`, `end: 'bottom 40%'`).
- **Выключено:** финальные рисунки.

### S6 — Улугбек

- **Разметка:** `<figure>`: canvas на всю ширину (`aria-hidden="true"`), SVG-оверлей дуги секстанта, HTML-счётчик, подпись «Иллюстрация: расположение звёзд условное».
- **Canvas:** учитывает DPR (не выше 2); 1018 точек генерируются один раз сидированным PRNG (`lib/random.ts`); звезда — заранее отрисованный спрайт через `drawImage`.
- **Таймлайн (pin `+=200%`, scrub):** видимы первые `round(progress × 1018)` звёзд, HTML-счётчик синхронизирован; дуга — DrawSVG; визир секстанта поворачивается. Факты: `ulugbek-madrasa`, `observatory`, `catalog`.
- **Мерцание:** слабый шум яркости только пока сцена во вьюпорте и вкладка активна; при `motion-off` нет.
- **Ленивая инициализация:** canvas и звёзды создаются за экран до сцены (§2.1).
- **Выключено:** все звёзды сразу, без мерцания, счётчик = 1018.
- **v1.1:** реальные координаты ярких звёзд из открытого каталога.

### S7 — Регистан

- **Ассеты:** стилизованный фасадный SVG трёх медресе: Улугбек слева, Тилля-Кари в центре, Шердор справа.
- **Триггер:** pin `+=300%`, scrub.
- **Фаза 1 (0–60%):** счётчик лет 1417 → 1660; здания «поднимаются» (`clip-path: inset(100% 0 0 0) → inset(0)`) в порядке постройки: Улугбек (1417–1420) → Шердор (1619–1636) → Тилля-Кари (1646–1660), с подписями дат.
- **Фаза 2 (60–100%):** день → закат → ночь: GSAP твинит `--bg`, `--fg`, `--accent` на `documentElement` (навигация и шапка тоже перекрашиваются); градиент неба; окна загораются золотом; появляются звёзды (переиспользовать утилиту из S6).
- После сцены страница остаётся в ночной палитре до эпилога; при прокрутке назад палитра возвращается к дневной.
- **Mobile:** фасад вписан по ширине, подписи дат под ним.
- **Выключено:** статичный фасад с тремя датами; палитра переключается без анимации на границе секции.
- **Приёмка:** контраст текста ≥ 4,5:1 в начале, середине и конце фазы 2.

### S8 — Эпилог

- **Разметка:** факт `unesco`, финальный текст, CTA-ссылки: «Как это сделано», «Источники», GitHub, портфолио, контакт.
- **Анимация:** орнамент пролога появляется снова и «замыкается» (DrawSVG в обратную сторону); без pin.

---

## 7. Генератор орнамента гирих (`src/lib/girih/`)

**Метод:** «многоугольники в контакте» (метод Хэнкина, описан у Крейга Каплана в работе «Islamic star patterns from polygons in contact»). Берём замощение многоугольниками; из середины каждого ребра выпускаем два луча под углом контакта θ; лучи соседних рёбер пересекаются внутри многоугольника — получаются отрезки звёздного орнамента.

**MVP-замощения:** квадратное (4.4.4.4) и восьмиугольник + квадрат (4.8.8) — для 8-лучевых звёзд, типичных для тимуридской плитки. Угол θ подбирается визуально (ожидаемо в диапазоне ~55–72°).

```ts
export interface GirihOptions {
  tiling: 'square' | 'octagon-square';
  contactAngle: number; // градусы, 0 < θ < 90
  cell: number; // размер ячейки в единицах viewBox
  cols: number;
  rows: number;
}

export interface Segment {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

export interface GirihResult {
  segments: Segment[]; // для тестов
  rings: string[]; // d-атрибуты, сгруппированные по удалённости от центра (для поэтапной отрисовки)
  viewBox: string;
}

export function generateGirih(opts: GirihOptions): GirihResult;
```

- Вызывается **на этапе сборки** во frontmatter Astro-компонента → inline SVG, 0 КБ рантайма.
- Отрезки, лежащие на одной прямой и соединённые концами, сливаются (меньше узлов в SVG).
- Округление координат до 2 знаков (размер SVG).
- **Тесты (Vitest):** детерминированность (снапшот); симметрия (набор отрезков ячейки инвариантен к повороту на 90°); все точки внутри viewBox; нет отрезков нулевой длины; размер SVG для hero-настроек < 40 КБ.

---

## 8. Карта (`src/lib/map/`)

**Пайплайн (только build):**

1. Загрузить сушу из `world-atlas` (TopoJSON Natural Earth; масштаб 1:110m или 1:50m с упрощением) → `topojson-client.feature()`.
2. Проекция `d3.geoMercator().fitExtent([[0, 0], [W, H]], bbox)`, bbox: долгота 20–115°, широта 20–52°.
3. `d3.geoPath(projection)` → `landPath`.
4. Города (`data/cities.ts`) проецируются; маршрут строится через `d3.line().curve(d3.curveCatmullRom)` → `routePath`.
5. Для каждого города вычисляется `at` — доля длины маршрута в ближайшей к городу точке (сэмплирование кривой, например через пакет `svg-path-properties`).

```ts
export function buildMap(opts: { width: number; height: number }): {
  viewBox: string;
  landPath: string;
  routePath: string;
  cities: { id: CityId; x: number; y: number; at: number }[];
};
```

**Города** (приблизительные координаты, сверить по открытым данным):

| id               | RU              | EN               | lat   | lon    |
| ---------------- | --------------- | ---------------- | ----- | ------ |
| `changan`        | Чанъань (Сиань) | Chang'an (Xi'an) | 34.27 | 108.94 |
| `dunhuang`       | Дуньхуан        | Dunhuang         | 40.14 | 94.66  |
| `kashgar`        | Кашгар          | Kashgar          | 39.47 | 75.99  |
| `samarkand`      | Самарканд       | Samarkand        | 39.65 | 66.96  |
| `bukhara`        | Бухара          | Bukhara          | 39.77 | 64.42  |
| `merv`           | Мерв            | Merv             | 37.66 | 62.19  |
| `baghdad`        | Багдад          | Baghdad          | 33.31 | 44.36  |
| `constantinople` | Константинополь | Constantinople   | 41.01 | 28.98  |

Маршрут упрощён (в тексте главы оговаривается, что Шёлковый путь — сеть дорог).

**Тесты:** все города внутри viewBox; `at` строго возрастает в порядке маршрута; размер SVG карты в бюджете §10.

---

## 9. Контент, факты, i18n

### 9.1 Локализация

```js
// astro.config.mjs (фрагмент)
i18n: {
  defaultLocale: 'ru',
  locales: ['ru', 'en', 'uz'],
  routing: { prefixDefaultLocale: false },
},
```

- Строки интерфейса — `src/i18n/ui.ts` + типобезопасная `t(lang, key)`; никаких захардкоженных строк в компонентах.
- Переключатель языка сохраняет хеш главы.
- Узбекская латиница — с апострофом `ʻ` (U+02BB) в oʻ, gʻ; проверить глифы шрифтов.

### 9.2 Главы (content collection)

```ts
// src/content.config.ts
// Путь импорта zod сверить с установленной версией Astro.
import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';
import { FACT_IDS } from './data/facts';

const chapters = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/chapters' }),
  schema: z.object({
    scene: z.enum(['prologue', 'road', 'marakanda', 'goods', 'paper', 'timur', 'ulugbek', 'registan', 'epilogue']),
    lang: z.enum(['ru', 'en', 'uz']),
    order: z.number().int(),
    title: z.string(),
    kicker: z.string().optional(),
    facts: z.array(z.enum(FACT_IDS)).default([]), // сборка падает, если факт не существует
  }),
});

export const collections = { chapters };
```

### 9.3 Реестр фактов

```ts
// src/data/facts.ts
export type Lang = 'ru' | 'en' | 'uz';

export interface Fact {
  value: Record<Lang, string>; // «1417–1420»
  label: Record<Lang, string>; // «Медресе Улугбека»
  note?: Record<Lang, string>; // пояснение для спорных фактов
  disputed?: boolean;
  sources: { title: string; url: string; accessed: string }[]; // минимум один, https
}

export const FACTS = {/* id → Fact; стартовый список — PRD §11 */} satisfies Record<string, Fact>;
export const FACT_IDS = Object.keys(FACTS) as [keyof typeof FACTS, ...(keyof typeof FACTS)[]];
```

- Unit-тест: у каждого факта ≥ 1 источник с `https://`; у `disputed` есть `note` на всех языках.
- Страница `/sources` генерируется из реестра + `src/assets/credits.json`.

---

## 10. Производительность

| Метрика               | Бюджет                                                                                                  |
| --------------------- | ------------------------------------------------------------------------------------------------------- |
| JS на главной (gzip)  | ≤ 200 КБ                                                                                                |
| CSS (gzip)            | ≤ 40 КБ                                                                                                 |
| Шрифты                | ≤ 2 семейства, ≤ 4 файла woff2, сабсеты latin + latin-ext + cyrillic, preload только для первого экрана |
| Inline SVG на главной | ≤ 250 КБ сырых (≤ 70 КБ gzip)                                                                           |
| Изображения           | AVIF/WebP через `astro:assets`; lazy везде, кроме первого экрана                                        |
| LCP / CLS / INP       | ≤ 2,5 с / ≤ 0,05 / ≤ 200 мс (mobile, 4G)                                                                |

- Профилирование: DevTools Performance с CPU ×4 и сетью «Fast 4G»; раз в фазу — реальный Android и iPhone.
- Lighthouse CI в каждом PR (§12.3).

---

## 11. Доступность

- Семантика: один `h1`; `<main>`; каждая глава — `<section aria-labelledby>` с `h2`; skip-link «К содержанию».
- Декоративные SVG — `aria-hidden="true" focusable="false"`. Информативные (карта, небо) — `<figure>` + `<figcaption>` с текстовой альтернативой.
- Навигация по главам — `<nav aria-label>`, активная ссылка `aria-current="location"`.
- Кнопка анимаций — `aria-pressed`; переключатель языка — `lang`/`hreflang` у ссылок.
- SplitText: текст должен оставаться доступным скринридерам (проверить поведение опции `aria` в установленной версии; при необходимости — `aria-label` на контейнере и `aria-hidden` на фрагментах).
- Видимый фокус везде; Tab по закреплённым секциям не «теряет» фокус за экраном.
- Контраст AA во всех состояниях палитры.

---

## 12. Тестирование

### 12.1 Unit (Vitest)

`lib/girih`, `lib/map`, `data/facts`, `i18n/utils`.

### 12.2 E2E (Playwright)

Проекты: Desktop Chrome, Mobile Safari (WebKit, iPhone), Mobile Chrome (Pixel).

| #   | Сценарий                                                                                      |
| --- | --------------------------------------------------------------------------------------------- |
| 1   | Все страницы (ru/en/uz, about, sources, 404) открываются без ошибок в консоли                 |
| 2   | Клик по главе в навигации → хеш в URL, секция во вьюпорте, `aria-current` обновлён            |
| 3   | Скриншоты сцен при прогрессе 0 / 50 / 100% через `window.__karvon.seek()` (desktop + mobile)  |
| 4   | `reducedMotion: 'reduce'` → нет `.pin-spacer`, весь текст видим                               |
| 5   | `javaScriptEnabled: false` → заголовки всех глав видимы, карта и здания в финальном состоянии |
| 6   | Кнопка анимаций сохраняет состояние после перезагрузки                                        |
| 7   | Переключатель языка сохраняет хеш главы                                                       |
| 8   | axe: 0 serious/critical на всех страницах, в обычном и reduced-режиме                         |

### 12.3 Lighthouse CI

`lighthouserc.json`: прогон по `astro preview`, mobile-пресет, медиана из 3 запусков. Пороги: performance ≥ 0.9, accessibility ≥ 0.95, best-practices ≥ 0.95, seo ≥ 0.95.

---

## 13. CI/CD

- **GitHub Actions** (`.github/workflows/ci.yml`, на каждый PR): `pnpm install` (кэш) → `lint` → `astro check` → `vitest` → `build` → `playwright` → `lhci autorun`.
- **Vercel:** Git-интеграция; preview-деплой на каждый PR; продакшн из `main`.
- Защита `main`: merge только при зелёном CI.
- Секреты не нужны.

### Скрипты `package.json`

```json
{
  "dev": "astro dev",
  "build": "astro build",
  "preview": "astro preview",
  "check": "astro check",
  "lint": "eslint . && prettier --check .",
  "test": "vitest run",
  "test:e2e": "playwright test",
  "lhci": "lhci autorun"
}
```

---

## 14. Фазы реализации

### 14.1 План

| Фаза                                  | Содержание                                                                                                                                                                            | Готово, когда                                                                 |
| ------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| **P0** Фундамент                      | Scaffold Astro + TS strict, pnpm, ESLint/Prettier, Vitest, Playwright, CI, деплой; токены, шрифты, BaseLayout, i18n-роутинг (ru/en/uz); 9 пустых секций с заглушками; мудборд палитры | `/`, `/en/`, `/uz/` в проде; CI зелёный                                       |
| **P1** Motion-система                 | `boot`, `prefs`, Lenis + ScrollTrigger, registry, контракт сцены, ChapterNav + прогресс, debug, тестовый хук                                                                          | Пустые сцены регистрируются; кнопка анимаций работает; e2e 2, 4, 5, 6 зелёные |
| **P2** Пролог + гирих                 | Генератор + тесты; сцена S0                                                                                                                                                           | Приёмка S0; unit-тесты гириха                                                 |
| **P3** Дорога                         | Пайплайн карты + тесты; сцена S1                                                                                                                                                      | Приёмка S1                                                                    |
| **P4** Эпоха Тимура                   | SVG зданий; сцена S5                                                                                                                                                                  | Приёмка S5                                                                    |
| **P5** Регистан                       | Сцена S7 + смена палитры                                                                                                                                                              | Приёмка S7                                                                    |
| **P6** Эпилог → **MVP**               | Сцена S8; тексты RU; полировка; Lighthouse-бюджеты                                                                                                                                    | **MVP**: бюджеты пройдены                                                     |
| **P7** Мараканда                      | Сцена S2                                                                                                                                                                              | Приёмка S2                                                                    |
| **P8** Что везли                      | Сцена S3                                                                                                                                                                              | Приёмка S3                                                                    |
| **P9** Бумага                         | Сцена S4                                                                                                                                                                              | Приёмка S4                                                                    |
| **P10** Улугбек                       | Сцена S6 (canvas)                                                                                                                                                                     | Приёмка S6                                                                    |
| **P11** EN + UZ + страницы → **v1.0** | EN- и UZ-тексты; `/about`, `/sources`; фото; SEO, OG, sitemap, JSON-LD                                                                                                                | **v1.0**: все e2e и бюджеты зелёные                                           |

### 14.2 Чек-лист закрытия фазы

- [ ] Код и тесты написаны
- [ ] `pnpm lint && pnpm check && pnpm test && pnpm build` — зелёные
- [ ] E2E сцены — в обычном и reduced-режиме
- [ ] Проверено на мобильной ширине (375 и 320 px)
- [ ] Крупные решения записаны в `docs/adr/`

---

## 15. Соглашения

- **Код:** TS strict, без `any`; маленькие функции; комментарии объясняют «почему», а не «что».
- **Именование:** id сцен — kebab-case (`road`, `registan`); CSS-классы в стиле BEM-lite внутри scoped-стилей.
- **Коммиты:** Conventional Commits — `feat(scene-road): draw route on scroll`.
- **Ветки:** `phase/p3-road`.
- **ADR:** крупные решения — в `docs/adr/NNNN-название.md` (контекст, решение, последствия).
- **Зависимости:** новая библиотека — только с обоснованием в PR или ADR.
- **Факты:** только из `src/data/facts.ts`; придумывать факты, даты и цифры запрещено.

---

## Приложение A. `CLAUDE.md`

Актуальная версия — в корне репозитория (`CLAUDE.md`).
