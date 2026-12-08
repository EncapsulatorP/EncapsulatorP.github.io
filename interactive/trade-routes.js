/* Tessellated trade routes (view 17): every shape met in the interactive views is a square treasure map with a
   gluing pattern; a Hilbert route tiles the map, and one of its eight flips decides whether the route closes.
   Concept by Zolton; maths between MATH-BEGIN and MATH-END is checked by verify_trade_routes.cjs.
   Local sources only; pauses when hidden. */
(function () {
'use strict';
/*MATH-BEGIN*/
// Hilbert route of order k: cell (x, y) visited at step d, from the bottom-left to the bottom-right corner cell.
function hilbertCell(k, d) {
  let x = 0, y = 0, t = d;
  for (let s = 1; s < (1 << k); s <<= 1) {
    const rx = 1 & (t >> 1), ry = 1 & (t ^ rx);
    if (ry === 0) { if (rx === 1) { x = s - 1 - x; y = s - 1 - y; } const tmp = x; x = y; y = tmp; }
    x += s * rx; y += s * ry; t >>= 2;
  }
  return [x, y];
}
// The eight flips of the square (rotations and mirrors), acting on cells of an N × N map.
const FLIPS = [
  { id: 'e', name: 'as drawn', f: (x, y, N) => [x, y] }, { id: 'h', name: 'mirror left–right', f: (x, y, N) => [N - 1 - x, y] },
  { id: 'v', name: 'mirror top–bottom', f: (x, y, N) => [x, N - 1 - y] }, { id: 'r2', name: 'half turn', f: (x, y, N) => [N - 1 - x, N - 1 - y] },
  { id: 't', name: 'transpose', f: (x, y, N) => [y, x] }, { id: 'r1', name: 'quarter turn', f: (x, y, N) => [N - 1 - y, x] },
  { id: 'r3', name: 'three-quarter turn', f: (x, y, N) => [y, N - 1 - x] }, { id: 'a', name: 'anti-transpose', f: (x, y, N) => [N - 1 - y, N - 1 - x] }];
function route(k, flip) { const N = 1 << k, out = []; for (let d = 0; d < N * N; d++) { const c = hilbertCell(k, d); out.push(flip.f(c[0], c[1], N)); } return out; }

// Gluing patterns. lr and bt say how the left–right and bottom–top edges meet: 'straight', 'flip', 'free',
// 'pinch' (the whole edge becomes one point) or 'fold' (each edge is folded onto itself about its midpoint).
const PORTS = [
  { id: 'fermat', name: 'Fermat surface', lr: 'fold', bt: 'fold', word: 'each edge folded onto itself', from: [['riemann-hypersphere.html', '15 · Riemann sphere'], ['../atlas/entries/fermat-paths.html', 'Atlas · Fermat paths']] },
  { id: 'torus', name: 'Torus', lr: 'straight', bt: 'straight', word: 'both pairs straight', from: [['twin-torus.html', 'Twin primes on a torus'], ['goldbach-involutions.html', 'Goldbach involutions']] },
  { id: 'klein', name: 'Klein bottle (figure-8)', lr: 'flip', bt: 'straight', word: 'one pair flipped, one straight', from: [['goldbach-involutions.html', 'Goldbach involutions'], ['logistic.html', 'Logistic swallows']] },
  { id: 'mobius', name: 'Möbius band', lr: 'flip', bt: 'free', word: 'one pair flipped, one free', from: [['recaman-obstructions.html', 'Recamán holes & Möbius'], ['riemann-hypersphere.html', '15 · Möbius ribbons']] },
  { id: 'drum', name: 'Drum', lr: 'straight', bt: 'free', word: 'one pair straight, one free', from: [['riemann-hypersphere.html', '15 · Parity drum']] },
  { id: 'top', name: 'Spinning top', lr: 'straight', bt: 'pinch', word: 'one pair straight, two edges pinched', from: [['riemann-hypersphere.html', '15 · Spinning top']] },
  { id: 'dinner', name: 'Collatz dinner top', lr: 'straight', bt: 'pinch', word: 'one pair straight, two edges pinched', from: [['banquet-after-conquest.html', '16 · Dinner on a spinning top'], ['riemann-hypersphere.html', '15 · Spinning top']] },
  { id: 'dinner13', name: 'Collatz dinner top · lag 13', lr: 'straight', bt: 'pinch', word: 'one pair straight, two edges pinched', from: [['banquet-after-conquest.html', '16 · Dinner on a spinning top'], ['riemann-hypersphere.html', '15 · Spinning top · lag 13']] },
  { id: 'funnel', name: 'Burgers funnel', lr: 'straight', bt: 'free', word: 'one pair straight, one free', from: [['banquet-after-conquest.html', '16 · The Banquet after Conquest']] }];
// Neighbours of a cell across the map and across its seams.
function neighbours(port, N, x, y) {
  const out = [];
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    let nx = x + dx, ny = y + dy;
    if (nx < 0 || nx >= N) { if (port.lr === 'straight') nx = (nx + N) % N; else if (port.lr === 'flip') { nx = (nx + N) % N; ny = N - 1 - ny; } else if (port.lr === 'fold') { nx = x; ny = N - 1 - y; } else continue; }
    if (ny < 0 || ny >= N) { if (port.bt === 'straight') ny = (ny + N) % N; else if (port.bt === 'flip') { ny = (ny + N) % N; nx = N - 1 - nx; } else if (port.bt === 'fold') { ny = y; nx = N - 1 - x; } else continue; }
    if (nx !== x || ny !== y) out.push([nx, ny]);
  }
  return out;
}
// A flip closes the route when its last cell is a neighbour of its first.
function closes(port, k, flip) { const N = 1 << k, a = flip.f(0, 0, N), b = flip.f(N - 1, 0, N); return neighbours(port, N, b[0], b[1]).some(c => c[0] === a[0] && c[1] === a[1]); }
const closingFlips = (port, k) => FLIPS.filter(fl => closes(port, k, fl)).map(fl => fl.id);
// The tessellation after gluing: vertices, edges, faces, Euler characteristic, and the ports the four corners become.
function tessellation(port, N) {
  const id = (i, j) => i * (N + 1) + j, parent = Array.from({ length: (N + 1) * (N + 1) }, (_, i) => i);
  const find = a => { while (parent[a] !== a) { parent[a] = parent[parent[a]]; a = parent[a]; } return a; }, join = (a, b) => { parent[find(a)] = find(b); };
  for (let j = 0; j <= N; j++) { if (port.lr === 'straight') join(id(N, j), id(0, j)); if (port.lr === 'flip') join(id(N, j), id(0, N - j)); if (port.lr === 'fold') { join(id(0, j), id(0, N - j)); join(id(N, j), id(N, N - j)); } }
  for (let i = 0; i <= N; i++) { if (port.bt === 'straight') join(id(i, N), id(i, 0)); if (port.bt === 'flip') join(id(i, N), id(N - i, 0)); if (port.bt === 'fold') { join(id(i, 0), id(N - i, 0)); join(id(i, N), id(N - i, N)); } if (port.bt === 'pinch') { join(id(i, 0), id(0, 0)); join(id(i, N), id(0, N)); } }
  const V = new Set(parent.map((_, i) => find(i))), E = new Set();
  const edge = (a, b) => { a = find(a); b = find(b); if (a !== b) E.add(a < b ? a + '-' + b : b + '-' + a); };
  for (let i = 0; i <= N; i++) for (let j = 0; j <= N; j++) { if (i < N) edge(id(i, j), id(i + 1, j)); if (j < N) edge(id(i, j), id(i, j + 1)); }
  return { V: V.size, E: E.size, F: N * N, chi: V.size - E.size + N * N, corners: new Set([id(0, 0), id(N, 0), id(0, N), id(N, N)].map(find)).size };
}
// The Collatz dinner top: the spinning top of views 15 and 16 (3n + 1, Standard rule, values five steps apart, σ = 1.02).
// Its rim is the parity ring of two odd steps in five, at height tanh(σ(3 − 2·log2 3)); its tips are the poles.
const DINNER_SIGMA = 1.02, DINNER_RIM = Math.tanh(DINNER_SIGMA * (3 - 2 * Math.log2(3)));
// Lag 13: the rim is the ring of five odd steps in thirteen, at height tanh(σ(8 − 5·log2 3)).
const DINNER_RIM13 = Math.tanh(DINNER_SIGMA * (8 - 5 * Math.log2(3)));
// The orbit points that make that top: seeds 2..N, heights tanh(σ·log2(x_t / x_{t+5})), longitudes 4π(u_t − u_{t+5}).
function dinnerGuests(N, steps, tau = 5) {
  const out = [];
  for (let seed = 2; seed <= N; seed++) {
    let x = seed, r = 0, B = 0; const visited = new Set([0]), raw = [];
    for (let t = 0; t <= steps + tau; t++) { const u = t === 0 ? 0 : r / B, cand = r - x, v = cand >= 0 && visited.has(cand), nextR = (cand >= 0 && !v) ? cand : r + x; raw.push([Math.log2(x), u]); visited.add(nextR); B += x; r = nextR; x = x % 2 ? 3 * x + 1 : x / 2; }
    for (let t = 0; t <= steps; t++) { const h = Math.tanh(DINNER_SIGMA * (raw[t][0] - raw[t + tau][0])), w = Math.sqrt(1 - h * h), a = 4 * Math.PI * (raw[t][1] - raw[t + tau][1]); out.push([w * Math.cos(a), h, w * Math.sin(a)]); }
  }
  return out;
}
// Where a map point (u, v) in the unit square lands on each shape. n is the Fermat exponent.
function place(port, u, v, n) {
  const a = 2 * Math.PI * u, b = 2 * Math.PI * v, s = 2 * v - 1;
  switch (port.id) {
    case 'fermat': { const p = 2 * u - 1, q = 2 * v - 1, inner = Math.abs(p) + Math.abs(q) <= 1;
      const d = inner ? [p, 1 - Math.abs(p) - Math.abs(q), q] : [Math.sign(p) * (1 - Math.abs(q)), 1 - Math.abs(p) - Math.abs(q), Math.sign(q) * (1 - Math.abs(p))];
      const r = Math.pow(Math.abs(d[0]) ** n + Math.abs(d[1]) ** n + Math.abs(d[2]) ** n, -1 / n); return [r * d[0], r * d[1], r * d[2]]; }
    case 'torus': { const w = 0.72 + 0.3 * Math.cos(b); return [w * Math.cos(a), 0.3 * Math.sin(b), w * Math.sin(a)]; }
    case 'klein': { const w = 0.72 + 0.26 * (Math.cos(a / 2) * Math.sin(b) - Math.sin(a / 2) * Math.sin(2 * b)); return [w * Math.cos(a), 0.26 * (Math.sin(a / 2) * Math.sin(b) + Math.cos(a / 2) * Math.sin(2 * b)), w * Math.sin(a)]; }
    case 'mobius': { const w = 0.78 + 0.34 * s * Math.cos(a / 2); return [w * Math.cos(a), 0.34 * s * Math.sin(a / 2), w * Math.sin(a)]; }
    case 'drum': return [0.8 * Math.cos(a), 0.55 * s, 0.8 * Math.sin(a)];
    case 'dinner': case 'dinner13': { const rim = port.id === 'dinner' ? DINNER_RIM : DINNER_RIM13, h = s < 0 ? -1 + (1 + rim) * (1 + s) : rim + (1 - rim) * s, w = Math.sqrt(1 - rim * rim) * (s < 0 ? 1 + s : 1 - s); return [w * Math.cos(a), h, w * Math.sin(a)]; }
    case 'top': { const w = 0.9 * (1 - Math.abs(s)); return [w * Math.cos(a), 0.95 * s, w * Math.sin(a)]; }
    default: { const z = Math.sign(s || 1) * 0.07 * Math.pow(1.1 / 0.07, Math.abs(s)), w = Math.sqrt(0.07 / Math.abs(z)); return [w * Math.cos(a), z, w * Math.sin(a)]; }   // Burgers funnel r²·|z| = 0.07
  }
}
// Length of the route on the shape, through cell centres, and its longest and shortest step.
function routeMetrics(port, k, flip, n) {
  const N = 1 << k, cells = route(k, flip), P = cells.map(c => place(port, (c[0] + 0.5) / N, (c[1] + 0.5) / N, n)); let len = 0, lo = Infinity, hi = 0;
  for (let i = 1; i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1], P[i][2] - P[i - 1][2]); len += d; lo = Math.min(lo, d); hi = Math.max(hi, d); }
  const closed = closes(port, k, flip), back = Math.hypot(P[0][0] - P[P.length - 1][0], P[0][1] - P[P.length - 1][1], P[0][2] - P[P.length - 1][2]);
  return { length: len + (closed ? back : 0), closed, back, stretch: hi / lo };
}
/*MATH-END*/

const $ = id => document.getElementById(id), canvas = $('trCanvas'), ctx = canvas.getContext('2d'), stage = $('trStage'), lab = $('tr-lab');
const embedded = window.parent !== window; if (embedded) document.documentElement.classList.add('ix-embedded');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const C = { blue: [40, 76, 173], violet: [108, 70, 196], pink: [224, 69, 127], amber: [238, 154, 18], sky: [47, 143, 216], ink: '#18243a', mut: '#525c74', line: '#dde2ef' }, RAMP = [C.blue, C.violet, C.pink, C.amber];
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`, hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const ramp = f => { const g = Math.min(0.9999, Math.max(0, f)) * (RAMP.length - 1), i = Math.floor(g), u = g - i; return RAMP[i].map((v, j) => Math.round(v + u * (RAMP[i + 1][j] - v))); };
const state = { port: PORTS[0], k: 4, flip: FLIPS[0], fold: 1, n: 2, playing: !reduceMotion, ports: true, grid: true, yaw: -0.6, pitch: 0.42, zoom: 1, dragging: false, last: 0, clock: 0, ship: 0, dirty: true, auto: !reduceMotion };
const GUESTS = { dinner: dinnerGuests(160, 40, 5), dinner13: dinnerGuests(160, 40, 13) };
const flat = (u, v) => [(2 * u - 1) * 1.05, (2 * v - 1) * 1.05, 0];
const at = (u, v) => { const a = flat(u, v), b = place(state.port, u, v, state.n), f = state.fold * state.fold * (3 - 2 * state.fold); return [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1]), a[2] + f * (b[2] - a[2])]; };

function refresh() {
  const p = state.port, N = 1 << state.k, m = routeMetrics(p, state.k, state.flip, state.n), T = tessellation(p, Math.max(4, N)), closers = closingFlips(p, state.k);
  $('statClosed').textContent = m.closed ? 'closed round trip' : 'open, two ends'; $('statLen').textContent = m.length.toFixed(2); $('statStretch').textContent = m.stretch.toFixed(2);
  $('statPorts').textContent = `4 corners → ${T.corners}`; $('statChi').textContent = `${T.V} − ${T.E} + ${T.F} = ${T.chi}`; $('valK').textContent = `${N} × ${N} = ${N * N} cells`; $('valN').textContent = state.n.toFixed(2); $('valFold').textContent = Math.round(100 * state.fold) + '%';
  $('wordBox').innerHTML = `<b>${p.name}</b>: ${p.word}.<br>Flips that close the route: <b>${closers.length} of 8</b>${closers.length ? '' : ' (the route always has two ends here)'}.<br>From: ${p.from.map(f => `<a href="${f[0]}" target="_top">${f[1]}</a>`).join(' · ')}`;
  document.querySelectorAll('[data-flip]').forEach(b => { b.classList.toggle('on', b.dataset.flip === state.flip.id); b.classList.toggle('closer', closers.includes(b.dataset.flip)); });
  $('rowN').style.display = $('noteN').style.display = p.id === 'fermat' ? '' : 'none';
  $('portBody').innerHTML = PORTS.map(q => { const t = tessellation(q, 16), c = closingFlips(q, 4), mm = routeMetrics(q, 4, FLIPS.find(fl => fl.id === (c[0] || 'e')), 2); return `<tr class="${q === p ? 'cur' : ''}"><td>${q.name}</td><td>${q.word}</td><td>${c.length} of 8</td><td>${t.corners}</td><td>${t.chi}</td><td>${mm.length.toFixed(1)}</td></tr>`; }).join('');
  state.dirty = true;
}
let cam = null;
const project = q => { const x1 = q[0] * cam.cY - q[2] * cam.sY, z1 = q[0] * cam.sY + q[2] * cam.cY, y2 = q[1] * cam.cP - z1 * cam.sP, z2 = q[1] * cam.sP + z1 * cam.cP, p = 3.6 / (3.6 + z2); return [cam.cx + x1 * cam.R * p, cam.cy - y2 * cam.R * p]; };
function render() {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
  const turn = state.fold, yaw = state.yaw * turn, pitch = state.pitch * turn;
  cam = { cY: Math.cos(yaw), sY: Math.sin(yaw), cP: Math.cos(pitch), sP: Math.sin(pitch), R: Math.min(w, h) * 0.36 * state.zoom, cx: w / 2, cy: h / 2 };
  const N = 1 << state.k, sub = N <= 8 ? 4 : 2;
  if (state.grid && N <= 32) { ctx.strokeStyle = 'rgba(100,116,139,0.28)'; ctx.lineWidth = 0.7;
    for (let i = 0; i <= N; i++) for (const vertical of [true, false]) { ctx.beginPath(); for (let s = 0; s <= N * sub; s++) { const t = Math.min(0.99999, Math.max(0.00001, s / (N * sub))), e = Math.min(0.99999, Math.max(0.00001, i / N)), q = project(vertical ? at(e, t) : at(t, e)); if (s) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); } ctx.stroke(); } }
  if (GUESTS[state.port.id] && state.fold > 0.6) { ctx.fillStyle = rgba(C.sky, 0.5 * (state.fold - 0.6) / 0.4); for (const g of GUESTS[state.port.id]) { const q = project(g); ctx.fillRect(q[0] - 0.9, q[1] - 0.9, 1.8, 1.8); } }
  const cells = route(state.k, state.flip), P = cells.map(c => project(at((c[0] + 0.5) / N, (c[1] + 0.5) / N)));
  ctx.lineWidth = N <= 16 ? 2.4 : N <= 32 ? 1.5 : 1; ctx.lineJoin = 'round';
  for (let i = 1; i < P.length; i++) { ctx.strokeStyle = rgba(ramp(i / P.length), 0.92); ctx.beginPath(); ctx.moveTo(P[i - 1][0], P[i - 1][1]); ctx.lineTo(P[i][0], P[i][1]); ctx.stroke(); }
  if (closes(state.port, state.k, state.flip) && state.fold > 0.98) { ctx.strokeStyle = hex(C.amber); ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.moveTo(P[P.length - 1][0], P[P.length - 1][1]); ctx.lineTo(P[0][0], P[0][1]); ctx.stroke(); ctx.setLineDash([]); }
  for (const [i, col, label] of [[0, C.blue, 'start'], [P.length - 1, C.amber, 'end']]) { ctx.fillStyle = hex(col); ctx.beginPath(); ctx.arc(P[i][0], P[i][1], 5, 0, Math.PI * 2); ctx.fill(); ctx.font = '700 10px ui-monospace, monospace'; ctx.fillText(label, P[i][0] + 8, P[i][1] - 6); }
  if (state.ports) for (const [u, v] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const q = project(at(Math.min(0.99999, Math.max(0.00001, u)), Math.min(0.99999, Math.max(0.00001, v)))); ctx.strokeStyle = hex(C.pink); ctx.lineWidth = 2.2; ctx.beginPath(); ctx.arc(q[0], q[1], 8, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = rgba(C.pink, 0.25); ctx.fill(); }
  const sIdx = state.ship * (P.length - 1), i0 = Math.floor(sIdx), f = sIdx - i0, a = P[i0], b = P[Math.min(P.length - 1, i0 + 1)], sx = a[0] + f * (b[0] - a[0]), sy = a[1] + f * (b[1] - a[1]);
  ctx.fillStyle = C.ink; ctx.beginPath(); ctx.moveTo(sx, sy - 9); ctx.lineTo(sx + 7, sy + 5); ctx.lineTo(sx - 7, sy + 5); ctx.closePath(); ctx.fill(); ctx.fillStyle = '#fff'; ctx.fillRect(sx - 0.8, sy - 5, 1.6, 8);
}
function resize() { const r = stage.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.max(1, Math.floor(r.width * dpr)); canvas.height = Math.max(1, Math.floor(r.height * dpr)); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); state.dirty = true; }
let remoteActive = !embedded, inView = true, raf = 0; const active = () => remoteActive && inView && !document.hidden;
function wake() { if (active() && !raf) { state.last = 0; raf = requestAnimationFrame(frame); } }
function frame(ts) {
  raf = 0; if (!active()) return; const dt = state.last ? Math.min(0.05, (ts - state.last) / 1000) : 0; state.last = ts;
  if (state.playing) { state.ship = (state.ship + dt * 0.06) % 1; if (!state.dragging && state.fold > 0.5) state.yaw += dt * 0.2;
    if (state.auto) { state.clock += dt; const c = state.clock % 14; state.fold = c < 3 ? 0 : c < 6 ? (c - 3) / 3 : c < 12 ? 1 : 1 - (c - 12) / 2; $('sliderFold').value = state.fold; $('valFold').textContent = Math.round(100 * state.fold) + '%'; }
    state.dirty = true; }
  if (state.dirty) { render(); state.dirty = false; } raf = requestAnimationFrame(frame);
}
$('portPills').innerHTML = PORTS.map((p, i) => `<button type="button" class="pill${i ? '' : ' on'}" data-port="${p.id}">${p.name}</button>`).join('');
$('flipChips').innerHTML = FLIPS.map((f, i) => `<button type="button" class="chip${i ? '' : ' on'}" data-flip="${f.id}" title="${f.name}">${f.name}</button>`).join('');
document.querySelectorAll('[data-port]').forEach(b => b.addEventListener('click', () => { document.querySelectorAll('[data-port]').forEach(x => x.classList.toggle('on', x === b)); state.port = PORTS.find(p => p.id === b.dataset.port); refresh(); }));
document.querySelectorAll('[data-flip]').forEach(b => b.addEventListener('click', () => { state.flip = FLIPS.find(f => f.id === b.dataset.flip); refresh(); }));
$('btnFind').addEventListener('click', () => { const c = closingFlips(state.port, state.k); if (c.length) state.flip = FLIPS.find(f => f.id === c[(c.indexOf(state.flip.id) + 1) % c.length]); refresh(); });
$('sliderK').addEventListener('input', e => { state.k = +e.target.value; refresh(); }); $('sliderN').addEventListener('input', e => { state.n = +e.target.value; refresh(); });
$('sliderFold').addEventListener('input', e => { state.fold = +e.target.value; state.auto = false; $('btnAuto').classList.remove('on'); refresh(); });
$('btnAuto').addEventListener('click', e => { state.auto = !state.auto; e.target.classList.toggle('on', state.auto); if (!state.auto) { state.fold = 1; $('sliderFold').value = 1; refresh(); } });
$('btnPlay').addEventListener('click', e => { state.playing = !state.playing; e.target.classList.toggle('on', state.playing); e.target.textContent = state.playing ? '❚❚ Sailing' : '▶ Sail'; });
$('btnPorts').addEventListener('click', e => { state.ports = !state.ports; e.target.classList.toggle('on', state.ports); state.dirty = true; });
$('btnGrid').addEventListener('click', e => { state.grid = !state.grid; e.target.classList.toggle('on', state.grid); state.dirty = true; });
let px = 0, py = 0;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); state.dragging = true; px = e.clientX; py = e.clientY; });
canvas.addEventListener('pointermove', e => { if (!state.dragging) return; state.yaw += (e.clientX - px) * 0.008; state.pitch = Math.max(-1.42, Math.min(1.42, state.pitch + (e.clientY - py) * 0.008)); px = e.clientX; py = e.clientY; state.dirty = true; });
const drop = () => { state.dragging = false; }; canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
canvas.addEventListener('wheel', e => { e.preventDefault(); state.zoom = Math.max(0.5, Math.min(2.6, state.zoom * (e.deltaY < 0 ? 1.08 : 0.92))); state.dirty = true; }, { passive: false });
new ResizeObserver(resize).observe(stage); document.addEventListener('visibilitychange', wake);
if ('IntersectionObserver' in window) new IntersectionObserver(e => { inView = e[0].isIntersecting; wake(); }, { rootMargin: '120px 0px' }).observe(lab);
window.addEventListener('message', event => {
  if (event.source !== window.parent || event.origin !== location.origin || !event.data) return;
  if (event.data.type === 'atlas-interactive-visibility') { remoteActive = event.data.active === true; wake(); }
  if (event.data.type === 'atlas-interactive-viewport' && Number.isFinite(event.data.height)) document.documentElement.style.setProperty('--ix-fit', Math.round(event.data.height) + 'px');
});
if (embedded) { const announce = () => window.parent.postMessage({ type: 'atlas-interactive-size', height: Math.ceil(document.body.getBoundingClientRect().height) + 2 }, location.origin); new ResizeObserver(announce).observe(document.body); window.addEventListener('load', announce); window.parent.postMessage({ type: 'atlas-interactive-ready' }, location.origin); }
window.addEventListener('pageshow', () => { if (!embedded) { remoteActive = true; wake(); } else window.parent.postMessage({ type: 'atlas-interactive-ready' }, location.origin); });
$('btnPlay').classList.toggle('on', state.playing); $('btnPlay').textContent = state.playing ? '❚❚ Sailing' : '▶ Sail'; $('btnAuto').classList.toggle('on', state.auto);
refresh(); resize(); wake();
}());
