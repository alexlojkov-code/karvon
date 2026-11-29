import { gsap } from 'gsap';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import type { Conditions, Scene } from '../../../scripts/motion/types';
import { BREAKPOINTS } from '../../../scripts/motion/types';

export const road: Scene = {
  id: 'road',

  init({ root, mm, expose }) {
    mm.add(BREAKPOINTS, (c) => {
      const { isMobile } = c.conditions as Conditions;
      const stage = root.querySelector<HTMLElement>('[data-stage]');
      const route = root.querySelector<SVGPathElement>('#road-route');
      const caravan = root.querySelector<SVGGElement>('[data-caravan]');
      const pan = root.querySelector<HTMLElement>('[data-pan]');
      const miniDot = root.querySelector<SVGCircleElement>('[data-mini-dot]');
      const panels = gsap.utils.toArray<HTMLElement>('[data-panel]', root);
      const heart = root.querySelector<HTMLElement>('[data-heart]');
      if (!stage || !route || !caravan) return;

      gsap.set(root, { attr: { 'data-motion': 'on' } });

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: stage,
          start: 'top top',
          end: isMobile ? '+=200%' : '+=300%',
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
        },
      });

      const ROUTE = 1; // длительность прорисовки маршрута в единицах таймлайна
      tl.fromTo(route, { drawSVG: '0%' }, { drawSVG: '100%', duration: ROUTE }, 0);
      tl.to(
        caravan,
        {
          duration: ROUTE,
          motionPath: { path: route, align: route, alignOrigin: [0.5, 0.5], autoRotate: false },
        },
        0,
      );

      // Города загораются в момент, когда караван проходит их долю пути (data-at)
      for (const g of root.querySelectorAll<SVGGElement>('[data-city]')) {
        const at = Number(g.dataset.at);
        const id = g.dataset.city;
        const dot = g.querySelector('.dot');
        const label = root.querySelector(`[data-label="${id}"]`);
        const t0 = Math.max(0, at * ROUTE - 0.001);
        tl.fromTo(dot, { scale: 0, transformOrigin: '50% 50%' }, { scale: 1, duration: 0.02, ease: 'power2.out' }, t0);
        if (label) tl.fromTo(label, { opacity: 0 }, { opacity: 1, duration: 0.03 }, t0);
        if (id === 'samarkand') {
          const pulse = g.querySelector('.pulse');
          tl.fromTo(
            pulse,
            { opacity: 0.9, scale: 1, transformOrigin: '50% 50%' },
            { opacity: 0, scale: 3.2, duration: 0.12, ease: 'power2.out' },
            t0,
          );
          if (heart) tl.fromTo(heart, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.04 }, t0);
          if (heart) tl.to(heart, { autoAlpha: 0, duration: 0.04 }, t0 + 0.16);
        }
      }

      // Текстовые панели сменяются на 0–33 / 33–66 / 66–100 %, пока их читают — стоят
      panels.forEach((p, i) => {
        const a = (i / panels.length) * ROUTE;
        const b = ((i + 1) / panels.length) * ROUTE;
        if (i > 0) tl.fromTo(p, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.04 }, a);
        else gsap.set(p, { autoAlpha: 1 });
        if (i < panels.length - 1) tl.to(p, { autoAlpha: 0, duration: 0.04 }, b - 0.04);
      });

      // Мобильный: карта следует за караваном, мини-карта показывает весь путь
      if (isMobile && pan) {
        const raw = MotionPathPlugin.getRawPath(route);
        MotionPathPlugin.cacheRawPathMeasurements(raw);
        const svg = route.ownerSVGElement;
        const vb = svg?.viewBox.baseVal;
        const frame = pan.parentElement;
        const follow = { p: 0 };
        const setX = gsap.quickSetter(pan, 'x', 'px');
        const setY = gsap.quickSetter(pan, 'y', 'px');
        const update = () => {
          if (!vb || !frame) return;
          const pt = MotionPathPlugin.getPositionOnPath(raw, follow.p);
          const w = pan.offsetWidth;
          const h = pan.offsetHeight;
          const fx = (pt.x / vb.width) * w;
          const fy = (pt.y / vb.height) * h;
          const x = gsap.utils.clamp(frame.clientWidth - w, 0, frame.clientWidth / 2 - fx);
          const y = gsap.utils.clamp(frame.clientHeight - h, 0, frame.clientHeight / 2 - fy);
          setX(x);
          setY(y);
          if (miniDot) gsap.set(miniDot, { attr: { cx: pt.x, cy: pt.y } });
        };
        tl.to(follow, { p: 1, duration: ROUTE, onUpdate: update }, 0);
        update();
      }

      expose(tl);
    });
    return () => {};
  },

  // Финальное состояние уже задано разметкой: маршрут целиком, все города, панели подряд
  setStatic() {},
};
