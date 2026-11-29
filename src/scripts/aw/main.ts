/**
 * Пробный срез AWWWARDS: прелоадер → звезда садится в «О» → смена мира по скроллу →
 * фото Регистана разворачивается на весь экран. Только локально, на проде этой страницы нет.
 */
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import Lenis from 'lenis';
import { createStage, type ImagePlane } from './stage';

gsap.registerPlugin(ScrollTrigger, SplitText);

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;
const EASE = 'expo.out';
const PAPER = { backgroundColor: '#eee6d5', color: '#14121c' };
const NIGHT = { backgroundColor: '#0b0f2a', color: '#e8e1d0' };

const $ = <T extends Element = HTMLElement>(s: string) => document.querySelector<T>(s)!;
const $$ = <T extends Element = HTMLElement>(s: string) => [...document.querySelectorAll<T>(s)];

/** Огромное слово от края до края: подбираем размер шрифта по ширине */
function fitWordmark() {
  const word = $('[data-word]');
  // меряем ширину самого текста (inline-flex), а не контейнера
  word.style.fontSize = '100px';
  const host = word.parentElement!;
  const cs = getComputedStyle(host);
  const target = host.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
  // на телефоне слово в две строки — подгоняем по самой широкой строке
  const parts = [...word.children].filter((el) => !el.classList.contains('br'));
  const two = innerWidth < 768;
  const widthOf = (els: Element[]) => els.reduce((s, el) => s + el.getBoundingClientRect().width, 0);
  const w = two ? Math.max(widthOf(parts.slice(0, 3)), widthOf(parts.slice(3))) : word.getBoundingClientRect().width;
  word.style.fontSize = `${Math.floor((100 * target) / w)}px`;
}

/** Без WebGL: звезда — вектором в слоте, фото — обычной картинкой; всё остальное работает */
function fallback(html: HTMLElement) {
  html.classList.add('aw-nogl');
}

async function boot() {
  // Ждём именно начертание заголовка: fonts.ready может сработать до регистрации @font-face
  await document.fonts.load('800 100px "Fira Sans Extra Condensed"').catch(() => undefined);
  await document.fonts.ready;
  fitWordmark();
  document.fonts.addEventListener('loadingdone', fitWordmark);
  const html = document.documentElement;

  const canvas = $<HTMLCanvasElement>('[data-gl]');
  let stage: ReturnType<typeof createStage>;
  try {
    stage = createStage(canvas);
  } catch {
    fallback(html);
    return staticFallback(html);
  }
  canvas.addEventListener('webglcontextlost', (e) => {
    e.preventDefault();
    fallback(html);
  });
  const slot = $('[data-slot]');
  const slotRect = () => {
    const r = slot.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2, size: r.height * 0.96 };
  };
  const center = () => ({
    x: innerWidth / 2,
    y: innerHeight * 0.46,
    size: Math.min(innerWidth * 0.34, innerHeight * 0.42),
  });

  // Звезда в прелоадере — по центру, в герое — в «О»; between — интерполяция
  const fly = { t: reduce ? 1 : 0 };
  const placeStar = () => {
    const a = center();
    const b = slotRect();
    const t = fly.t;
    stage.placeStar({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t, size: a.size + (b.size - a.size) * t });
  };

  // Скорость прокрутки — для изгиба фото
  let velocity = 0;
  let lastY = scrollY;
  let lenis: Lenis | null = null;
  if (!reduce && fine) {
    lenis = new Lenis({ lerp: 0.09 });
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((t) => lenis?.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    lenis.stop();
  }

  let plane: ImagePlane | null = null;
  const tick = (_t: number, dms: number) => {
    const dt = Math.min(dms, 50) / 1000;
    const dy = scrollY - lastY;
    lastY = scrollY;
    const target = reduce ? 0 : gsap.utils.clamp(-1, 1, dy / 60);
    velocity += (target - velocity) * 0.12;
    if (plane) plane.uniforms.uVelocity.value = velocity;
    placeStar();
    stage.render(dt);
  };
  gsap.ticker.add(tick);
  addEventListener('resize', () => {
    fitWordmark();
    stage.resize();
    ScrollTrigger.refresh();
  });

  // Наклон звезды за курсором (с инерцией внутри stage)
  if (fine) {
    addEventListener('pointermove', (e) => {
      stage.tilt.x = (e.clientX / innerWidth - 0.5) * 2;
      stage.tilt.y = (e.clientY / innerHeight - 0.5) * 2;
    });
  }

  // Фото Регистана — WebGL-плоскость, привязанная к рамке
  const frame = $('[data-frame]');
  const imgUrl = frame.dataset.src!;
  const imageReady: Promise<ImagePlane> = stage.addImage(frame, imgUrl).then((p) => {
    plane = p;
    return p;
  });

  // 1. Прелоадер: счётчик идёт к 100, пока грузятся фото и шрифты
  const count = $('[data-count]');
  const pre = $('[data-pre]');
  const intro = gsap.timeline({ paused: true });
  const chars = $$('[data-word] .ch');
  gsap.set(chars, { yPercent: reduce ? 0 : 110 });
  gsap.set('[data-hero-fade]', { autoAlpha: reduce ? 1 : 0 });
  // пока идёт прелоадер, страница не просвечивает сквозь ночь
  if (!reduce) gsap.set('main', { autoAlpha: 0 });

  intro
    .set('main', { autoAlpha: 1 }, 0.05)
    .to(fly, { t: 1, duration: 1.3, ease: 'expo.inOut' }, 0)
    .to('[data-curtain]', { clipPath: 'inset(0% 0% 0% 0%)', duration: 1.1, ease: 'expo.inOut' }, 0.05)
    .to(pre, { autoAlpha: 0, duration: 0.4 }, 0)
    .to(chars, { yPercent: 0, duration: 1.1, stagger: 0.06, ease: EASE }, 0.55)
    .to('[data-hero-fade]', { autoAlpha: 1, duration: 0.8, stagger: 0.08, ease: EASE }, 0.9)
    .add(() => {
      gsap.set(document.body, PAPER);
      gsap.set('[data-curtain]', { autoAlpha: 0 });
      html.classList.add('aw-ready');
      lenis?.start();
    });

  if (reduce) {
    gsap.set(document.body, PAPER);
    pre.remove();
    gsap.set('[data-curtain]', { autoAlpha: 0 });
    html.classList.add('aw-ready');
  } else {
    const state = { v: 0 };
    const minTime = gsap.to(state, {
      v: 100,
      duration: 2.4,
      ease: 'power2.inOut',
      onUpdate: () => (count.textContent = String(Math.round(state.v)).padStart(3, '0')),
    });
    // фото ждём не дольше 4 с: прелоадер не должен держать читателя
    await Promise.all([Promise.race([imageReady, new Promise((r) => setTimeout(r, 4000))]), minTime.then()]);
    intro.play();
  }

  // 2. Смена мира: фон страницы переключается на границе секций, как у noth.in
  for (const sec of $$('[data-bg]')) {
    const to = sec.dataset.bg === 'night' ? NIGHT : PAPER;
    const back = sec.dataset.back === 'night' ? NIGHT : PAPER;
    ScrollTrigger.create({
      trigger: sec,
      start: 'top 55%',
      onEnter: () => gsap.to(document.body, { ...to, duration: reduce ? 0 : 0.7, ease: 'power2.out', overwrite: true }),
      onLeaveBack: () =>
        gsap.to(document.body, { ...back, duration: reduce ? 0 : 0.7, ease: 'power2.out', overwrite: true }),
    });
  }

  // 3. Заголовки выезжают из маски по буквам, абзацы — по строкам
  for (const h of $$('[data-reveal]')) {
    const split = SplitText.create(h, { type: 'chars', mask: 'chars', aria: 'auto' });
    gsap.from(split.chars, {
      yPercent: 115,
      duration: 1.2,
      ease: EASE,
      stagger: 0.045,
      scrollTrigger: { trigger: h, start: 'top 85%', toggleActions: 'play none none reverse' },
      immediateRender: !reduce,
      ...(reduce ? { duration: 0 } : {}),
    });
  }
  for (const p of $$('[data-lines]')) {
    const split = SplitText.create(p, { type: 'lines', mask: 'lines', aria: 'auto' });
    gsap.from(split.lines, {
      yPercent: 105,
      duration: 1,
      ease: EASE,
      stagger: 0.08,
      scrollTrigger: { trigger: p, start: 'top 88%', toggleActions: 'play none none reverse' },
      ...(reduce ? { duration: 0 } : {}),
    });
  }

  // 4. Фото разворачивается из карточки на весь экран, из золотого дуотона в цвет
  const img = await imageReady;
  const expand = gsap.timeline({
    defaults: { ease: 'none' },
    scrollTrigger: { trigger: '[data-expand]', start: 'top top', end: '+=220%', pin: true, scrub: reduce ? false : 1 },
  });
  expand
    .fromTo(frame, { scaleX: 0.3, scaleY: 0.42 }, { scaleX: 1, scaleY: 1, duration: 0.7, ease: 'power2.inOut' }, 0)
    .fromTo(img.uniforms.uColor, { value: 0 }, { value: 1, duration: 0.55 }, 0.15)
    .fromTo('[data-expand-cap]', { autoAlpha: 1 }, { autoAlpha: 0, duration: 0.15 }, 0.05)
    .fromTo(
      '[data-over] .ch',
      { yPercent: 115 },
      { yPercent: 0, stagger: 0.03, duration: 0.25, ease: 'power3.out' },
      0.7,
    )
    .to({}, { duration: 0.15 });

  if (fine) {
    const p = img;
    frame.addEventListener('pointerenter', () =>
      gsap.to(p.uniforms.uHover, { value: 1, duration: 0.6, ease: 'power2.out' }),
    );
    frame.addEventListener('pointerleave', () =>
      gsap.to(p.uniforms.uHover, { value: 0, duration: 0.6, ease: 'power2.out' }),
    );
  }

  // 5. Курсор: золотая звезда крутится от скорости движения, за ней — хвост песчинок;
  //    над [data-cursor] вокруг неё раскрывается вращающаяся печать с подписью
  if (fine && !reduce) {
    const star = $('[data-cursor-star]');
    const seal = $('[data-cursor-seal]');
    const label = $('[data-cursor-label]');
    const grains = $$('[data-grain]');
    const follow = (el: HTMLElement, duration: number) => ({
      x: gsap.quickTo(el, 'x', { duration, ease: 'power3' }),
      y: gsap.quickTo(el, 'y', { duration, ease: 'power3' }),
    });
    const sx = follow(star, 0.14);
    const se = follow(seal, 0.32);
    const tail = grains.map((g, i) => follow(g, 0.2 + i * 0.07));
    const spinTo = gsap.quickTo(star, 'rotation', { duration: 0.7, ease: 'power3.out' });
    const sealSpin = gsap.to('[data-seal-spin]', {
      rotation: 360,
      duration: 12,
      ease: 'none',
      repeat: -1,
      paused: true,
    });

    let angle = 0;
    let lx = 0;
    let ly = 0;
    addEventListener('pointermove', (e) => {
      const speed = Math.hypot(e.clientX - lx, e.clientY - ly);
      lx = e.clientX;
      ly = e.clientY;
      // чем быстрее движение, тем быстрее оборот; направление — по горизонтали
      angle += Math.min(speed, 80) * 0.9 * (e.movementX < 0 ? -1 : 1);
      spinTo(angle);
      sx.x(e.clientX);
      sx.y(e.clientY);
      se.x(e.clientX);
      se.y(e.clientY);
      for (const t of tail) {
        t.x(e.clientX);
        t.y(e.clientY);
      }
    });
    addEventListener('pointerdown', () => gsap.to(star, { scale: 0.72, duration: 0.12, ease: 'power2.out' }));
    addEventListener('pointerup', () => gsap.to(star, { scale: 1, duration: 0.4, ease: 'back.out(3)' }));
    document.documentElement.addEventListener('pointerleave', () =>
      gsap.to('.cursor', { autoAlpha: 0, duration: 0.2 }),
    );
    document.documentElement.addEventListener('pointerenter', () =>
      gsap.to('.cursor', { autoAlpha: 1, duration: 0.2 }),
    );

    for (const el of $$('[data-cursor]')) {
      el.addEventListener('pointerenter', () => {
        const word = (el.dataset.cursor ?? '').toUpperCase();
        label.textContent = `${word} ✦ ${word} ✦ ${word} ✦ `;
        sealSpin.play();
        gsap.to(seal, { scale: 1, opacity: 1, duration: 0.55, ease: 'expo.out' });
        gsap.to(star, { scale: 1.35, duration: 0.45, ease: 'expo.out' });
        gsap.to(grains, { opacity: 0, duration: 0.2 });
      });
      el.addEventListener('pointerleave', () => {
        gsap.to(seal, {
          scale: 0.3,
          opacity: 0,
          duration: 0.35,
          ease: 'power3.in',
          onComplete: () => void sealSpin.pause(),
        });
        gsap.to(star, { scale: 1, duration: 0.35, ease: 'power3.out' });
        gsap.to(grains, { opacity: (i: number) => 0.95 - i * 0.12, duration: 0.3 });
      });
    }
    html.classList.add('aw-cursor');
  }

  ScrollTrigger.refresh();
}

/** Режим без WebGL: показать всё сразу, без прелоадера */
function staticFallback(html: HTMLElement) {
  $('[data-pre]')?.remove();
  gsap.set(document.body, PAPER);
  gsap.set('[data-curtain]', { autoAlpha: 0 });
  html.classList.add('aw-ready');
}

void boot();
