/* Mounts the 3D shared-flight lab only while its panel is open and near the viewport,
   and releases the renderer when the panel is closed. */
(function () {
  'use strict';
  const panel = document.getElementById('zb-flight-panel');
  const host = document.getElementById('zb-flight-host');
  if (!panel || !host) return;
  let near = typeof IntersectionObserver === 'undefined';
  function sync() {
    if (!panel.open) {
      host.replaceChildren();
      return;
    }
    if (!near || host.firstElementChild) return;
    const frame = document.createElement('iframe');
    frame.title = 'Zeta–logistic cusp and shared Collatz flight in 3D: abc quality and the never-stopping flight';
    frame.setAttribute('sandbox', 'allow-scripts');
    frame.setAttribute('referrerpolicy', 'no-referrer');
    frame.style.width = '100%';
    frame.style.height = 'clamp(550px, 80vh, 800px)';
    frame.style.border = '1px solid #d7deeb';
    frame.style.borderRadius = '12px';
    frame.style.display = 'block';
    frame.src = 'zeta-collatz-flight-3d.html#klein';   // opens on the Klein bottle with the never-stopping flight
    host.append(frame);
  }
  if (!near) {
    new IntersectionObserver(function (entries) {
      if (entries.some(function (e) { return e.isIntersecting; })) { near = true; sync(); }
    }, { rootMargin: '300px 0px' }).observe(panel);
  }
  panel.addEventListener('toggle', sync);
  sync();
})();
