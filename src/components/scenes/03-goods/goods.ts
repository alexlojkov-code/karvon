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

      // Для каждой карточки, по мере того как она въезжает в кадр:
      // иконка прорисовывается линиями, как чертёж, и чуть отстаёт от карточки (параллакс)
      for (const card of root.querySelectorAll<HTMLElement>('[data-card]')) {
        const icon = card.querySelector('[data-icon]');
        const lines = card.querySelectorAll('.main, .detail');
        gsap.fromTo(
          icon,
          { x: 24 },
          {
            x: -24,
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
        gsap.fromTo(
          lines,
          { drawSVG: '0%' },
          {
            drawSVG: '100%',
            ease: 'none',
            stagger: 0.15,
            scrollTrigger: { trigger: card, containerAnimation: move, start: 'left 95%', end: 'left 55%', scrub: true },
          },
        );
      }
    });
    return () => {};
  },

  setStatic() {},
};
