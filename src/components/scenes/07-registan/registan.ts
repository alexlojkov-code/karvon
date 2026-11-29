import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { Scene } from '../../../scripts/motion/types';
import { BREAKPOINTS } from '../../../scripts/motion/types';

const START = 1417; // ulugbek-madrasa
const END = 1660; // tilya-kori
const PHASE1 = 0.6; // доля таймлайна на постройку ансамбля

// Токены страницы: дневная бумага → глубокая ночь. Цвет текста перескакивает,
// когда фон темнеет до середины — так контраст не проседает ниже 4,5:1.
const DAY = { bg: '#eee6d5', raised: '#e3d8c2', accent: '#7a5612' };
const NIGHT = { bg: '#060917', raised: '#0d1233', accent: '#e2b44a' };
const PROPS = ['--bg', '--bg-raised', '--fg', '--accent'] as const;
const mixPalette = gsap.utils.interpolate(DAY, NIGHT);

/** Пишет палитру на <html>; на нуле убирает её — дальше снова правит мир главы */
function applyPalette(html: HTMLElement, t: number): void {
  if (t <= 0.001) {
    for (const p of PROPS) html.style.removeProperty(p);
    return;
  }
  const c = mixPalette(t);
  html.style.setProperty('--bg', c.bg);
  html.style.setProperty('--bg-raised', c.raised);
  html.style.setProperty('--accent', c.accent);
  html.style.setProperty('--fg', t < 0.55 ? '#14121c' : '#ddd7c9');
}

const yearToTime = (y: number) => ((y - START) / (END - START)) * PHASE1;

export const registan: Scene = {
  id: 'registan',

  init({ root, mm, expose }) {
    const html = document.documentElement;
    mm.add(BREAKPOINTS, () => {
      const stage = root.querySelector<HTMLElement>('[data-stage]');
      const yearEl = root.querySelector<HTMLElement>('[data-year]');
      if (!stage || !yearEl) return;
      gsap.set(root, { attr: { 'data-motion': 'pin' } });

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: stage, start: 'top top', end: '+=300%', pin: true, scrub: 1 },
      });

      // Фаза 1: счётчик лет и здания в порядке постройки
      const year = { v: START };
      tl.fromTo(
        year,
        { v: START },
        {
          v: END,
          duration: PHASE1,
          snap: { v: 1 },
          onUpdate: () => {
            yearEl.textContent = String(year.v);
          },
        },
        0,
      );
      tl.fromTo(root.querySelector('[data-sky-day]'), { opacity: 0 }, { opacity: 1, duration: 0.05 }, 0);
      for (const b of root.querySelectorAll<HTMLElement>('[data-bld]')) {
        const from = Number(b.dataset.from);
        const to = Number(b.dataset.to);
        const at = yearToTime(from);
        const dur = Math.max(0.06, yearToTime(to) - at);
        tl.fromTo(
          b.querySelector('[data-rise]'),
          { clipPath: 'inset(100% 0% 0% 0%)' },
          { clipPath: 'inset(0% 0% 0% 0%)', duration: dur, ease: 'power2.out' },
          at,
        );
        tl.fromTo(
          b.querySelector('[data-cap]'),
          { autoAlpha: 0, y: 12 },
          { autoAlpha: 1, y: 0, duration: 0.04 },
          at + dur * 0.6,
        );
      }

      // Фаза 2: день → закат → ночь; палитра всей страницы темнеет вместе с небом
      tl.to(root.querySelector('[data-sky-dusk]'), { opacity: 1, duration: 0.15 }, PHASE1);
      tl.to(root.querySelector('[data-sky-day]'), { opacity: 0, duration: 0.15 }, PHASE1 + 0.05);
      tl.to(root.querySelector('[data-sky-dusk]'), { opacity: 0, duration: 0.18 }, PHASE1 + 0.2);
      tl.fromTo(root.querySelectorAll('[data-tint]'), { opacity: 0 }, { opacity: 0.62, duration: 0.25 }, PHASE1 + 0.08);
      tl.fromTo(
        root.querySelectorAll('[data-windows]'),
        { opacity: 0 },
        { opacity: 1, duration: 0.12, stagger: 0.03 },
        PHASE1 + 0.2,
      );
      tl.fromTo(
        root.querySelector('[data-night-stars]'),
        { opacity: 0 },
        { opacity: 1, duration: 0.15 },
        PHASE1 + 0.25,
      );
      const pal = { t: 0 };
      tl.to(pal, { t: 1, duration: 0.3, onUpdate: () => applyPalette(html, pal.t) }, PHASE1 + 0.08);
      expose(tl);

      // Палитра — свойство всей страницы: при откате сцены возвращаем токены мира
      return () => applyPalette(html, 0);
    });
    return () => {};
  },

  setStatic(root) {
    const yearEl = root.querySelector<HTMLElement>('[data-year]');
    if (yearEl) yearEl.textContent = String(END);
    gsap.set(root.querySelectorAll('[data-windows]'), { opacity: 1 });
    gsap.set(root.querySelectorAll('[data-tint]'), { opacity: 0.62 });
  },

  // Анимации выключены: палитра переключается без анимации на границе сцены
  initStatic({ root }) {
    const html = document.documentElement;
    const st = ScrollTrigger.create({
      trigger: root,
      start: 'top 50%',
      end: 'max',
      onToggle: (self) => applyPalette(html, self.isActive ? 1 : 0),
    });
    return () => {
      st.kill();
      applyPalette(html, 0);
    };
  },
};
