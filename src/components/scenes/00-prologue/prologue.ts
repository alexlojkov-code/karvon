import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Conditions, Scene } from '../../../scripts/motion/types';
import { BREAKPOINTS } from '../../../scripts/motion/types';
import type { StarStage } from '../../../scripts/aw/stage';
import { createSand } from './sand';

/**
 * Первый экран. Один раз за визит — прелоадер: ночь, золотая звезда и счётчик до 100;
 * шторка уходит вверх, звезда садится в «О» слова KARV✦N, буквы выезжают из маски,
 * а песок пустыни поднимается и ложится в гирих. На десктопе звезда становится 3D.
 * Прокрутка сдувает песок ветром на запад и подкручивает звезду.
 */

/** Вступление проигрывается один раз: смена брейкпоинта или кнопка анимаций его не повторяют */
let introPlayed = false;

const EASE = 'expo.out';

/** Подгоняет слово под ширину заголовка; на телефоне — по самой широкой из двух строк */
function fitWord(word: HTMLElement): void {
  const host = word.parentElement;
  if (!host) return;
  word.style.fontSize = '100px';
  const target = host.clientWidth;
  const parts = [...word.children].filter((el) => !el.classList.contains('br'));
  const two = getComputedStyle(word).flexWrap === 'wrap';
  // ширина с внешними отступами: у гнезда звезды они есть, и без них строка переносится
  const outer = (el: Element) => {
    const cs = getComputedStyle(el);
    return el.getBoundingClientRect().width + parseFloat(cs.marginLeft) + parseFloat(cs.marginRight);
  };
  const widthOf = (els: Element[]) => els.reduce((s, el) => s + outer(el), 0);
  const w = two ? Math.max(widthOf(parts.slice(0, 3)), widthOf(parts.slice(3))) : word.getBoundingClientRect().width;
  if (w > 0) word.style.fontSize = `${Math.floor((99.5 * target) / w)}px`;
}

function webglAvailable(): boolean {
  try {
    const c = document.createElement('canvas');
    return Boolean(c.getContext('webgl2') ?? c.getContext('webgl'));
  } catch {
    return false;
  }
}

export const prologue: Scene = {
  id: 'prologue',

  init({ root, mm, expose }) {
    mm.add(BREAKPOINTS, (c) => {
      const { isMobile } = c.conditions as Conditions;
      const html = document.documentElement;
      const lines = gsap.utils.toArray<SVGPathElement>('.orn .ln', root);
      const dots = gsap.utils.toArray<SVGPathElement>('.orn .dt', root);
      const orn = root.querySelector<SVGSVGElement>('.orn');
      const canvas = root.querySelector<HTMLCanvasElement>('[data-sand]');
      const word = root.querySelector<HTMLElement>('[data-word]');
      const chars = gsap.utils.toArray<HTMLElement>('[data-word] .ch', root);
      const w2 = root.querySelector<HTMLElement>('[data-w2]');
      const frames = gsap.utils.toArray<HTMLElement>('.frame, [data-foot]', root);
      const pre = root.querySelector<HTMLElement>('[data-pre]');
      const preStar = root.querySelector<SVGSVGElement>('[data-pre-star]');
      const slot = root.querySelector<HTMLElement>('[data-slot]');
      const slotStar = root.querySelector<SVGSVGElement>('[data-slot-star]');
      const gl = root.querySelector<HTMLCanvasElement>('[data-gl]');
      const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;
      const withPreloader = !introPlayed && pre !== null && getComputedStyle(pre).display !== 'none';
      let disposed = false;

      // Слово на всю ширину; при ресайзе пересчитываем до того, как ScrollTrigger меряет страницу
      const fit = () => word && fitWord(word);
      fit();
      ScrollTrigger.addEventListener('refreshInit', fit);

      // Точки рисует песок на canvas; статичный пунктир остаётся для режима без движения
      gsap.set(lines, { visibility: 'visible' });
      gsap.set(dots, { visibility: 'hidden' });
      if (canvas) gsap.set(canvas, { display: 'block' });
      const sand =
        canvas && orn
          ? createSand(canvas, orn, {
              density: isMobile ? 0.6 : 1,
              maxRotation: isMobile ? 0 : 15,
              pointer: finePointer,
              tone: 'paper',
            })
          : null;

      // 3D-звезда — только десктоп с WebGL; three.js приходит отдельным чанком
      let star: StarStage | null = null;
      const starReady: Promise<void> =
        !isMobile && gl && webglAvailable()
          ? import('../../../scripts/aw/stage')
              .then(({ createStar }) => {
                if (disposed) return;
                star = createStar(gl);
              })
              .catch(() => undefined)
          : Promise.resolve();
      const showStar3D = () => {
        if (!star || disposed) return;
        gsap.to(gl, { opacity: 1, duration: 0.6, ease: 'power2.out' });
        gsap.to(slotStar, { opacity: 0, duration: 0.6, ease: 'power2.out' });
      };
      const tick = (_t: number, dms: number) => star?.render(Math.min(dms, 50) / 1000);
      let ticking = false;
      const setTicking = (on: boolean) => {
        if (on === ticking) return;
        ticking = on;
        if (on) gsap.ticker.add(tick);
        else gsap.ticker.remove(tick);
      };
      const onPointer = (e: PointerEvent) => {
        if (!star) return;
        star.tilt.x = (e.clientX / innerWidth - 0.5) * 2;
        star.tilt.y = (e.clientY / innerHeight - 0.5) * 2;
      };
      if (finePointer) addEventListener('pointermove', onPointer, { passive: true });

      // 1. Вступление: разметка → песок → буквы из маски → подписи
      const intro = gsap.timeline({ paused: true, defaults: { ease: EASE } });
      intro.from(lines, { drawSVG: '50% 50%', duration: 1.1, stagger: 0.06 }, 0);
      intro.to(lines, { opacity: 0.45, duration: 0.8, ease: 'power2.out' }, 0.9);
      if (sand) intro.fromTo(sand.state, { build: 0 }, { build: 1, duration: 3.2, ease: 'none' }, 0.2);
      intro.from(chars, { yPercent: 112, duration: 1.15, stagger: 0.06 }, 0.1);
      if (w2) intro.from(w2, { yPercent: 112, duration: 1 }, 0.45);
      intro.from(frames, { autoAlpha: 0, y: 14, duration: 0.8, stagger: 0.08 }, 0.6);
      intro.eventCallback('onComplete', () => {
        // Метка для тестов: вступление закончилось, текст в финальном контрасте
        gsap.set(root, { attr: { 'data-intro': 'done' } });
      });

      const finishIntro = () => {
        introPlayed = true;
        html.classList.add('intro-seen');
        try {
          sessionStorage.setItem('karvon:intro', '1');
        } catch {
          // приватный режим: прелоадер покажется ещё раз — не страшно
        }
      };

      if (withPreloader && pre && preStar && slot) {
        // 2. Прелоадер: счётчик идёт к 100 не меньше 1,6 с; 3D-звезду ждём не дольше 3 с
        const count = pre.querySelector<HTMLElement>('[data-count]');
        const state = { v: 0 };
        const counter = gsap.to(state, {
          v: 100,
          duration: 1.6,
          ease: 'power2.inOut',
          onUpdate: () => {
            if (count) count.textContent = String(Math.round(state.v)).padStart(3, '0');
          },
        });
        gsap.from(preStar, { scale: 0.6, rotation: -45, opacity: 0, duration: 1.2, ease: EASE });
        const spinning = gsap.to(preStar, { rotation: '+=360', duration: 6, ease: 'none', repeat: -1 });
        void Promise.all([counter.then(), Promise.race([starReady, new Promise((r) => setTimeout(r, 3000))])]).then(
          () => {
            if (disposed) return;
            spinning.kill();
            // звезда летит из центра экрана в гнездо «О»
            const a = preStar.getBoundingClientRect();
            const b = slot.getBoundingClientRect();
            const exit = gsap.timeline({ defaults: { ease: 'expo.inOut' } });
            exit.to(pre, { clipPath: 'inset(0% 0% 100% 0%)', duration: 1.1 }, 0);
            exit.to(
              preStar,
              {
                x: `+=${b.left + b.width / 2 - (a.left + a.width / 2)}`,
                y: `+=${b.top + b.height / 2 - (a.top + a.height / 2)}`,
                scale: b.height / a.height,
                rotation: Math.round((gsap.getProperty(preStar, 'rotation') as number) / 45) * 45 + 90,
                duration: 1.3,
              },
              0.05,
            );
            exit.add(() => intro.play(), 0.45);
            exit.add(() => {
              gsap.set(slotStar, { visibility: 'visible' });
              gsap.set([pre, preStar], { display: 'none' });
              finishIntro();
              showStar3D();
            }, 1.35);
          },
        );
      } else if (!introPlayed) {
        intro.play();
        finishIntro();
        void starReady.then(showStar3D);
      } else {
        intro.progress(1);
        void starReady.then(showStar3D);
      }

      // 3. Скролл: линии поворачиваются и растут, песок сдувает ветром, слово уходит вверх
      const scroll = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: root,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            if (sand) sand.state.scroll = self.progress;
            if (star) star.spin.value = self.progress * Math.PI * 0.75;
          },
        },
      });
      if (orn) scroll.to(orn, { rotation: isMobile ? 0 : 15, scale: 1.2, transformOrigin: '50% 50%' }, 0);
      scroll.to(lines, { opacity: 0.12 }, 0);
      scroll.to(root.querySelector('.title'), { yPercent: -18 }, 0);
      expose(scroll);

      // 4. Песок и звезда живут, только пока первый экран виден
      ScrollTrigger.create({
        trigger: root,
        start: 'top bottom',
        end: 'bottom top',
        onToggle: (self) => {
          if (self.isActive) sand?.start();
          else sand?.stop();
          setTicking(self.isActive);
        },
      });
      sand?.start();
      setTicking(true);
      const onRefresh = () => {
        sand?.resize();
        star?.resize();
      };
      ScrollTrigger.addEventListener('refresh', onRefresh);

      return () => {
        disposed = true;
        ScrollTrigger.removeEventListener('refresh', onRefresh);
        ScrollTrigger.removeEventListener('refreshInit', fit);
        removeEventListener('pointermove', onPointer);
        setTicking(false);
        sand?.destroy();
        star?.dispose();
        if (word) word.style.fontSize = '';
        // прелоадер, прерванный сменой брейкпоинта, больше не показываем (класс intro-seen его прячет)
        if (withPreloader) finishIntro();
      };
    });
    return () => {};
  },

  setStatic(root) {
    gsap.set(root.querySelectorAll('.orn .ln, .orn .dt'), { visibility: 'visible', clearProps: 'opacity' });
  },
};
