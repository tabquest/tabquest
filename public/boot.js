// Sets the scene before first paint so the page never flashes the wrong colour.
(function () {
  var scene = 'auto';
  try {
    scene = localStorage.getItem('tq2:scene') || 'auto';
  } catch (e) {}
  if (scene === 'auto') {
    var h = new Date().getHours();
    scene = h >= 6 && h < 17 ? 'day' : h >= 17 && h < 20 ? 'dusk' : 'night';
  }
  document.documentElement.dataset.scene = scene;
})();
