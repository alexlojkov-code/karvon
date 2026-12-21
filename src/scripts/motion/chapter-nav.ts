import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type Lenis from 'lenis';

/**
 * Навигация по главам: прогресс-бар, aria-current на активной главе,
 * плавный переход по клику и хеш главы в адресе (его сохраняет переключатель языка).
 */
export function initChapterNav(lenis: Lenis | null): () => void {
  const main = document.querySelector<HTMLElement>('main');
  const bar = document.querySelector<HTMLElement>('[data-progress-bar]');
  const links = [...document.querySelectorAll<HTMLAnchorElement>('[data-chapter-link]')];
  const menu = document.querySelector<HTMLDetailsElement>('[data-chapter-menu]');
  const sections = [...document.querySelectorAll<HTMLElement>('main [data-scene]')];
  const triggers: ScrollTrigger[] = [];
  let current = '';

  const setCurrent = (id: string) => {
    if (id === current) return;
    current = id;
    document.documentElement.dataset.chapter = id;
    for (const a of links) {
      if (a.dataset.chapterLink === id) a.setAttribute('aria-current', 'location');
      else a.removeAttribute('aria-current');
    }
    const url = id === 'prologue' ? location.pathname + location.search : `#${id}`;
    history.replaceState(history.state, '', url);
  };

  if (main && bar) {
    triggers.push(
      ScrollTrigger.create({
        trigger: main,
        start: 'top top',
        end: 'bottom bottom',
        refreshPriority: -1,
        onUpdate: (self) => {
          bar.style.transform = `scaleX(${self.progress.toFixed(4)})`;
        },
      }),
    );
  }

  for (const section of sections) {
    const id = section.id;
    triggers.push(
      ScrollTrigger.create({
        trigger: section,
        start: 'top 50%',
        end: 'bottom 50%',
        refreshPriority: -1, // после pin'ов: закреплённая сцена удлиняет свою главу
        onToggle: (self) => {
          if (self.isActive) setCurrent(id);
        },
      }),
    );
  }

  const onClick = (e: MouseEvent) => {
    const a = e.currentTarget as HTMLAnchorElement;
    const id = a.dataset.chapterLink;
    const target = id ? document.getElementById(id) : null;
    if (!target) return;
    e.preventDefault();
    if (menu) menu.open = false;
    if (lenis) {
      lenis.scrollTo(target, { offset: 0, duration: 1.4 });
    } else {
      target.scrollIntoView({ block: 'start' });
    }
    history.pushState(history.state, '', `#${id}`);
    // фокус в начало главы — скринридер и клавиатура продолжают оттуда
    const heading = target.querySelector<HTMLElement>('h1, h2');
    heading?.setAttribute('tabindex', '-1');
    heading?.focus({ preventScroll: true });
  };
  links.forEach((a) => a.addEventListener('click', onClick));

  const onDocClick = (e: MouseEvent) => {
    if (menu?.open && !menu.contains(e.target as Node)) menu.open = false;
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && menu?.open) {
      menu.open = false;
      menu.querySelector('summary')?.focus();
    }
  };
  document.addEventListener('click', onDocClick);
  document.addEventListener('keydown', onKey);

  return () => {
    triggers.forEach((t) => t.kill());
    links.forEach((a) => a.removeEventListener('click', onClick));
    document.removeEventListener('click', onDocClick);
    document.removeEventListener('keydown', onKey);
  };
}
