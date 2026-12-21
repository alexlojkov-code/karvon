import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { WORLD_LINE } from './world';

/**
 * Заголовки глав выезжают из маски по буквам, когда мир главы уже сменился,
 * и прячутся обратно при прокрутке вверх. Имя заголовка остаётся целым для скринридеров.
 */
export function initReveals(): () => void {
  const ctx = gsap.context(() => {
    for (const h of document.querySelectorAll<HTMLElement>('main [data-head]')) {
      const split = SplitText.create(h, { type: 'words,chars', mask: 'chars', aria: 'auto' });
      gsap.from(split.chars, {
        yPercent: 112,
        duration: 1.1,
        ease: 'expo.out',
        stagger: { each: 0.035, from: 'start' },
        scrollTrigger: { trigger: h, start: `top ${WORLD_LINE}`, toggleActions: 'play none none reverse' },
      });
      const kicker = h.previousElementSibling;
      if (kicker) {
        gsap.from(kicker, {
          autoAlpha: 0,
          x: -16,
          duration: 0.8,
          ease: 'expo.out',
          scrollTrigger: { trigger: h, start: `top ${WORLD_LINE}`, toggleActions: 'play none none reverse' },
        });
      }
    }
  });
  return () => ctx.revert();
}
