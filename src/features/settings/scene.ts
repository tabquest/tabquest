import type { Scene } from '../../storage/schema';

export const sceneAt = (hour: number): Exclude<Scene, 'auto'> =>
  hour >= 6 && hour < 17 ? 'day' : hour >= 17 && hour < 20 ? 'dusk' : 'night';

/** Also leaves a copy for public/boot.js, which runs before storage can be read. */
export const applyScene = (scene: Scene, hour: number): void => {
  document.documentElement.dataset.scene = scene === 'auto' ? sceneAt(hour) : scene;
  try {
    localStorage.setItem('tq2:scene', scene);
  } catch {
    // Only a first-paint hint. The page works without it.
  }
};
