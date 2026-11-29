import { gsap } from 'gsap';

export function isDebug(): boolean {
  const q = new URLSearchParams(location.search);
  return q.has('debug') || (import.meta.env.DEV && !q.has('nodebug'));
}

/** FPS-метр и подписи сцен для ?debug */
export function mountDebug(): () => void {
  const box = document.createElement('div');
  box.setAttribute('aria-hidden', 'true');
  box.style.cssText =
    'position:fixed;left:8px;bottom:8px;z-index:999;padding:4px 8px;font:12px/1.4 monospace;background:#000c;color:#0f0;pointer-events:none';
  document.body.append(box);
  let frames = 0;
  let last = performance.now();
  const tick = () => {
    frames++;
    const now = performance.now();
    if (now - last >= 500) {
      box.textContent = `${Math.round((frames * 1000) / (now - last))} fps`;
      frames = 0;
      last = now;
    }
  };
  gsap.ticker.add(tick);
  const labels = [...document.querySelectorAll<HTMLElement>('[data-scene]')].map((s) => {
    const l = document.createElement('span');
    l.setAttribute('aria-hidden', 'true');
    l.textContent = `scene: ${s.dataset.scene}`;
    l.style.cssText =
      'position:absolute;left:8px;top:8px;z-index:999;font:11px monospace;background:#f0f;color:#fff;padding:2px 6px;pointer-events:none';
    s.style.position ||= 'relative';
    s.append(l);
    return l;
  });
  return () => {
    gsap.ticker.remove(tick);
    box.remove();
    labels.forEach((l) => l.remove());
  };
}
