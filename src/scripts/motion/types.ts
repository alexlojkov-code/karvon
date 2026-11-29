/// <reference types="gsap" />

export type SceneId =
  'prologue' | 'road' | 'marakanda' | 'goods' | 'paper' | 'timur' | 'ulugbek' | 'registan' | 'epilogue';

export interface SceneContext {
  /** <section data-scene="…"> */
  root: HTMLElement;
  /** Общий matchMedia: очистка всех твинов и триггеров одним revert() */
  mm: gsap.MatchMedia;
  debug: boolean;
  /** Регистрирует главную анимацию сцены (со scrollTrigger) для тестового хука seek() */
  expose(animation: gsap.core.Animation): void;
}

export interface Scene {
  id: SceneId;
  /** Создаёт таймлайны и триггеры. Возвращает функцию очистки. */
  init(ctx: SceneContext): () => void;
  /** Мгновенно выставляет финальное состояние (анимации выключены). */
  setStatic(root: HTMLElement): void;
  /**
   * Необязательные неанимированные триггеры для режима «анимации выкл»
   * (например, смена палитры на границе Регистана).
   */
  initStatic?(ctx: SceneContext): () => void;
}

export const BREAKPOINTS = {
  isDesktop: '(min-width: 1200px)',
  isTablet: '(min-width: 768px) and (max-width: 1199px)',
  isMobile: '(max-width: 767px)',
} as const;

export type Conditions = Record<keyof typeof BREAKPOINTS, boolean>;
