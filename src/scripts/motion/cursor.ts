import { gsap } from 'gsap';

/**
 * Золотая звезда вместо системного курсора: крутится от скорости движения, за ней тянется
 * хвост песчинок. Над ссылками и кнопками звезда крупнеет, над [data-cursor] вокруг неё
 * раскрывается вращающаяся печать с подписью. Возвращает функцию отключения.
 */
export function initCursor(): () => void {
  const root = document.querySelector<HTMLElement>('[data-cursor-root]');
  const star = root?.querySelector<HTMLElement>('[data-cursor-star]');
  const seal = root?.querySelector<HTMLElement>('[data-cursor-seal]');
  const label = root?.querySelector<SVGTextPathElement>('[data-cursor-label]');
  if (!root || !star || !seal || !label) return () => {};
  const html = document.documentElement;
  const grains = [...root.querySelectorAll<HTMLElement>('[data-grain]')];

  const ctx = gsap.context(() => {
    const follow = (el: HTMLElement, duration: number) => ({
      x: gsap.quickTo(el, 'x', { duration, ease: 'power3' }),
      y: gsap.quickTo(el, 'y', { duration, ease: 'power3' }),
    });
    const sx = follow(star, 0.12);
    const se = follow(seal, 0.3);
    const tail = grains.map((g, i) => follow(g, 0.2 + i * 0.07));
    const spinTo = gsap.quickTo(star, 'rotation', { duration: 0.7, ease: 'power3.out' });
    const sealSpin = gsap.to(seal.querySelector('svg'), {
      rotation: 360,
      duration: 12,
      ease: 'none',
      repeat: -1,
      paused: true,
    });
    gsap.set(root, { autoAlpha: 0 });

    let angle = 0;
    let lx = 0;
    let ly = 0;
    let shown = false;
    let mode: 'idle' | 'link' | 'seal' = 'idle';

    const setMode = (next: typeof mode, word = '') => {
      if (next === mode) return;
      mode = next;
      if (next === 'seal') {
        const w = word.toUpperCase();
        label.textContent = `${w} ✦ ${w} ✦ ${w} ✦ `;
        sealSpin.play();
      }
      gsap.to(seal, {
        scale: next === 'seal' ? 1 : 0.3,
        opacity: next === 'seal' ? 1 : 0,
        duration: next === 'seal' ? 0.55 : 0.3,
        ease: next === 'seal' ? 'expo.out' : 'power3.in',
        onComplete: () => {
          if (mode !== 'seal') sealSpin.pause();
        },
      });
      gsap.to(star, { scale: next === 'idle' ? 1 : 1.45, duration: 0.4, ease: 'expo.out' });
      gsap.to(grains, { opacity: next === 'idle' ? (i: number) => 0.95 - i * 0.12 : 0, duration: 0.25 });
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return;
      if (!shown) {
        shown = true;
        gsap.set([star, seal, ...grains], { x: e.clientX, y: e.clientY });
        gsap.to(root, { autoAlpha: 1, duration: 0.2 });
      }
      const speed = Math.hypot(e.clientX - lx, e.clientY - ly);
      lx = e.clientX;
      ly = e.clientY;
      // чем быстрее движение, тем быстрее оборот; направление — по горизонтали
      angle += Math.min(speed, 80) * 0.9 * (e.movementX < 0 ? -1 : 1);
      spinTo(angle);
      sx.x(e.clientX);
      sx.y(e.clientY);
      se.x(e.clientX);
      se.y(e.clientY);
      for (const t of tail) {
        t.x(e.clientX);
        t.y(e.clientY);
      }
    };
    const onOver = (e: PointerEvent) => {
      const el = e.target instanceof Element ? e.target : null;
      const sealEl = el?.closest<HTMLElement>('[data-cursor]');
      if (sealEl) return setMode('seal', sealEl.dataset.cursor ?? '');
      if (el?.closest('a, button, summary, [role="tab"], [tabindex="0"]')) return setMode('link');
      setMode('idle');
    };
    const onDown = () => gsap.to(star, { scale: mode === 'idle' ? 0.72 : 1.1, duration: 0.12, ease: 'power2.out' });
    const onUp = () => gsap.to(star, { scale: mode === 'idle' ? 1 : 1.45, duration: 0.4, ease: 'back.out(3)' });
    const onLeave = () => {
      shown = false;
      gsap.to(root, { autoAlpha: 0, duration: 0.2 });
    };

    addEventListener('pointermove', onMove, { passive: true });
    addEventListener('pointerover', onOver, { passive: true });
    addEventListener('pointerdown', onDown, { passive: true });
    addEventListener('pointerup', onUp, { passive: true });
    html.addEventListener('pointerleave', onLeave);
    html.classList.add('has-cursor');

    return () => {
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerover', onOver);
      removeEventListener('pointerdown', onDown);
      removeEventListener('pointerup', onUp);
      html.removeEventListener('pointerleave', onLeave);
      html.classList.remove('has-cursor');
    };
  });
  return () => ctx.revert();
}
