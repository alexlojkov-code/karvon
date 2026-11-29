import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import type { Conditions, Scene } from '../../../scripts/motion/types';
import { BREAKPOINTS } from '../../../scripts/motion/types';

export const prologue: Scene = {
  id: 'prologue',

  init({ root, mm }) {
    mm.add(BREAKPOINTS, (c) => {
      const { isMobile } = c.conditions as Conditions;
      const lines = gsap.utils.toArray<SVGPathElement>('.orn .ln', root);
      const dots = gsap.utils.toArray<SVGPathElement>('.orn .dt', root);
      const orn = root.querySelector<SVGSVGElement>('.orn');
      const w1 = root.querySelector<HTMLElement>('[data-split]');
      const w2 = root.querySelector<HTMLElement>('.w2');

      // 1. Загрузка: линии рисуются кольцами от центра, затем проявляются точки
      const intro = gsap.timeline({ defaults: { ease: 'power2.out' } });
      gsap.set([...lines, ...dots], { visibility: 'visible' });
      intro.from(lines, { drawSVG: '50% 50%', duration: 0.9, stagger: 0.07 }, 0);
      intro.from(dots, { opacity: 0, duration: 0.6, stagger: 0.06 }, 0.35);

      if (w1) {
        // Буквы стартуют полупрозрачными, а не с нуля: h1 — LCP-элемент
        // Имя заголовка задано aria-label на h1, буквы скрыты от скринридеров
        const split = SplitText.create(w1, { type: 'chars', aria: 'hidden', charsClass: 'char' });
        intro.from(split.chars, { yPercent: 30, opacity: 0.15, duration: 0.6, stagger: 0.03, ease: 'power3.out' }, 0.1);
      }
      if (w2) intro.from(w2, { opacity: 0.15, y: 16, duration: 0.6, ease: 'power3.out' }, 0.45);

      // 2. Скролл: орнамент медленно поворачивается и растёт, заголовок уходит вверх
      const scroll = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: root, start: 'top top', end: 'bottom top', scrub: true },
      });
      if (orn) scroll.to(orn, { rotation: isMobile ? 0 : 15, scale: 1.2, transformOrigin: '50% 50%' }, 0);
      scroll.to(root.querySelector('.title'), { yPercent: -30 }, 0);
    });
    return () => {};
  },

  setStatic(root) {
    gsap.set(root.querySelectorAll('.orn .ln, .orn .dt'), { visibility: 'visible', clearProps: 'opacity' });
  },
};
