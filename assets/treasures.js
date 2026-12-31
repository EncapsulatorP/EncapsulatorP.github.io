/* Treasures · Zolton & ChatGPT. All records and source links exist before JS. */
(() => {
  'use strict';
  const byId = id => document.getElementById(id);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const polar = (radius, fraction) => {
    const a = 2 * Math.PI * fraction;
    return [radius * Math.sin(a), -radius * Math.cos(a)].map(n => n.toFixed(2));
  };

  function drawChart() {
    // Deterministic engraving. The background lines carry no data.
    let waves = '', stars = '', state = 131;
    const random = () => (state = state * 16807 % 2147483647) / 2147483647;
    for (let i = 0; i < 59; i++) {
      const k = i * 4;
      waves += `<path d="M-20 ${300 + k} C200 ${390 + k * .6} 240 ${520 - k * .12} 520 ${461 + k} S900 ${-110 + k * 2} 1120 ${150 + k} S1350 ${470 - k * .9} 1540 ${290 + k}" stroke="#7ea6ff" opacity=".16"/>`;
    }
    for (let i = 0; i < 170; i++) {
      const x = Math.floor(random() * 1500), y = Math.floor(random() * 450);
      if (x > 120 && x < 678 && y < 410) continue;
      stars += `<circle cx="${x}" cy="${y}" r="${random() * 1.2 + .3}" opacity="${.25 + .6 * random()}"/>`;
    }
    byId('tr-sea').innerHTML = waves;
    byId('tr-stars').innerHTML = stars;

    let decoration = '';
    for (let i = 0; i < 14; i++) {
      const angle = 360 * i / 14;
      const [x, y] = polar(200, i / 14);
      decoration += `<text x="${x}" y="${+y + 4}" text-anchor="middle" fill="#ffe2a7" stroke="none" font-size="12" font-family="monospace">${i * 15 || 210}</text>`;
      decoration += `<path transform="rotate(${angle + 180 / 14})" stroke="#cab580" d="M0 -191v18"/>`;
    }
    // Intersecting circles are the ornament inside the marked counting ring.
    for (let i = 0; i < 42; i++) {
      const [x, y] = polar(99, i / 42);
      decoration += `<circle cx="${x}" cy="${y}" r="44" stroke="#89b7ff" opacity=".6"/>`;
    }
    for (let i = 0; i < 8; i++) {
      const size = i % 2 ? .55 : 1;
      const y = -212 / size;
      decoration += `<g transform="rotate(${i * 45}) scale(${size}) translate(0 ${y})" fill="url(#metal)" stroke="#ffda8c">
        <path d="M0 -28 7 0 0 -5 -7 0Z"/><path fill="#182d53" d="M0 -28 0 -5 -7 0Z"/>
        <circle r="3.4" fill="#ffdb91"/></g>`;
    }
    byId('tr-engraving').innerHTML = decoration;
    const ticks = [];
    for (let n = 1; n <= 210; n++) {
      const tick = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      tick.setAttribute('d', 'M0 -185v24');
      tick.setAttribute('transform', 'rotate(' + (n * 360 / 210) + ')');
      tick.setAttribute('class', 'tr-mark');
      byId('tr-marks').appendChild(tick);
      ticks.push(tick);
    }
    return ticks;
  }

  function wheel() {
    const ticks = drawChart(), factors = all('[data-factor]');
    const show = byId('tr-show'), answer = byId('tr-answer');
    let revealed = false;
    function paint() {
      const primes = factors.filter(f => f.getAttribute('aria-pressed') === 'true')
        .map(f => Number(f.dataset.factor));
      let count = 0;
      ticks.forEach((tick, i) => {
        const left = primes.every(p => (i + 1) % p !== 0);
        if (left) count++;
        tick.classList.toggle('left', left);
      });
      byId('tr-count').textContent = count;
      byId('wheel-desc').textContent = count + ' of 210 marks remain bright. ' +
        (revealed ? 'The square 121 survives.' : '');
      show.setAttribute('aria-pressed', String(revealed));
      show.firstElementChild.textContent = revealed ? 'Hide the square' : 'Reveal a square';
      const result = count + (count === 210 ? ' numbers left. All the filters are off.' : ' numbers left. Each gold mark survived.');
      answer.textContent = revealed ? count + ' left. 121 = 11 × 11 slips past all four filters.' : result;
      const [x, y] = polar(175, 121 / 210);
      byId('tr-example').innerHTML = revealed ? `
        <path d="M${x} ${y} L-146 158 H-217" fill="none" stroke="#ffda86" stroke-width="1.6"/>
        <circle cx="${x}" cy="${y}" r="22" fill="url(#glint)"/><circle cx="${x}" cy="${y}" r="5" fill="#fff4c4" stroke="#604627"/>
        <rect x="-235" y="139" width="68" height="37" rx="4" fill="#ffe3a2"/>
        <text x="-201" y="165" font-size="24" font-weight="bold" text-anchor="middle" fill="#162447">121</text>` : '';
    }
    factors.forEach(button => button.addEventListener('click', () => {
      button.setAttribute('aria-pressed', String(button.getAttribute('aria-pressed') !== 'true'));
      paint();
    }));
    show.addEventListener('click', () => { revealed = !revealed; paint(); });
    paint();
    show.hidden = false;
    document.querySelector('.tr-switches').hidden = false;
  }

  function directory() {
    const details = byId('interactives'), input = byId('lab-query');
    const groups = all('.lab-groups section');
    const clean = s => s.replace(/[ζΖ]/g, ' zeta ').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/moebius/g, 'mobius');
    const records = all('.lab-groups li').map(node => ({
      node, terms: clean(node.textContent + ' ' + node.dataset.alias).split(/[^a-z0-9]+/)
    }));
    function search() {
      const words = clean(input.value).split(/[^a-z0-9]+/).filter(Boolean);
      let count = 0;
      for (const {node, terms} of records) {
        node.hidden = !words.every(word => terms.some(t => t.startsWith(word)));
        if (!node.hidden) count++;
      }
      for (const group of groups) group.hidden = !group.querySelector('li:not([hidden])');
      byId('lab-count').textContent = count ? count + (count === 1 ? ' experiment' : ' experiments')
        : 'No matches. Try a shorter name or clear the search.';
    }
    input.parentElement.hidden = false;
    input.addEventListener('input', search);
    search();
    function show() {
      if (location.hash !== '#interactives') return;
      details.open = true;
      byId('labs').scrollIntoView();
    }
    document.querySelector('.tr-name a[href="#interactives"]').addEventListener('click', () => {
      details.open = true;
      input.value = '';
      search();
    });
    details.addEventListener('toggle', () => {
      if (!details.open && location.hash === '#interactives') history.replaceState(null, '', '#labs');
    });
    window.addEventListener('hashchange', show);
    window.addEventListener('load', show, {once:true});
    show();
  }

  function collection() {
    const list = byId('tr-list'), input = byId('tr-query'), order = byId('tr-order');
    const filters = all('[data-filter]'), tally = byId('tr-tally'), empty = byId('tr-empty');
    const norm = s => s.normalize('NFKD').toLowerCase().replace(/[\u0300-\u036f]/g, '')
      .replace(/ζ/g, ' zeta ').replace(/moebius/g, 'mobius').replace(/(\d)\s*([+−-])\s*(\d)/g,
        (_, a, sign, b) => a + (sign === '+' ? 'plus' : 'minus') + b);
    const words = s => norm(s).match(/[\p{L}\p{N}]+/gu) || [];
    const rows = Array.from(list.children, node => {
      const title = node.querySelector('strong').textContent;
      const parts = [node.dataset.kind, node.dataset.keywords, title, node.querySelector('.tr-description span').textContent,
        ...Array.from(node.querySelectorAll('.tr-links a, .tr-formula, .tr-sources a, .tr-evidence, .tr-byline, .tr-detail > p:not(.tr-why)'), el => el.textContent)];
      return {node, title, kinds: node.dataset.kind.split(' '), text: new Set(words(parts.join(' '))),
        files: node.querySelectorAll('.tr-sources a').length};
    });
    const sets = byId('tr-sets');
    let active = 'all';
    const titleOrder = rows.slice().sort((a,b) => a.title.localeCompare(b.title, 'en'));
    function render() {
      const query = words(input.value);
      let count = 0, files = 0;
      for (const row of rows) {
        const visible = (active === 'all' || row.kinds.includes(active)) &&
          query.every(q => row.text.has(q) || (q.length > 3 && [...row.text].some(word => word.startsWith(q))));
        row.node.hidden = !visible;
        if (visible) { count++; files += row.files; }
      }
      let prefix = '';
      for (const link of filters) {
        const selected = link.dataset.filter === active;
        if (selected) link.setAttribute('aria-current', 'true');
        else link.removeAttribute('aria-current');
        if (selected && link.closest('.tr-groups')) prefix = link.textContent + ' · ';
      }
      sets.value = prefix ? active : 'all';
      tally.textContent = prefix + count + (count === 1 ? ' topic' : ' topics') +
        (files ? ' · ' + files + ' public Lean file' + (files === 1 ? '' : 's') : '');
      empty.hidden = count !== 0;
    }
    function choose(value, scroll, clear = true) {
      active = value;
      if (clear) input.value = '';
      render();
      if (scroll) byId('collection').scrollIntoView();
    }
    function route() {
      const id = location.hash.slice(1).replace(/-title$/, '');
      const match = filters.find(link => link.dataset.filter === id);
      if (match) { choose(id, true); return; }
      const target = byId(id);
      if (target && target.classList.contains('tr-result')) {
        choose('all', false);
        target.open = true;
        target.scrollIntoView();
      } else if (!id) choose('all', false);
    }
    for (const filter of filters) {
      filter.addEventListener('click', event => {
        if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const name = filter.dataset.filter;
        if (location.hash !== '#' + name) history.pushState(null, '', '#' + name);
        const group = Boolean(filter.closest('.tr-groups'));
        choose(name, group, group);
      });
    }
    sets.addEventListener('change', () => {
      history.pushState(null, '', '#' + sets.value);
      choose(sets.value, false, false);
    });
    input.addEventListener('input', render);
    order.addEventListener('change', () => {
      for (const row of order.value === 'title' ? titleOrder : rows) list.appendChild(row.node);
    });
    empty.querySelector('button').addEventListener('click', () => {
      history.replaceState(null, '', '#all');
      choose('all', false); input.focus();
    });
    document.querySelector('.tr-fields').hidden = false;
    document.querySelector('.tr-other').hidden = false;
    if ('IntersectionObserver' in window) {
      const up = document.querySelector('.tr-up');
      new IntersectionObserver(([entry]) => {
        up.hidden = entry.isIntersecting || entry.boundingClientRect.top > 0;
      }).observe(document.querySelector('.tr-caption'));
    }
    window.addEventListener('hashchange', route);
    route();
    if (location.hash) window.addEventListener('load', route, {once: true});
  }
  directory();
  collection();
  wheel();
})();
