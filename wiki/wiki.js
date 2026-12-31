(() => {
  'use strict';
  const by = id => document.getElementById(id);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const query = by('query');
  const topics = all('#questions a');
  const trails = all('.trail');
  const shelves = all('.shelf');
  const filters = all('#filters button');
  const rows = all('.shelf li');
  const articles = new Map(rows.filter(row => row.dataset.path).map(row => [row.dataset.path, row]));
  const graph = JSON.parse(by('connections').textContent);
  const norm = text => text.toLowerCase().normalize('NFKD').replace(/\p{M}/gu, '')
    .replace(/ζ/g, 'zeta').replace(/[._/–—-]+/g, ' ');
  const terms = new Map(rows.map(row => [row, norm([
    row.textContent, row.querySelector('a').getAttribute('href'), row.dataset.path || '',
    row.closest('.shelf').querySelector('summary').firstChild.textContent.split(' & ')[0]
  ].join(' '))]));
  let active = '';

  function addConnections(path, row) {
    const [out, incoming] = graph[path];
    if (!out.length && !incoming.length) return;
    const details = document.createElement('details');
    details.className = 'neighbors';
    const summary = document.createElement('summary');
    summary.textContent = 'Connections';
    summary.setAttribute('aria-label', 'Connections for ' + row.querySelector('a').textContent);
    details.append(summary);
    details.addEventListener('toggle', () => {
      if (!details.open || details.childElementCount > 1) return;
      for (const [label, links] of [['Links to', out], ['Linked from', incoming]]) {
        if (!links.length) continue;
        const list = document.createElement('div');
        const heading = document.createElement('b');
        heading.textContent = label;
        list.append(heading);
        for (const id of links) list.append(articles.get(id).querySelector('a').cloneNode(true));
        details.append(list);
      }
    });
    row.querySelector('div').append(details);
  }

  function showTrail(id) {
    const selected = trails.find(article => article.id === id) || trails[0];
    for (const article of trails) article.hidden = article !== selected;
    for (const topic of topics) {
      if (topic.hash === '#' + selected.id) topic.setAttribute('aria-current', 'true');
      else topic.removeAttribute('aria-current');
    }
  }

  function update() {
    const words = norm(query.value).trim().split(/\s+/).filter(Boolean);
    const searching = Boolean(words.length || active);
    document.querySelector('.journeys').hidden = searching;
    document.querySelector('.kit').hidden = searching;
    for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.filter === active));
    let total = 0;
    for (const shelf of shelves) {
      let count = 0;
      for (const row of shelf.querySelectorAll('li')) {
        const match = active === 'rare' ? Number(row.dataset.in) <= 2 : !active || row.dataset.kind === active;
        row.hidden = !match || !words.every(word => terms.get(row).includes(word));
        if (!row.hidden) count++;
      }
      shelf.hidden = !count;
      shelf.querySelector('summary span').textContent = String(count);
      shelf.open = searching && count > 0;
      total += count;
    }
    by('empty').hidden = total > 0;
    by('count').textContent = searching ? total + (total === 1 ? ' match' : ' matches') : '';
    by('library-title').textContent = searching ? 'Search results' : 'Topic index';
  }

  function storeFilter() {
    const url = new URL(location.href);
    for (const [key, value] of [['q', query.value], ['show', active]]) {
      if (value) url.searchParams.set(key, value);
      else url.searchParams.delete(key);
    }
    if (shelves.some(shelf => '#' + shelf.id === url.hash)) url.hash = '';
    history.replaceState(null, '', url);
    update();
  }

  function clearFilter() {
    query.value = active = '';
    storeFilter();
    query.focus();
  }

  function restore() {
    const params = new URLSearchParams(location.search);
    const id = location.hash.slice(1);
    const target = shelves.find(shelf => shelf.id === id);
    query.value = params.get('q') || '';
    active = filters.find(b => b.dataset.filter === params.get('show'))?.dataset.filter || '';
    const related = id.startsWith('shelf-') ? id.slice(6) : id;
    showTrail(related);
    update();
    if (id === 'ranking') {
      by('ranking').open = true;
      by('ranking').scrollIntoView();
    }
    if (target && !target.hidden) {
      target.open = true;
      target.scrollIntoView();
    }
  }

  for (const [path, row] of articles) addConnections(path, row);
  for (const topic of topics) topic.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (location.hash !== topic.hash) history.pushState(null, '', topic.hash);
    showTrail(topic.hash.slice(1));
    const panel = by(topic.hash.slice(1));
    if (matchMedia('(max-width: 760px)').matches) panel.scrollIntoView({block: 'nearest'});
  });
  query.addEventListener('input', storeFilter);
  by('clear').addEventListener('click', clearFilter);
  by('empty').querySelector('button').addEventListener('click', clearFilter);
  for (const button of filters) button.addEventListener('click', () => {
    active = active === button.dataset.filter ? '' : button.dataset.filter;
    storeFilter();
  });
  document.querySelector('.shortcuts').addEventListener('click', event => {
    if (['#repositories', '#archive', '#library'].includes(event.target.hash)) {
      query.value = active = '';
      storeFilter();
      if (event.target.hash !== '#library') by(event.target.hash.slice(1)).open = true;
    }
  });
  window.addEventListener('popstate', restore);
  restore();
  by('tools').hidden = false;
})();
