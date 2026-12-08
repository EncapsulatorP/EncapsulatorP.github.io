/* Checks for The Banquet after Conquest (view 16). Run: node interactive/verify_banquet_after_conquest.cjs */
const assert = require('assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'banquet-after-conquest.js'), 'utf8');
const math = src.slice(src.indexOf('/*MATH-BEGIN*/'), src.indexOf('/*MATH-END*/')), M = {};
new Function('M', math + ';Object.assign(M,{MAPS,arrivals,guestPath,burgers});')(M);
const A = (id, N) => { const m = M.MAPS[id], a = M.arrivals(m.q, m.c, N); return [a.seated, a.skipped, a.last.n, a.last.step, a.mean.toFixed(1), a.cycles.map((c, i) => [c.min, c.members.length, a.rows.filter(r => r.table === i).length])]; };
assert.deepStrictEqual(A('3+1', 256), [255, 0, 231, 80, '29.3', [[1, 2, 255]]]);
assert.deepStrictEqual(A('3+1', 512), [511, 0, 327, 90, '34.3', [[1, 2, 511]]]);
assert.deepStrictEqual(A('3+1', 1024), [1023, 0, 871, 112, '39.1', [[1, 2, 1023]]]);
assert.deepStrictEqual(A('3-1', 1024), [1023, 0, 903, 72, '18.3', [[1, 1, 356], [5, 3, 319], [17, 11, 348]]]);
assert.deepStrictEqual(A('5+1', 1024), [168, 855, 881, 88, '18.4', [[1, 5, 81], [13, 7, 64], [17, 7, 23]]]);
// guest paths lie on the two shells; a halving lowers the height exactly as the dilation says
const P = { sigma: 0.42, omega: 2, mu: 4.43, delta: 0.11 }, g = M.guestPath(64, 3, 1, 6, P);
for (const p of g) assert.ok([0.89, 1.11].some(R => Math.abs(Math.hypot(p[0], p[1], p[2]) - R) < 1e-12));
for (let t = 0; t < 5; t++) { const h = p => Math.atanh(p[1] / Math.hypot(p[0], p[1], p[2])); assert.ok(Math.abs(h(g[t]) - h(g[t + 1]) - P.sigma) < 1e-9); }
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
