import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import type { Conditions, Scene } from '../../../scripts/motion/types';
import { BREAKPOINTS } from '../../../scripts/motion/types';
import { createSand } from './sand';

/**
 * Пролог: мастер размечает орнамент тонкими линиями от центра, затем песок пустыни
 * поднимается из-за заголовка и ложится в узор. Курсор раздвигает песок, касание
 * пускает волну, прокрутка вниз сдувает узор ветром на запад — туда, куда идёт караван.
 */
export const prologue: Scene = {
  id: 'prologue',

  init({ root, mm, expose }) {
    mm.add(BREAKPOINTS, (c) => {
      const { isMobile } = c.conditions as Conditions;
      const lines = gsap.utils.toArray<SVGPathElement>('.orn .ln', root);
      const dots = gsap.utils.toArray<SVGPathElement>('.orn .dt', root);
      const orn = root.querySelector<SVGSVGElement>('.orn');
      const canvas = root.querySelector<HTMLCanvasElement>('[data-sand]');
      const w1 = root.querySelector<HTMLElement>('[data-split]');
      const w2 = root.querySelector<HTMLElement>('.w2');
      const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

      // Точки рисует песок на canvas; статичный пунктир остаётся для режима без движения
      gsap.set(lines, { visibility: 'visible' });
      gsap.set(dots, { visibility: 'hidden' });
      if (canvas) gsap.set(canvas, { display: 'block' });

      const sand =
        canvas && orn
          ? createSand(canvas, orn, { density: 1, maxRotation: isMobile ? 0 : 15, pointer: finePointer })
          : null;

      // 1. Вступление (≈ 3,4 с, один раз за визит): разметка → песок → заголовок
      const intro = gsap.timeline({ defaults: { ease: 'expo.out' } });
      intro.from(lines, { drawSVG: '50% 50%', duration: 1.1, stagger: 0.06 }, 0);
      intro.to(lines, { opacity: 0.55, duration: 0.8, ease: 'power2.out' }, 0.9);
      if (sand) {
        // Темп каждой песчинки задаёт её собственный expo.out внутри sand.ts
        intro.fromTo(sand.state, { build: 0 }, { build: 1, duration: 3.2, ease: 'none' }, 0.2);
      }
      if (w1) {
        // Буквы стартуют полупрозрачными, а не с нуля: h1 — LCP-элемент.
        // Имя заголовка задано aria-label на h1, буквы скрыты от скринридеров.
        const split = SplitText.create(w1, { type: 'chars', aria: 'hidden', charsClass: 'char' });
        intro.from(split.chars, { yPercent: 30, opacity: 0.15, duration: 0.7, stagger: 0.035 }, 0.15);
      }
      if (w2) intro.from(w2, { opacity: 0.15, y: 16, duration: 0.7 }, 0.5);
      intro.eventCallback('onComplete', () => {
        // Метка для тестов: вступление закончилось, текст в финальном контрасте
        gsap.set(root, { attr: { 'data-intro': 'done' } });
      });

      // 2. Скролл: линии поворачиваются и растут, песок сдувает ветром, заголовок уходит вверх
      const scroll = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: root,
          start: 'top top',
          end: 'bottom top',
          scrub: true,
          onUpdate: (self) => {
            if (sand) sand.state.scroll = self.progress;
          },
        },
      });
      if (orn) scroll.to(orn, { rotation: isMobile ? 0 : 15, scale: 1.2, transformOrigin: '50% 50%' }, 0);
      scroll.to(lines, { opacity: 0.15 }, 0);
      scroll.to(root.querySelector('.title'), { yPercent: -30 }, 0);
      expose(scroll);

      // 3. Песок живёт только пока первый экран виден; при ресайзе пересчитываем геометрию
      if (sand) {
        ScrollTrigger.create({
          trigger: root,
          start: 'top bottom',
          end: 'bottom top',
          onToggle: (self) => (self.isActive ? sand.start() : sand.stop()),
        });
        sand.start();
        const onRefresh = () => sand.resize();
        ScrollTrigger.addEventListener('refresh', onRefresh);
        return () => {
          ScrollTrigger.removeEventListener('refresh', onRefresh);
          sand.destroy();
        };
      }
      return undefined;
    });
    return () => {};
  },

  setStatic(root) {
    gsap.set(root.querySelectorAll('.orn .ln, .orn .dt'), { visibility: 'visible', clearProps: 'opacity' });
  },
};
