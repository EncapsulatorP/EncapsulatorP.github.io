/* The homepage uses the same finite sequence as the full Recamán explorer. */
(() => {
  'use strict';
  const chart = document.querySelector('.jump-chart');
  if (!chart || !window.RecamanExplorer) return;

  const slider = chart.querySelector('#jump-step');
  const limit = Number(slider.max);
  const { sequence, maximum } = window.RecamanExplorer.computeRecaman(limit + 1);
  const arcs = chart.querySelector('#jump-arcs');
  const ticks = chart.querySelector('#jump-ticks');
  const ship = chart.querySelector('#jump-ship');
  const play = chart.querySelector('#jump-play');
  const step = chart.querySelector('#jump-count');
  const equation = chart.querySelector('#jump-equation');
  const description = chart.querySelector('#jump-description');
  const x = value => 24 + 552 * value / maximum;
  let timer;

  function svg(parent, tag, attrs) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
    parent.append(el);
    return el;
  }

  // Fix the number line so that a change of step never moves an earlier arc.
  for (let i = 1; i <= limit; i++) {
    const from = x(sequence[i - 1]);
    const to = x(sequence[i]);
    const r = Math.abs(to - from) / 2;
    const sweep = (to > from) === (i % 2 === 1) ? 1 : 0;
    svg(arcs, 'path', { d: 'M' + from + ' 160 A' + r + ' ' + r + ' 0 0 ' + sweep + ' ' + to + ' 160' });
  }
  for (const value of [0, maximum]) {
    svg(ticks, 'text', { x: x(value), y: 184, 'text-anchor': 'middle' }).textContent = value;
  }

  function draw() {
    const n = slider.valueAsNumber;
    const from = sequence[n - 1];
    const to = sequence[n];
    const calculation = from + (to < from ? ' − ' : ' + ') + n + ' = ' + to;
    for (let i = 0; i < limit; i++) {
      const arc = arcs.children[i];
      arc.style.display = i < n ? '' : 'none';
      arc.classList.toggle('latest-jump', i === n - 1);
    }
    ship.setAttribute('transform', 'translate(' + x(to) + ' 160)');
    ship.removeAttribute('visibility');
    step.textContent = n;
    equation.textContent = calculation;
    description.textContent = 'Recamán’s sequence. Jump ' + n + ' moves from ' + from + ' to ' + to + '.';
    slider.setAttribute('aria-valuetext', 'Step ' + n + ' of ' + limit + ', ' + calculation);
  }

  function stop() {
    clearInterval(timer);
    timer = undefined;
    play.title = 'Play sequence';
    play.setAttribute('aria-label', play.title);
    play.querySelector('path').setAttribute('d', 'M5 2 18 10 5 18Z');
  }

  play.addEventListener('click', () => {
    if (timer !== undefined) return stop();
    if (slider.valueAsNumber === limit) {
      slider.value = slider.min;
      draw();
    }
    play.title = 'Pause sequence';
    play.setAttribute('aria-label', play.title);
    play.querySelector('path').setAttribute('d', 'M4 3H8V17H4ZM12 3H16V17H12Z');
    timer = setInterval(() => {
      slider.stepUp();
      draw();
      if (slider.valueAsNumber === limit) stop();
    }, 440);
  });
  chart.querySelector('#jump-reset').addEventListener('click', () => {
    stop();
    slider.value = slider.min;
    draw();
  });
  slider.addEventListener('input', () => { stop(); draw(); });
  document.querySelector('[data-open-pirate-map]')?.addEventListener('click', stop);
  window.addEventListener('hashchange', stop);
  window.addEventListener('pagehide', stop);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  draw();
  chart.querySelector('.jump-controls').hidden = false;
  chart.classList.add('ready');
})();
