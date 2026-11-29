import { gsap } from 'gsap';
import type { Scene, SceneContext, SceneId } from './types';

export interface RunningScenes {
  timelines: Map<SceneId, gsap.core.Animation>;
  revert(): void;
}

/** Инициализирует сцены в порядке DOM — от этого зависят pin-spacing и позиции нижних сцен. */
export function initScenes(scenes: readonly Scene[], opts: { motion: boolean; debug: boolean }): RunningScenes {
  const byId = new Map(scenes.map((s) => [s.id, s]));
  const mm = gsap.matchMedia();
  const timelines = new Map<SceneId, gsap.core.Animation>();
  const cleanups: (() => void)[] = [];
  const staticCtx = gsap.context(() => {});

  for (const root of document.querySelectorAll<HTMLElement>('main [data-scene]')) {
    const id = root.dataset.scene as SceneId;
    const scene = byId.get(id);
    if (!scene) continue;
    const ctx: SceneContext = {
      root,
      mm,
      debug: opts.debug,
      expose: (tl) => timelines.set(id, tl),
    };
    try {
      if (opts.motion) {
        cleanups.push(scene.init(ctx));
      } else {
        staticCtx.add(() => scene.setStatic(root));
        if (scene.initStatic) cleanups.push(scene.initStatic(ctx));
      }
    } catch (err) {
      // Сломанная сцена не должна прятать контент: показываем финальное состояние
      console.error(`[karvon] scene ${id} failed`, err);
      staticCtx.add(() => scene.setStatic(root));
    }
  }

  return {
    timelines,
    revert() {
      cleanups.splice(0).forEach((fn) => fn());
      mm.revert();
      staticCtx.revert();
      timelines.clear();
    },
  };
}
