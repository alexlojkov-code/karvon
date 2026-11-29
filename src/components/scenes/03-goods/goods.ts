import { gsap } from 'gsap';
import type { Conditions, Scene } from '../../../scripts/motion/types';
import { BREAKPOINTS } from '../../../scripts/motion/types';

export const goods: Scene = {
  id: 'goods',

  init({ root, mm, expose }) {
    mm.add(BREAKPOINTS, (c) => {
      const { isMobile } = c.conditions as Conditions;
      if (isMobile) return; // на телефоне — нативная прокрутка со снапом
      const stage = root.querySelector<HTMLElement>('[data-stage]');
      const track = root.querySelector<HTMLElement>('[data-track]');
      if (!stage || !track) return;
      gsap.set(root, { attr: { 'data-motion': 'desktop' } });

      const distance = () => Math.max(0, track.scrollWidth - window.innerWidth);
      const move = gsap.to(track, {
        x: () => -distance(),
        ease: 'none',
        scrollTrigger: {
          trigger: stage,
          start: 'top top',
          end: () => `+=${distance()}`,
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
        },
      });
      expose(move);

      // Внутренний параллакс иконок — от горизонтального движения ленты
      for (const card of root.querySelectorAll<HTMLElement>('[data-card]')) {
        const icon = card.querySelector('[data-icon]');
        gsap.fromTo(
          icon,
          { x: 40 },
          {
            x: -40,
            ease: 'none',
            scrollTrigger: {
              trigger: card,
              containerAnimation: move,
              start: 'left right',
              end: 'right left',
              scrub: true,
            },
          },
        );
      }
    });
    return () => {};
  },

  setStatic() {},
};
