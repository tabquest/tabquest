import type { Accent, Scene } from '../../storage/schema';

export const sceneAt = (hour: number): Exclude<Scene, 'auto'> =>
  hour >= 6 && hour < 17 ? 'day' : hour >= 17 && hour < 20 ? 'dusk' : 'night';

/** Also leaves a copy for public/boot.js, which runs before storage can be read. */
export const applyScene = (scene: Scene, hour: number, accent: Accent): void => {
  document.documentElement.dataset.scene = scene === 'auto' ? sceneAt(hour) : scene;
  if (accent === 'scene') delete document.documentElement.dataset.accent;
  else document.documentElement.dataset.accent = accent;
  try {
    localStorage.setItem('tq2:scene', scene);
  } catch {
    // Only a first-paint hint. The page works without it.
  }
};
