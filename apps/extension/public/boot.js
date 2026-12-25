// Sets the colours and fonts before the first paint, so the page never flashes the wrong ones.
// Plain JavaScript on purpose: it runs as it is, before the bundle. Keep the hours equal to sceneAt() in look.ts.
(() => {
  const root = document.documentElement;
  let scene = 'auto';
  try {
    scene = localStorage.getItem('tq2:scene') || 'auto';
    const look = JSON.parse(localStorage.getItem('tq2:look') || '{}');
    Object.assign(root.dataset, look.data);
    for (const [name, value] of Object.entries(look.style || {})) root.style.setProperty(name, value);
  } catch {
    // Storage is blocked. The page works without this hint.
  }
  if (scene === 'auto') {
    const hour = new Date().getHours();
    if (hour >= 6 && hour < 17) scene = 'day';
    else scene = hour >= 17 && hour < 20 ? 'dusk' : 'night';
  }
  root.dataset.scene = scene;
})();
