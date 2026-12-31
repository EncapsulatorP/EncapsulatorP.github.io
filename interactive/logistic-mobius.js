/* Logistic strips · EncapsulatorP. Math core first (also loaded by verify_logistic_mobius.cjs), then the page. */
'use strict';
// MATH-BEGIN
const LM = (() => {
  const SHAPES = {
    wansun:   {label: 'Wansun (two triangles)', p: 2, mod: 2, kMin: 4, kMax: 7, k: 6, top: true, D: [[0,0],[1,0],[1,1]]},
    triangle: {label: 'Triangle', p: 2, mod: 2, kMin: 4, kMax: 7, k: 6, D: [[0,0],[1,0],[1,1]]},
    carpet:   {label: 'Square (carpet)', p: 3, mod: 3, kMin: 2, kMax: 4, k: 4, D: [[0,0],[0,1],[0,2],[1,0],[1,2],[2,0],[2,1],[2,2]]},
    pentagon: {label: 'Pentagon (lattice)', p: 3, mod: 3, kMin: 2, kMax: 4, k: 4, D: [[0,0],[2,0],[2,1],[1,2],[0,2]]},
    hexagon:  {label: 'Hexagon', p: 3, mod: 3, kMin: 2, kMax: 4, k: 4, D: [[1,0],[2,0],[0,1],[2,1],[0,2],[1,2]]},
    octagon:  {label: 'Octagon', p: 4, mod: 2, kMin: 2, kMax: 3, k: 3, D: [[1,0],[2,0],[3,1],[3,2],[2,3],[1,3],[0,2],[0,1]]}
  };
  const size = (sh, k) => Math.pow(sh.p, k);
  // A cell (u, z) is on when every base-p digit pair of (u, z) lies in D. Wansun also needs the top digit of u to be 1.
  function maskFn(sh, k) {
    const p = sh.p, ok = new Uint8Array(p * p); for (const [a, b] of sh.D) ok[a * p + b] = 1;
    const N = size(sh, k);
    return (u, z) => {
      if (sh.top) { if (u < N / 2) return false; }
      for (let j = 0; j < k; j++) { if (!ok[(u % p) * p + (z % p)]) return false; u = (u - u % p) / p; z = (z - z % p) / p; }
      return true;
    };
  }
  const rowStart = (sh, k) => sh.top ? size(sh, k) / 2 : 0;
  function density(sh, k) { const N = size(sh, k), m = maskFn(sh, k), r0 = rowStart(sh, k); let on = 0; for (let u = r0; u < N; u++) for (let z = 0; z < N; z++) if (m(u, z)) on++; return {on, cells: (N - r0) * N}; }
  // Logistic attractor table on r = 2.6 .. 4.
  const R0 = 2.6, DR = 0.0025, NC = Math.round((4 - R0) / DR);
  let ATT = null;
  function attractors() {
    if (ATT) return ATT; ATT = [];
    for (let i = 0; i < NC; i++) { const r = R0 + DR * i; let v = 0.5; for (let n = 0; n < 500; n++) v = r * v * (1 - v);
      const a = []; for (let n = 0; n < 64; n++) { v = r * v * (1 - v); a.push(v); } a.sort((x, y) => x - y);
      const u = [a[0]]; for (let n = 1; n < a.length; n++) if (a[n] - u[u.length - 1] > 2e-4) u.push(a[n]); ATT.push(u); }
    return ATT;
  }
  function cellOf(sh, k, r, x, rs, flip, rev) { const N = size(sh, k), r0 = rowStart(sh, k), rows = N - r0; let f = (r - rs) / (4 - rs); if (rev) f = 1 - f;
    return [r0 + Math.min(rows - 1, Math.floor(f * rows)), Math.min(N - 1, Math.floor((flip ? 1 - x : x) * N))]; }
  // Fit: share of attractor points on an "on" cell, averaged over r columns.
  function fit(sh, k, rs, flip, rev) { const A = attractors(), m = maskFn(sh, k); let sum = 0, n = 0;
    for (let i = Math.ceil((rs - R0) / DR - 1e-9); i < NC; i++) { const r = R0 + DR * i, a = A[i]; let hit = 0;
      for (const x of a) { const c = cellOf(sh, k, r, x, rs, flip, rev); if (m(c[0], c[1])) hit++; } sum += hit / a.length; n++; }
    return sum / n; }
  function search(sh, k, best) { let top = null;
    for (let i = 0; i <= 95; i++) { const rs = 2.6 + i * 0.01; for (const flip of [false, true]) for (const rev of [false, true]) {
      const m = fit(sh, k, rs, flip, rev); if (!top || (best ? m > top.m : m < top.m)) top = {m, rs, flip, rev}; } }
    return top; }
  // Escape time of the critical point 1/2 under z -> (r + i t) z (1 - z).
  function escape(r, t, N) { let zr = 0.5, zi = 0, n = 0; for (; n < N; n++) { const ar = zr * (1 - zr) + zi * zi, ai = zi * (1 - 2 * zr), nr = r * ar - t * ai, ni = r * ai + t * ar; zr = nr; zi = ni; if (zr * zr + zi * zi > 16) break; } return n; }
  // Branching along the q-th axis: lambda = 2 - (1 + s) e^{2 pi i / q}. The fixed point 1 - 1/lambda has multiplier (1 + s) e^{2 pi i / q}.
  function lambdaOf(q, s) { const a = 2 * Math.PI / q; return [2 - (1 + s) * Math.cos(a), -(1 + s) * Math.sin(a)]; }
  function orbit(q, s, transient, keep) { const [lr, li] = lambdaOf(q, s), d = lr * lr + li * li, fr = 1 - lr / d, fi = li / d; let zr = 0.5, zi = 0; const out = [];
    for (let n = 0; n < transient + keep; n++) { const ar = zr * (1 - zr) + zi * zi, ai = zi * (1 - 2 * zr), nr = lr * ar - li * ai, ni = lr * ai + li * ar; zr = nr; zi = ni;
      if (!(zr * zr + zi * zi < 1e6)) return {points: [], escaped: true}; if (n >= transient) out.push([zr - fr, zi - fi]); }
    return {points: out, escaped: false}; }
  function cycle(q, s) { const o = orbit(q, s, 60000, 64); if (o.escaped) return []; const u = [];
    for (const p of o.points) if (!u.some(v => Math.hypot(v[0] - p[0], v[1] - p[1]) < 1e-6)) u.push(p); return u; }
  // Support of P^e mod m for P = sum over D of x^a y^b, by repeated multiplication (used only by the check).
  function powerSupport(sh, k) { const N = size(sh, k), mod = sh.mod, e = (N - 1) / (sh.p - 1); let cur = new Uint8Array(N * N); cur[0] = 1;
    for (let step = 0; step < e; step++) { const nx = new Uint8Array(N * N); for (let u = 0; u < N; u++) for (let z = 0; z < N; z++) { const c = cur[u * N + z]; if (!c) continue;
      for (const [a, b] of sh.D) { const uu = u + a, zz = z + b; if (uu < N && zz < N) nx[uu * N + zz] = (nx[uu * N + zz] + c) % mod; } } cur = nx; }
    return cur; }
  // Polygon map: f(z) = r e^{2 pi i p/q} z (1 - z^q). It commutes with the 1/q turn, so the q spokes arg z = 2 pi k/q are
  // carried to each other, and along a spoke the radius follows the real map h_q(x) = r x (1 - x^q). q = 1 is the logistic map.
  const hq = (q, r, x) => r * x * (1 - Math.pow(x, q));
  const critQ = q => Math.pow(q + 1, -1 / q);
  const rmaxQ = q => Math.pow(q + 1, 1 + 1 / q) / q;
  function fz(q, p, r, zr, zi) { let wr = 1, wi = 0; for (let j = 0; j < q; j++) { const t = wr * zr - wi * zi; wi = wr * zi + wi * zr; wr = t; }
    const ar = zr * (1 - wr) + zi * wi, ai = zi * (1 - wr) - zr * wi, a = 2 * Math.PI * p / q, lr = r * Math.cos(a), li = r * Math.sin(a); return [lr * ar - li * ai, lr * ai + li * ar]; }
  const hc = (q, r, x) => Math.min(1, Math.max(0, hq(q, r, x))); // rounding at r_max must not leave [0, 1]
  function radii(q, r, transient, keep) { let x = critQ(q); for (let n = 0; n < transient; n++) x = hc(q, r, x); const seq = []; for (let n = 0; n < keep; n++) { seq.push(x); x = hc(q, r, x); }
    let period = 0; for (let m = 1; m <= keep / 2 && !period; m++) { let ok = true; for (let i = 0; i + m < keep; i++) if (Math.abs(seq[i + m] - seq[i]) > 1e-7) { ok = false; break; } if (ok) period = m; }
    return {seq, period, start: transient}; }
  return {hq, critQ, rmaxQ, fz, radii, SHAPES, size, maskFn, rowStart, density, attractors, cellOf, fit, search, escape, lambdaOf, orbit, cycle, powerSupport, R0, DR, NC};
})();
// MATH-END
if (typeof module !== 'undefined') module.exports = LM;

if (typeof document !== 'undefined') (() => {
  const $ = id => document.getElementById(id);
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* ---------- strip ---------- */
  const c = $('strip'), g = c.getContext('2d');
  let P = [], yaw = 0.6, pitch = 0.5, play = !still, flip = false, rev = false, frac = false, drag = null, W = 0, H = 0;
  const COL = ['#6c46c4', '#c2410c', '#0f8a6a', '#284cad', '#d99a1c', '#8a5a00'];
  const shape = () => LM.SHAPES[$('shape').value];
  function pt(th, v, tw, col, s) { const R = 1.25, w = 0.5, a = tw * th / 2, k = R + w * v * Math.cos(a); P.push(k * Math.cos(th), w * v * Math.sin(a), k * Math.sin(th), col, s); }
  function syncDepth() { const sh = shape(), d = $('depth'); d.min = sh.kMin; d.max = sh.kMax; d.value = sh.k; }
  function build() {
    const sh = shape(), k = +$('depth').value, N = LM.size(sh, k), r0 = LM.rowStart(sh, k), rows = N - r0, m = LM.maskFn(sh, k), rs = +$('start').value, tw = +$('twist').value, A = LM.attractors();
    $('depthOut').textContent = N + ' × ' + N; $('startOut').textContent = rs.toFixed(2); $('twistOut').textContent = tw;
    P = []; const rep = N >= 64 ? 2 : 4, ps = N >= 64 ? 1.5 : 2.4;
    for (let u = r0; u < N; u++) for (let z = 0; z < N; z++) if (m(u, z)) for (let j = 0; j < rep; j++) pt(2 * Math.PI * (u - r0 + (j + 0.5) / rep) / rows, (z + 0.5) / N * 2 - 1, tw, 2, ps);
    for (let i = Math.ceil((rs - LM.R0) / LM.DR - 1e-9); i < LM.NC; i++) { const r = LM.R0 + LM.DR * i, a = A[i]; let f = (r - rs) / (4 - rs); if (rev) f = 1 - f; const th = 2 * Math.PI * f;
      for (const x of a) { const cc = LM.cellOf(sh, k, r, x, rs, flip, rev); pt(th, 2 * (flip ? 1 - x : x) - 1, tw, m(cc[0], cc[1]) ? 0 : 1, 1.8); }
      if (frac && a.length >= 2 && a.length <= 16 && a.length % 2 === 0 && i % 2 === 0) { const T = 0.62 / (a.length / 2);
        for (let j = 0; j < a.length; j += 2) { const lo = a[j], hi = a[j + 1], M = Math.max(6, Math.min(40, Math.round((hi - lo) * 80)));
          for (let q = 1; q < M; q++) { const gq = q / M, n = LM.escape(r, (2 * gq - 1) * T, 160), x = lo + (hi - lo) * gq; pt(th, 2 * (flip ? 1 - x : x) - 1, tw, n >= 160 ? 3 : n > 40 ? 4 : 5, 1.5); } } } }
    const s = LM.fit(sh, k, rs, flip, rev), d = LM.density(sh, k), ch = d.on / d.cells;
    $('fitLift').textContent = (s / ch).toFixed(2) + '×'; $('fitHit').textContent = (100 * s).toFixed(1) + '%'; $('fitChance').textContent = (100 * ch).toFixed(1) + '%';
    $('fitCells').textContent = d.on.toLocaleString('en-US') + ' of ' + d.cells.toLocaleString('en-US');
    c.setAttribute('aria-label', 'Logistic attractor over the ' + sh.label + ' strip, ' + N + ' by ' + N + ' cells, start r ' + rs.toFixed(2) + ', fit ' + (s / ch).toFixed(2) + ' times chance');
    draw();
  }
  function draw() { if (!W) return; g.clearRect(0, 0, W, H); const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch), sc = Math.min(W, H) * 0.37; let last = -1;
    for (let i = 0; i < P.length; i += 5) { const X = P[i], Y = P[i + 1], Z = P[i + 2], x1 = X * cy + Z * sy, z1 = -X * sy + Z * cy, y2 = Y * cp - z1 * sp, z2 = Y * sp + z1 * cp, f = 3.4 / (3.4 + z2), k = P[i + 3], s = P[i + 4] * f;
      if (k !== last) { g.fillStyle = COL[k]; last = k; } g.globalAlpha = k === 2 ? 0.4 : Math.max(0.4, Math.min(1, 1.15 - z2 * 0.35)); g.fillRect(W / 2 + x1 * sc * f - s / 2, H / 2 - y2 * sc * f - s / 2, s, s); }
    g.globalAlpha = 1; }
  function resize() { const b = c.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; W = b.width; H = b.height; c.width = W * dpr; c.height = H * dpr; g.setTransform(dpr, 0, 0, dpr, 0, 0); draw(); }
  function runSearch(best) { const sh = shape(), k = +$('depth').value, top = LM.search(sh, k, best), d = LM.density(sh, k), ch = d.on / d.cells;
    $('start').value = top.rs.toFixed(2); flip = top.flip; rev = top.rev; $('flip').setAttribute('aria-pressed', flip); $('rev').setAttribute('aria-pressed', rev); build();
    $('searchOut').textContent = (best ? 'Best' : 'Worst') + ' of 384 alignments for ' + sh.label + ' at ' + LM.size(sh, k) + ' × ' + LM.size(sh, k) + ': start r ' + top.rs.toFixed(2) + (top.flip ? ', x flipped' : '') + (top.rev ? ', r reversed' : '') + ', ' + (top.m / ch).toFixed(2) + '× chance (' + (100 * top.m).toFixed(1) + '% on the shape).'; }
  $('shape').onchange = () => { syncDepth(); $('searchOut').textContent = ''; build(); };
  for (const id of ['depth', 'start', 'twist']) $(id).oninput = () => { if (id === 'depth') $('searchOut').textContent = ''; build(); };
  $('flip').onclick = () => { flip = !flip; $('flip').setAttribute('aria-pressed', flip); build(); };
  $('rev').onclick = () => { rev = !rev; $('rev').setAttribute('aria-pressed', rev); build(); };
  $('frac').onclick = () => { frac = !frac; $('frac').setAttribute('aria-pressed', frac); build(); };
  $('best').onclick = () => runSearch(true); $('worst').onclick = () => runSearch(false);
  $('spin').textContent = play ? 'Pause' : 'Spin'; $('spin').onclick = () => { play = !play; $('spin').textContent = play ? 'Pause' : 'Spin'; };
  c.onpointerdown = e => { drag = {x: e.clientX, y: e.clientY, yaw, pitch}; c.setPointerCapture(e.pointerId); };
  c.onpointermove = e => { if (!drag) return; yaw = drag.yaw + (e.clientX - drag.x) * 0.008; pitch = Math.max(-1.5, Math.min(1.5, drag.pitch + (e.clientY - drag.y) * 0.008)); draw(); };
  c.onpointerup = c.onpointercancel = () => { drag = null; };
  c.onkeydown = e => { const d = {ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, -0.1], ArrowDown: [0, 0.1]}[e.key]; if (!d) return; e.preventDefault(); yaw += d[0]; pitch = Math.max(-1.5, Math.min(1.5, pitch + d[1])); draw(); };
  (function loop() { if (play && !drag) { yaw += 0.004; draw(); } requestAnimationFrame(loop); })();
  new ResizeObserver(resize).observe(c);
  /* ---------- polygon branching ---------- */
  const pc = $('poly'), pg = pc.getContext('2d');
  function drawPoly() { const q = +$('q').value, s = +$('s').value / (q * q); $('qOut').textContent = q; $('sOut').textContent = (s >= 0 ? '+' : '') + s.toFixed(4);
    const b = pc.getBoundingClientRect(), dpr = window.devicePixelRatio || 1, w = b.width, h = b.height; pc.width = w * dpr; pc.height = h * dpr; pg.setTransform(dpr, 0, 0, dpr, 0, 0); pg.clearRect(0, 0, w, h);
    const steps = 90, s0 = -0.4 / (q * q), all = []; let ext = 1e-3;
    for (let i = 0; i <= steps; i++) { const sv = s0 + (s - s0) * i / steps, o = LM.orbit(q, sv, 2500, 90); if (o.escaped) continue; for (const p of o.points) { ext = Math.max(ext, Math.abs(p[0]), Math.abs(p[1])); } all.push([i / steps, o.points]); }
    const sc = Math.min(w, h) * 0.44 / ext;
    pg.strokeStyle = 'rgba(120,120,120,.35)'; pg.lineWidth = 1; for (let j = 0; j < q; j++) { const a = 2 * Math.PI * j / q; pg.beginPath(); pg.moveTo(w / 2, h / 2); pg.lineTo(w / 2 + Math.cos(a) * w, h / 2 - Math.sin(a) * w); pg.stroke(); }
    for (const [t, pts] of all) { pg.fillStyle = t > 0.985 ? '#c2410c' : 'rgba(108,70,196,' + (0.15 + 0.6 * t) + ')'; const r = t > 0.985 ? 2.6 : 1.3; for (const p of pts) pg.fillRect(w / 2 + p[0] * sc - r / 2, h / 2 - p[1] * sc - r / 2, r, r); }
    const cyc = s > 0 ? LM.cycle(q, s) : []; let msg;
    if (s <= 0) msg = 'Before the branch point: one fixed point, no arms yet.';
    else if (cyc.length === q) { const rad = cyc.map(p => Math.hypot(p[0], p[1])), spread = (Math.max(...rad) - Math.min(...rad)) / Math.max(...rad);
      pg.strokeStyle = '#c2410c'; pg.lineWidth = 1.4; pg.beginPath(); const ord = cyc.slice().sort((a, b2) => Math.atan2(a[1], a[0]) - Math.atan2(b2[1], b2[0])); ord.forEach((p, i) => { const X = w / 2 + p[0] * sc, Y = h / 2 - p[1] * sc; i ? pg.lineTo(X, Y) : pg.moveTo(X, Y); }); pg.closePath(); pg.stroke();
      msg = 'The fixed point has split into a ' + q + '-cycle: ' + q + ' arms, a ' + q + '-gon whose vertex radii differ by ' + (100 * spread).toFixed(1) + '%.'; }
    else msg = 'Past the branch point the attractor has ' + (cyc.length >= 64 ? 'not settled into a short cycle' : cyc.length + ' points') + ' at this distance.';
    $('polyOut').textContent = msg; pc.setAttribute('aria-label', 'Orbit around the fixed point for q = ' + q + ', s = ' + s.toFixed(4) + '. ' + msg); }
  $('q').oninput = drawPoly; $('s').oninput = drawPoly; new ResizeObserver(drawPoly).observe(pc);
  /* ---------- polygon map ---------- */
  const c3 = $('poly3'), g3 = c3.getContext('2d'), b3 = $('bif3'), gb = b3.getContext('2d'); const BIF = {};
  function fit(cv, cx) { const b = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1; cv.width = b.width * dpr; cv.height = b.height * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, b.width, b.height); return [b.width, b.height]; }
  function drawMap() { const q = +$('q3').value, ps = $('p3'); ps.max = Math.max(1, q - 1); ps.disabled = q < 3; if (+ps.value > q - 1) ps.value = Math.max(1, q - 1); const p = q === 1 ? 0 : +ps.value;
    const rm = LM.rmaxQ(q), r = Math.min(1 + (+$('r3').value) * (rm - 1), rm * (1 - 1e-9)); // at r_max itself the critical orbit lands on 1, then 0 $('q3Out').textContent = q; $('p3Out').textContent = p; $('r3Out').textContent = r.toFixed(4) + ' of ' + rm.toFixed(4);
    const o = LM.radii(q, r, 60000, 128), [w, h] = fit(c3, g3), sc = Math.min(w, h) * 0.46, X = (x, k) => w / 2 + x * sc * Math.cos(2 * Math.PI * k / q), Y = (x, k) => h / 2 - x * sc * Math.sin(2 * Math.PI * k / q);
    g3.strokeStyle = 'rgba(120,120,120,.35)'; g3.lineWidth = 1; for (let k = 0; k < q; k++) { g3.beginPath(); g3.moveTo(w / 2, h / 2); g3.lineTo(X(1, k), Y(1, k)); g3.stroke(); }
    g3.beginPath(); g3.arc(w / 2, h / 2, sc, 0, 2 * Math.PI); g3.stroke();
    const rs = o.period ? o.seq.slice(0, o.period) : o.seq;
    if (o.period && o.period <= 16 && q >= 2) { g3.strokeStyle = '#0f8a6a'; g3.lineWidth = 1.3; for (const x of rs) { g3.beginPath(); for (let k = 0; k <= q; k++) k ? g3.lineTo(X(x, k), Y(x, k)) : g3.moveTo(X(x, k), Y(x, k)); g3.stroke(); } }
    g3.fillStyle = '#6c46c4'; for (const x of rs) for (let k = 0; k < q; k++) g3.fillRect(X(x, k) - 1.5, Y(x, k) - 1.5, 3, 3);
    if (o.period && o.period <= 8) { g3.strokeStyle = 'rgba(194,65,12,.8)'; g3.lineWidth = 1; g3.beginPath(); const L = o.period * q; for (let n = 0; n <= L; n++) { const x = o.seq[n % o.period], k = (p * (o.start + n)) % q; n ? g3.lineTo(X(x, k), Y(x, k)) : g3.moveTo(X(x, k), Y(x, k)); } g3.stroke(); }
    const name = q === 1 ? 'point' : q === 2 ? 'segment' : 'regular ' + q + '-gon'; let msg;
    if (q === 1) msg = 'q = 1 is the logistic map itself. ';
    else msg = '';
    const gc = (a, b) => b ? gc(b, a % b) : a, g = q > 1 ? gc(p, q) : 1, part = q / g, split = g > 1 ? ' The step shares the factor ' + g + ' with q, so the attractor is ' + g + ' separate cycles, each on ' + part + ' of the spokes' + (part === 2 ? ' (a segment).' : ' (a regular ' + part + '-gon).') : '';
    if (o.period === 1) msg += (g > 1 ? 'The vertices of one ' : 'One ') + name + ', radius ' + o.seq[0].toFixed(4) + ' (exact value (1 − 1/r)^(1/q) = ' + Math.pow(1 - 1 / r, 1 / q).toFixed(4) + ')' + (g === 1 && p > 1 && p < q - 1 ? ', visited in steps of ' + p + ' as a star.' : '.') + split;
    else if (o.period) msg += o.period + ' nested ' + name + 's: the radius has period ' + o.period + '.' + split;
    else msg += 'No period up to 64 found: chaotic bands, or a radius still settling next to a doubling point.' + (q > 1 ? ' Every point sits on one of the ' + q + ' spokes.' : '');
    $('map3Out').textContent = msg; c3.setAttribute('aria-label', 'Attractor of the polygon map for q = ' + q + ', p = ' + p + ', r = ' + r.toFixed(4) + '. ' + msg);
    const [bw, bh] = fit(b3, gb), cols = Math.max(120, Math.min(520, Math.round(bw))); if (!BIF[q] || BIF[q].length !== cols) { const A = []; for (let i = 0; i < cols; i++) { const rr = 1 + (i + 0.5) / cols * (rm - 1); A.push(LM.radii(q, rr, 400, 60).seq); } BIF[q] = A; }
    gb.fillStyle = 'rgba(108,70,196,.55)'; BIF[q].forEach((a, i) => { for (const x of a) gb.fillRect(i / cols * bw, bh - 4 - x * (bh - 8), 1.2, 1.2); });
    gb.strokeStyle = '#c2410c'; gb.lineWidth = 1.2; const mx = (r - 1) / (rm - 1) * bw; gb.beginPath(); gb.moveTo(mx, 0); gb.lineTo(mx, bh); gb.stroke();
    b3.setAttribute('aria-label', 'Bifurcation diagram of the radius map for q = ' + q + ', r from 1 to ' + rm.toFixed(4) + ', marker at r = ' + r.toFixed(4)); }
  for (const id of ['q3', 'p3', 'r3']) $(id).oninput = drawMap; new ResizeObserver(drawMap).observe(c3);
  syncDepth(); resize(); build(); drawPoly();
})();
