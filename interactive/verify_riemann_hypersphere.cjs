/* Checks for the Exponential Riemann hypersphere. Run: node interactive/verify_riemann_hypersphere.cjs */
const assert = require('assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'riemann-hypersphere.js'), 'utf8');
const math = src.slice(src.indexOf('/*MATH-BEGIN*/'), src.indexOf('/*MATH-END*/'));
const M = {};
new Function('M', math + ';Object.assign(M,{getErdosStrausWitness,verifyWitness,computeRawOrbit,embedPointOnHypersphere,findTwinMerge,ensembleStats,needleField,needleAngle,noperthedron,ensembleCloud,fitShapes,TREASURES,equatorRing});')(M);
const steps = rule => (rule === 'shortcut' ? 46 : 64), LOG2_3 = Math.log2(3);

// twin merge: 237 at t = 23 and 325 at t = 17 share (x, r, B) = (2, 10, 1656) and leave on different shells
const A = M.computeRawOrbit(237, 'shortcut', 46, Infinity), B = M.computeRawOrbit(325, 'shortcut', 46, Infinity);
const merge = M.findTwinMerge(A, B);
assert.deepStrictEqual(merge.shared.map(c => [c.tA, c.tB, c.split]), [[22, 16, false], [23, 17, true]]);
const a = A[23], b = B[17];
assert.deepStrictEqual([a.x, a.r, a.B, a.candidate, a.vBit, a.nextR], [2, 10, 1656, 8, 1, 12]);
assert.deepStrictEqual([b.x, b.r, b.B, b.candidate, b.vBit, b.nextR], [2, 10, 1656, 8, 0, 8]);
assert.ok(a.visitedSnapshot.has(8) && !b.visitedSnapshot.has(8));
assert.strictEqual(M.findTwinMerge(M.computeRawOrbit(237, 'standard', 64, Infinity), M.computeRawOrbit(325, 'standard', 64, Infinity)).split, null);

// fiber purity for seeds 2..512 (Shortcut): 97 two-way states, 0.0084 bits without the visit bit, 0 with it
const ensemble = (rule, N) => { const out = []; for (let n = 2; n <= N; n++) out.push(M.computeRawOrbit(n, rule, steps(rule), -1)); return out; };
const stats = M.ensembleStats(ensemble('shortcut', 512));
assert.strictEqual(stats.mergeCount, 97); assert.strictEqual(stats.hFiber, 0); assert.strictEqual(stats.hBase.toFixed(4), '0.0084');

// S^4: the five coordinates lie on the unit sphere in every view
for (const projMode of ['s4', 'hopf', 's2']) for (let t = 0; t < 40; t++) {
  const e = M.embedPointOnHypersphere(A[t], A[t + 1], { sigma: 0.42, omega: 2, muX: 4.3, psi: 0.55, delta: 0.11, projMode });
  assert.ok(Math.abs(e.X1 ** 2 + e.X2 ** 2 + e.X3 ** 2 + e.X4 ** 2 + e.X5 ** 2 - 1) < 1e-12);
  assert.ok(Math.abs(Math.hypot(e.px, e.py, e.pz) - e.shellRadius) < 1e-9);
}

// parity rings: a window with j odd steps never lies above its ring; all-even windows lie on ring 0
for (const rule of ['shortcut', 'standard']) {
  const orbits = ensemble(rule, 2048);
  for (const tau of [1, 2, 3, 6]) {
    let above = -Infinity, evenOff = 0;
    for (const tr of orbits) for (let t = 0; t + tau < tr.length; t++) {
      let j = 0; for (let i = t; i < t + tau; i++) if (tr[i].x % 2) j++;
      const ring = rule === 'shortcut' ? tau - j * LOG2_3 : (tau - j) - j * LOG2_3, d = tr[t].log2x - tr[t + tau].log2x;
      above = Math.max(above, d - ring); if (j === 0) evenOff = Math.max(evenOff, Math.abs(d - ring));
    }
    assert.ok(above < 1e-12, rule + ' tau ' + tau); assert.ok(evenOff < 1e-12);
  }
}

// isochrone branch counts on the Riemann sphere, steps 0..7 (Shortcut, N = 512)
const orbits = ensemble('shortcut', 512), keys = orbits.map(() => ''), counts = [];
for (let s = 0; s <= 7; s++) {
  counts.push(new Set(orbits.map((tr, i) => keys[i] + '|' + tr[s].vBit)).size);
  orbits.forEach((tr, i) => { keys[i] += (tr[s].x % 2) + (tr[s].dir > 0 ? 'u' : 'd'); });
}
assert.deepStrictEqual(counts, [1, 2, 5, 11, 22, 42, 78, 146]);

// Erdős–Straus gate: every witness found is exact; six n up to 2048 have no hit of the form a = n·m, m <= 48
const noHit = [];
for (let n = 2; n <= 2048; n++) { const w = M.getErdosStrausWitness(n); if (!w) noHit.push(n); else assert.ok(M.verifyWitness(n, w), 'witness ' + n); }
assert.deepStrictEqual(noHit, [4, 16, 64, 256, 1024, 1681]);

// Neon's Kakeya needles: his figures at the defaults (Shortcut, tau = 1), recomputed from the exhibit's own functions
const needles = (N, projMode) => {
  const set = ensemble('shortcut', N); let sum = 0, n = 0; for (const tr of set) for (const st of tr) { sum += st.log2x; n++; }
  const params = { sigma: 0.42, omega: 2, muX: sum / n, psi: 0.55, delta: 0.11, projMode };
  return { field: M.needleField(set, 1, params), params };
};
const s4 = needles(512, 's4'), f = s4.field;
assert.deepStrictEqual([f.segments, f.unique], [22995, 22862]);
assert.deepStrictEqual([f.meanS2.toFixed(3), f.isoS2.toFixed(3), f.ratio.toFixed(3), f.meanRP2.toFixed(3), f.emptyFraction], ['0.383', '0.672', '0.570', '0.291', 0.129]);
const hopf = needles(512, 'hopf').field, s2 = needles(512, 's2').field;
assert.deepStrictEqual([hopf.ratio.toFixed(3), Math.round(hopf.emptyFraction * 100), s2.ratio.toFixed(3), s2.emptyFraction.toFixed(3)], ['0.162', 55, '0.615', '0.029']);
// the gap falls as M^-0.526 from N = 256 to 4096, and the empty share from 19.6% to 0.3%
const xs = [], ys = [], empties = [];
for (const N of [256, 512, 1024, 2048, 4096]) { const r = N === 512 ? f : needles(N, 's4').field; xs.push(Math.log(r.unique)); ys.push(Math.log(r.meanS2)); empties.push(r.emptyFraction); }
const mx = xs.reduce((p, q) => p + q) / 5, my = ys.reduce((p, q) => p + q) / 5;
let sxy = 0, sxx = 0; xs.forEach((x, i) => { sxy += (x - mx) * (ys[i] - my); sxx += (x - mx) ** 2; });
assert.strictEqual((sxy / sxx).toFixed(3), '-0.526'); assert.deepStrictEqual([empties[0], empties[4]], [0.196, 0.003]);
// needles at the twin merge: incoming 34.66 degrees apart, outgoing 0.53
const tp = (o, t) => M.embedPointOnHypersphere(o[t], o[t + 1], s4.params);
assert.strictEqual(M.needleAngle(tp(A, 22), tp(A, 23), tp(B, 16), tp(B, 17)).toFixed(2), '34.66');
assert.strictEqual(M.needleAngle(tp(A, 23), tp(A, 24), tp(B, 17), tp(B, 18)).toFixed(2), '0.53');
// slopes mod 1009: the powers of 3/2 give 9 residues; 2 and 3 together generate the 504 quadratic residues
{ const p = 1009, half = (p + 1) / 2; let v = 1, ord = 0; do { v = v * 3 * half % p; ord++; } while (v !== 1); assert.strictEqual(ord, 9);
  const G = new Set([1]); let frontier = [1];
  while (frontier.length) { const next = []; for (const g of frontier) for (const m of [2, 3]) { const w = g * m % p; if (!G.has(w)) { G.add(w); next.push(w); } } frontier = next; }
  const squares = new Set(); for (let i = 1; i < p; i++) squares.add(i * i % p);
  assert.strictEqual(G.size, 504); assert.ok([...G].every(g => squares.has(g))); }

// walk invariants: 0 <= r <= B and r = B (mod 2); u = 1 at step 1; at step 2, u = 1/3 for even seeds and 1 for odd seeds
for (const rule of ['shortcut', 'standard']) for (const tr of ensemble(rule, 2048)) {
  for (const st of tr) assert.ok(st.r >= 0 && st.r <= st.B && (st.B - st.r) % 2 === 0);
  assert.strictEqual(tr[1].u, 1); assert.ok(Math.abs(tr[2].u - (tr[0].x % 2 ? 1 : 1 / 3)) < 1e-12);
}
// 237 and 325 also share (4, 14, 1652) one step before the merge, leaving the same way
assert.deepStrictEqual([A[22].x, A[22].r, A[22].B, A[22].nextR, B[16].x, B[16].r, B[16].B, B[16].nextR], [4, 14, 1652, 10, 4, 14, 1652, 10]);
// cone tips close on the pole by e^(-2 sigma) per level
{ const sg = 0.42, tip = a => Math.tanh(a) - (Math.tanh(a) - Math.tanh(a - sg)) / (1 / Math.cosh(a) - 1 / Math.cosh(a - sg)) / Math.cosh(a);
  const gap = a => -1 - tip(a); assert.ok(Math.abs(gap(-20 * sg - sg) / gap(-20 * sg) - Math.exp(-2 * sg)) < 1e-6); }
// Noperthedron rebuilt from the paper's coordinates
{ const N = M.noperthedron(), sizes = {}; N.faces.forEach(face => { sizes[face.length] = (sizes[face.length] || 0) + 1; });
  assert.strictEqual(152024884n ** 2n + 210152163n ** 2n, 259375205n ** 2n);
  assert.deepStrictEqual([N.verts.length, N.edges.length, N.faces.length, sizes[3], sizes[15]], [90, 240, 152, 150, 2]);
  const norms = N.verts.map(v => Math.hypot(v[0], v[1], v[2]));
  assert.deepStrictEqual([Math.min(...norms).toFixed(4), Math.max(...norms).toFixed(4)], ['0.9835', '1.0000']);
  assert.deepStrictEqual([0, 30, 60].map(i => (Math.asin(N.verts[i][1] / norms[i]) * 180 / Math.PI).toFixed(2)), ['54.12', '23.82', '7.19']);
  assert.strictEqual(Math.atanh(N.verts[30][1] / norms[30]).toFixed(5), '0.42833'); }
// closest known shape for three treasures
for (const [id, first, gap, second] of [['top', 'top', '0.242', 'pile'], ['drum', 'drum', '0.249', 'burgers'], ['pile', 'burgers', '0.263', 'pile']]) {
  const c = M.TREASURES.find(t => t.id === id).set, set = ensemble(c.rule, c.N); let sum = 0, n = 0; for (const tr of set) for (const st of tr) { sum += st.log2x; n++; }
  const cloud = M.ensembleCloud(set, c.tau, { sigma: c.sigma, omega: c.omega, muX: sum / n, psi: c.psi, delta: c.delta, projMode: c.proj }, c.N <= 512 ? 2 : c.N <= 1024 ? 4 : 8, 1000);
  const ranked = M.fitShapes(cloud, { delta: c.delta }, 120);
  assert.deepStrictEqual([ranked[0].id, ranked[0].gap.toFixed(3), ranked[1].id], [first, gap, second], 'closest shape for ' + id);
}

// rims at the convergents of log2(3): ring index, bound and share of the windows above the terminal cycle (N = 1024)
for (const [rule, rows] of [['shortcut', [[3, 2, '-0.170', '41.5'], [8, 5, '0.075', '26.2'], [19, 12, '-0.020', '15.2']]], ['standard', [[5, 2, '-0.170', '59.9'], [13, 5, '0.075', '42.5']]]]) {
  const set = ensemble(rule, 1024);
  for (const [tau, j, bound, share] of rows) { const r = M.equatorRing(set, tau, rule); assert.deepStrictEqual([r.j, r.bound.toFixed(3), (100 * r.share).toFixed(1)], [j, bound, share], rule + ' lag ' + tau); }
  if (rule === 'shortcut') for (const tau of [4, 6]) for (const tr of set) for (let t = 0; t + tau < tr.length; t++) if (tr[t + tau].x > 4) assert.ok(Math.abs(Math.tanh(1.02 * (tr[t].log2x - tr[t + tau].log2x))) >= 0.25);
}
// under the Standard rule the picture closes into a spinning top at lags 5 and 13, with the rim near the predicted ring
for (const [id, rim] of [['top', '-0.175'], ['top13', '0.061']]) {
  const c = M.TREASURES.find(t => t.id === id).set, set = ensemble(c.rule, c.N); let sum = 0, n = 0; for (const tr of set) for (const st of tr) { sum += st.log2x; n++; }
  const ranked = M.fitShapes(M.ensembleCloud(set, c.tau, { sigma: c.sigma, omega: c.omega, muX: sum / n, psi: c.psi, delta: c.delta, projMode: c.proj }, 4, 1000), { delta: c.delta }, 120);
  assert.deepStrictEqual([ranked[0].id, ranked[0].params[0].toFixed(3)], ['top', rim], 'rim of ' + id);
}

console.log('merge 237@23 = 325@17 at (2, 10, 1656) | 97 two-way states, H = ' + stats.hBase.toFixed(4) + ' -> 0 | parity rings hold to N = 2048 | branches ' + counts.join(' ') + ' | ' + (2047 - noHit.length) + ' exact 4/n witnesses | ' + f.unique + ' needles, gap ratio ' + f.ratio.toFixed(3) + ', exponent ' + (sxy / sxx).toFixed(3) + ' | Noperthedron 90/240/152 | closest shapes: top, drum, pile | rims at lags 3, 8, 19 and 5, 13\nALL OK');
