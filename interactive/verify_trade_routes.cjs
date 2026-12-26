/* Checks for The Tessellated Trade Routes (view 17). Run: node interactive/verify_trade_routes.cjs */
const assert = require('assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'trade-routes.js'), 'utf8');
const math = src.slice(src.indexOf('/*MATH-BEGIN*/'), src.indexOf('/*MATH-END*/')), M = {};
new Function('M', math + ';Object.assign(M,{hilbertCell,FLIPS,route,PORTS,neighbours,closes,closingFlips,tessellation,place,routeMetrics,DINNER_RIM,DINNER_RIM13,dinnerGuests,ring,isLength,embed,normElement,candidates,ROUTE_LIBRARY,bestRoutes,KNOWN_MAX,skipChords,sailWindow,portsOnShape,mortonCell,solarRoute,solarEnergy,hopfSun});')(M);
const port = id => M.PORTS.find(p => p.id === id);
// the route: every cell once, side-by-side moves, corner to corner along the bottom, for every flip
for (let k = 1; k <= 6; k++) for (const fl of M.FLIPS) {
  const N = 1 << k, r = M.route(k, fl); assert.strictEqual(new Set(r.map(c => c[0] * N + c[1])).size, N * N);
  for (let i = 1; i < r.length; i++) assert.strictEqual(Math.abs(r[i][0] - r[i - 1][0]) + Math.abs(r[i][1] - r[i - 1][1]), 1);
  if (fl.id === 'e') assert.deepStrictEqual([r[0], r[r.length - 1]], [[0, 0], [N - 1, 0]]);
  assert.ok(r[0][0] === r[r.length - 1][0] || r[0][1] === r[r.length - 1][1]);   // the two ends share a side of the map
}
// pattern and flip: order k + 1 is four copies of order k, the first and last transposed
for (let k = 1; k <= 5; k++) { const N = 1 << k, a = M.route(k, M.FLIPS[0]), b = M.route(k + 1, M.FLIPS[0]), Q = N * N;
  for (let d = 0; d < Q; d++) { assert.deepStrictEqual(b[d], [a[d][1], a[d][0]]); assert.deepStrictEqual(b[Q + d], [a[d][0], a[d][1] + N]); assert.deepStrictEqual(b[2 * Q + d], [a[d][0] + N, a[d][1] + N]); assert.deepStrictEqual(b[3 * Q + d], [2 * N - 1 - a[d][1], N - 1 - a[d][0]]); } }
// Hopf suns. Construct Morton order by copying whole quadrants, independently of bit interleaving.
const carry = require('./carry-drift-math.js');
const near = (a, b) => assert.ok(Math.abs(a - b) <= 1e-12 * Math.max(1, Math.abs(b)), `${a} ≠ ${b}`);
let quadrant = [[0, 0]];
for (let k = 1; k <= 5; k++) {
  const h = 2 ** (k - 1), size = 4 ** k;
  quadrant = [[0, 0], [h, 0], [0, h], [h, h]].flatMap(([u, v]) => quadrant.map(([x, y]) => [x + u, y + v]));
  assert.deepStrictEqual(Array.from({ length: size }, (_, i) => M.mortonCell(k, i)), quadrant);
  for (const p of [null, 3, 5, 7, 11, 13]) {
    const digits = p && carry.lifts(p)[2].slice(0, k);
    if (p) {
      const base = BigInt(p), q = base ** BigInt(k);
      assert.strictEqual(carry.valueOf(digits, p), carry.powmod(2n, q / base, q));
    }
    // The number of trailing zeros in the base-four step index is the trading level.
    const costs = Array.from({ length: size - 1 }, (_, i) => 1 + (p ? digits[(i + 1).toString(4).match(/0*$/)[0].length] : 0));
    for (const kind of ['z', 'hilbert']) {
      const cells = kind === 'z' ? quadrant : M.route(k, M.FLIPS[0]);
      const r = M.solarRoute(k, kind, digits);
      assert.deepStrictEqual(r.cells, cells);
      assert.deepStrictEqual(r.weights, costs);
      const sum = axis => costs.reduce((s, w, i) => s + w * (cells[i + 1][axis] - cells[i][axis]) ** 2, 0);
      const A = sum(0), B = sum(1);
      assert.deepStrictEqual([r.A, r.B], [A, B]);
      if (kind === 'z' && k === 3 && !p) assert.deepStrictEqual([A, B], [143, 47]);
      if (kind === 'z' && k === 3 && p === 5) assert.deepStrictEqual([A, B], [385, 129]);
      const best = Math.log(B / A) / 4;
      for (const t of [-1, 0, 1, best, best - 0.01, best + 0.01]) {
        const e = M.solarEnergy(A, B, t);
        near(e.x, A * Math.exp(t) ** 2); near(e.y, B / Math.exp(t) ** 2);
        near(e.x * e.y, A * B); near(e.total, e.x + e.y);
        near(e.share, e.x / e.total); near(e.balance, best);
        if (t === best) { near(e.share, 0.5); near(e.total, 2 * Math.sqrt(A * B)); }
        else if (Math.abs(t - best) > 1e-6) assert.ok(e.total > 2 * Math.sqrt(A * B));
      }
    }
  }
}
// Both cameras lie on S². Inverse stereographic coordinates recover the two orientations.
for (const [x, y] of [[0, 0], [1, 0], [0, 1], [-0.25, 0.75], [2, -3]]) {
  for (const axis of ['x', 'y']) {
    const [u, v, z] = M.hopfSun(x, y, axis);
    near(Math.hypot(u, v, z), 1);
    near(u / (1 - z), axis === 'x' ? x : y);
    near(v / (1 - z), axis === 'x' ? y : -x);
  }
}
// neighbours are mutual on every shape
for (const p of M.PORTS) for (const N of [4, 8]) for (let x = 0; x < N; x++) for (let y = 0; y < N; y++) for (const c of M.neighbours(p, N, x, y)) assert.ok(M.neighbours(p, N, c[0], c[1]).some(d => d[0] === x && d[1] === y));
// closing flips, the same for every order
const expect = { fermat: 'e,h,v,r2,t,r1,r3,a', torus: 'e,h,v,r2,t,r1,r3,a', klein: 't,r1,r3,a', mobius: '', drum: 'e,h,v,r2', top: 'e,h,v,r2', dinner: 'e,h,v,r2', dinner13: 'e,h,v,r2', funnel: 'e,h,v,r2' };
for (const p of M.PORTS) for (let k = 2; k <= 6; k++) assert.strictEqual(M.closingFlips(p, k).join(), expect[p.id]);
// tilings: V, E, F, Euler characteristic and corner ports
const T = id => { const t = M.tessellation(port(id), 16); return [t.V, t.E, t.F, t.chi, t.corners]; };
assert.deepStrictEqual(T('fermat'), [258, 512, 256, 2, 1]); assert.deepStrictEqual(T('torus'), [256, 512, 256, 0, 1]); assert.deepStrictEqual(T('klein'), [256, 512, 256, 0, 1]);
assert.deepStrictEqual(T('mobius'), [272, 528, 256, 0, 2]); assert.deepStrictEqual(T('drum'), [272, 528, 256, 0, 2]); assert.deepStrictEqual(T('top'), [242, 496, 256, 2, 2]); assert.deepStrictEqual(T('funnel'), [272, 528, 256, 0, 2]);
for (const p of M.PORTS) for (const N of [4, 8, 32]) assert.strictEqual(M.tessellation(p, N).chi, M.tessellation(p, 16).chi);
// placements respect the gluing, and the Fermat surface equation holds
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
for (const p of M.PORTS) for (let i = 0; i <= 40; i++) { const t = i / 40, P = (u, v) => M.place(p, u, v, 2);
  if (p.lr === 'straight') assert.ok(dist(P(0, t), P(1, t)) < 1e-12); if (p.lr === 'flip') assert.ok(dist(P(0, t), P(1, 1 - t)) < 1e-12);
  if (p.lr === 'fold') { assert.ok(dist(P(0, t), P(0, 1 - t)) < 1e-12); assert.ok(dist(P(1, t), P(1, 1 - t)) < 1e-12); }
  if (p.bt === 'straight') assert.ok(dist(P(t, 0), P(t, 1)) < 1e-12); if (p.bt === 'fold') { assert.ok(dist(P(t, 0), P(1 - t, 0)) < 1e-12); assert.ok(dist(P(t, 1), P(1 - t, 1)) < 1e-12); }
  if (p.bt === 'pinch') { assert.ok(dist(P(t, 0), P(0, 0)) < 1e-12); assert.ok(dist(P(t, 1), P(0, 1)) < 1e-12); } }
for (const n of [1, 2, 4, 8]) for (let i = 0; i <= 30; i++) for (let j = 0; j <= 30; j++) { const q = M.place(port('fermat'), i / 30, j / 30, n); assert.ok(Math.abs(Math.abs(q[0]) ** n + Math.abs(q[1]) ** n + Math.abs(q[2]) ** n - 1) < 1e-12); }
{ const q = M.place(port('funnel'), 0.3, 0.8, 2); assert.ok(Math.abs((q[0] * q[0] + q[2] * q[2]) * Math.abs(q[1]) - 0.07) < 1e-12); }
assert.deepStrictEqual([1, 2, 4, 8].map(n => M.routeMetrics(port('fermat'), 4, M.FLIPS[0], n).length.toFixed(2)), ['45.05', '60.72', '70.34', '74.70']);
// Collatz dinner top: rim on the parity ring of two odd steps in five; glued like the spinning top; guests near the rings
assert.strictEqual(M.DINNER_RIM.toFixed(3), '-0.172'); assert.deepStrictEqual(T('dinner'), T('top'));
{ const p = port('dinner'), rim = M.place(p, 0.3, 0.5, 2), tipLo = M.place(p, 0.3, 0, 2), tipHi = M.place(p, 0.7, 1, 2);
  assert.ok(Math.abs(rim[1] - M.DINNER_RIM) < 1e-12 && Math.abs(Math.hypot(rim[0], rim[1], rim[2]) - 1) < 1e-12); assert.deepStrictEqual([tipLo[1], tipHi[1]], [-1, 1]);
  const G = M.dinnerGuests(160, 40), rings = [0, 1, 2, 3, 4, 5].map(j => Math.tanh(1.02 * ((5 - j) - j * Math.log2(3))));
  assert.strictEqual(G.length, 159 * 41); for (const g of G) assert.ok(Math.abs(Math.hypot(g[0], g[1], g[2]) - 1) < 1e-9);
  const near = G.filter(g => rings.some(h => Math.abs(g[1] - h) < 0.05)).length / G.length; assert.strictEqual(near.toFixed(2), '0.63'); }
// one day's sail: exact ring arithmetic, every drawn route has length exactly 1, counts never exceed the proved maxima
for (const m of [4, 6, 5, 8, 12]) { const R = M.ring(m); assert.strictEqual(R.steps.length, m % 2 ? 2 * m : m); assert.ok(R.steps.every(z => M.isLength(m, z, 1)));
  for (let t = 0; t < 200; t++) { const z = Array.from({ length: R.d }, (_, i) => ((t * 7 + i * 13) % 9) - 4), e = M.embed(m, z), v = M.normElement(m, z), back = M.embed(m, v); assert.ok(Math.abs(back[0] - (e[0] * e[0] + e[1] * e[1])) < 1e-9 && Math.abs(back[1]) < 1e-9); } }
const U = n => Object.fromEntries(M.ROUTE_LIBRARY.map(e => { const r = M.bestRoutes(e, n); assert.strictEqual(r.pts.length, n); assert.strictEqual(new Set(r.pts.map(p => p.z.join())).size, n);
  for (const [i, j] of r.edges) { const a = r.pts[i].e, b = r.pts[j].e; assert.ok(Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1]) / Math.sqrt(r.T) - 1) < 1e-9); } return [e.id, [r.edges.length, r.T]]; }));
for (let n = 3; n <= 21; n++) { const best = Math.max(...Object.values(U(n)).map(v => v[0])); assert.ok(best <= M.KNOWN_MAX[n - 1]); if (n <= 8) assert.strictEqual(best, M.KNOWN_MAX[n - 1]); if (n === 21) assert.strictEqual(best, 47); }
{ const a = U(30), b = U(50), c = U(100), d = U(150); assert.deepStrictEqual([a.triT, a.z12[0], a.gridT], [[81, 7], 81, [68, 5]]); assert.deepStrictEqual([b.z12[0], b.triT], [170, [168, 7]]);
  assert.deepStrictEqual([c.triT, c.z12[0], c.gridT, c.line[0]], [[413, 7], 344, [300, 5], 99]); assert.deepStrictEqual([d.triT, d.gridT], [[669, 7], [500, 25]]); }
// routes from n − 1 to n + 2: skip chords and port windows
{ const C = k => { const c = M.skipChords(port('fermat'), k, M.FLIPS[0], 2); assert.strictEqual(c.counts[1] + c.counts[5] + c.counts[9], c.total); return [c.counts[9], c.counts[5], c.counts[1], c.total]; };
  assert.deepStrictEqual(C(4), [4, 168, 81, 253]); assert.deepStrictEqual(C(6), [68, 2728, 1297, 4093]);
  for (const fl of M.FLIPS) assert.deepStrictEqual(Object.values(M.skipChords(port('torus'), 4, fl, 2).counts), [81, 168, 4]);   // flips keep the counts
  const ratio = id => (100 * M.skipChords(port(id), 4, M.FLIPS[0], 2).ratio).toFixed(1);
  assert.deepStrictEqual(['fermat', 'torus', 'klein', 'mobius', 'drum', 'top', 'dinner', 'dinner13', 'funnel'].map(ratio), ['60.2', '64.1', '61.3', '70.6', '67.8', '61.9', '61.9', '61.8', '61.5']);
  const W = id => M.sailWindow(port(id), 4, M.FLIPS[0], 2, 24, 0.45).map(x => { assert.strictEqual(x.pts.length, x.m); for (const [i, j] of x.edges) assert.ok(Math.hypot(...x.pts[i].p.map((c, q) => c - x.pts[j].p[q])) <= 0.45); return x.routes; });
  assert.deepStrictEqual(W('fermat'), [7, 26, 9, 6]); assert.deepStrictEqual(W('torus'), [17, 26, 17, 22]); assert.deepStrictEqual(W('klein'), [22, 42, 19, 34]); assert.deepStrictEqual(W('mobius'), [29, 45, 38, 41]); assert.deepStrictEqual(W('drum'), [21, 22, 23, 22]); }
// lag 13: rim on the ring of five odd steps in thirteen
assert.strictEqual(M.DINNER_RIM13.toFixed(3), '0.077'); assert.deepStrictEqual(T('dinner13'), T('top'));
{ const rim = M.place(port('dinner13'), 0.3, 0.5, 2); assert.ok(Math.abs(rim[1] - M.DINNER_RIM13) < 1e-12 && Math.abs(Math.hypot(rim[0], rim[1], rim[2]) - 1) < 1e-12);
  const G = M.dinnerGuests(160, 40, 13), rings = Array.from({ length: 14 }, (_, j) => Math.tanh(1.02 * ((13 - j) - j * Math.log2(3))));
  assert.strictEqual((G.filter(g => rings.some(h => Math.abs(g[1] - h) < 0.05)).length / G.length).toFixed(2), '0.60');
  assert.strictEqual((G.filter(g => Math.abs(g[1] - M.DINNER_RIM13) < 0.05).length / G.length).toFixed(2), '0.14'); }
console.log('ALL OK');
