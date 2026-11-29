import type { Lang } from './facts';

export interface Technique {
  id: string;
  title: string;
  text: string;
  code: string;
  lang: 'ts' | 'css' | 'astro';
}

interface AboutCopy {
  lead: string;
  stackTitle: string;
  stack: [string, string][];
  archTitle: string;
  arch: string[];
  techTitle: string;
  demoTitle: string;
  demoLabel: string;
  demoHint: string;
  metricsTitle: string;
  metricsNote: string;
  principlesTitle: string;
  principles: string[];
  techniques: Technique[];
}

const CODE = {
  girih: `// Метод Хэнкина: из середины каждого ребра — два луча под углом θ
for (let k = 0; k < n; k++) {
  const k2 = (k + 1) % n;
  const d1 = rot(dirs[k], theta);              // луч от ребра k
  const d2 = rot(neg(dirs[k2]), -theta);       // луч от ребра k + 1
  const X = intersect(mids[k], d1, mids[k2], d2);
  if (X) segments.push([mids[k], X], [X, mids[k2]]);
}`,
  map: `---
// Выполняется только при сборке: в HTML попадает готовый SVG
const map = buildMap({ width: 1600, height: 690 });
---
<path class="land" d={map.landPath} />
<path id="road-route" d={map.routePath} />
{map.cities.map((c) => <circle cx={c.x} cy={c.y} data-at={c.at} />)}`,
  lenis: `const lenis = new Lenis();
lenis.on('scroll', ScrollTrigger.update);
// один цикл кадров на всё: Lenis тикает от gsap.ticker
gsap.ticker.add((time) => lenis.raf(time * 1000));
gsap.ticker.lagSmoothing(0);`,
  scene: `export interface Scene {
  id: SceneId;
  init(ctx: SceneContext): () => void;   // таймлайны внутри mm.add()
  setStatic(root: HTMLElement): void;    // анимации выключены
}

mm.add(BREAKPOINTS, (c) => {
  const { isMobile } = c.conditions;
  // всё, что создано здесь, откатит mm.revert()
});`,
  stars: `// звезда — заранее отрисованный спрайт; DPR не выше 2
ctx.globalAlpha = (0.35 + s.b * 0.65) * flicker;
ctx.drawImage(sprite, s.x * w - size / 2, s.y * h - size / 2, size, size);

// мерцание — только пока сцена видна и вкладка активна
if (!inView || document.hidden) cancelAnimationFrame(raf);`,
  palette: `// Регистан: палитра всей страницы темнеет вместе с небом
tl.fromTo(document.documentElement,
  { '--bg': '#0f1636', '--accent': '#c99a2e' },
  { '--bg': '#060917', '--accent': '#e2b44a', duration: 0.3 },
  PHASE1 + 0.08);`,
};

export const ABOUT: Record<Lang, AboutCopy> = {
  ru: {
    lead: 'Karvon — статический сайт без бэкенда: HTML собирается заранее, JavaScript подключается только для движения. Без JS и с «уменьшением движения» весь текст и все иллюстрации на месте.',
    stackTitle: 'Стек',
    stack: [
      ['Astro', 'статическая сборка, i18n-роутинг, content collections'],
      ['TypeScript', 'strict, без any'],
      ['GSAP', 'ScrollTrigger, DrawSVG, MotionPath, SplitText'],
      ['Lenis', 'плавный скролл на десктопе, на тач-устройствах — нативный'],
      ['d3-geo', 'карта и маршрут — только на этапе сборки'],
      ['SVG и Canvas 2D', 'иллюстрации, орнаменты, звёздное небо'],
      ['Vitest, Playwright, axe, Lighthouse CI', 'тесты и бюджеты в каждом пулл-реквесте'],
    ],
    archTitle: 'Как устроена страница',
    arch: [
      'Сборка: тексты глав (Markdown на трёх языках) и реестр фактов → компоненты сцен → статический HTML с инлайн-SVG.',
      'Карта и орнаменты генерируются кодом при сборке: в браузер не уходит ни строчки d3.',
      'В браузере: скрипт в <head> до отрисовки читает выбор «Анимации: выкл», затем motion-система ждёт шрифты, запускает Lenis и создаёт все триггеры сверху вниз.',
      'Каждая сцена — модуль с одним контрактом: init() для движения, setStatic() для финального кадра. Переключатель анимаций откатывает все сцены и пересобирает их без перезагрузки.',
    ],
    techTitle: 'Шесть приёмов',
    demoTitle: 'Попробуйте: угол контакта',
    demoLabel: 'Угол θ',
    demoHint: 'Тот же генератор, что рисует орнамент пролога. Двигайте ползунок — меняется рисунок звёзд.',
    metricsTitle: 'Метрики',
    metricsNote: 'Lighthouse, мобильный профиль, медиана трёх прогонов; проверяется в CI на каждом пулл-реквесте.',
    principlesTitle: 'Принципы движения',
    principles: [
      'Движение рассказывает историю: каждая анимация раскрывает факт или переход.',
      'Скролл — это время: всё обратимо при прокрутке назад.',
      'В кадре одна главная анимация за раз; текст, который читают, не двигается.',
      'Анимируются только transform и opacity; исключения — обводка SVG и палитра Регистана.',
    ],
    techniques: [
      {
        id: 'girih',
        title: 'Гирих из многоугольников',
        text: 'Орнамент строится методом «многоугольники в контакте»: из середины каждого ребра замощения 4.8.8 выходят два луча под углом θ. Отрезки на одной прямой сливаются, координаты округляются — SVG пролога весит меньше 40 КБ.',
        code: CODE.girih,
        lang: 'ts',
      },
      {
        id: 'map',
        title: 'Карта за 0 КБ рантайма',
        text: 'Суша Natural Earth проецируется d3-geo во время сборки, маршрут — кривая Катмулла — Рома через восемь городов. Для каждого города заранее считается доля пути: город загорается ровно тогда, когда караван до него доходит.',
        code: CODE.map,
        lang: 'astro',
      },
      {
        id: 'lenis',
        title: 'Lenis и ScrollTrigger в одном цикле',
        text: 'Плавный скролл и триггеры живут в одном цикле кадров gsap.ticker, поэтому закреплённые сцены не дрожат. На тач-устройствах Lenis не включается — прокрутка остаётся нативной.',
        code: CODE.lenis,
        lang: 'ts',
      },
      {
        id: 'scene',
        title: 'Контракт сцены',
        text: 'Все анимации сцены создаются внутри общего matchMedia: смена брейкпоинта или кнопка «Анимации: выкл» откатывает их одним вызовом. У каждой сцены есть мобильный вариант и финальный кадр без движения.',
        code: CODE.scene,
        lang: 'ts',
      },
      {
        id: 'stars',
        title: '1018 звёзд на canvas',
        text: 'Звёзды генерируются сидированным генератором и рисуются спрайтом. Canvas создаётся за экран до сцены, а мерцание останавливается, когда сцена вне экрана или вкладка скрыта.',
        code: CODE.stars,
        lang: 'ts',
      },
      {
        id: 'palette',
        title: 'Палитра как анимация',
        text: 'В сцене Регистана GSAP твинит CSS-переменные на корне документа — вместе с небом темнеет вся страница, включая шапку и навигацию. Контраст проверен в начале, середине и конце перехода.',
        code: CODE.palette,
        lang: 'ts',
      },
    ],
  },
  en: {
    lead: 'Karvon is a static site with no backend: the HTML is built ahead of time and JavaScript is loaded only for motion. Without JS, or with reduced motion, all the text and every illustration are still there.',
    stackTitle: 'Stack',
    stack: [
      ['Astro', 'static build, i18n routing, content collections'],
      ['TypeScript', 'strict, no any'],
      ['GSAP', 'ScrollTrigger, DrawSVG, MotionPath, SplitText'],
      ['Lenis', 'smooth scrolling on desktop, native scrolling on touch devices'],
      ['d3-geo', 'map and route — build time only'],
      ['SVG and Canvas 2D', 'illustrations, ornaments, the night sky'],
      ['Vitest, Playwright, axe, Lighthouse CI', 'tests and budgets on every pull request'],
    ],
    archTitle: 'How the page works',
    arch: [
      'Build: chapter texts (Markdown in three languages) and the fact registry → scene components → static HTML with inline SVG.',
      'The map and ornaments are generated by code at build time: not a single line of d3 ships to the browser.',
      'In the browser: a script in <head> reads the “Motion: off” choice before first paint, then the motion system waits for fonts, starts Lenis and creates every trigger from top to bottom.',
      'Each scene is a module with one contract: init() for motion, setStatic() for the final frame. The motion toggle reverts every scene and rebuilds it without a reload.',
    ],
    techTitle: 'Six techniques',
    demoTitle: 'Try it: the contact angle',
    demoLabel: 'Angle θ',
    demoHint: 'The same generator that draws the prologue ornament. Move the slider and the star pattern changes.',
    metricsTitle: 'Metrics',
    metricsNote: 'Lighthouse, mobile profile, median of three runs; checked in CI on every pull request.',
    principlesTitle: 'Motion principles',
    principles: [
      'Motion tells the story: every animation reveals a fact or a transition.',
      'Scroll is time: everything reverses when you scroll back.',
      'One main animation on screen at a time; text you are reading stays still.',
      'Only transform and opacity are animated; the exceptions are SVG strokes and the Registan palette.',
    ],
    techniques: [
      {
        id: 'girih',
        title: 'Girih from polygons',
        text: 'The ornament is built with the “polygons in contact” method: two rays at angle θ leave the midpoint of every edge of a 4.8.8 tiling. Collinear segments are merged and coordinates rounded — the prologue SVG weighs under 40 KB.',
        code: CODE.girih,
        lang: 'ts',
      },
      {
        id: 'map',
        title: 'A map with 0 KB of runtime',
        text: 'Natural Earth land is projected with d3-geo during the build, and the route is a Catmull–Rom curve through eight cities. Each city’s share of the route is precomputed, so it lights up exactly when the caravan reaches it.',
        code: CODE.map,
        lang: 'astro',
      },
      {
        id: 'lenis',
        title: 'Lenis and ScrollTrigger in one loop',
        text: 'Smooth scrolling and triggers share one gsap.ticker frame loop, so pinned scenes don’t jitter. Lenis is not enabled on touch devices — scrolling stays native.',
        code: CODE.lenis,
        lang: 'ts',
      },
      {
        id: 'scene',
        title: 'The scene contract',
        text: 'Every animation in a scene is created inside a shared matchMedia: a breakpoint change or the “Motion: off” button reverts them in one call. Every scene has a mobile variant and a still final frame.',
        code: CODE.scene,
        lang: 'ts',
      },
      {
        id: 'stars',
        title: '1,018 stars on canvas',
        text: 'Stars come from a seeded generator and are drawn as a sprite. The canvas is created one screen before the scene, and the twinkling stops when the scene is off screen or the tab is hidden.',
        code: CODE.stars,
        lang: 'ts',
      },
      {
        id: 'palette',
        title: 'Palette as animation',
        text: 'In the Registan scene GSAP tweens CSS variables on the document root — the whole page darkens with the sky, header and navigation included. Contrast is checked at the start, middle and end of the transition.',
        code: CODE.palette,
        lang: 'ts',
      },
    ],
  },
  uz: {
    lead: 'Karvon — backendsiz statik sayt: HTML oldindan yigʻiladi, JavaScript faqat harakat uchun ulanadi. JS boʻlmasa yoki «harakatni kamaytirish» yoqilgan boʻlsa ham, butun matn va barcha tasvirlar joyida.',
    stackTitle: 'Texnologiyalar',
    stack: [
      ['Astro', 'statik yigʻish, i18n marshrutlash, content collections'],
      ['TypeScript', 'strict, any’siz'],
      ['GSAP', 'ScrollTrigger, DrawSVG, MotionPath, SplitText'],
      ['Lenis', 'desktopda silliq aylantirish, sensorli qurilmalarda — tabiiy'],
      ['d3-geo', 'xarita va yoʻnalish — faqat yigʻish bosqichida'],
      ['SVG va Canvas 2D', 'tasvirlar, naqshlar, tungi osmon'],
      ['Vitest, Playwright, axe, Lighthouse CI', 'har bir pull-requestda testlar va byudjetlar'],
    ],
    archTitle: 'Sahifa qanday tuzilgan',
    arch: [
      'Yigʻish: bob matnlari (uch tilda Markdown) va faktlar reyestri → sahna komponentlari → inline SVG bilan statik HTML.',
      'Xarita va naqshlar yigʻish vaqtida kod bilan yaratiladi: brauzerga d3’dan bitta satr ham bormaydi.',
      'Brauzerda: <head>dagi skript birinchi chizishdan oldin «Animatsiya: oʻch» tanlovini oʻqiydi, soʻng harakat tizimi shriftlarni kutadi, Lenis’ni ishga tushiradi va barcha triggerlarni yuqoridan pastga yaratadi.',
      'Har bir sahna — bitta shartnomali modul: harakat uchun init(), yakuniy kadr uchun setStatic(). Animatsiya tugmasi barcha sahnalarni qaytaradi va sahifani qayta yuklamasdan qayta quradi.',
    ],
    techTitle: 'Olti usul',
    demoTitle: 'Sinab koʻring: tutashish burchagi',
    demoLabel: 'θ burchagi',
    demoHint: 'Muqaddima naqshini chizadigan generatorning oʻzi. Slayderni suring — yulduzlar naqshi oʻzgaradi.',
    metricsTitle: 'Koʻrsatkichlar',
    metricsNote: 'Lighthouse, mobil profil, uchta oʻlchovning medianasi; har bir pull-requestda CI’da tekshiriladi.',
    principlesTitle: 'Harakat tamoyillari',
    principles: [
      'Harakat hikoya qiladi: har bir animatsiya fakt yoki oʻtishni ochib beradi.',
      'Aylantirish — bu vaqt: orqaga aylantirilganda hammasi qaytadi.',
      'Kadrda bir vaqtda bitta asosiy animatsiya; oʻqilayotgan matn qimirlamaydi.',
      'Faqat transform va opacity animatsiya qilinadi; istisnolar — SVG chiziqlari va Registon palitrasi.',
    ],
    techniques: [
      {
        id: 'girih',
        title: 'Koʻpburchaklardan girih',
        text: 'Naqsh «tutashgan koʻpburchaklar» usulida quriladi: 4.8.8 qoplamasining har bir qirrasi oʻrtasidan θ burchak ostida ikki nur chiqadi. Bir chiziqda yotgan kesmalar birlashtiriladi, koordinatalar yaxlitlanadi — muqaddima SVG’si 40 KB’dan kam.',
        code: CODE.girih,
        lang: 'ts',
      },
      {
        id: 'map',
        title: 'Ish vaqtida 0 KB’lik xarita',
        text: 'Natural Earth quruqligi yigʻish vaqtida d3-geo bilan proyeksiyalanadi, yoʻnalish esa sakkiz shahar orqali oʻtuvchi Katmull — Rom egri chizigʻi. Har bir shahar uchun yoʻl ulushi oldindan hisoblanadi: karvon yetib kelgan zahoti shahar yonadi.',
        code: CODE.map,
        lang: 'astro',
      },
      {
        id: 'lenis',
        title: 'Lenis va ScrollTrigger bitta siklda',
        text: 'Silliq aylantirish va triggerlar bitta gsap.ticker kadr siklida ishlaydi, shuning uchun mahkamlangan sahnalar titramaydi. Sensorli qurilmalarda Lenis yoqilmaydi — aylantirish tabiiy qoladi.',
        code: CODE.lenis,
        lang: 'ts',
      },
      {
        id: 'scene',
        title: 'Sahna shartnomasi',
        text: 'Sahnadagi barcha animatsiyalar umumiy matchMedia ichida yaratiladi: breakpoint oʻzgarishi yoki «Animatsiya: oʻch» tugmasi ularni bitta chaqiruv bilan qaytaradi. Har bir sahnaning mobil varianti va harakatsiz yakuniy kadri bor.',
        code: CODE.scene,
        lang: 'ts',
      },
      {
        id: 'stars',
        title: 'Canvas’da 1018 yulduz',
        text: 'Yulduzlar urugʻli generator bilan yaratiladi va sprayt sifatida chiziladi. Canvas sahnadan bir ekran oldin yaratiladi, sahna ekrandan tashqarida yoki tab yashirin boʻlsa, miltillash toʻxtaydi.',
        code: CODE.stars,
        lang: 'ts',
      },
      {
        id: 'palette',
        title: 'Animatsiya sifatida palitra',
        text: 'Registon sahnasida GSAP hujjat ildizidagi CSS oʻzgaruvchilarini oʻzgartiradi — osmon bilan birga butun sahifa, sarlavha va navigatsiya ham qorayadi. Kontrast oʻtishning boshida, oʻrtasida va oxirida tekshirilgan.',
        code: CODE.palette,
        lang: 'ts',
      },
    ],
  },
};
