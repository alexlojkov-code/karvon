import { ScrollTrigger } from 'gsap/ScrollTrigger';

export type World = 'paper' | 'night';

/** Линия экрана, на которой глава меняет мир страницы; на ней же выезжает заголовок */
export const WORLD_LINE = '66%';

const THEME: Record<World, string> = { paper: '#eee6d5', night: '#0f1636' };

/** Ставит мир на <html> и красит строку состояния браузера */
export function setWorld(world: World): void {
  const html = document.documentElement;
  if (html.dataset.world === world) return;
  html.dataset.world = world;
  document.querySelector('meta[data-theme-color]')?.setAttribute('content', THEME[world]);
}

/**
 * Мир страницы следует за главой, которая пересекает линию WORLD_LINE.
 * Создаётся после сцен: их pin-spacer'ы уже учтены в позициях.
 */
export function initWorlds(): () => void {
  const triggers = [...document.querySelectorAll<HTMLElement>('main [data-world]')].map((el) =>
    ScrollTrigger.create({
      trigger: el,
      start: `top ${WORLD_LINE}`,
      end: `bottom ${WORLD_LINE}`,
      refreshPriority: -1,
      onToggle: (self) => {
        if (self.isActive) setWorld(el.dataset.world as World);
      },
    }),
  );
  return () => triggers.forEach((t) => t.kill());
}
