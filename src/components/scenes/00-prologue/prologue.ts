import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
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

      // 3. Живой узор: точки текут вдоль линий, как караваны по дорогам (соседние кольца — навстречу),
      //    и раз в несколько секунд от центра к краю проходит волна света.
      //    Пунктир «0 4.6»: сдвиг на один период — бесшовный цикл.
      const PERIOD = 4.6;
      const flow = gsap.to(dots, {
        strokeDashoffset: (i: number) => (i % 2 ? PERIOD : -PERIOD),
        duration: isMobile ? 2.4 : 1.8,
        ease: 'none',
        repeat: -1,
        paused: true,
        autoRound: false, // доли пикселя: без округления движение плавное
      });
      const wave = gsap.timeline({ repeat: -1, repeatDelay: 2.2, paused: true });
      dots.forEach((d, i) => {
        const base = Number(d.getAttribute('opacity') ?? 1);
        wave.to(
          d,
          { opacity: Math.min(1, base + 0.4), duration: 0.45, ease: 'sine.out', yoyo: true, repeat: 1 },
          i * 0.11,
        );
      });

      // Крутится только пока пролог на экране и после вступления
      let visible = true;
      let introDone = false;
      const sync = () => {
        const on = visible && introDone;
        flow.paused(!on);
        wave.paused(!on);
      };
      intro.eventCallback('onComplete', () => {
        introDone = true;
        // Метка для тестов: вступление закончилось, текст в финальном контрасте
        gsap.set(root, { attr: { 'data-intro': 'done' } });
        sync();
      });
      ScrollTrigger.create({
        trigger: root,
        start: 'top bottom',
        end: 'bottom top',
        onToggle: (self) => {
          visible = self.isActive;
          sync();
        },
      });
    });
    return () => {};
  },

  setStatic(root) {
    gsap.set(root.querySelectorAll('.orn .ln, .orn .dt'), { visibility: 'visible', clearProps: 'opacity' });
  },
};
