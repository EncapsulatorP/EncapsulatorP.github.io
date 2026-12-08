/* Checks for The Banquet after Conquest (view 16). Run: node interactive/verify_banquet_after_conquest.cjs */
const assert = require('assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'banquet-after-conquest.js'), 'utf8');
const math = src.slice(src.indexOf('/*MATH-BEGIN*/'), src.indexOf('/*MATH-END*/')), M = {};
new Function('M', math + ';Object.assign(M,{MAPS,arrivals,guestPath,burgers,SHAPES,tableHeights});')(M);
const A = (id, N) => { const m = M.MAPS[id], a = M.arrivals(m.q, m.c, N); return [a.seated, a.skipped, a.last.n, a.last.step, a.mean.toFixed(1), a.cycles.map((c, i) => [c.min, c.members.length, a.rows.filter(r => r.table === i).length])]; };
assert.deepStrictEqual(A('3+1', 256), [255, 0, 231, 80, '29.3', [[1, 2, 255]]]);
assert.deepStrictEqual(A('3+1', 512), [511, 0, 327, 90, '34.3', [[1, 2, 511]]]);
assert.deepStrictEqual(A('3+1', 1024), [1023, 0, 871, 112, '39.1', [[1, 2, 1023]]]);
assert.deepStrictEqual(A('3-1', 1024), [1023, 0, 903, 72, '18.3', [[1, 1, 356], [5, 3, 319], [17, 11, 348]]]);
assert.deepStrictEqual(A('5+1', 1024), [168, 855, 881, 88, '18.4', [[1, 5, 81], [13, 7, 64], [17, 7, 23]]]);
// guest paths lie on the two shells; a halving lowers the height exactly as the dilation says
const P = M.SHAPES.sphere, g = M.guestPath(64, 3, 1, 6, P); assert.strictEqual(g.length, 7);
for (const p of g) assert.ok([0.89, 1.11].some(R => Math.abs(Math.hypot(p[0], p[1], p[2]) - R) < 1e-12));
for (let t = 0; t < 5; t++) { const h = p => Math.atanh(p[1] / Math.hypot(p[0], p[1], p[2])); assert.ok(Math.abs(h(g[t]) - h(g[t + 1]) - P.sigma) < 1e-9); }
// spinning-top option: Standard rule, Hopf view of the delay pair (t, t + 5)
const AS = (id, N) => { const m = M.MAPS[id], a = M.arrivals(m.q, m.c, N, 'standard'); return [a.seated, a.skipped, a.last.n, a.last.step, a.mean.toFixed(1), a.cycles.map((c, i) => [c.min, c.members.length, a.rows.filter(r => r.table === i).length])]; };
assert.deepStrictEqual(AS('3+1', 512), [511, 0, 327, 141, '50.7', [[1, 3, 511]]]);
assert.deepStrictEqual(AS('3+1', 1024), [1023, 0, 871, 176, '57.9', [[1, 3, 1023]]]);
assert.deepStrictEqual(AS('3-1', 1024), [1023, 0, 903, 114, '25.2', [[1, 2, 356], [5, 5, 319], [17, 18, 348]]]);
assert.deepStrictEqual(AS('5+1', 1024), [168, 855, 881, 124, '23.9', [[1, 7, 81], [13, 10, 64], [17, 10, 23]]]);
{ const T = M.SHAPES.top, L3 = Math.log2(3), rings = [0, 1, 2, 3].map(j => Math.tanh(T.sigma * ((5 - j) - j * L3)));
  assert.deepStrictEqual(rings.map(v => v.toFixed(3)), ['1.000', '0.986', '-0.172', '-0.993']);
  assert.deepStrictEqual(M.tableHeights([1, 4, 2], T).map(v => v.toFixed(4)), ['-0.7699', '0.9667', '-0.7699']);
  let onRing = 0, total = 0, below = true;
  for (const seed of [27, 97, 231, 327, 871]) { const g2 = M.guestPath(seed, 3, 1, 190, T); assert.strictEqual(g2.length, 191);
    let x = seed; const xs = [x]; for (let t = 0; t < 195; t++) { x = x % 2 ? 3 * x + 1 : x / 2; xs.push(x); }
    for (let t = 0; t <= 190; t++) { const p = g2[t], R = Math.hypot(p[0], p[1], p[2]); assert.ok([0.76, 1.24].some(v => Math.abs(R - v) < 1e-9));
      const h = p[1] / R; assert.ok(Math.abs(h - Math.tanh(T.sigma * Math.log2(xs[t] / xs[t + 5]))) < 1e-9);
      let j = 0; for (let i = t; i < t + 5; i++) if (xs[i] % 2) j++; total++; if (h > rings[j] + 1e-12) below = false; if (rings[j] - h < 0.02) onRing++; } }
  assert.ok(below); assert.ok(onRing / total > 0.5); }
// lag 13: rim on the ring of five odd steps in thirteen; heights follow the delay pair (t, t + 13)
{ const T = M.SHAPES.top13, L3 = Math.log2(3); assert.strictEqual(Math.tanh(T.sigma * (8 - 5 * L3)).toFixed(3), '0.077');
  assert.deepStrictEqual(M.tableHeights([1, 4, 2], T).map(v => v.toFixed(4)), ['-0.9667', '0.7699', '0.7699']);
  const g3 = M.guestPath(871, 3, 1, 190, T); let x = 871; const xs = [x]; for (let t = 0; t < 204; t++) { x = x % 2 ? 3 * x + 1 : x / 2; xs.push(x); }
  let below = true; for (let t = 0; t <= 190; t++) { const p = g3[t], h = p[1] / Math.hypot(p[0], p[1], p[2]); assert.ok(Math.abs(h - Math.tanh(T.sigma * Math.log2(xs[t] / xs[t + 13]))) < 1e-9); let j = 0; for (let i = t; i < t + 13; i++) if (xs[i] % 2) j++; if (h > Math.tanh(T.sigma * ((13 - j) - j * L3)) + 1e-12) below = false; } assert.ok(below); }
// Burgers vortex: steady vorticity equation, invariant r^2 z, core radius, swirl peak, incompressible strain
for (const [al, nu, ga] of [[1, 0.02, 6], [2.5, 0.004, 14], [0.4, 0.08, 1]]) {
  const F = M.burgers(al, nu, ga);
  assert.ok(Math.abs(F.rc - Math.sqrt(4 * nu / al)) < 1e-15); assert.ok(Math.abs(F.strain[0] + F.strain[1] + F.strain[2]) < 1e-15);
  for (const r of [0.05, 0.1, 0.3, 0.6, 1]) assert.ok(Math.abs(F.residual(r)) < 1e-9 * Math.max(1, F.omega(0.001)));
  // the residual formula agrees with finite differences of omega
  const r = 0.7 * F.rc, e = 1e-4, w = F.omega, fd = nu * ((w(r + e) - 2 * w(r) + w(r - e)) / (e * e) + (w(r + e) - w(r - e)) / (2 * e * r)) + al / 2 * r * (w(r + e) - w(r - e)) / (2 * e) + al * w(r);
  assert.ok(Math.abs(fd) < 1e-4 * al * w(r));
  // vorticity is the curl of the swirl: (1/r) d(r u_theta)/dr
  assert.ok(Math.abs(((r + e) * F.uTheta(r + e) - (r - e) * F.uTheta(r - e)) / (2 * e * r) - w(r)) < 1e-5 * w(r));
  const p = F.path(1.25, 0, 0.012, 5.2 / al, 220); for (const q of p) assert.ok(Math.abs(q[3] * q[3] * q[4] - 1.25 * 1.25 * 0.012) < 1e-12);
  let best = [0, 0]; for (let x = 0.5; x < 2; x += 0.0005) { const u = F.uTheta(x * F.rc); if (u > best[1]) best = [x, u]; } assert.strictEqual(best[0].toFixed(2), '1.12');
}
console.log('ALL OK');
