import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Scene } from '../../../scripts/motion/types';
import { BREAKPOINTS } from '../../../scripts/motion/types';
import { createSand } from '../00-prologue/sand';

/**
 * Эпилог: орнамент пролога «замыкается». Разметка рисуется от края к центру,
 * а ветер возвращает с запада песок, который сдуло в начале, — узор собирается снова.
 * Всё привязано к прокрутке и обратимо.
 */
export const epilogue: Scene = {
  id: 'epilogue',

  init({ root, mm, expose }) {
    mm.add(BREAKPOINTS, () => {
      const lines = gsap.utils.toArray<SVGPathElement>('.orn .ln', root);
      const dots = gsap.utils.toArray<SVGPathElement>('.orn .dt', root);
      const orn = root.querySelector<SVGSVGElement>('.orn');
      const canvas = root.querySelector<HTMLCanvasElement>('[data-sand]');
      const finePointer = matchMedia('(hover: hover) and (pointer: fine)').matches;

      gsap.set(dots, { visibility: 'hidden' });
      if (canvas) gsap.set(canvas, { display: 'block' });
      const sand =
        canvas && orn
          ? createSand(canvas, orn, {
              density: 1,
              maxRotation: 0,
              pointer: finePointer,
              origin: 'west',
              windOnScroll: false,
            })
          : null;

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: root, start: 'top 85%', end: 'center 55%', scrub: 1 },
      });
      tl.fromTo(
        [...lines].reverse(),
        { drawSVG: '100% 100%' },
        { drawSVG: '0% 100%', duration: 0.5, stagger: 0.05 },
        0,
      );
      if (sand) tl.fromTo(sand.state, { build: 0 }, { build: 1, duration: 1 }, 0.1);
      expose(tl);

      if (!sand) return undefined;
      ScrollTrigger.create({
        trigger: root,
        start: 'top bottom',
        end: 'bottom top',
        onToggle: (self) => (self.isActive ? sand.start() : sand.stop()),
      });
      const onRefresh = () => sand.resize();
      ScrollTrigger.addEventListener('refresh', onRefresh);
      return () => {
        ScrollTrigger.removeEventListener('refresh', onRefresh);
        sand.destroy();
      };
    });
    return () => {};
  },

  setStatic() {},
};
