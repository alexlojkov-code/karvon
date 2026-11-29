import { gsap } from 'gsap';
import type { Conditions, Scene } from '../../../scripts/motion/types';
import { BREAKPOINTS } from '../../../scripts/motion/types';

export const marakanda: Scene = {
  id: 'marakanda',

  init({ root, mm, expose }) {
    mm.add(BREAKPOINTS, (c) => {
      const { isMobile } = c.conditions as Conditions;
      const scape = root.querySelector<HTMLElement>('[data-scape]');
      // Параллакс: чем ближе слой, тем быстрее он уходит вверх
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: scape, start: 'top bottom', end: 'bottom top', scrub: true },
      });
      for (const layer of root.querySelectorAll<SVGElement>('[data-depth]')) {
        if (getComputedStyle(layer).display === 'none') continue;
        const depth = Number(layer.dataset.depth);
        tl.fromTo(layer, { yPercent: depth * 60 }, { yPercent: depth * -60 }, 0);
      }
      expose(tl);

      // Счётчик возраста: один раз при входе, при возврате назад отматывается
      const counter = root.querySelector<HTMLElement>('[data-counter]');
      if (counter) {
        const from = Number(counter.dataset.from);
        const to = Number(counter.dataset.to);
        const state = { v: from };
        counter.textContent = String(from);
        gsap.to(state, {
          v: to,
          duration: isMobile ? 1.4 : 1.8,
          ease: 'expo.out',
          snap: { v: 1 },
          onUpdate: () => {
            counter.textContent = String(state.v);
          },
          scrollTrigger: { trigger: counter, start: 'top 85%', toggleActions: 'play none none reverse' },
        });
      }
    });
    return () => {};
  },

  setStatic(root) {
    const counter = root.querySelector<HTMLElement>('[data-counter]');
    if (counter) counter.textContent = counter.dataset.to ?? counter.textContent;
  },
};
