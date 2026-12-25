import type { Accent, Scene } from '@/storage/records';

type DrawnScene = Exclude<Scene, 'auto'>;

/** public/boot.js has a copy of these hours, because it runs before any module. A test keeps them equal. */
export const sceneAt = (hour: number): DrawnScene => {
  if (hour >= 6 && hour < 17) return 'day';
  return hour >= 17 && hour < 20 ? 'dusk' : 'night';
};

/** Also leaves a copy for public/boot.js, which runs before storage can be read. */
export const applyScene = (scene: Scene, accent: Accent, hour = new Date().getHours()): void => {
  const { dataset } = document.documentElement;
  dataset.scene = scene === 'auto' ? sceneAt(hour) : scene;
  if (accent === 'scene') delete dataset.accent;
  else dataset.accent = accent;
  try {
    localStorage.setItem('tq2:scene', scene);
  } catch {
    // Only a first-paint hint. The page works without it.
  }
};
