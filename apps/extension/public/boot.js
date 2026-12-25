// Sets the scene before the first paint, so the page never flashes the wrong colour.
// Plain JavaScript on purpose: it runs as it is, before the bundle. Keep the hours equal to sceneAt() in scene.ts.
(() => {
  let scene = 'auto';
  try {
    scene = localStorage.getItem('tq2:scene') || 'auto';
  } catch {
    // Storage is blocked. The page works without this hint.
  }
  if (scene === 'auto') {
    const hour = new Date().getHours();
    if (hour >= 6 && hour < 17) scene = 'day';
    else scene = hour >= 17 && hour < 20 ? 'dusk' : 'night';
  }
  document.documentElement.dataset.scene = scene;
})();
