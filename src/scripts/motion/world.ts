import { ScrollTrigger } from 'gsap/ScrollTrigger';

export type World = 'paper' | 'night';

const THEME: Record<World, string> = { paper: '#eee6d5', night: '#0f1636' };

/** Ставит мир на <html> и красит строку состояния браузера */
export function setWorld(world: World): void {
  const html = document.documentElement;
  if (html.dataset.world === world) return;
  html.dataset.world = world;
  document.querySelector('meta[data-theme-color]')?.setAttribute('content', THEME[world]);
}

/**
 * Мир страницы следует за главой, которая пересекает середину экрана.
 * Создаётся после сцен: их pin-spacer'ы уже учтены в позициях.
 */
export function initWorlds(): () => void {
  const triggers = [...document.querySelectorAll<HTMLElement>('main [data-world]')].map((el) =>
    ScrollTrigger.create({
      trigger: el,
      start: 'top 50%',
      end: 'bottom 50%',
      refreshPriority: -1,
      onToggle: (self) => {
        if (self.isActive) setWorld(el.dataset.world as World);
      },
    }),
  );
  return () => triggers.forEach((t) => t.kill());
}
