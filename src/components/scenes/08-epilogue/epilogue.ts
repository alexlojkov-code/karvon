import { gsap } from 'gsap';
import type { Scene } from '../../../scripts/motion/types';
import { BREAKPOINTS } from '../../../scripts/motion/types';

export const epilogue: Scene = {
  id: 'epilogue',

  init({ root, mm, expose }) {
    mm.add(BREAKPOINTS, () => {
      const lines = gsap.utils.toArray<SVGPathElement>('.orn .ln', root);
      const dots = gsap.utils.toArray<SVGPathElement>('.orn .dt', root);
      // Орнамент пролога «замыкается»: рисуется от края к центру, в обратную сторону
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: root, start: 'top 85%', end: 'center center', scrub: 1 },
      });
      tl.fromTo(
        [...lines].reverse(),
        { drawSVG: '100% 100%' },
        { drawSVG: '0% 100%', duration: 0.5, stagger: 0.05 },
        0,
      );
      tl.fromTo(
        [...dots].reverse(),
        { opacity: 0 },
        { opacity: (_i: number, el: Element) => Number(el.getAttribute('opacity') ?? 1), duration: 0.3, stagger: 0.05 },
        0.2,
      );
      expose(tl);
    });
    return () => {};
  },

  setStatic() {},
};
