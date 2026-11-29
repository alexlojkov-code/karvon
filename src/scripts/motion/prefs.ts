const KEY = 'karvon:motion';
const html = document.documentElement;
const reduceQuery = matchMedia('(prefers-reduced-motion: reduce)');

/** Пользователь выключил анимации кнопкой */
export function motionOffByUser(): boolean {
  return html.classList.contains('motion-off');
}

/** Полный уровень движения: не выключено кнопкой и нет prefers-reduced-motion */
export function motionEnabled(): boolean {
  return !motionOffByUser() && !reduceQuery.matches;
}

export function setMotionByUser(on: boolean): void {
  html.classList.toggle('motion-off', !on);
  try {
    if (on) localStorage.removeItem(KEY);
    else localStorage.setItem(KEY, 'off');
  } catch {
    // приватный режим: выбор просто не запомнится
  }
}

export function onReducedMotionChange(cb: () => void): () => void {
  reduceQuery.addEventListener('change', cb);
  return () => reduceQuery.removeEventListener('change', cb);
}

/** Точный указатель (мышь/трекпад) — включаем плавный скролл Lenis */
export function hasFinePointer(): boolean {
  return matchMedia('(hover: hover) and (pointer: fine)').matches;
}
