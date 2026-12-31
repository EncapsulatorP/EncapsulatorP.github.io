/* The Home and Map directories share the public sitemap and the same view. */
(function () {
  'use strict';
  const siteRoot = new URL('../', document.currentScript.src);
  const directory = document.querySelector('[data-site-directory]');
  if (!directory) return;
  const query = directory.querySelector('input[type="search"]');
  const filters = directory.querySelector('[data-directory-filters]');
  const groups = directory.querySelector('[data-directory-groups]');
  const count = directory.querySelector('[data-directory-count]');
  const topLab = '/proofs/lag-13/Lag-13.html';
  const ringLab = '/proofs/water-bear-ring/Water-Bear-Ring-Pirate.html';
  const skyLab = '/proofs/zetheon-sky/Zetheon-Sky.html';
  const strips = '/interactive/logistic-mobius.html';

  const labels = new Map([
    ['rooms', 'Rooms'], ['atlas', 'Atlas'], ['interactive', 'Interactive'], ['treasure', 'Proof board & quests'],
    ['evidence', 'Evidence'], ['main', 'Site pages']
  ]);
  const titles = new Map([
    [topLab, 'Spinning top · One rim, five exits · Lag 13 at depth three'],
    ['/interactive/zeta-collatz-flight-3d.html', 'Shared Collatz flight in 3D · Klein bottle, zeta cusp and abc quality'],
    [strips, 'Logistic strips · Polygon map on a Möbius band'],
    ['/proofs/four-gate/', 'Zetheon’s first checked channel · Prime kinship · the four-gate series'],
    ['/treasure-hunt/proof-of-annoyance/', 'Prime phases near Khinchin’s constant · Pirates against the crown · Proof of Annoyance'],
    ['/', 'Home'], ['/treasures/', 'Treasures · ranked proofs, exact results and experiments'], ['/proofs/', 'Proofs · every written proof'], ['/map/', 'Site map'], ['/atlas/README.html', 'Complete atlas reader'],
    ['/interactive/', 'Interactive Tools · experiments'],
    ['/treasure-hunt/', 'Treasure Hunt · quests and proof board'], ['/treasure-hunt/quest/', 'Flying cubic quest'], ['/treasure-hunt/swallow-duels/', 'The swallow duels'],
    ['/treasure-hunt/water-bear/', 'Pirate Water Bear · Can eight legs survive the complex seas?'],
    ['/evidence/', 'Evidence index'],
    ['/atlas/proofs/alternating-towers.html', 'Alternating real towers · Picard iteration']
  ]);
  const keywords = new Map([
    [topLab, 'top13 lag13 seed 1016 two legs two leg two histories odd steps freeze frozen leg delay decoder 5 to 7 Lag13Doubling LagDepthLaw doubling 9 18 24/25'],
    [ringLab, 'WaterBearRingPirate Water Bear Wansun logistic mask period three digit 92'],
    [skyLab, 'ZetheonSky prime tape 751 lane 121 sample flight'],
    ['/interactive/riemann-hypersphere.html', 'spinning top preset lag 13 top13 Hopf height orbit needles delay embedding'],
    ['/interactive/riemann-hypersphere-deductions.html', 'spinning top proof B5b parity proof two leg proof'],
    ['/interactive/wansun.html', 'Sun Wan SunWan Wansun kernel solar fold parity fractal dark row binomial triangles'],
    [strips, 'logistic map polygons star Möbius strip q fold twist'],
    ['/interactive/zeta-collatz-flight-3d.html', 'Collatz flights never stopping flight 22 blocks halving schedule hover slope'],
    ['/interactive/trade-routes.html', 'tessellation tessellations tiling Hopf suns Hilbert curve Morton Z curve sailing routes'],
    ['/atlas/grassmannian-15/', 'five cells 5 cells broken symmetry swap 16 and 17 Golay code rule 90 rule 150'],
    ['/atlas/grassmannian.html', 'Recamán rank full width two rules phase slips rank table five cells'],
    ['/#goldbach', 'Goldbach pairs prime pairs'],
    ['/interactive/goldbach.html', 'Goldbach pairs prime pairs mirror lab'],
    ['/interactive/zeta-branching.html', 'zeta cusp inverse tree Cantor branch cut inverse sheets'],
    ['/interactive/banquet-after-conquest.html', '511 paths dinner sphere Collatz paths Burgers vortex'],
    ['/interactive/logistic.html', 'logistic swallows Navier Stokes vorticity'],
    ['/kernels/', 'kernel map kernels kernel bridge repunit flight two norms'],
    ['/treasure-hunt/proof-of-annoyance/', 'annoyed annoyance LLM irrational questions hot mermaids computing Khinchin Khintchine Shanks Wrench primes prime polarity harmonic correlation dependence independence limits Lean proof'],
    ['/treasure-hunt/water-bear/', 'tardigrade tardigrades waterbear water bear pirate Collatz zeta Mandelbrot conjugacy complex dynamics multiplier seahorse'],
    ['/proofs/', 'proof index Lean written conditional review alternating towers logistic dyadic palindrome Schanuel mixed towers Newton degrees'],
    ['/treasures/', 'Lean research index prime wheel 210 sieve exact results flagships formulas statements treasures towers Catalan twin primes Goldbach Collatz zeta Grassmannian'],
    ['/atlas/dyadic-classification.html', 'Newton degree Mahler expansion integer-valued polynomial modulo powers of two 2-adic Collatz shortcut 3n+1 3n-1 5n+1 Sun Wan research note'],
    ['/atlas/collatz-mahler.html', 'Collatz two norms Mahler polynomial degree calculator 3n+1 3n-1 5n+1 dyadic classification Lean sixth bit 6th bit five bits precision 24 to 28'],
    ['/interactive/carry-drift.html', 'p-adic valuation carry depth unit Teichmüller lift return depth Fermat quotient Wieferich Kummer Legendre multinomial tower prime digit stream control'],
    ['/interactive/proof-chambers.html', 'arithmetic Chow ring Arakelov Borcherds Fourier Petersson Green functions Hirzebruch Zagier height GIF film Omega twin primes mixed power towers Catalan beta'],
    ['/atlas/proofs/alternating-towers.html', 'Banach fixed point contraction'],
    ['/interactive/', 'Gemini Neon Prime Forms coarse-graining RG lattice Hopf detector bifurcation']
  ]);
  const previewSize = 8;
  let active = 'all';
  let routes = [];
  let pageTitles = {};

  function normalize(value) {
    return value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
      .replace(/moebius/g, 'mobius').replace(/(\d+n)\s*([+−-])\s*(\d+)/g, (_, a, sign, b) => a + (sign === '+' ? '+' : '−') + b)
      .replace(/[-‐‑–—,·]/g, ' ');
  }

  // Short words must stand alone ("rim" inside "prime" is a false hit).
  // Longer fragments still match inflections and partially typed titles.
  function matchesTerm(text, term) {
    if (!/^[a-z0-9]{2,3}$/.test(term)) return text.includes(term);
    return text.split(/[^a-z0-9]+/).includes(term);
  }

  function routeFromSitemap(location) {
    const canonical = new URL(location.textContent.trim());
    const path = canonical.pathname;
    const [, prefix] = path.split('/');
    const group = prefix === 'treasure-hunt' ? 'treasure' :
      prefix === 'recaman' || [topLab, ringLab, skyLab].includes(path) ? 'interactive' :
      labels.has(prefix) ? prefix : 'main';
    const slug = path.split('/').filter(Boolean).pop() || '';
    const title = titles.get(path) || pageTitles[path] || slug.replace(/\.html$/, '').replace(/[-_]/g, ' ')
      .replace(/\b[a-z]/g, letter => letter.toUpperCase());
    const href = new URL(path.replace(/^\/+/, ''), siteRoot).href;
    const search = normalize([title, pageTitles[path], path, labels.get(group), keywords.get(path)].join(' '));
    return { group, title, href, path, search };
  }

  function list(rows, terms) {
    const items = document.createElement('ul');
    for (const route of rows) {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = route.path === strips && terms.some(term => term.startsWith('polygon')) ?
        route.href + '#q3' : route.href;
      link.textContent = route.title;
      item.append(link);
      items.append(item);
    }
    return items;
  }

  function render() {
    const terms = normalize(query.value).trim().split(/\s+/).filter(Boolean);
    const visible = routes.filter(route => (active === 'all' || route.group === active) &&
      terms.every(term => matchesTerm(route.search, term)));
    count.textContent = visible.length + ' published ' + (visible.length === 1 ? 'route' : 'routes');
    groups.replaceChildren();
    if (!visible.length) {
      count.textContent = active === 'all' ? 'No matching routes. Try a shorter phrase.' :
        'No matching routes in ' + labels.get(active) + '. Try All or change the search.';
      const actions = document.createElement('div');
      actions.className = 'site-directory-filters';
      const reset = document.createElement('button');
      reset.type = 'button';
      reset.textContent = active === 'all' ? 'Clear search' : 'Search all sections';
      reset.addEventListener('click', () => {
        if (active === 'all') query.value = '';
        selectGroup('all');
        query.focus();
      });
      actions.append(reset);
      groups.append(actions);
      return;
    }
    for (const [key, label] of labels) {
      const matches = visible.filter(route => route.group === key);
      if (!matches.length) continue;
      if (terms.length && key === 'interactive') {
        matches.sort((a, b) => Number(b.path === topLab) - Number(a.path === topLab));
      }

      const card = document.createElement('section');
      card.className = 'site-directory-group';
      const heading = document.createElement('h3');
      heading.textContent = label;
      const limit = active === 'all' && !terms.length ? previewSize : matches.length;
      card.append(heading, list(matches.slice(0, limit), terms));

      if (matches.length > limit) {
        const more = document.createElement('details');
        const summary = document.createElement('summary');
        summary.textContent = 'Show ' + (matches.length - limit) + ' more';
        more.append(summary, list(matches.slice(limit), terms));
        card.append(more);
      }
      groups.append(card);
    }
  }

  function selectGroup(id) {
    active = id;
    for (const control of filters.children) {
      control.setAttribute('aria-pressed', String(control.dataset.group === active));
    }
    render();
  }

  function addFilter(id, label) {
    const control = document.createElement('button');
    control.type = 'button';
    control.dataset.group = id;
    control.textContent = label;
    control.setAttribute('aria-pressed', String(id === active));
    filters.append(control);
  }

  // Real page titles and the home-page rooms, generated by assets/build_sitemap.py.
  const titleData = fetch(new URL('assets/site-titles.json', siteRoot))
    .then(response => (response.ok ? response.json() : {}))
    .catch(() => ({}));

  titleData.then(data => { pageTitles = data.titles || {}; })
    .then(() => fetch(new URL('sitemap.xml', siteRoot)))
    .then(response => {
      if (!response.ok) throw new Error('Sitemap could not be loaded');
      return response.text();
    })
    .then(text => {
      const xml = new DOMParser().parseFromString(text, 'application/xml');
      routes = Array.from(xml.querySelectorAll('url > loc'), routeFromSitemap);
      return titleData.then(data => {
        const rooms = (data.rooms || []).map(room => ({
          group: 'rooms',
          title: room.title,
          href: new URL(room.path.replace(/^\/+/, ''), siteRoot).href,
          search: normalize([room.title, room.note, keywords.get(room.path), 'rooms'].join(' '))
        }));
        routes = rooms.concat(routes);
      });
    })
    .then(() => {
      if (!routes.length) throw new Error('Sitemap has no routes');
      query.closest('label').hidden = false;
      addFilter('all', 'All');
      for (const [key, label] of labels) {
        if (routes.some(route => route.group === key)) addFilter(key, label);
      }
      filters.addEventListener('click', event => {
        const selected = event.target.closest('button[data-group]');
        if (!selected) return;
        selectGroup(selected.dataset.group);
      });
      query.addEventListener('input', render);
      render();
    })
    .catch(() => {
      count.textContent = 'Search is unavailable.';
      if (groups.querySelector('a')) return; // Keep the published HTML map.
      const link = document.createElement('a');
      link.href = new URL('map/', siteRoot);
      link.textContent = 'Browse all pages';
      groups.replaceChildren(link);
    });
})();
