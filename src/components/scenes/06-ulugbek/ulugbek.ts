import { gsap } from 'gsap';
import type { Scene } from '../../../scripts/motion/types';
import { BREAKPOINTS } from '../../../scripts/motion/types';
import { generateStars, type Star } from '../../../lib/random';

const TOTAL = 1018; // факт `catalog`

interface Sky {
  draw(count: number, twinkle?: number): void;
  resize(): void;
  destroy(): void;
}

/** Звёздное небо на canvas: DPR ≤ 2, звезда — заранее отрисованный спрайт */
function createSky(canvas: HTMLCanvasElement, stars: Star[]): Sky {
  const ctx = canvas.getContext('2d', { alpha: true });
  const sprite = document.createElement('canvas');
  const S = 32;
  sprite.width = sprite.height = S;
  const sc = sprite.getContext('2d');
  if (sc) {
    const g = sc.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2);
    g.addColorStop(0, 'rgba(255,248,230,1)');
    g.addColorStop(0.25, 'rgba(240,226,190,0.8)');
    g.addColorStop(1, 'rgba(240,226,190,0)');
    sc.fillStyle = g;
    sc.fillRect(0, 0, S, S);
  }
  let w = 0;
  let h = 0;
  let last = -1;
  const resize = () => {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx?.setTransform(dpr, 0, 0, dpr, 0, 0);
    last = -1;
  };
  resize();
  return {
    resize,
    draw(count, twinkle = 0) {
      if (!ctx) return;
      if (count === last && twinkle === 0) return;
      last = count;
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < count; i++) {
        const s = stars[i]!;
        const size = 2 + s.b * 9;
        // мерцание — слабый шум яркости, у каждой звезды своя фаза
        const flicker = twinkle ? 0.82 + 0.18 * Math.sin(twinkle * (1 + s.b * 3) + i) : 1;
        ctx.globalAlpha = (0.35 + s.b * 0.65) * flicker;
        ctx.drawImage(sprite, s.x * w - size / 2, s.y * h - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
    },
    destroy() {
      ctx?.clearRect(0, 0, w, h);
    },
  };
}

export const ulugbek: Scene = {
  id: 'ulugbek',

  init({ root, mm, expose }) {
    const canvas = root.querySelector<HTMLCanvasElement>('[data-stars]');
    const counter = root.querySelector<HTMLElement>('[data-star-count]');
    const stage = root.querySelector<HTMLElement>('[data-stage]');
    if (!canvas || !counter || !stage) return () => {};

    let sky: Sky | null = null;
    const state = { n: 0 };
    let inView = false;
    let raf = 0;
    const stars = generateStars(TOTAL);

    // Тяжёлая инициализация — лениво, за экран до сцены
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          inView = e.isIntersecting;
          if (inView && !sky) {
            sky = createSky(canvas, stars);
            sky.draw(Math.round(state.n));
          }
          loop();
        }
      },
      { rootMargin: '100% 0px' },
    );
    io.observe(stage);

    // Мерцание — только пока сцена видна и вкладка активна
    const loop = () => {
      cancelAnimationFrame(raf);
      if (!inView || document.hidden || !sky) return;
      const tick = (time: number) => {
        sky?.draw(Math.round(state.n), time / 900);
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };
    document.addEventListener('visibilitychange', loop);
    const onResize = () => sky?.resize();
    window.addEventListener('resize', onResize);

    mm.add(BREAKPOINTS, () => {
      gsap.set(root, { attr: { 'data-motion': 'pin' } });
      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: stage, start: 'top top', end: '+=200%', pin: true, scrub: 1 },
      });
      tl.fromTo(
        state,
        { n: 0 },
        {
          n: TOTAL,
          duration: 1,
          onUpdate: () => {
            counter.textContent = String(Math.round(state.n));
            if (!inView) sky?.draw(Math.round(state.n));
          },
        },
        0,
      );
      tl.fromTo(root.querySelector('[data-arc]'), { drawSVG: '0%' }, { drawSVG: '100%', duration: 0.6 }, 0);
      tl.fromTo(root.querySelector('[data-ticks]'), { opacity: 0 }, { opacity: 1, duration: 0.3 }, 0.3);
      tl.fromTo(
        root.querySelector('[data-visor]'),
        { rotation: 0, svgOrigin: '40 360' },
        { rotation: 72, svgOrigin: '40 360', duration: 1, ease: 'power1.inOut' },
        0,
      );
      expose(tl);
    });

    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      document.removeEventListener('visibilitychange', loop);
      window.removeEventListener('resize', onResize);
      sky?.destroy();
    };
  },

  setStatic(root) {
    const canvas = root.querySelector<HTMLCanvasElement>('[data-stars]');
    const counter = root.querySelector<HTMLElement>('[data-star-count]');
    if (counter) counter.textContent = String(TOTAL);
    if (canvas) {
      // Все звёзды сразу, без мерцания
      requestAnimationFrame(() => createSky(canvas, generateStars(TOTAL)).draw(TOTAL));
    }
  },
};
