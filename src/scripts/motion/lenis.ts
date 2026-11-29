import Lenis from 'lenis';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

let current: Lenis | null = null;

/** Активный экземпляр Lenis (null на тач-устройствах и при выключенных анимациях) */
export function getLenis(): Lenis | null {
  return current;
}

export interface SmoothScroll {
  lenis: Lenis;
  destroy(): void;
}

/** Один общий цикл кадров: Lenis тикает от gsap.ticker, ScrollTrigger обновляется от Lenis */
export function createSmoothScroll(): SmoothScroll {
  const lenis = new Lenis({ anchors: false });
  lenis.on('scroll', ScrollTrigger.update);
  const tick = (time: number) => lenis.raf(time * 1000);
  gsap.ticker.add(tick);
  gsap.ticker.lagSmoothing(0);
  // Pin-spacer'ы меняют высоту страницы после создания Lenis: без пересчёта его предел
  // прокрутки устаревает, и переход к дальней главе недоезжает
  const onRefresh = () => lenis.resize();
  ScrollTrigger.addEventListener('refresh', onRefresh);
  current = lenis;
  return {
    lenis,
    destroy() {
      ScrollTrigger.removeEventListener('refresh', onRefresh);
      gsap.ticker.remove(tick);
      gsap.ticker.lagSmoothing(500, 33);
      lenis.destroy();
      if (current === lenis) current = null;
    },
  };
}
