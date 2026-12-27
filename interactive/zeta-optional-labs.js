/* The optional lab must neither fetch nor retain a WebGL renderer while closed. */
(function () {
  'use strict';
  const panel = document.getElementById('zb-complementary-panel');
  const host = document.getElementById('zb-complementary-host');
  if (!panel || !host) return;
  function sync() {
    if (!panel.open) {
      host.replaceChildren();
      return;
    }
    if (host.firstElementChild) return;
    const frame = document.createElement('iframe');
    frame.title = 'Zeta 3D: perpendicular continuation, complementary fit and finite time sweep';
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.setAttribute('referrerpolicy', 'no-referrer');
    frame.style.width = '100%';
    frame.style.height = 'clamp(550px, 80vh, 800px)';
    frame.style.border = '1px solid #d7deeb';
    frame.style.borderRadius = '12px';
    frame.style.display = 'block';
    frame.src = 'zeta-complementary-escape.html';
    host.append(frame);
  }
  panel.addEventListener('toggle', sync);
  sync();
})();
