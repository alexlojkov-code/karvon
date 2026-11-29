import { gsap } from 'gsap';
import type { Conditions, Scene } from '../../../scripts/motion/types';
import { BREAKPOINTS } from '../../../scripts/motion/types';

/** Таймлайн постройки одного здания: контур → стены → портал → купол → бирюза → плитка */
function buildTimeline(item: HTMLElement): gsap.core.Timeline {
  const q = gsap.utils.selector(item);
  const tl = gsap.timeline({ defaults: { ease: 'none' } });
  const draw = (sel: string, at: number, d: number) =>
    tl.fromTo(q(`${sel} path`), { drawSVG: '0%' }, { drawSVG: '100%', duration: d }, at);
  draw('.b-ground', 0, 0.12);
  draw('.b-walls', 0.1, 0.22);
  draw('.b-portal', 0.3, 0.25);
  draw('.b-dome-outline', 0.5, 0.22);
  tl.fromTo(q('.b-dome-fill'), { opacity: 0 }, { opacity: 1, duration: 0.15, ease: 'power2.out' }, 0.72);
  tl.fromTo(q('.b-tiles'), { opacity: 0 }, { opacity: 1, duration: 0.15, ease: 'power2.out' }, 0.82);
  const count = item.querySelector<HTMLElement>('[data-count]');
  if (count) {
    const from = Number(count.dataset.from);
    const to = Number(count.dataset.to);
    const s = { v: from };
    tl.fromTo(
      s,
      { v: from },
      {
        v: to,
        duration: 0.8,
        snap: { v: 1 },
        // Пока здание строится, тикает текущий год; по завершении — полный диапазон
        onUpdate: () => {
          count.textContent = s.v < to ? String(s.v) : `${from}–${to}`;
        },
      },
      0.1,
    );
  }
  tl.fromTo(item.querySelectorAll('.date, .name'), { opacity: 0.2 }, { opacity: 1, duration: 0.1 }, 0);
  return tl;
}

export const timur: Scene = {
  id: 'timur',

  init({ root, mm, expose }) {
    mm.add(BREAKPOINTS, (c) => {
      const { isMobile } = c.conditions as Conditions;
      const items = gsap.utils.toArray<HTMLElement>('[data-item]', root);
      const stage = root.querySelector<HTMLElement>('[data-stage]');
      if (!stage) return;

      if (isMobile) {
        // Без pin: каждое здание рисуется, пока оно во вьюпорте
        items.forEach((item, i) => {
          const tl = buildTimeline(item);
          gsap.timeline({ scrollTrigger: { trigger: item, start: 'top 80%', end: 'bottom 40%', scrub: 1 } }).add(tl);
          if (i === 0) expose(tl);
        });
        return;
      }

      gsap.set(root, { attr: { 'data-motion': 'pin' } });
      const master = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: { trigger: stage, start: 'top top', end: '+=200%', pin: true, scrub: 1 },
      });
      // Сначала Биби-Ханым, затем Гур-Эмир — в порядке постройки
      items.forEach((item, i) => master.add(buildTimeline(item), i * 0.9));
      expose(master);
    });
    return () => {};
  },

  setStatic(root) {
    for (const el of root.querySelectorAll<HTMLElement>('[data-count]'))
      el.textContent = `${el.dataset.from}–${el.dataset.to}`;
  },
};
