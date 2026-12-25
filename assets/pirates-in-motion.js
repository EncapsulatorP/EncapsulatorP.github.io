/* Dinner sphere from interactive/banquet-after-conquest.js, view 16.
   Only the shortcut 3n + 1 orbit and the sphere projection are needed here. */
(() => {
  'use strict';

  // The running walk sets longitude. Return visits select the outer shell.
  function dinnerPath(seed, steps) {
    const points = [];
    const seen = new Set([0]);
    let x = seed, walk = 0, total = 0, arrival = null;
    for (let t = 0; t <= steps; t++) {
      if (x <= 2 && arrival === null) arrival = t;
      const back = walk - x;
      const revisit = back >= 0 && seen.has(back);
      const theta = total ? 4 * Math.PI * (walk / total) : 0;
      const height = Math.tanh(0.42 * (Math.log2(x) - 4.43));
      const radius = revisit ? 1.11 : 0.89;
      const ring = radius * Math.sqrt(1 - height * height);
      points.push([ring * Math.cos(theta), radius * height, ring * Math.sin(theta), x]);
      walk = back >= 0 && !revisit ? back : walk + x;
      seen.add(walk);
      total += x;
      x = x % 2 ? (3 * x + 1) / 2 : x / 2;
    }
    return { points, arrival };
  }

  const chart = document.querySelector('.jump-chart');
  if (!chart) return;
  const canvas = chart.querySelector('#dinner-sphere');
  const ctx = canvas?.getContext('2d');
  if (!ctx) return;
  const play = chart.querySelector('#jump-play');
  const slider = chart.querySelector('#jump-step');
  const count = chart.querySelector('#jump-count');
  const counter = chart.querySelector('output');
  const limit = Number(slider.max);
  const guests = Array.from({ length: 511 }, (_, i) => dinnerPath(i + 2, limit));
  const turns = 2 * Math.PI;
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let time = slider.valueAsNumber, yaw = -0.5, pitch = 0.28;
  let width, height, scale, drag, frame, last, visible = true, playing = false;

  function render() {
    if (!width || !height) return;
    const step = Math.floor(time);
    const f = time - step;
    const cy = Math.cos(yaw), sy = Math.sin(yaw);
    const cp = Math.cos(pitch), sp = Math.sin(pitch);
    function project([x, y, z]) {
      const u = x * cy - z * sy, v = x * sy + z * cy;
      const depth = y * sp + v * cp;
      const k = scale * 3.6 / (3.6 + depth);
      return [width / 2 + k * u, height / 2 - k * (y * cp - v * sp), depth];
    }

    ctx.clearRect(0, 0, width, height);
    const cx = width / 2, mid = height / 2;
    const globe = ctx.createRadialGradient(cx - scale * .34, mid - scale * .42, 0, cx, mid, scale * 1.05);
    globe.addColorStop(0, '#ffffff');
    globe.addColorStop(.72, '#f4f6ff');
    globe.addColorStop(1, '#dee6ff');
    ctx.fillStyle = globe;
    ctx.beginPath();
    ctx.arc(cx, mid, scale * 1.041, 0, turns);
    ctx.fill();

    function circle(point, color, weight) {
      ctx.beginPath();
      for (let i = 0; i <= 96; i++) {
        const [x, y] = project(point(turns * i / 96));
        ctx.lineTo(x, y);
      }
      ctx.strokeStyle = color;
      ctx.lineWidth = weight;
      ctx.stroke();
    }
    const latitude = h => {
      const r = Math.sqrt(1 - h * h);
      return a => [r * Math.cos(a), h, r * Math.sin(a)];
    };
    for (let i = -4; i <= 4; i++) circle(latitude(i / 5), '#3256ab24', .8);
    for (let i = 0; i < 9; i++) {
      const b = i * Math.PI / 9;
      circle(a => [Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b)], '#3256ab20', .8);
    }

    // Sample every fourth trail just as in the full exhibit. Draw all 511 guests.
    const ink = ctx.createLinearGradient(cx - scale, mid - scale, cx + scale, mid + scale);
    ink.addColorStop(0, '#204fbd');
    ink.addColorStop(1, '#6937bd');
    ctx.lineWidth = 1;
    ctx.strokeStyle = ink;
    ctx.globalAlpha = .14;
    for (let i = 0; i < guests.length; i += 4) {
      ctx.beginPath();
      const path = guests[i].points;
      for (let j = 0; j <= Math.min(step, 46); j++) {
        const [x, y] = project(path[j]);
        ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    for (const n of [1, 2]) circle(latitude(Math.tanh(.42 * (Math.log2(n) - 4.43))), '#ef8c08', 2);

    let arrived = 0;
    for (const { points, arrival } of guests) {
      const a = points[step], b = points[Math.min(limit, step + 1)];
      const [x, y, z] = project([a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1]), a[2] + f * (b[2] - a[2])]);
      const seated = arrival !== null && arrival <= step;
      if (seated) arrived++;
      ctx.fillStyle = seated ? '#f58604' : z > 0 ? '#596cd6a8' : '#172d72de';
      ctx.beginPath();
      ctx.arc(x, y, 1.9 - .7 * z, 0, turns);
      ctx.fill();
    }
    if (counter.dataset.step !== String(step)) {
      counter.dataset.step = String(step);
      count.textContent = step;
      slider.value = step;
      counter.textContent = arrived + ' / ' + guests.length + ' arrived';
      slider.setAttribute('aria-valuetext', 'Step ' + step + ', ' + arrived + ' of ' + guests.length + ' reached the cycle');
    }
  }

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    scale = Math.min(width, height) * .416;
    const ratio = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    render();
  }

  function tick(now) {
    const elapsed = last ? Math.min((now - last) / 1000, .1) : 0;
    if (!last || elapsed >= .032) {
      last = now;
      time = Math.min(limit, time + elapsed * 4);
      yaw += elapsed * .18;
      render();
      if (time === limit) return setPlaying(false);
    }
    frame = requestAnimationFrame(tick);
  }
  function setPlaying(on) {
    cancelAnimationFrame(frame);
    playing = on;
    last = 0;
    play.title = on ? 'Pause orbits' : 'Play orbits';
    play.setAttribute('aria-label', play.title);
    play.querySelector('path').setAttribute('d', on ? 'M4 3H8V17H4ZM12 3H16V17H12Z' : 'M5 2 18 10 5 18Z');
    if (playing && visible && !document.hidden) frame = requestAnimationFrame(tick);
  }
  function stop() { setPlaying(false); }
  play.addEventListener('click', () => {
    if (time === limit) time = 0;
    setPlaying(!playing);
  });
  slider.addEventListener('input', () => { stop(); time = slider.valueAsNumber; render(); });
  chart.querySelector('#jump-reset').addEventListener('click', () => {
    stop(); time = 0; yaw = -.5; pitch = .28; render();
  });
  canvas.addEventListener('pointerdown', e => {
    if (!e.isPrimary || e.button !== 0) return;
    drag = { x: e.clientX, y: e.clientY, yaw, pitch };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('pointermove', e => {
    if (!drag || !canvas.hasPointerCapture(e.pointerId)) return;
    yaw = drag.yaw + (e.clientX - drag.x) * .01;
    pitch = Math.max(-1.42, Math.min(1.42, drag.pitch + (e.clientY - drag.y) * .01));
    render();
  });
  canvas.addEventListener('lostpointercapture', () => { drag = null; });
  canvas.addEventListener('keydown', e => {
    const keys = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };
    if (!Object.hasOwn(keys, e.key)) return;
    e.preventDefault();
    yaw += keys[e.key][0] * .15;
    pitch = Math.max(-1.42, Math.min(1.42, pitch + keys[e.key][1] * .15));
    render();
  });
  document.querySelector('[data-open-pirate-map]')?.addEventListener('click', stop);
  window.addEventListener('hashchange', stop);
  window.addEventListener('pagehide', stop);
  motion.addEventListener('change', () => { if (motion.matches) stop(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      setPlaying(playing);
    }).observe(chart);
  }
  canvas.hidden = false;
  chart.querySelector('.jump-controls').hidden = false;
  new ResizeObserver(resize).observe(canvas);
  resize();
  setPlaying(!motion.matches);
})();
