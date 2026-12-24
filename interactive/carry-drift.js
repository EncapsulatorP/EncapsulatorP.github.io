/* Carry drift lab: interface. All arithmetic lives in carry-drift-math.js. */
(function () {
  'use strict';
  const M = window.CarryDrift;
  if (!M) return;
  const $ = id => document.getElementById(id);
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const INK = '#141733', BLUE = '#4332ab', ORANGE = '#fc7b28', GOLD = '#ffdc58', HAIR = '#dcdfec', MUTED = '#555a75';
  const SITE = [0, 2, 2, 0, 0, 0, 0, 0];
  const state = { p: 3, digits: SITE.slice(), streams: null, tower: null, playing: null };
  const reduced = window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  const depthText = d => d === Infinity ? '∞' : String(d);
  const fmt = (x, n = 4) => x.toFixed(n);
  const sup = n => String(n).split('').map(c => '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]).join('');

  /* ---------- base ---------- */
  function drawBases() {
    const host = $('bases'); host.replaceChildren();
    for (const p of M.BASES) {
      const b = el('button', '', String(p)); b.type = 'button';
      b.setAttribute('aria-pressed', String(p === state.p));
      b.addEventListener('click', () => setBase(p));
      host.append(b);
    }
  }
  function setBase(p) {
    state.p = p; state.digits = state.digits.map(d => d % p);
    if (state.digits.every(d => d === 0)) state.digits[0] = 1;
    state.streams = null; state.land = null; state.tower = null;
    drawBases(); drawPacket(); drawLandscape(); clearStreams(); drawTower();
  }

  /* ---------- 01 packet ---------- */
  function drawPacket() {
    const p = state.p, d = state.digits, row = $('digit-row'); row.replaceChildren();
    d.forEach((x, i) => {
      const b = el('button', x === 0 ? 'is-zero' : ''); b.type = 'button';
      b.append(document.createTextNode(String(x)), el('small', '', 'p' + sup(i)));
      b.setAttribute('aria-label', 'Digit at place p to the ' + i + ': ' + x);
      b.addEventListener('click', () => { d[i] = (d[i] + 1) % p; drawPacket(); row.children[i].focus(); });
      row.append(b);
    });
    const metrics = $('packet-metrics'), match = $('match'); metrics.replaceChildren(); match.replaceChildren();
    const t = M.packet(d, p);
    if (t.zero) {
      $('packet-sentence').textContent = 'The zero packet has no finite carry depth and no unit. Raise any digit.';
      $('packet-check').textContent = ''; return;
    }
    const W = M.valueOf(d, p), unit = M.unitDigits(d, p), U = M.valueOf(unit, p);
    const labelText = p === 2 ? (t.label === 1 ? '+1' : '−1') : String(t.label);
    const add = (name, value, hot) => { const box = el('div', hot ? 'hot' : ''); const dd = el('dd', String(value).length > 9 ? 'long' : '', value); box.append(el('dt', '', name), dd); metrics.append(box); };
    add('Packet W', W.toString()); add('Carry depth r', String(t.r)); add('Unit U', U.toString());
    add(p === 2 ? 'Branch' : 'Unit class', labelText); add('Return depth Δ', depthText(t.delta), true);
    // digit rows: unit above its lift
    const lift = M.lifts(p)[t.label], shown = Math.min(M.DEPTH, Math.max(unit.length, t.delta === Infinity ? unit.length : t.delta + 1) + 2);
    const table = el('table'), rows = [['Unit U', i => i < unit.length ? unit[i] : 0], ['Lift ω', i => lift[i]]];
    rows.forEach(([name, at], which) => {
      const tr = el('tr'); tr.append(el('th', '', name));
      for (let i = 0; i < shown; i++) {
        const same = i < t.delta, split = i === t.delta;
        const td = el('td', same ? 'same' : split ? 'split' : '', String(at(i)));
        if (which === 0 && i >= unit.length && !same && !split) td.className = 'pad';
        tr.append(td);
      }
      table.append(tr);
    });
    const places = el('tr'); places.append(el('th', '', 'Place'));
    for (let i = 0; i < shown; i++) places.append(el('td', 'place', 'p' + sup(i)));
    table.append(places); match.append(table);
    const liftName = p === 2 ? labelText : 'the lift above ' + labelText;
    $('packet-sentence').textContent = t.delta === Infinity
      ? 'The unit is exactly 1, which is itself a root of unity. Every digit agrees, so Δ is infinite.'
      : 'The unit ' + U + ' shares ' + t.delta + ' low digit' + (t.delta === 1 ? '' : 's') + ' with ' + liftName + ', then they part. So Δ = ' + t.delta + '.';
    let check = '';
    if (t.delta !== Infinity) {
      const bp = BigInt(p), big = p === 2 ? (t.label === 1 ? U - 1n : U + 1n) : U ** BigInt(p - 1) - 1n;
      const cof = big / bp ** BigInt(t.delta), left = p === 2 ? 'U ' + (t.label === 1 ? '− 1' : '+ 1') : 'U' + sup(p - 1) + ' − 1';
      const shownValue = big.toString().length <= 30 ? big.toString() + ' = ' : '';
      check = 'Check by powers: ' + left + ' = ' + shownValue + p + sup(t.delta) + ' × ' + (cof.toString().length <= 30 ? cof.toString() : 'a number with ' + cof.toString().length + ' digits') + ', and the cofactor is not divisible by ' + p + '.';
      if (p !== 2) check += ' Fermat quotient q ≡ ' + (((U ** BigInt(p - 1) - 1n) / bp) % bp) + ' (mod ' + p + ').';
    }
    $('packet-check').textContent = check;
  }
  function randomPacket() { const p = state.p; state.digits = state.digits.map(() => Math.floor(Math.random() * p)); if (state.digits.every(d => d === 0)) state.digits[0] = 1; drawPacket(); }
  function deepReturn() {
    const p = state.p, n = state.digits.length;
    const label = p === 2 ? (Math.random() < .5 ? 1 : -1) : 1 + Math.floor(Math.random() * (p - 1));
    const lift = M.lifts(p)[label], keep = 4 + Math.floor(Math.random() * 3);
    state.digits = Array.from({ length: n }, (_, i) => i < keep ? lift[i] : i === keep ? (lift[i] + 1) % p : 0);
    drawPacket();
  }
  function deepCarry() { const p = state.p, n = state.digits.length, z = 3 + Math.floor(Math.random() * 3); state.digits = Array.from({ length: n }, (_, i) => i < z ? 0 : i === z ? 1 + Math.floor(Math.random() * (p - 1)) : Math.floor(Math.random() * p)); drawPacket(); }

  /* ---------- streams (shared) ---------- */
  function streamsFor(count, slot = 'streams') {
    const have = state[slot];
    if (!have || have.count !== count || have.p !== state.p) state[slot] = { p: state.p, count, ...M.streams(state.p, count) };
    return state[slot];
  }

  /* ---------- 02 landscape ---------- */
  const COLS = 96, ROWS = 10, CAP = 6;
  const PLATE = '#12132b', SOFT = '#c9cbe6', DIM = '#8a8db5';
  function shade(v) {            // depth 1..6 -> colour on the dark plate
    return ['#2a2b55', '#3f3d86', '#7a6fe0', '#b3a8ff', '#ff9d5c', ORANGE, GOLD][Math.max(0, Math.min(6, v))];
  }
  function drawLandscape() {
    const p = state.p, s = streamsFor(120, 'land')[$('land-stream').value], mode = $('land-height').value;
    const n0 = +$('land-n').value, L0 = +$('land-l').value;
    $('land-n-out').textContent = n0; $('land-l-out').textContent = L0;
    const c = $('land-canvas'), g = c.getContext('2d'), Wd = c.width, Hd = c.height;
    g.fillStyle = PLATE; g.fillRect(0, 0, Wd, Hd);
    const cw = 12.6, dx = 7.2, dy = 33, x0 = 124, yFront = Hd - 70, unitH = 23;
    g.textBaseline = 'middle';
    for (let L = ROWS; L >= 1; L--) {
      const ox = x0 + (L - 1) * dx, oy = yFront - (L - 1) * dy;
      g.font = (L === L0 ? '700' : '600') + ' 19px ui-monospace,Consolas,monospace';
      g.fillStyle = L === L0 ? GOLD : DIM; g.textAlign = 'right';
      g.fillText('L=' + L, ox - 12, oy - 7);
      for (let n = 0; n < COLS; n++) {
        const t = M.packet(s, p, n, L), x = ox + n * cw, on = n === n0 && L === L0;
        let h = 2;
        if (t.zero) { g.fillStyle = '#24264a'; g.fillRect(x, oy - h, cw - 2.2, h); }
        else {
          const raw = mode === 'r' ? t.r : t.delta, endless = raw === Infinity, v = Math.min(raw, CAP);
          h = 4 + (endless ? CAP : v) * unitH;
          if (endless) {           // the unit is exactly 1: every digit agrees
            g.fillStyle = 'rgba(255,220,88,.13)'; g.fillRect(x, oy - h, cw - 2.2, h);
            g.strokeStyle = 'rgba(255,220,88,.75)'; g.lineWidth = 1; g.strokeRect(x + .5, oy - h + .5, cw - 3.2, h - 1);
          } else {
            g.fillStyle = shade(mode === 'r' ? (v > 0 ? v + 1 : 0) : v); g.fillRect(x, oy - h, cw - 2.2, h);
            g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(x + cw - 3.6, oy - h + 2, 1.4, h - 2);
          }
        }
        if (on) { g.strokeStyle = '#fff'; g.lineWidth = 3; g.strokeRect(x - 2.5, oy - h - 2.5, cw + 2.8, h + 5); }
      }
    }
    const gx = x0 + (L0 - 1) * dx + n0 * cw + cw / 2 - 1;
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.5; g.setLineDash([5, 5]);
    g.beginPath(); g.moveTo(gx, yFront - (L0 - 1) * dy + 6); g.lineTo(gx, Hd - 36); g.stroke(); g.setLineDash([]);
    g.fillStyle = '#fff'; g.textAlign = 'center'; g.font = '700 20px ui-monospace,Consolas,monospace';
    g.fillText('n=' + n0, gx, Hd - 20);
    g.font = '600 13px ui-monospace,Consolas,monospace';
    for (let n = 0; n < COLS; n++) {
      g.fillStyle = n >= n0 && n < n0 + L0 ? GOLD : '#6f729c';
      g.fillText(String(s[n]), x0 + n * cw + cw / 2 - 1, yFront + 17);
    }
    // legend
    g.textAlign = 'left'; g.font = '600 16px ui-monospace,Consolas,monospace';
    let lx = x0;
    for (let v = mode === 'r' ? 0 : (p === 2 ? 2 : 1); v <= CAP; v++) {
      g.fillStyle = shade(mode === 'r' ? (v > 0 ? v + 1 : 0) : v); g.fillRect(lx, 26, 18, 18);
      g.fillStyle = SOFT; g.fillText((mode === 'r' ? 'r=' : 'Δ=') + v + (v === CAP ? '+' : ''), lx + 25, 36); lx += 92;
    }
    if (mode !== 'r') { g.strokeStyle = 'rgba(255,220,88,.8)'; g.strokeRect(lx + .5, 26.5, 17, 17); g.fillStyle = SOFT; g.fillText('unit = 1, Δ = ∞', lx + 25, 36); }
    const t = M.packet(s, p, n0, L0), win = s.slice(n0, n0 + L0);
    $('land-readout').textContent = t.zero
      ? 'Window at n = ' + n0 + ', L = ' + L0 + ': digits ' + win.join(' ') + ' form the zero packet.'
      : 'Window at n = ' + n0 + ', L = ' + L0 + ': digits ' + win.join(' ') + ' give W = ' + M.valueOf(win, p) + ', carry depth r = ' + t.r + ', ' + (p === 2 ? 'branch ' + (t.label === 1 ? '+1' : '−1') : 'unit class ' + t.label) + ', return depth Δ = ' + depthText(t.delta) + '.';
    $('land-key').textContent = 'Heights are capped at ' + CAP + ' for drawing; the readout gives the exact value. A flat tile is a zero packet. A hollow gold column is a window whose unit is exactly 1. The digits of the stream run under the front row, with the chosen window in gold.';
  }
  function togglePlay() {
    const b = $('land-play');
    if (state.playing) { clearInterval(state.playing); state.playing = null; b.textContent = 'Play'; return; }
    b.textContent = 'Pause';
    state.playing = setInterval(() => { const s = $('land-n'); s.value = (+s.value + 1) % COLS; drawLandscape(); }, reduced ? 900 : 170);
  }

  /* ---------- 03 streams ---------- */
  function clearStreams() {
    $('str-drift').replaceChildren(); $('str-carry').replaceChildren(); $('str-sentence').textContent = '';
    $('str-status').textContent = 'Press Measure to count the windows for base ' + state.p + '.';
    $('str-l-out').textContent = $('str-l').value;
  }
  function buildTable(host, caption, keys, lawFn, rows, pick) {
    host.replaceChildren(); host.append(el('caption', '', caption));
    const head = el('tr'); ['Depth', 'Exact law', 'Uniform digits', 'Same length', 'Same class nearby', 'Primes', 'Primes − same class', 'In standard errors'].forEach(h => { const th = el('th', '', h); th.scope = 'col'; head.append(th); });
    host.append(head); let worst = { z: 0 };
    for (const k of keys) {
      const tr = el('tr'); tr.append(el('td', '', String(k)));
      const law = lawFn(k), cell = (cls, v) => { const td = el('td', cls, fmt(v)); const bar = el('i'); bar.style.width = Math.max(1, Math.round(v * 100)) + '%'; td.append(bar); tr.append(td); };
      cell('law', law);
      const f = {};
      for (const name of ['uniform', 'sameLength', 'sameClass', 'prime']) { f[name] = pick(rows[name], k) / rows[name].windows; cell(name === 'prime' ? 'prime' : '', f[name]); }
      const diff = f.prime - f.sameClass;
      const se = Math.sqrt(f.prime * (1 - f.prime) / rows.prime.windows + f.sameClass * (1 - f.sameClass) / rows.sameClass.windows);
      const z = se > 0 ? diff / se : 0;
      tr.append(el('td', 'res', (diff >= 0 ? '+' : '−') + fmt(Math.abs(diff))), el('td', 'res' + (Math.abs(z) >= 3 ? ' far' : ''), (z >= 0 ? '+' : '−') + Math.abs(z).toFixed(1)));
      if (Math.abs(z) > Math.abs(worst.z)) worst = { z, k, diff };
      host.append(tr);
    }
    return worst;
  }
  function measure() {
    const p = state.p, L = +$('str-l').value, count = +$('str-count').value;
    $('str-status').textContent = 'Counting…';
    setTimeout(() => {
      if (state.p !== p) return;               // the base changed while this was waiting
      const s = streamsFor(count), rows = {}, law = M.lawWindow(p, L, 6);
      const cut = s.prime.length;
      for (const name of ['uniform', 'sameLength', 'sameClass', 'prime']) rows[name] = M.scan(s[name], L, p, 6);
      const first = p === 2 ? 2 : 1, dKeys = [0, 1, 2, 3, 4].map(i => first + i);
      const wd = buildTable($('str-drift'), 'Return depth Δ', dKeys, k => law.drift[k], rows, (r, k) => r.drift[k]);
      const wc = buildTable($('str-carry'), 'Carry depth r', [0, 1, 2, 3, 4].filter(k => k < L), k => law.carry[k], rows, (r, k) => r.carry[k]);
      $('str-status').textContent = 'Base ' + p + ', L = ' + L + ': ' + cut.toLocaleString('en') + ' digits from the first ' + count.toLocaleString('en') + ' primes, ' + rows.prime.windows.toLocaleString('en') + ' nonzero windows (' + rows.prime.zero.toLocaleString('en') + ' zero packets left out).';
      const gap = (law.drift[first] - rows.prime.drift[first] / rows.prime.windows);
      $('str-sentence').textContent = 'Against the exact law for uniform windows of this length the prime stream sits ' + fmt(Math.abs(gap)) + (gap < 0 ? ' above' : ' below') + ' at Δ = ' + first + '. The same-class control sits within ' + fmt(Math.abs(Math.abs(wd.z) >= Math.abs(wc.z) ? wd.diff : wc.diff)) + ' of the primes at the row furthest from it, which is ' + Math.max(Math.abs(wd.z), Math.abs(wc.z)).toFixed(1) + ' nominal standard errors.';
    }, 30);
  }

  /* ---------- 04 tower ---------- */
  function towerRows() {
    const p = state.p === 2 ? 3 : state.p;
    if (!state.tower || state.tower.p !== p) state.tower = { p, rows: M.tower(p, 400) };
    return state.tower;
  }
  function drawTower() {
    const { p, rows } = towerRows(), n = +$('tow-n').value, row = rows[n - 1];
    $('tower-note').hidden = state.p !== 2;
    $('tow-n-out').textContent = n; $('tow-sub').textContent = n;
    const metrics = $('tow-metrics'); metrics.replaceChildren();
    const add = (name, value, hot) => { const box = el('div', hot ? 'hot' : ''); box.append(el('dt', '', name), el('dd', '', value)); metrics.append(box); };
    add('Base', String(p)); add('Carry depth r', String(row.r)); add('Unit class', String(row.unitClass)); add('Return depth Δ', depthText(row.delta), true);
    const S = d => d.reduce((a, b) => a + b, 0), hi = d => d.slice().reverse().join(p > 9 ? ' ' : '');
    $('tow-carry').textContent = 'Digits in base ' + p + ': 6n = ' + hi(row.digits6) + ', 3n = ' + hi(row.digits3) + ', n = ' + hi(row.digits1) + '. Carries: (' + S(row.digits3) + ' + 3·' + S(row.digits1) + ' − ' + S(row.digits6) + ') / ' + (p - 1) + ' = ' + row.carries + ', and the direct count of factors is ' + row.r + '.';
    $('tow-unit').textContent = 'Digit factorials with sign (−1)' + sup(row.r) + ' predict unit class ' + row.predicted + '; dividing the full number gives ' + row.unitClass + '.';
    const c = $('tow-canvas'), g = c.getContext('2d'), Wd = c.width, Hd = c.height;
    g.fillStyle = PLATE; g.fillRect(0, 0, Wd, Hd);
    const left = 84, right = 30, base = Hd - 50, top = 190, span = Wd - left - right, step = span / rows.length;
    const maxR = Math.max(...rows.map(r => r.r)), sr = (base - top) / Math.max(1, maxR), sd = 24, dTop = 30;
    g.textBaseline = 'middle'; g.font = '600 17px ui-monospace,Consolas,monospace';
    g.strokeStyle = '#34366a'; g.lineWidth = 1;
    for (let d = 1; d <= 6; d++) { const y = dTop + (6 - d) * sd; g.beginPath(); g.moveTo(left, y + .5); g.lineTo(Wd - right, y + .5); g.stroke(); g.fillStyle = DIM; g.textAlign = 'right'; g.fillText('Δ=' + d + (d === 6 ? '+' : ''), left - 10, y); }
    g.beginPath(); g.moveTo(left, base + .5); g.lineTo(Wd - right, base + .5); g.stroke();
    g.fillStyle = DIM; g.fillText('r=' + maxR, left - 10, base - maxR * sr); g.fillText('r=0', left - 10, base);
    g.textAlign = 'center';
    for (let t = 50; t <= rows.length; t += 50) g.fillText('n=' + t, Math.min(Wd - right - 26, left + (t - .5) * step), base + 26);
    rows.forEach((r, i) => { g.fillStyle = r.n === n ? '#fff' : '#7a6fe0'; g.fillRect(left + i * step, base - r.r * sr, Math.max(1.4, step - .9), r.r * sr); });
    rows.forEach((r, i) => {
      const d = Math.min(r.delta, 6);
      g.fillStyle = d >= 4 ? GOLD : ORANGE; g.beginPath(); g.arc(left + (i + .5) * step, dTop + (6 - d) * sd, r.n === n ? 7 : d > 1 ? 3.6 : 2.2, 0, 7); g.fill();
    });
    const x = left + (n - .5) * step; g.strokeStyle = 'rgba(255,255,255,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, 12); g.lineTo(x, base); g.stroke();
    // table: tower drift against the law
    const host = $('tow-table'); host.replaceChildren(); host.append(el('caption', '', 'Return depth of Aₙ for n = 1 … ' + rows.length + ', base ' + p));
    const head = el('tr'); ['Δ', 'Exact law for uniform units', 'Tower', 'Tower − law', 'In standard errors'].forEach(h => { const th = el('th', '', h); th.scope = 'col'; head.append(th); }); host.append(head);
    let failures = 0; for (const r of rows) if (r.r !== r.carries || r.unitClass !== r.predicted) failures++;
    for (let k = 1; k <= 4; k++) {
      const law = M.lawDrift(p, k), f = rows.filter(r => r.delta === k).length / rows.length, se = Math.sqrt(law * (1 - law) / rows.length), z = (f - law) / se;
      const tr = el('tr'); tr.append(el('td', '', String(k)));
      for (const [cls, v] of [['law', law], ['prime', f]]) { const td = el('td', cls, fmt(v)); const bar = el('i'); bar.style.width = Math.max(1, Math.round(v * 100)) + '%'; td.append(bar); tr.append(td); }
      tr.append(el('td', 'res', (f - law >= 0 ? '+' : '−') + fmt(Math.abs(f - law))), el('td', 'res' + (Math.abs(z) >= 3 ? ' far' : ''), (z >= 0 ? '+' : '−') + Math.abs(z).toFixed(1)));
      host.append(tr);
    }
    $('tow-sentence').textContent = 'The carry count and the unit-class formula agree with direct division for all ' + rows.length + ' values of n in base ' + p + (failures ? ' except ' + failures : '') + '. The standard error treats the ' + rows.length + ' values as independent draws from the law.';
  }

  /* ---------- wiring ---------- */
  $('packet-reset').addEventListener('click', () => { if (state.p !== 3) { state.digits = SITE.slice(); setBase(3); } else { state.digits = SITE.slice(); drawPacket(); } });
  $('packet-random').addEventListener('click', randomPacket);
  $('packet-deep').addEventListener('click', deepReturn);
  $('packet-carry').addEventListener('click', deepCarry);
  for (const id of ['land-stream', 'land-height', 'land-n', 'land-l']) $(id).addEventListener('input', drawLandscape);
  $('land-play').addEventListener('click', togglePlay);
  $('str-l').addEventListener('input', () => { $('str-l-out').textContent = $('str-l').value; });
  $('str-run').addEventListener('click', measure);
  $('tow-n').addEventListener('input', drawTower);
  if (window.parent && window.parent !== window) {   // inside the Interactive hub
    document.documentElement.classList.add('ix-embedded');
    const tellHub = message => window.parent.postMessage(message, location.origin);
    const reportSize = () => tellHub({ type: 'atlas-interactive-size', height: Math.ceil(document.body.getBoundingClientRect().height) + 2 });
    new ResizeObserver(reportSize).observe(document.body);
    window.addEventListener('load', () => { tellHub({ type: 'atlas-interactive-ready' }); reportSize(); });
    window.addEventListener('message', event => {
      if (event.source !== window.parent || event.origin !== location.origin) return;
      if (event.data?.type === 'atlas-interactive-visibility' && !event.data.active && state.playing) togglePlay();
    });
  }
  drawBases(); drawPacket(); drawLandscape(); clearStreams(); drawTower();
  setTimeout(measure, 60);
})();
