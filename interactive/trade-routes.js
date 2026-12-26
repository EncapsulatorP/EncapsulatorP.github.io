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
// ---- Unit-distance routes (Erdős 1946; disproof of his conjecture and Sawin's explicit bound, 2026). Ports are points of a ring
// Z[ζ_m] seen in the plane through ζ_m = e^(2πi/m); a route joins two ports whose difference has squared length exactly T.
// All tests are exact integer arithmetic in the ring.
const RINGS = { 4: { name: 'ℤ[i], square grid', red: [-1, 0] }, 6: { name: 'ℤ[ω], triangular lattice', red: [-1, 1] }, 5: { name: 'ℤ[ζ₅]', red: [-1, -1, -1, -1] }, 8: { name: 'ℤ[ζ₈]', red: [-1, 0, 0, 0] }, 12: { name: 'ℤ[ζ₁₂]', red: [-1, 0, 1, 0] } };
function ring(m) {
  const R = RINGS[m]; if (R.pow) return R; const d = R.red.length, pow = [Array.from({ length: d }, (_, i) => (i ? 0 : 1))];
  for (let k = 1; k < m; k++) { const p = pow[k - 1], top = p[d - 1], q = [0].concat(p.slice(0, d - 1)); for (let i = 0; i < d; i++) q[i] += top * R.red[i]; pow.push(q); }
  R.d = d; R.pow = pow; R.cos = pow.map((_, k) => Math.cos(2 * Math.PI * k / m)); R.sin = pow.map((_, k) => Math.sin(2 * Math.PI * k / m));
  const seen = new Set(); R.steps = []; for (const p of pow) for (const s of [1, -1]) { const v = p.map(c => s * c), key = v.join(); if (!seen.has(key)) { seen.add(key); R.steps.push(v); } }
  return R;
}
// z·conj(z) as an element of the ring; the squared length is the integer T exactly when this equals [T, 0, ..., 0].
function normElement(m, z) { const R = ring(m), out = new Array(R.d).fill(0); for (let i = 0; i < R.d; i++) if (z[i]) for (let j = 0; j < R.d; j++) if (z[j]) { const p = R.pow[((i - j) % m + m) % m], c = z[i] * z[j]; for (let k = 0; k < R.d; k++) out[k] += c * p[k]; } return out; }
function isLength(m, z, T) { const v = normElement(m, z); if (v[0] !== T) return false; for (let k = 1; k < v.length; k++) if (v[k] !== 0) return false; return true; }
function embed(m, z) { const R = ring(m); let x = 0, y = 0; for (let k = 0; k < R.d; k++) { x += z[k] * R.cos[k]; y += z[k] * R.sin[k]; } return [x, y]; }
// Candidate ports: for the two lattices, the points nearest the origin; for the richer rings, the points reached from the
// origin by the fewest unit steps (ties broken by distance from the origin).
function candidates(m, count) {
  const R = ring(m);
  if (R.d === 2) { const out = [], r = Math.ceil(Math.sqrt(count)) + 2; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { const z = [a, b], e = embed(m, z); out.push({ z, e, key: e[0] * e[0] + e[1] * e[1] + 1e-9 * Math.atan2(e[1], e[0]) }); } return out.sort((p, q) => p.key - q.key).slice(0, count); }
  const start = new Array(R.d).fill(0), seen = new Map([[start.join(), 0]]), out = []; let layer = [start], depth = 0;
  while (out.length < count && layer.length) { const pts = layer.map(z => { const e = embed(m, z); return { z, e, key: depth * 1e6 + e[0] * e[0] + e[1] * e[1] }; }).sort((p, q) => p.key - q.key); out.push(...pts); const next = []; depth++;
    for (const z of layer) for (const s of R.steps) { const w = z.map((c, i) => c + s[i]), key = w.join(); if (!seen.has(key)) { seen.set(key, depth); next.push(w); } } layer = next; }
  return out.slice(0, count);
}
// Routes among a set of ports for a target squared length T, then peeling: drop the port with the fewest routes until n remain.
function routesAmong(m, pts, T) { const E = []; for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) { const a = pts[i].z, b = pts[j].z, d = a.map((c, k) => c - b[k]); if (isLength(m, d, T)) E.push([i, j]); } return E; }
function peel(m, pts, T, n) {
  let E = routesAmong(m, pts, T); const alive = pts.map(() => true), deg = pts.map(() => 0), adj = pts.map(() => []); for (const [i, j] of E) { deg[i]++; deg[j]++; adj[i].push(j); adj[j].push(i); }
  for (let left = pts.length; left > n; left--) { let worst = -1; for (let i = 0; i < pts.length; i++) if (alive[i] && (worst < 0 || deg[i] < deg[worst] || (deg[i] === deg[worst] && pts[i].key > pts[worst].key))) worst = i; alive[worst] = false; for (const j of adj[worst]) if (alive[j]) deg[j]--; }
  const index = new Map(); const kept = pts.filter((p, i) => { if (alive[i]) index.set(i, index.size); return alive[i]; });
  return { pts: kept, edges: E.filter(([i, j]) => alive[i] && alive[j]).map(([i, j]) => [index.get(i), index.get(j)]) };
}
// The library of route configurations for n ports. Each entry lists the squared lengths T it tries; the best T is kept.
const ROUTE_LIBRARY = [
  { id: 'line', name: 'Ports in a line', m: 4, note: 'n − 1 routes', scales: [1], line: true },
  { id: 'grid', name: 'Square grid', m: 4, note: 'ℤ[i], routes of length 1', scales: [1] },
  { id: 'gridT', name: 'Square grid, best scale', m: 4, note: 'ℤ[i], Erdős 1946: routes of length √T', scales: [1, 2, 4, 5, 8, 9, 10, 13, 16, 17, 18, 20, 25, 26, 29, 32, 34, 36, 37, 40, 41, 45, 50, 65, 85] },
  { id: 'tri', name: 'Triangular lattice', m: 6, note: 'ℤ[ω], routes of length 1', scales: [1] },
  { id: 'triT', name: 'Triangular lattice, best scale', m: 6, note: 'ℤ[ω], routes of length √T', scales: [1, 3, 4, 7, 9, 12, 13, 16, 19, 21, 25, 27, 28, 31, 36, 37, 39, 43, 48, 49, 91] },
  { id: 'z5', name: 'Five-fold ring', m: 5, note: 'ℤ[ζ₅], ten unit directions', scales: [1] },
  { id: 'z8', name: 'Eight-fold ring', m: 8, note: 'ℤ[ζ₈], eight unit directions', scales: [1] },
  { id: 'z12', name: 'Twelve-fold ring', m: 12, note: 'ℤ[ζ₁₂], twelve unit directions', scales: [1] }];
function buildRoutes(entry, n, T) {
  if (entry.line) { const pts = Array.from({ length: n }, (_, i) => ({ z: [i, 0], e: [i - (n - 1) / 2, 0], key: i })); return { T: 1, pts, edges: pts.slice(1).map((_, i) => [i, i + 1]) }; }
  const r = peel(entry.m, candidates(entry.m, Math.ceil(1.5 * n) + 8), T, n); return { T, pts: r.pts, edges: r.edges };
}
function bestRoutes(entry, n) { let best = null; for (const T of entry.scales) { const r = buildRoutes(entry, n, T); if (!best || r.edges.length > best.edges.length) best = r; } return best; }
// Exact maxima u(n) for n = 1..21 (Alexeev, Mixon and Parshall; OEIS A186705).
const KNOWN_MAX = [0, 1, 3, 5, 7, 9, 12, 14, 18, 20, 23, 27, 30, 33, 37, 41, 43, 46, 50, 54, 57];
// ---- Routes from n − 1 to n + 2, two readings.
// (a) Skip chords: for every step n of the Hilbert route, the straight chord from cell n − 1 to cell n + 2 (three steps on).
//     On the flat map its squared length is 1 (a U-turn), 5 (one corner) or 9 (straight on). On a shape the chord is taken in 3D.
function skipChords(port, k, flip, n) {
  const N = 1 << k, cells = route(k, flip), P = cells.map(c => place(port, (c[0] + 0.5) / N, (c[1] + 0.5) / N, n)), counts = { 1: 0, 5: 0, 9: 0 }; let chord = 0, path = 0;
  const d = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (let i = 0; i + 3 < cells.length; i++) { counts[(cells[i + 3][0] - cells[i][0]) ** 2 + (cells[i + 3][1] - cells[i][1]) ** 2]++; chord += d(P[i], P[i + 3]); path += d(P[i], P[i + 1]) + d(P[i + 1], P[i + 2]) + d(P[i + 2], P[i + 3]); }
  return { counts, total: cells.length - 3, ratio: chord / path };
}
// (b) Port counts: m ports spaced evenly along the route on the shape, joined when their straight 3D distance is at most one
//     day's sail d. Compared for m = n − 1, n, n + 1, n + 2.
function portsOnShape(port, k, flip, n, m) { const N = 1 << k, cells = route(k, flip), L = cells.length, out = []; for (let j = 0; j < m; j++) { const c = cells[Math.min(L - 1, Math.floor((j + 0.5) * L / m))]; out.push({ uv: [(c[0] + 0.5) / N, (c[1] + 0.5) / N], p: place(port, (c[0] + 0.5) / N, (c[1] + 0.5) / N, n) }); } return out; }
function sailRoutes(pts, d) { const E = []; for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++) if (Math.hypot(pts[i].p[0] - pts[j].p[0], pts[i].p[1] - pts[j].p[1], pts[i].p[2] - pts[j].p[2]) <= d) E.push([i, j]); return E; }
function sailWindow(port, k, flip, n, ports, d) { return [ports - 1, ports, ports + 1, ports + 2].map(m => { const pts = portsOnShape(port, k, flip, n, m), E = sailRoutes(pts, d), deg = pts.map(() => 0); for (const [i, j] of E) { deg[i]++; deg[j]++; } return { m, pts, edges: E, routes: E.length, lonely: deg.filter(v => v === 0).length }; }); }

// The low bit of a base-four quadrant chooses x. Rows start at the top.
function mortonCell(k, d) {
  let x = 0, y = 0;
  for (let i = 0; i < k; ++i, d >>= 2) {
    x |= (d & 1) << i;
    y |= ((d >> 1) & 1) << i;
  }
  return [x, y];
}

// Every leg is counted, including the long Morton jumps. No return leg.
// j is the number of the destination cell, starting at zero.
function solarRoute(k, kind, digits) {
  const cell = kind === 'z' ? mortonCell : hilbertCell;
  const cells = Array.from({ length: 4 ** k }, (_, d) => cell(k, d));
  const weights = [];
  let A = 0, B = 0;
  for (let j = 1; j < cells.length; ++j) {
    let r = 0;
    for (let q = j; q % 4 === 0; q /= 4) ++r;
    const weight = digits ? 1 + digits[r] : 1;
    weights.push(weight);
    A += weight * (cells[j][0] - cells[j - 1][0]) ** 2;
    B += weight * (cells[j][1] - cells[j - 1][1]) ** 2;
  }
  return { cells, weights, A, B };
}

function solarEnergy(A, B, t) {
  const x = A * Math.exp(2 * t), y = B * Math.exp(-2 * t);
  return { x, y, total: x + y, share: x / (x + y), balance: Math.log(B / A) / 4 };
}

// Hopf image of (w,1) / sqrt(1+|w|²). In the second view, rotate w by -i
// so that each sun puts its own axis across the screen before camera rotation.
function hopfSun(x, y, axis) {
  const u = axis === 'x' ? x : y, v = axis === 'x' ? y : -x;
  const r2 = u * u + v * v, den = 1 + r2;
  return [2 * u / den, 2 * v / den, (r2 - 1) / den];
}
/*MATH-END*/

const $ = id => document.getElementById(id), canvas = $('trCanvas'), ctx = canvas.getContext('2d'), stage = $('trStage'), lab = $('tr-lab');
const embedded = window.parent !== window; if (embedded) document.documentElement.classList.add('ix-embedded');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const C = { blue: [40, 76, 173], violet: [108, 70, 196], pink: [224, 69, 127], amber: [238, 154, 18], sky: [47, 143, 216], ink: '#18243a', mut: '#525c74', line: '#dde2ef' }, RAMP = [C.blue, C.violet, C.pink, C.amber];
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`, hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const ramp = f => { const g = Math.min(0.9999, Math.max(0, f)) * (RAMP.length - 1), i = Math.floor(g), u = g - i; return RAMP[i].map((v, j) => Math.round(v + u * (RAMP[i + 1][j] - v))); };
const state = { port: PORTS[0], k: 4, flip: FLIPS[0], fold: 1, n: 2, playing: !reduceMotion, ports: true, grid: true, mode: 'hilbert', skip: false, p3: false, p3n: 24, p3d: 0.45, p3pick: 1, unitN: 30, unitRows: null, unitPick: null, unitJob: null, yaw: -0.6, pitch: 0.42, zoom: 1, dragging: false, last: 0, clock: 0, ship: 0, dirty: true, auto: !reduceMotion };
const GUESTS = { dinner: dinnerGuests(160, 40, 5), dinner13: dinnerGuests(160, 40, 13) };
const flat = (u, v) => [(2 * u - 1) * 1.05, (2 * v - 1) * 1.05, 0];
const at = (u, v) => { const a = flat(u, v), b = place(state.port, u, v, state.n), f = state.fold * state.fold * (3 - 2 * state.fold); return [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1]), a[2] + f * (b[2] - a[2])]; };

function refresh() {
  const p = state.port, N = 1 << state.k, m = routeMetrics(p, state.k, state.flip, state.n), T = tessellation(p, Math.max(4, N)), closers = closingFlips(p, state.k);
  $('statClosed').textContent = m.closed ? 'closed round trip' : 'open, two ends'; $('statLen').textContent = m.length.toFixed(2); $('statStretch').textContent = m.stretch.toFixed(2);
  $('statPorts').textContent = `4 corners → ${T.corners}`; $('statChi').textContent = `${T.V} − ${T.E} + ${T.F} = ${T.chi}`; $('valK').textContent = `${N} × ${N} = ${N * N} cells`; $('valN').textContent = state.n.toFixed(2); $('valFold').textContent = Math.round(100 * state.fold) + '%';
  $('wordBox').innerHTML = `<b>${p.name}</b>: ${p.word}.<br>Flips that close the route: <b>${closers.length} of 8</b>${closers.length ? '' : ' (the route always has two ends here)'}.<br>From: ${p.from.map(f => `<a href="${f[0]}" target="_top">${f[1]}</a>`).join(' · ')}`;
  document.querySelectorAll('[data-flip]').forEach(b => { b.classList.toggle('on', b.dataset.flip === state.flip.id); b.classList.toggle('closer', closers.includes(b.dataset.flip)); });
  { const sk = skipChords(p, state.k, state.flip, state.n), win = sailWindow(p, state.k, state.flip, state.n, state.p3n, state.p3d);
    $('skipInfo').innerHTML = `On the flat map the ${fmt(sk.total)} chords are <b>${sk.counts[9]}</b> straight (length 3), <b>${sk.counts[5]}</b> round one corner (√5) and <b>${sk.counts[1]}</b> across a U-turn (1). On this shape a chord is <b>${(100 * sk.ratio).toFixed(1)}%</b> as long as the three steps it replaces.`;
    document.querySelectorAll('[data-p3]').forEach((b, i) => { b.textContent = win[i].m + ' ports'; b.classList.toggle('on', i === state.p3pick); });
    $('sailBody').innerHTML = PORTS.map(q => { const w = sailWindow(q, state.k, FLIPS[0], 2, state.p3n, state.p3d), c = skipChords(q, state.k, FLIPS[0], 2); return `<tr class="${q === p ? 'cur' : ''}"><td>${q.name}</td><td>${(100 * c.ratio).toFixed(1)}%</td>` + w.map(x => `<td>${x.routes}</td>`).join('') + '</tr>'; }).join('');
    $('valP3n').textContent = state.p3n; $('valP3d').textContent = state.p3d.toFixed(2); $('sailHead').innerHTML = '<th>shape</th><th>chord ÷ path</th>' + [-1, 0, 1, 2].map(o => `<th>${state.p3n + o}</th>`).join(''); }
  $('rowN').style.display = $('noteN').style.display = p.id === 'fermat' ? '' : 'none';
  $('portBody').innerHTML = PORTS.map(q => { const t = tessellation(q, 16), c = closingFlips(q, 4), mm = routeMetrics(q, 4, FLIPS.find(fl => fl.id === (c[0] || 'e')), 2); return `<tr class="${q === p ? 'cur' : ''}"><td>${q.name}</td><td>${q.word}</td><td>${c.length} of 8</td><td>${t.corners}</td><td>${t.chi}</td><td>${mm.length.toFixed(1)}</td></tr>`; }).join('');
  state.dirty = true;
}
let cam = null;
const project = q => { const x1 = q[0] * cam.cY - q[2] * cam.sY, z1 = q[0] * cam.sY + q[2] * cam.cY, y2 = q[1] * cam.cP - z1 * cam.sP, z2 = q[1] * cam.sP + z1 * cam.cP, p = 3.6 / (3.6 + z2); return [cam.cx + x1 * cam.R * p, cam.cy - y2 * cam.R * p]; };
// ---- unit-length routes: search the library, rank it, draw the chosen configuration
function startRouteSearch() {
  state.mode = 'unit'; syncMode();
  state.unitRows = ROUTE_LIBRARY.map(e => ({ entry: e, best: null, tried: 0 })); state.unitPick = null; $('btnRoutes').textContent = 'Searching…';
  state.unitJob = (function* () { for (const row of state.unitRows) for (const T of row.entry.scales) { const r = buildRoutes(row.entry, state.unitN, T); row.tried++; if (!row.best || r.edges.length > row.best.edges.length) row.best = r; state.unitPick = row; yield; } })();
  state.dirty = true; wake();
}
function stepRouteSearch() { const t0 = performance.now(); while (state.unitJob && performance.now() - t0 < 10) { if (state.unitJob.next().done) { state.unitJob = null; $('btnRoutes').textContent = 'Search again'; state.unitPick = state.unitRows.slice().sort((a, b) => b.best.edges.length - a.best.edges.length)[0]; } } drawRouteList(); state.dirty = true; }
function drawRouteList() {
  const rows = state.unitRows; if (!rows) return; const n = state.unitN, ranked = rows.filter(r => r.best).sort((a, b) => b.best.edges.length - a.best.edges.length), top = ranked.length ? ranked[0].best.edges.length : 1, known = KNOWN_MAX[n - 1];
  $('routeList').innerHTML = ranked.map((r, i) => `<button type="button" class="route-row${r === state.unitPick ? ' on' : ''}" data-route="${r.entry.id}"><span>${i + 1}. ${r.entry.name}${r.best.T > 1 ? ' · √' + r.best.T : ''}</span><i style="width:${Math.round(60 * r.best.edges.length / top)}px"></i><b>${r.best.edges.length}</b></button>`).join('');
  document.querySelectorAll('[data-route]').forEach(b => b.addEventListener('click', () => { state.unitPick = rows.find(r => r.entry.id === b.dataset.route); drawRouteList(); state.dirty = true; }));
  const p = state.unitPick; if (!p || !p.best) return; const u = p.best.edges.length;
  $('routeInfo').innerHTML = `<b>${p.entry.name}</b> (${p.entry.note}): <b>${u}</b> routes between ${n} ports, ${(2 * u / n).toFixed(2)} per port, exponent log u ÷ log n = <b>${(Math.log(u) / Math.log(n)).toFixed(3)}</b>.` + (known !== undefined ? `<br>Proved maximum for ${n} ports: <b>${known}</b> (Alexeev, Mixon and Parshall).` : '') + (state.unitJob ? '' : `<br>Best of the library: <b>${ranked[0].entry.name}</b> with ${top}.`);
}
function drawUnit(w, h) {
  const p = state.unitPick; ctx.font = '700 11px ui-monospace, monospace'; ctx.fillStyle = C.ink;
  if (!p || !p.best) { ctx.fillText('Press “Find the best configuration” to place the ports.', 24, 34); return; }
  const sc = 1 / Math.sqrt(p.best.T), P = p.best.pts.map(q => [q.e[0] * sc, q.e[1] * sc]); let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity; for (const q of P) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
  const k = Math.min((w - 80) / Math.max(1, x1 - x0), (h - 110) / Math.max(1, y1 - y0)), X = q => w / 2 + (q[0] - (x0 + x1) / 2) * k, Y = q => h / 2 + 12 - (q[1] - (y0 + y1) / 2) * k;
  ctx.lineWidth = P.length > 80 ? 0.9 : 1.5; for (const [i, j] of p.best.edges) { const a = Math.atan2(P[j][1] - P[i][1], P[j][0] - P[i][0]); ctx.strokeStyle = rgba(ramp(((a / Math.PI) % 1 + 1) % 1), 0.8); ctx.beginPath(); ctx.moveTo(X(P[i]), Y(P[i])); ctx.lineTo(X(P[j]), Y(P[j])); ctx.stroke(); }
  for (const q of P) { ctx.fillStyle = '#fff'; ctx.strokeStyle = hex(C.pink); ctx.lineWidth = 1.8; ctx.beginPath(); ctx.arc(X(q), Y(q), P.length > 80 ? 3 : 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  ctx.fillStyle = C.ink; ctx.fillText(`${p.entry.name}: ${P.length} ports, ${p.best.edges.length} routes of exactly one day’s sail` + (p.best.T > 1 ? ` (lattice step 1/√${p.best.T})` : ''), 24, 28);
  ctx.fillStyle = C.mut; ctx.font = '600 10px ui-monospace, monospace'; ctx.fillText('every line has length exactly 1 · colour shows its direction', 24, 44);
}
// The two suns share a route and a clock, independent of the folding map.
const sun = {
  t: 0, yaw: -0.24, pitch: 0.22, playing: !reduceMotion, progress: 0,
  route: null, cache: null, current: -1
};
const sunMap = $('sunMap'), mapCtx = sunMap.getContext('2d');
const energyFormat = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });
const energyText = n => energyFormat.format(n);
function loadCargo() {
  const k = +$('sunOrder').value, kind = $('sunKind').value, p = +$('sunBase').value;
  const digits = p ? window.CarryDrift.lifts(p)[2].slice(0, k) : null;
  sun.route = solarRoute(k, kind, digits);
  sun.N = 2 ** k;
  sun.progress = 0;
  $('sunLeg').max = sun.route.weights.length;
  $('sunNext').hidden = kind !== 'z';
  $('sunCargo').textContent = digits
    ? 'Lift of 2, low digits first · ' + digits.join(' · ') + '. Count the base-4 carries on this leg. Skip that many digits and add one to the next digit for the load.'
    : 'Each leg carries one unit. Try a lift to change the price of crossing between blocks.';
  updateSuns();
}

function updateSuns() {
  if (!sun.route) return loadCargo();
  const { A, B, cells } = sun.route;
  const { x, y, total, share } = solarEnergy(A, B, sun.t);
  const sx = Math.exp(sun.t), sy = 1 / sx;
  sun.points = cells.map(([i, j]) => [((2 * i + 1) / sun.N - 1) * sx, (1 - (2 * j + 1) / sun.N) * sy]);
  sun.share = share;
  const tenths = Math.round(share * 1000);
  $('sunX').textContent = (tenths / 10).toFixed(1) + '%';
  $('sunY').textContent = ((1000 - tenths) / 10).toFixed(1) + '%';
  $('sunStretch').value = sun.t;
  $('sunT').textContent = 't = ' + sun.t.toFixed(3);
  $('sunEx').textContent = energyText(x);
  $('sunEy').textContent = energyText(y);
  $('sunTotal').textContent = energyText(total);
  $('sunProduct').textContent = energyText(A * B);
  const min = 2 * Math.sqrt(A * B);
  $('sunSaving').textContent = Math.abs(x - y) < total * 1e-10
    ? 'Balanced. Both axes cost ' + energyText(x) + ' each. This is the minimum.'
    : 'Minimum ' + energyText(min) + ' · Balance cuts the total by ' + (100 * (1 - min / total)).toFixed(2) + '%.';
  $('sunSail').textContent = sun.playing ? 'Pause ship' : 'Sail';
  sun.current = -1;
  sun.cache = null;
  state.dirty = true;
}

function pickLeg(index) {
  sun.playing = false;
  sun.progress = index + 0.5;
  $('sunSail').textContent = 'Sail';
  sun.current = -1;
  state.dirty = true;
}
for (const id of ['sunKind', 'sunOrder', 'sunBase']) $(id).addEventListener('change', loadCargo);
$('sunStretch').addEventListener('input', e => { sun.t = +e.target.value; updateSuns(); });
$('sunBalance').addEventListener('click', () => {
  const { A, B } = sun.route;
  sun.t = solarEnergy(A, B, 0).balance;
  updateSuns();
});
$('sunReset').addEventListener('click', () => {
  sun.t = 0; sun.yaw = -0.24; sun.pitch = 0.22; sun.progress = 0;
  updateSuns();
});
$('sunLeg').addEventListener('input', e => pickLeg(+e.target.value - 1));
$('sunNext').addEventListener('click', () => {
  const { cells, weights } = sun.route;
  for (let step = 1; step <= weights.length; ++step) {
    const i = (Math.floor(sun.progress) + step) % weights.length;
    if (Math.abs(cells[i][0] - cells[i + 1][0]) + Math.abs(cells[i][1] - cells[i + 1][1]) > 1) {
      pickLeg(i); break;
    }
  }
});
$('sunSail').addEventListener('click', () => {
  sun.playing = !sun.playing;
  $('sunSail').textContent = sun.playing ? 'Pause ship' : 'Sail';
  state.dirty = true;
});

// Two oblique views of the Hopf base sphere. Depth, before the last
// orthographic projection, determines which parts of the track are faint.
const sunColours = [
  { axis: 'x', rim: '#ea8111', ink: '#8b3505', core: '#fff6a6', edge: '#ffb12f', glow: '#ffbc36' },
  { axis: 'y', rim: '#644acc', ink: '#332179', core: '#e0e8ff', edge: '#a18af9', glow: '#a08aff' }
];
const TAU = 2 * Math.PI;
function sunView(cx, cy, R, colour) {
  const ca = Math.cos(sun.yaw), sa = Math.sin(sun.yaw);
  const cb = Math.cos(sun.pitch), sb = Math.sin(sun.pitch);
  function project3(x, y, z) {
    const u = ca * x + sa * z, v = ca * z - sa * x;
    return [cx + R * u, cy - R * (cb * y - sb * v), sb * y + cb * v];
  }
  const chart = (x, y) => project3(...hopfSun(x, y, colour.axis));
  return { cx, cy, R, colour, chart, project3 };
}

function drawSun(g, view, share) {
  const { cx, cy, R, colour: c, chart, project3 } = view;
  const arc = (r, f = 1) => { g.beginPath(); g.arc(cx, cy, r * R, -TAU / 4, TAU * (f - 0.25)); };
  g.save();
  const glow = g.createRadialGradient(cx, cy, 0.93 * R, cx, cy, 1.43 * R);
  glow.addColorStop(0, c.glow + '80'); glow.addColorStop(1, c.glow + '00');
  arc(1.43); g.fillStyle = glow; g.fill();
  g.strokeStyle = c.rim; g.globalAlpha = 0.28 + 0.5 * share;
  g.lineWidth = 1;
  g.beginPath();
  for (let i = 0; i < 120; ++i) {
    const a = TAU * i / 120, dx = R * Math.cos(a), dy = R * Math.sin(a);
    const ray = 1.14 + (i % 10 === 0 ? 0.105 : i % 5 === 0 ? 0.065 : 0.013) * (0.6 + share);
    g.moveTo(cx + 1.115 * dx, cy + 1.115 * dy);
    g.lineTo(cx + ray * dx, cy + ray * dy);
  }
  g.stroke(); g.globalAlpha = 1;
  g.lineWidth = Math.max(2.5, R * 0.035);
  arc(1.064); g.strokeStyle = c.rim + '38'; g.stroke();
  arc(1.064, share); g.strokeStyle = c.rim; g.stroke();
  const skin = g.createRadialGradient(cx - R * 0.34, cy - R * 0.41, 0, cx, cy, R);
  skin.addColorStop(0, '#fff'); skin.addColorStop(0.55, c.core); skin.addColorStop(1, c.edge);
  arc(1); g.fillStyle = skin; g.fill(); g.clip();
  g.lineWidth = 0.75; g.strokeStyle = c.ink + '39';
  g.beginPath();
  for (let i = -5; i <= 5; ++i) {
    const a = i * Math.PI / 12;
    for (let q = 0; q <= 96; ++q) {
      const b = TAU * q / 96;
      const p = project3(Math.cos(a) * Math.cos(b), Math.sin(a), Math.cos(a) * Math.sin(b));
      if (q === 0 || p[2] > 0) g.moveTo(p[0], p[1]); else g.lineTo(p[0], p[1]);
    }
  }
  g.stroke();
  // Sample each straight leg before the nonlinear map. Splitting at
  // depth zero avoids drawing long jumps as chords through the sun.
  const paths = [new Path2D(), new Path2D()];
  let prev = chart(...sun.points[0]);
  for (let i = 1; i < sun.points.length; ++i) {
    const a = sun.points[i - 1], b = sun.points[i];
    const n = Math.max(2, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) * 26));
    for (let j = 1; j <= n; ++j) {
      const pt = chart(a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n);
      const path = paths[Number(pt[2] + prev[2] <= 0)];
      path.moveTo(prev[0], prev[1]); path.lineTo(pt[0], pt[1]);
      prev = pt;
    }
  }
  g.lineCap = 'round';
  g.lineWidth = Math.max(0.85, Math.min(2.35, R * 0.135 / sun.N));
  g.globalAlpha = 0.23; g.strokeStyle = c.ink; g.stroke(paths[0]);
  g.globalAlpha = 0.94; g.stroke(paths[1]);
  g.restore();
}

function makeSunChart(w, h) {
  const R = Math.min(w * 0.189, h * 0.365);
  const views = sunColours.map((c, i) => sunView(w * (0.25 + i * 0.5), h / 2, R, c));
  // Keep the static geometry off the animation path. Rebuild on resize,
  // rotation, stretch and route changes, never on a sailing tick.
  const layer = document.createElement('canvas');
  layer.width = canvas.width; layer.height = canvas.height;
  const g = layer.getContext('2d');
  g.setTransform(ctx.getTransform());
  views.forEach((v, i) => drawSun(g, v, i ? 1 - sun.share : sun.share));

  const flat = document.createElement('canvas');
  const side = flat.width = flat.height = sunMap.width;
  const scale = side * 0.445 / Math.exp(Math.abs(sun.t));
  const flatPoint = (x, y) => [side / 2 + x * scale, side / 2 - y * scale];
  const m = flat.getContext('2d');
  m.lineWidth = 1; m.strokeStyle = '#ccd5ec'; m.beginPath();
  const X = Math.exp(sun.t), Y = 1 / X;
  for (let j = 0; j <= sun.N; ++j) {
    const f = 2 * j / sun.N - 1;
    m.moveTo(...flatPoint(f * X, -Y)); m.lineTo(...flatPoint(f * X, Y));
    m.moveTo(...flatPoint(-X, f * Y)); m.lineTo(...flatPoint(X, f * Y));
  }
  m.stroke(); m.strokeStyle = '#244896'; m.lineWidth = sun.N > 16 ? 1.35 : 3;
  m.beginPath();
  for (const p of sun.points) m.lineTo(...flatPoint(...p));
  m.stroke();
  return { layer, views, flat, flatPoint, w, h };
}
function drawSuns(w, h) {
  const old = sun.cache;
  if (!old || w !== old.w || h !== old.h || canvas.width !== old.layer.width || canvas.height !== old.layer.height)
    sun.cache = makeSunChart(w, h);
  const { layer, views, flat, flatPoint } = sun.cache;
  ctx.save(); ctx.resetTransform(); ctx.drawImage(layer, 0, 0); ctx.restore();
  const i = Math.floor(sun.progress), f = sun.progress - i;
  const a = sun.points[i], b = sun.points[i + 1];
  const along = u => [a[0] + u * (b[0] - a[0]), a[1] + u * (b[1] - a[1])];
  const { cells, weights } = sun.route;
  if (i !== sun.current) {
    sun.current = i;
    $('sunLeg').value = i + 1;
    $('sunCount').textContent = (i + 1) + ' / ' + weights.length;
    const dx = cells[i + 1][0] - cells[i][0], dy = cells[i][1] - cells[i + 1][1];
    const cost = weights[i] * ((dx * Math.exp(sun.t)) ** 2 + (dy * Math.exp(-sun.t)) ** 2);
    $('sunJump').textContent = 'Δx ' + dx + ' · Δy ' + dy + '\nLoad ×' + weights[i] + '\nCost ' + energyText(cost);
  }
  mapCtx.clearRect(0, 0, flat.width, flat.height);
  mapCtx.drawImage(flat, 0, 0);
  function marker(g, chart, r) {
    const pos = chart(...along(f));
    g.save();
    g.lineWidth = r * 0.7; g.strokeStyle = '#ed426f'; g.lineCap = 'round';
    g.beginPath(); g.moveTo(...chart(...a).slice(0, 2));
    for (let j = 1; j <= 28; ++j) g.lineTo(...chart(...along(j / 28)).slice(0, 2));
    g.stroke();
    g.fillStyle = '#142445'; g.strokeStyle = 'white'; g.lineWidth = r * 0.35;
    g.beginPath(); g.arc(pos[0], pos[1], r, 0, TAU); g.fill(); g.stroke();
    g.restore();
  }
  marker(mapCtx, flatPoint, 8);
  for (const view of views) marker(ctx, view.chart, Math.max(3.3, Math.min(6, view.R * 0.045)));
}

function syncMode() {
  const mode = state.mode, solar = mode === 'hopf';
  lab.classList.toggle('solar', solar);
  if (solar) lab.querySelector('.oc-rail').scrollTop = 0;
  $('hilbertStats').style.display = mode === 'hilbert' ? '' : 'none';
  $('unitStats').style.display = mode === 'unit' ? '' : 'none';
  $('portPills').style.opacity = mode === 'unit' ? 0.45 : 1;
  canvas.setAttribute('aria-label', solar ? 'Two Hopf views of a single route. Outer arcs show horizontal and vertical energy shares.' :
    mode === 'unit' ? 'Unit distance routes between ports' : 'A Hilbert route on a folding map');
  document.querySelectorAll('[data-mode]').forEach(b => {
    b.classList.toggle('on', b.dataset.mode === mode);
    b.setAttribute('aria-pressed', String(b.dataset.mode === mode));
  });
  if (solar) updateSuns();
  state.dirty = true;
  wake();
}
function render() {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
  if (state.mode === 'hopf') { drawSuns(w, h); return; }
  if (state.mode === 'unit') { drawUnit(w, h); return; }
  const turn = state.fold, yaw = state.yaw * turn, pitch = state.pitch * turn;
  cam = { cY: Math.cos(yaw), sY: Math.sin(yaw), cP: Math.cos(pitch), sP: Math.sin(pitch), R: Math.min(w, h) * 0.36 * state.zoom, cx: w / 2, cy: h / 2 };
  const N = 1 << state.k, sub = N <= 8 ? 4 : 2;
  if (state.grid && N <= 32) { ctx.strokeStyle = 'rgba(100,116,139,0.28)'; ctx.lineWidth = 0.7;
    for (let i = 0; i <= N; i++) for (const vertical of [true, false]) { ctx.beginPath(); for (let s = 0; s <= N * sub; s++) { const t = Math.min(0.99999, Math.max(0.00001, s / (N * sub))), e = Math.min(0.99999, Math.max(0.00001, i / N)), q = project(vertical ? at(e, t) : at(t, e)); if (s) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); } ctx.stroke(); } }
  if (GUESTS[state.port.id] && state.fold > 0.6) { ctx.fillStyle = rgba(C.sky, 0.5 * (state.fold - 0.6) / 0.4); for (const g of GUESTS[state.port.id]) { const q = project(g); ctx.fillRect(q[0] - 0.9, q[1] - 0.9, 1.8, 1.8); } }
  const cells = route(state.k, state.flip), P = cells.map(c => project(at((c[0] + 0.5) / N, (c[1] + 0.5) / N)));
  ctx.lineWidth = N <= 16 ? 2.4 : N <= 32 ? 1.5 : 1; ctx.lineJoin = 'round'; const routeAlpha = state.p3 ? 0.25 : state.skip ? 0.6 : 0.92;
  for (let i = 1; i < P.length; i++) { ctx.strokeStyle = rgba(ramp(i / P.length), routeAlpha); ctx.beginPath(); ctx.moveTo(P[i - 1][0], P[i - 1][1]); ctx.lineTo(P[i][0], P[i][1]); ctx.stroke(); }
  if (state.skip) { ctx.strokeStyle = rgba(C.amber, 0.55); ctx.lineWidth = 1; ctx.beginPath(); for (let i = 0; i + 3 < P.length; i++) { ctx.moveTo(P[i][0], P[i][1]); ctx.lineTo(P[i + 3][0], P[i + 3][1]); } ctx.stroke(); }
  if (state.p3) { const win = sailWindow(state.port, state.k, state.flip, state.n, state.p3n, state.p3d)[state.p3pick], Q = win.pts.map(q => project(at(q.uv[0], q.uv[1])));
    ctx.strokeStyle = rgba(C.pink, 0.8); ctx.lineWidth = 1.6; ctx.beginPath(); for (const [i, j] of win.edges) { ctx.moveTo(Q[i][0], Q[i][1]); ctx.lineTo(Q[j][0], Q[j][1]); } ctx.stroke();
    for (const q of Q) { ctx.fillStyle = '#fff'; ctx.strokeStyle = hex(C.pink); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q[0], q[1], 4.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); } }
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
  if (state.unitJob) stepRouteSearch();
  if (state.mode === 'hopf') {
    if (sun.playing) {
      const legs = sun.route.weights.length;
      sun.progress = (sun.progress + dt * Math.min(legs / 12, 12)) % legs;
      state.dirty = true;
    }
  } else if (state.playing) { state.ship = (state.ship + dt * 0.06) % 1; if (!state.dragging && state.fold > 0.5) state.yaw += dt * 0.2;
    if (state.auto) { state.clock += dt; const c = state.clock % 14; state.fold = c < 3 ? 0 : c < 6 ? (c - 3) / 3 : c < 12 ? 1 : 1 - (c - 12) / 2; $('sliderFold').value = state.fold; $('valFold').textContent = Math.round(100 * state.fold) + '%'; }
    state.dirty = true; }
  if (state.dirty) { render(); state.dirty = false; } raf = requestAnimationFrame(frame);
}
$('portPills').innerHTML = PORTS.map((p, i) => `<button type="button" class="pill${i ? '' : ' on'}" data-port="${p.id}">${p.name}</button>`).join('');
$('flipChips').innerHTML = FLIPS.map((f, i) => `<button type="button" class="chip${i ? '' : ' on'}" data-flip="${f.id}" title="${f.name}">${f.name}</button>`).join('');
document.querySelectorAll('[data-mode]').forEach(b => b.addEventListener('click', () => { state.mode = b.dataset.mode; syncMode(); }));
$('btnRoutes').addEventListener('click', startRouteSearch);
const fmt = v => v.toLocaleString('en-US');
$('btnSkip').addEventListener('click', e => { state.skip = !state.skip; e.target.classList.toggle('on', state.skip); state.dirty = true; });
$('btnP3').addEventListener('click', e => { state.p3 = !state.p3; e.target.classList.toggle('on', state.p3); state.dirty = true; });
document.querySelectorAll('[data-p3]').forEach((b, i) => b.addEventListener('click', () => { state.p3pick = i; state.p3 = true; $('btnP3').classList.add('on'); refresh(); }));
$('sliderP3n').addEventListener('input', e => { state.p3n = +e.target.value; refresh(); });
$('sliderP3d').addEventListener('input', e => { state.p3d = +e.target.value; refresh(); });
$('sliderUnitN').addEventListener('input', e => { state.unitN = +e.target.value; $('valUnitN').textContent = state.unitN; });
document.querySelectorAll('[data-port]').forEach(b => b.addEventListener('click', () => { state.mode = 'hilbert'; syncMode(); document.querySelectorAll('[data-port]').forEach(x => x.classList.toggle('on', x === b)); state.port = PORTS.find(p => p.id === b.dataset.port); refresh(); }));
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
canvas.addEventListener('pointermove', e => { if (!state.dragging) return;
  if (state.mode === 'hopf') {
    sun.yaw += (e.clientX - px) * 0.01;
    sun.pitch = Math.max(-1.5, Math.min(1.5, sun.pitch + (e.clientY - py) * 0.01));
    px = e.clientX; py = e.clientY; sun.cache = null; state.dirty = true; return;
  }
  state.yaw += (e.clientX - px) * 0.008; state.pitch = Math.max(-1.42, Math.min(1.42, state.pitch + (e.clientY - py) * 0.008)); px = e.clientX; py = e.clientY; state.dirty = true; });
const drop = () => { state.dragging = false; }; canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
canvas.addEventListener('wheel', e => { if (state.mode === 'hopf') return; e.preventDefault(); state.zoom = Math.max(0.5, Math.min(2.6, state.zoom * (e.deltaY < 0 ? 1.08 : 0.92))); state.dirty = true; }, { passive: false });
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
if (new URLSearchParams(location.search).get('mode') === 'hopf') state.mode = 'hopf';
syncMode(); refresh(); resize(); wake();
}());
