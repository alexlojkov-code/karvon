import { gsap } from 'gsap';
import { getLenis } from '../../../scripts/motion/lenis';
import type { Scene } from '../../../scripts/motion/types';
import { BREAKPOINTS } from '../../../scripts/motion/types';

type Tabs = { tabs: HTMLButtonElement[]; panels: HTMLElement[] };

function getTabs(root: HTMLElement): Tabs {
  return {
    tabs: [...root.querySelectorAll<HTMLButtonElement>('[role="tab"]')],
    panels: [...root.querySelectorAll<HTMLElement>('[role="tabpanel"]')],
  };
}

function select({ tabs }: Tabs, index: number, focus = false): void {
  tabs.forEach((tab, i) => {
    const on = i === index;
    tab.setAttribute('aria-selected', String(on));
    tab.tabIndex = on ? 0 : -1;
    if (on && focus) tab.focus();
  });
}

/** Стрелки, Home/End — стандартная клавиатурная модель вкладок (WAI-ARIA APG) */
function onKeys(t: Tabs, activate: (i: number) => void): (e: KeyboardEvent) => void {
  return (e) => {
    const current = t.tabs.findIndex((tab) => tab.getAttribute('aria-selected') === 'true');
    const last = t.tabs.length - 1;
    const next =
      e.key === 'ArrowRight'
        ? current === last
          ? 0
          : current + 1
        : e.key === 'ArrowLeft'
          ? current === 0
            ? last
            : current - 1
          : e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? last
              : -1;
    if (next < 0) return;
    e.preventDefault();
    select(t, next, true);
    activate(next);
  };
}

export const paper: Scene = {
  id: 'paper',

  init({ root, mm, expose }) {
    const t = getTabs(root);
    const cleanups: (() => void)[] = [];

    mm.add(BREAKPOINTS, () => {
      const stage = root.querySelector<HTMLElement>('[data-stage]');
      if (!stage || t.panels.length < 2) return;
      gsap.set(root, { attr: { 'data-motion': 'scroll' } });
      const reveals = t.panels.map((p) => p.querySelector<HTMLElement>('[data-reveal]'));

      const tl = gsap.timeline({
        defaults: { ease: 'none' },
        scrollTrigger: {
          trigger: stage,
          start: 'top top',
          end: '+=200%',
          pin: true,
          scrub: 1,
          onUpdate: (self) => {
            const i = self.progress < 0.5 ? 0 : 1;
            if (t.tabs[i]?.getAttribute('aria-selected') !== 'true') select(t, i);
          },
        },
      });
      // Первая половина — легенда, вторая — факты; текст «проявляется» сверху вниз
      tl.set(t.panels[1]!, { autoAlpha: 0 }, 0);
      tl.fromTo(
        reveals[0]!,
        { clipPath: 'inset(0% 0% 100% 0%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.3 },
        0,
      );
      tl.to(t.panels[0]!, { autoAlpha: 0, duration: 0.06 }, 0.47);
      tl.to(t.panels[1]!, { autoAlpha: 1, duration: 0.06 }, 0.5);
      tl.fromTo(
        reveals[1]!,
        { clipPath: 'inset(0% 0% 100% 0%)' },
        { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.3 },
        0.5,
      );
      tl.to({}, { duration: 0.2 }, 0.8);
      expose(tl);

      // Клик по вкладке прокручивает к нужной точке сцены
      const scrollToTab = (i: number) => {
        const st = tl.scrollTrigger;
        if (!st) return;
        const y = st.start + (st.end - st.start) * (i === 0 ? 0.3 : 0.82);
        const lenis = getLenis();
        if (lenis) lenis.scrollTo(y, { duration: 1 });
        else window.scrollTo({ top: y, behavior: 'smooth' });
      };
      const clicks = t.tabs.map((tab, i) => {
        const fn = () => {
          select(t, i);
          scrollToTab(i);
        };
        tab.addEventListener('click', fn);
        return () => tab.removeEventListener('click', fn);
      });
      const keys = onKeys(t, scrollToTab);
      t.tabs.forEach((tab) => tab.addEventListener('keydown', keys));
      cleanups.push(() => {
        clicks.forEach((off) => off());
        t.tabs.forEach((tab) => tab.removeEventListener('keydown', keys));
      });
    });

    return () => cleanups.splice(0).forEach((fn) => fn());
  },

  setStatic() {},

  // Анимации выключены: обычные вкладки, по одной версии за раз
  initStatic({ root }) {
    const t = getTabs(root);
    root.setAttribute('data-motion', 'tabs');
    const show = (i: number) => {
      select(t, i);
      t.panels.forEach((p, j) => (p.hidden = j !== i));
    };
    show(0);
    const clicks = t.tabs.map((tab, i) => {
      const fn = () => show(i);
      tab.addEventListener('click', fn);
      return () => tab.removeEventListener('click', fn);
    });
    const keys = onKeys(t, show);
    t.tabs.forEach((tab) => tab.addEventListener('keydown', keys));
    return () => {
      clicks.forEach((off) => off());
      t.tabs.forEach((tab) => tab.removeEventListener('keydown', keys));
      t.panels.forEach((p) => (p.hidden = false));
      root.removeAttribute('data-motion');
      select(t, 0);
    };
  },
};
