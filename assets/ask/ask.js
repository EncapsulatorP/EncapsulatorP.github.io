/* Ask the atlas — retrieval-only helper for the EncapsulatorP home page.
 *
 * What it does: ranks short passages of this site's own text (assets/ask/index.json,
 * built by tools/build_ask_index.py) against the visitor's words and shows the best
 * few, each with a link to the page section it came from.
 *
 * What it does not do: no language model, no generated wording, no requests to any
 * third party, no analytics events, no cookies, no localStorage/sessionStorage.
 * The only request is one same-origin fetch of index.json on first open. A question
 * leaves the browser only if the visitor clicks the "send as a GitHub issue" link.
 */
(function () {
  'use strict';

  var ISSUE_URL = 'https://github.com/EncapsulatorP/EncapsulatorP.github.io/issues/new';
  var MAX_RESULTS = 5;
  var PER_PAGE = 2;

  var STOP = ('a an and are as at be been but by can could did do does for from had has have how i if in ' +
    'into is it its me my of on or our so than that the their them then there these they this to was we ' +
    'were what when where which who whom why will with would you your about here also not no yes any all ' +
    'some more most other such only very just over under up out off again further once each few own same ' +
    'too s t don should now am being having doing because until while both between through during before ' +
    'after above below he she his her him us get got please tell show give find want know need like ' +
    'site page atlas encapsulatorp thing things something anything explain mean means').split(' ');
  var STOP_SET = {};
  STOP.forEach(function (w) { STOP_SET[w] = true; });

  /* Intent words: they steer ranking toward sections that carry a matching status
   * label or live in a matching room. They never add or change any text. */
  var INTENTS = {
    exact: {
      words: ['proved', 'proven', 'prove', 'proof', 'theorem', 'exact', 'established', 'rigorous', 'lemma'],
      expand: ['proof', 'theorem', 'exact', 'proved'],
      boost: function (d) { return d.kind === 'exact' ? 1.5 : (/\b(exact|proved)/i.test(d.title) ? 1.5 : 1); }
    },
    open: {
      words: ['open', 'unsolved', 'unknown', 'conjecture', 'conjectural', 'next', 'roadmap', 'future', 'todo', 'unresolved'],
      expand: ['open', 'next', 'roadmap', 'question', 'conjectural'],
      boost: function (d) {
        var m = d.kind === 'open' ? 1.5 : 1;
        if (/roadmap|decision|plan-|next/.test(d.url) || /\b(open|next|roadmap)\b/i.test(d.title)) m *= 1.3;
        return m;
      }
    },
    run: {
      words: ['run', 'rerun', 'reproduce', 'code', 'script', 'myself', 'try', 'play', 'interactive', 'compute', 'verify'],
      expand: ['run', 'script', 'check', 'interactive', 'verify', 'lab', 'reproduce'],
      boost: function (d) {
        var m = 1;
        if (/^interactive\/|recaman\/|#interactive|-lab|#validatron/.test(d.url)) m *= 1.4;
        if (d.kind === 'tooling') m *= 1.3;
        return m;
      }
    },
    start: {
      words: ['start', 'begin', 'beginner', 'introduction', 'intro', 'first', 'new', 'overview', 'basic'],
      expand: ['start', 'primer', 'guide', 'orientation', 'begin'],
      boost: function (d) { return d.url.indexOf('./') === 0 ? 1.3 : 1; }
    }
  };

  function fold(text) {
    return String(text).normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase();
  }

  /* Mirrors stem() in tools/build_ask_index.py. Keep the two in step. */
  function stem(w) {
    if (w.length > 4 && /ies$/.test(w)) return w.slice(0, -3) + 'y';
    if (w.length > 3 && /s$/.test(w) && !/(ss|us|is)$/.test(w)) return w.slice(0, -1);
    return w;
  }

  function rawWords(text) {
    return fold(text).match(/[a-z0-9]+/g) || [];
  }

  function createEngine(index) {
    var docs = index.docs || [];
    var postings = Object.create(null);     // term -> [docIndex, weightedTf, ...]
    var lengths = new Array(docs.length);
    var total = 0;

    docs.forEach(function (d, i) {
      var body = d.tokens ? d.tokens.split(' ') : [];
      var head = d.head ? d.head.split(' ') : [];
      var tf = Object.create(null);
      body.forEach(function (t) { tf[t] = (tf[t] || 0) + 1; });
      head.forEach(function (t) { tf[t] = (tf[t] || 0) + 2; });
      lengths[i] = body.length + head.length;
      total += lengths[i];
      for (var t in tf) {
        (postings[t] || (postings[t] = [])).push(i, tf[t]);
      }
    });
    var N = docs.length || 1;
    var avg = total / N || 1;
    var vocab = Object.keys(postings);

    function idf(term) {
      var p = postings[term];
      var df = p ? p.length / 2 : 0;
      return Math.log(1 + (N - df + 0.5) / (df + 0.5));
    }

    function parse(query) {
      var seen = {};
      var terms = [];          // {term, weight, core}
      var intents = [];
      var content = 0;
      // content counts distinct core terms, so a repeated word counts once
      function add(term, weight, core) {
        if (seen[term]) return;
        seen[term] = true;
        terms.push({ term: term, weight: weight, core: core });
        if (core) content++;
      }
      rawWords(query).forEach(function (w) {
        if (w.length > 24) return;
        var intentHit = null;
        for (var name in INTENTS) {
          if (INTENTS[name].words.indexOf(w) !== -1) intentHit = name;
        }
        if (intentHit) {
          if (intents.indexOf(intentHit) === -1) intents.push(intentHit);
          if (!STOP_SET[w]) add(stem(w), 0.6, false);
          return;
        }
        if (STOP_SET[w]) return;
        if (w.length < 2 && !/\d/.test(w)) return;
        var s = stem(w);
        if (postings[s]) { add(s, 1, true); return; }
        // not in the vocabulary as typed: accept a longer or shorter site word
        var near = null;
        if (s.length >= 5) {
          for (var i = 0; i < vocab.length; i++) {
            var v = vocab[i];
            if (v.length >= 5 && (v.indexOf(s) === 0 || s.indexOf(v) === 0) && Math.abs(v.length - s.length) <= 3) {
              if (!near || postings[v].length > postings[near].length) near = v;
            }
          }
        }
        if (near) add(near, 0.8, true); else add(s, 1, true);
      });
      intents.forEach(function (name) {
        INTENTS[name].expand.forEach(function (w) { add(stem(w), content ? 0.35 : 0.6, false); });
      });
      return { terms: terms, intents: intents, content: content };
    }

    /* Two passages that are nearly the same wording (page boilerplate): show one. */
    function alike(a, b) {
      var A = a.tokens.split(' '), B = {}, shared = 0, sizeB = 0;
      b.tokens.split(' ').forEach(function (t) { if (!B[t]) { B[t] = true; sizeB++; } });
      var seenA = {}, sizeA = 0;
      A.forEach(function (t) { if (!seenA[t]) { seenA[t] = true; sizeA++; if (B[t]) shared++; } });
      return shared / (sizeA + sizeB - shared || 1) > 0.7;
    }

    function search(query) {
      var q = parse(query);
      var out = { query: query, results: [], confident: false, empty: q.terms.length === 0, terms: [] };
      if (out.empty) return out;
      var k1 = 1.2, b = 0.75;
      var scores = new Float64Array(docs.length);
      var hits = new Float64Array(docs.length);   // idf mass of core terms matched
      var coreMass = 0;
      var unknown = [], known = 0;
      q.terms.forEach(function (qt) {
        var p = postings[qt.term];
        var w = idf(qt.term);
        if (!p) { if (qt.core) unknown.push(qt.term); return; }
        if (qt.core) { coreMass += w; known++; }
        for (var j = 0; j < p.length; j += 2) {
          var i = p[j], tf = p[j + 1];
          scores[i] += qt.weight * w * (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * lengths[i] / avg));
          if (qt.core) hits[i] += w;
        }
      });
      var ranked = [];
      for (var i = 0; i < docs.length; i++) {
        if (scores[i] <= 0) continue;
        var s = scores[i];
        var d = docs[i];
        for (var n = 0; n < q.intents.length; n++) s *= INTENTS[q.intents[n]].boost(d);
        // a passage that covers more of the question's own words ranks first
        var cover = coreMass > 0 ? hits[i] / coreMass : 1;
        s *= 0.4 + 0.6 * cover;
        if (d.text.length < 120) s *= 0.75;
        if (/ · Sources$/.test(d.title)) s *= 0.6;
        if (d.n === 0) s *= 1.15;
        ranked.push({ doc: d, score: s, cover: cover });
      }
      ranked.sort(function (a, b2) { return b2.score - a.score; });

      // among the leading candidates, prefer a passage whose own wording (not only
      // its heading) carries the visitor's words, so the excerpt shows the match
      var coreTerms = q.terms.filter(function (t) { return t.core && postings[t.term]; });
      if (coreTerms.length) {
        var lead = ranked.slice(0, 80);
        lead.forEach(function (item) {
          var body = ' ' + item.doc.tokens + ' ';
          var inBody = coreTerms.some(function (t) { return body.indexOf(' ' + t.term + ' ') !== -1; });
          if (!inBody) item.score *= 0.7;
        });
        lead.sort(function (a, b2) { return b2.score - a.score; });
        ranked = lead.concat(ranked.slice(80));
      }

      var perSection = {}, perPage = {}, picked = [];
      for (var r = 0; r < ranked.length && picked.length < MAX_RESULTS; r++) {
        var item = ranked[r];
        var key = item.doc.url + '|' + item.doc.title;
        var page = item.doc.url.split('#')[0];
        if (perSection[key]) continue;
        if (page !== './' && (perPage[page] || 0) >= PER_PAGE) continue;
        if (picked.length && item.score < picked[0].score * 0.35) break;
        if (picked.length && item.cover < picked[0].cover * 0.7) continue;
        if (picked.some(function (p) { return alike(p.doc, item.doc); })) continue;
        perSection[key] = true;
        perPage[page] = (perPage[page] || 0) + 1;
        picked.push(item);
      }
      out.results = picked;
      out.terms = q.terms.map(function (t) { return t.term; });
      var best = picked[0];
      // "scores well": the top passage carries at least half of the question's own words
      out.missing = unknown;   // the visitor's words that appear nowhere on the site
      out.confident = !!best && (q.content === 0 ? q.intents.length > 0 : (known > 0 && known * 2 >= q.content && best.cover >= 0.5));
      if (!out.confident) out.results = [];
      return out;
    }

    return { search: search, parse: parse, size: docs.length, sections: index.sections, pages: index.pages };
  }

  /* Node (tests): expose the engine and stop before touching the DOM. */
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = { createEngine: createEngine, stem: stem, fold: fold };
    return;
  }
  if (typeof document === 'undefined') return;

  var script = document.currentScript;
  var assetBase = script && script.src ? script.src.replace(/ask\.js(\?.*)?$/, '') : 'assets/ask/';
  var siteBase = assetBase.replace(/assets\/ask\/$/, '');
  var VERSION = '20261205-atlas';

  var STARTERS = [
    'What is proved here?',
    'Where do I start with Goldbach?',
    'What can I run myself?',
    'What is open?'
  ];

  var engine = null, loading = null, panel = null, launcher = null, input = null,
    results = null, statusLine = null, lastQuery = '';

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    if (attrs) for (var k in attrs) node.setAttribute(k, attrs[k]);
    if (text != null) node.textContent = text;
    return node;
  }

  function injectStyles() {
    if (document.querySelector('link[data-ask-atlas]')) return;
    var link = el('link', { rel: 'stylesheet', href: assetBase + 'ask.css?v=' + VERSION, 'data-ask-atlas': '' });
    document.head.appendChild(link);
  }

  function loadIndex() {
    if (engine) return Promise.resolve(engine);
    if (!loading) {
      loading = fetch(assetBase + 'index.json?v=' + VERSION, { credentials: 'omit' })
        .then(function (res) {
          if (!res.ok) throw new Error('index ' + res.status);
          return res.json();
        })
        .then(function (data) { engine = createEngine(data); return engine; })
        .catch(function (err) { loading = null; throw err; });
    }
    return loading;
  }

  function issueLink(query, label) {
    var title = 'Question: ' + query.slice(0, 120);
    var body = 'Asked from the "Ask the atlas" panel on the home page.\n\nQuestion: ' + query.slice(0, 500) +
      '\n\n(Add anything that would help: what you were looking for, or where you expected to find it.)';
    var href = ISSUE_URL + '?title=' + encodeURIComponent(title) + '&labels=question&body=' + encodeURIComponent(body);
    var a = el('a', { href: href, target: '_blank', rel: 'noopener noreferrer', 'class': 'ask-issue' }, label);
    return a;
  }

  /* Excerpt as plain text nodes, with the visitor's words wrapped in <mark>. */
  function highlighted(text, terms) {
    var set = {};
    terms.forEach(function (t) { set[t] = true; });
    var frag = document.createDocumentFragment();
    var re = /[A-Za-z0-9À-ɏ]+/g;
    var last = 0, m;
    while ((m = re.exec(text))) {
      var words = rawWords(m[0]);
      var hit = words.length === 1 && set[stem(words[0])];
      if (!hit) continue;
      if (m.index > last) frag.appendChild(document.createTextNode(text.slice(last, m.index)));
      frag.appendChild(el('mark', null, m[0]));
      last = m.index + m[0].length;
    }
    if (last < text.length) frag.appendChild(document.createTextNode(text.slice(last)));
    return frag;
  }

  function resultUrl(url) {
    return url.indexOf('./') === 0 ? siteBase + url.slice(2) : siteBase + url;
  }

  function renderResults(res) {
    results.textContent = '';
    if (res.empty) {
      statusLine.textContent = 'Type a few words about a topic: a name, a number, a method.';
      return;
    }
    if (!res.results.length) {
      statusLine.textContent = 'Not on the site yet.';
      var box = el('div', { 'class': 'ask-none' });
      box.appendChild(el('p', { 'class': 'ask-none-title' }, 'Not on the site yet'));
      box.appendChild(el('p', null, 'No section of the site matches “' + res.query + '” closely. If you would like it covered, you can send the question yourself:'));
      box.appendChild(issueLink(res.query, 'Open a prefilled GitHub issue'));
      box.appendChild(el('p', { 'class': 'ask-fine' }, 'Nothing is sent unless you choose to submit the issue on GitHub.'));
      results.appendChild(box);
      return;
    }
    statusLine.textContent = res.results.length + (res.results.length === 1 ? ' section' : ' sections') +
      ' from the site, closest first.' +
      (res.missing && res.missing.length ? ' Not on the site yet: ' + res.missing.join(', ') + '.' : '');
    var list = el('ol', { 'class': 'ask-list' });
    res.results.forEach(function (item) {
      var d = item.doc;
      var li = el('li', { 'class': 'ask-item' });
      var head = el('div', { 'class': 'ask-item-head' });
      var h = el('h3', { 'class': 'ask-item-title' });
      var a = el('a', { href: resultUrl(d.url) }, d.title);
      h.appendChild(a);
      head.appendChild(h);
      if (d.status) {
        var pill = el('span', { 'class': 'ask-status', 'data-kind': d.kind || 'other' }, d.status);
        pill.setAttribute('aria-label', 'Status on the site: ' + d.status);
        head.appendChild(pill);
      }
      li.appendChild(head);
      var p = el('p', { 'class': 'ask-excerpt' });
      p.appendChild(highlighted(d.text, res.terms));
      li.appendChild(p);
      var more = el('a', { href: resultUrl(d.url), 'class': 'ask-more' },
        'Read this section' + (d.url.indexOf('./') === 0 ? ' · Home page' : (d.page && d.page !== d.title ? ' · ' + d.page : '')));
      li.appendChild(more);
      if (d.url.indexOf('./') === 0) {
        a.addEventListener('click', close);
        more.addEventListener('click', close);
      }
      list.appendChild(li);
    });
    results.appendChild(list);
    var foot = el('p', { 'class': 'ask-fine' }, 'Looking for something else? ');
    foot.appendChild(issueLink(res.query, 'Send this question as a GitHub issue'));
    results.appendChild(foot);
  }

  function ask(query) {
    query = String(query || '').replace(/\s+/g, ' ').trim();
    lastQuery = query;
    if (!query) { renderResults({ empty: true, results: [] }); return; }
    statusLine.textContent = 'Looking through the site…';
    loadIndex().then(function (eng) {
      if (lastQuery !== query) return;
      renderResults(eng.search(query));
    }).catch(function () {
      results.textContent = '';
      statusLine.textContent = 'The site index could not be loaded just now. Please try again in a moment.';
    });
  }

  function buildPanel() {
    panel = el('section', {
      id: 'ask-atlas-panel', 'class': 'ask-panel', role: 'dialog', 'aria-modal': 'false',
      'aria-labelledby': 'ask-atlas-title', hidden: ''
    });
    var header = el('div', { 'class': 'ask-header' });
    header.appendChild(el('h2', { id: 'ask-atlas-title', 'class': 'ask-title' }, 'Ask the atlas'));
    var closeBtn = el('button', { type: 'button', 'class': 'ask-close', 'aria-label': 'Close Ask the atlas' }, '×');
    closeBtn.addEventListener('click', close);
    header.appendChild(closeBtn);
    panel.appendChild(header);

    panel.appendChild(el('p', { 'class': 'ask-intro', id: 'ask-atlas-intro' },
      'Answers are excerpts from this site’s own pages, each with a link to where it sits. ' +
      'The search runs in your browser; nothing you type is sent or stored.'));

    var form = el('form', { 'class': 'ask-form', role: 'search', 'aria-label': 'Search the site' });
    var label = el('label', { 'for': 'ask-atlas-input', 'class': 'ask-label' }, 'Your question');
    input = el('input', {
      id: 'ask-atlas-input', 'class': 'ask-input', type: 'search', autocomplete: 'off', spellcheck: 'false',
      maxlength: '200', placeholder: 'e.g. Collatz 27, Recamán, Goldbach pairs', 'aria-describedby': 'ask-atlas-intro'
    });
    var go = el('button', { type: 'submit', 'class': 'ask-go' }, 'Ask');
    form.appendChild(label);
    var row = el('div', { 'class': 'ask-row' });
    row.appendChild(input);
    row.appendChild(go);
    form.appendChild(row);
    form.addEventListener('submit', function (e) { e.preventDefault(); ask(input.value); });
    panel.appendChild(form);

    var starters = el('div', { 'class': 'ask-starters', role: 'group', 'aria-label': 'Starter questions' });
    STARTERS.forEach(function (q) {
      var b = el('button', { type: 'button', 'class': 'ask-chip' }, q);
      b.addEventListener('click', function () { input.value = q; ask(q); });
      starters.appendChild(b);
    });
    panel.appendChild(starters);

    statusLine = el('p', { 'class': 'ask-statusline', role: 'status', 'aria-live': 'polite' });
    panel.appendChild(statusLine);
    results = el('div', { 'class': 'ask-results', 'aria-label': 'Results' });
    panel.appendChild(results);

    panel.addEventListener('keydown', function (e) {
      // Esc closes this panel only; a map dialog underneath stays as it is
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
    });
    host().appendChild(panel);
  }

  /* The home page can open with its map in a modal <dialog>. A modal makes the rest
   * of the document inert, so while one is open the launcher and panel sit inside
   * it; when it closes they return to <body>. Nothing in the dialog is changed. */
  function host() {
    var dialogs = document.querySelectorAll('dialog[open]');
    for (var i = dialogs.length - 1; i >= 0; i--) {
      try { if (dialogs[i].matches(':modal')) return dialogs[i]; } catch (_) { /* older engines */ }
    }
    return document.body;
  }

  function place() {
    var h = host();
    var hadFocus = panel && panel.contains(document.activeElement);
    if (launcher && launcher.parentNode !== h) h.appendChild(launcher);
    if (panel && panel.parentNode !== h) {
      h.appendChild(panel);
      if (hadFocus && !panel.hidden) input.focus();
    }
  }

  function open() {
    if (!panel) buildPanel();
    panel.hidden = false;
    launcher.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('ask-open');
    loadIndex().catch(function () { /* reported when a question is asked */ });
    input.focus();
  }

  function close() {
    if (!panel || panel.hidden) return;
    panel.hidden = true;
    launcher.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('ask-open');
    launcher.focus();
  }

  function init() {
    if (document.getElementById('ask-atlas-launcher')) return;
    injectStyles();
    launcher = el('button', {
      id: 'ask-atlas-launcher', type: 'button', 'class': 'ask-launcher', 'aria-haspopup': 'dialog',
      'aria-expanded': 'false', 'aria-controls': 'ask-atlas-panel'
    });
    launcher.appendChild(el('span', { 'class': 'ask-launcher-mark', 'aria-hidden': 'true' }, '?'));
    launcher.appendChild(el('span', { 'class': 'ask-launcher-text' }, 'Ask the atlas'));
    launcher.addEventListener('click', function () {
      if (panel && !panel.hidden) close(); else open();
    });
    host().appendChild(launcher);
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && panel && !panel.hidden) { e.preventDefault(); close(); }
    });
    if (typeof MutationObserver === 'function') {
      new MutationObserver(place).observe(document.body, { attributes: true, attributeFilter: ['open'], subtree: true });
    }
    document.addEventListener('close', place, true);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
