import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin';
import { MotionPathPlugin } from 'gsap/MotionPathPlugin';
import { SplitText } from 'gsap/SplitText';
import { initScenes, type RunningScenes } from './registry';
import { createSmoothScroll, type SmoothScroll } from './lenis';
import { initChapterNav } from './chapter-nav';
import { hasFinePointer, motionEnabled, motionOffByUser, onReducedMotionChange, setMotionByUser } from './prefs';
import { isDebug, mountDebug } from './debug';
import type { Scene, SceneId } from './types';

gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin, MotionPathPlugin, SplitText);
ScrollTrigger.config({ ignoreMobileResize: true });

interface Running {
  scenes: RunningScenes;
  smooth: SmoothScroll | null;
  nav: () => void;
}

export async function boot(scenes: readonly Scene[]): Promise<void> {
  const html = document.documentElement;
  const debug = isDebug();
  if (debug) ScrollTrigger.defaults({ markers: true });

  // SplitText до загрузки шрифтов режет строки неверно
  await document.fonts.ready;

  // Хеш главы читаем до старта: навигация перезапишет адрес активной главой
  const initialHash = decodeURIComponent(location.hash.slice(1));
  let running = start(scenes, debug);
  html.classList.add('motion-ready');
  // pin-spacer'ы сдвинули разметку — возвращаемся к главе из адреса
  const target = initialHash ? document.getElementById(initialHash) : null;
  if (target) {
    const y = target.getBoundingClientRect().top + window.scrollY;
    running.smooth?.lenis.scrollTo(y, { immediate: true, force: true });
    window.scrollTo(0, y);
    ScrollTrigger.update();
  }
  const unmountDebug = debug ? mountDebug() : null;

  const restart = () => {
    const y = window.scrollY;
    const anchor = currentChapter();
    stop(running);
    running = start(scenes, debug);
    // после пересборки pin-spacer'ов возвращаемся к той же главе
    if (anchor) document.getElementById(anchor)?.scrollIntoView({ block: 'start' });
    else window.scrollTo(0, y);
    ScrollTrigger.refresh();
  };

  const toggle = document.querySelector<HTMLButtonElement>('[data-motion-toggle]');
  const syncToggle = () => toggle?.setAttribute('aria-pressed', String(!motionOffByUser()));
  syncToggle();
  toggle?.addEventListener('click', () => {
    setMotionByUser(motionOffByUser());
    syncToggle();
    restart();
  });
  onReducedMotionChange(restart);

  window.addEventListener('load', () => ScrollTrigger.refresh(), { once: true });

  if (import.meta.env.PUBLIC_TEST_HOOKS === 'true') {
    (window as unknown as { __karvon: unknown }).__karvon = {
      get scenes() {
        return [...running.scenes.timelines.keys()];
      },
      seek(id: SceneId, progress: number) {
        const tl = running.scenes.timelines.get(id);
        const st = tl?.scrollTrigger;
        if (!tl || !st) return false;
        const y = st.start + (st.end - st.start) * progress;
        running.smooth?.lenis.scrollTo(y, { immediate: true, force: true });
        window.scrollTo(0, y);
        ScrollTrigger.update();
        tl.progress(progress, false);
        return true;
      },
    };
  }
  void unmountDebug;
}

function start(scenes: readonly Scene[], debug: boolean): Running {
  const motion = motionEnabled();
  const smooth = motion && hasFinePointer() ? createSmoothScroll() : null;
  const running = initScenes(scenes, { motion, debug });
  const nav = initChapterNav(smooth?.lenis ?? null);
  ScrollTrigger.refresh();
  return { scenes: running, smooth, nav };
}

function stop(r: Running): void {
  r.nav();
  r.scenes.revert();
  r.smooth?.destroy();
  ScrollTrigger.getAll().forEach((t) => t.kill());
}

function currentChapter(): string | null {
  const a = document.querySelector<HTMLAnchorElement>('[data-chapter-link][aria-current]');
  return a?.dataset.chapterLink ?? null;
}
