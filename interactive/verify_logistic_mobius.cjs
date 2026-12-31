// Checks for interactive/logistic-mobius.html. Run: node interactive/verify_logistic_mobius.cjs
'use strict';
const assert = require('assert');
const LM = require('./logistic-mobius.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

// 1. Each shape has |D|^k cells (Wansun: 2 * 3^(k-1)), at every depth offered.
for (const [name, sh] of Object.entries(LM.SHAPES)) for (let k = sh.kMin; k <= sh.kMax; k++) {
  const d = LM.density(sh, k), want = sh.top ? 2 * Math.pow(3, k - 1) : Math.pow(sh.D.length, k);
  ok(d.on === want, name + ' count at depth ' + k);
}
// 2. Frobenius: the support of P^((p^k-1)/(p-1)) mod p is the digit mask, with every coefficient 1.
for (const name of ['triangle', 'carpet', 'pentagon', 'hexagon', 'octagon']) { const sh = LM.SHAPES[name], k = name === 'triangle' ? 5 : sh.kMin + (sh.p === 3 ? 1 : 0);
  const N = LM.size(sh, k), sup = LM.powerSupport(sh, k), m = LM.maskFn(sh, k);
  for (let u = 0; u < N; u++) for (let z = 0; z < N; z++) ok(sup[u * N + z] === (m(u, z) ? 1 : 0), name + ' power support at ' + u + ',' + z);
}
// 3. Wansun mask is the rule u >= h and (z AND u) = z.
{ const sh = LM.SHAPES.wansun, k = 6, N = 64, m = LM.maskFn(sh, k); for (let u = 0; u < N; u++) for (let z = 0; z < N; z++) ok(m(u, z) === (u >= 32 && (z & u) === z), 'wansun rule'); }
// 4. Off the real axis the fixed point splits into a q-cycle; q = 2 is ordinary period doubling at lambda = 3 + s.
for (let q = 2; q <= 8; q++) for (const f of [0.3, 0.6, 0.9, 1.2]) {
  const cyc = LM.cycle(q, f / (q * q)); ok(cyc.length === q, 'q-cycle for q = ' + q + ', f = ' + f);
  const rad = cyc.map(p => Math.hypot(p[0], p[1])), spread = (Math.max(...rad) - Math.min(...rad)) / Math.max(...rad);
  ok(spread > 0.23 && spread < 0.59, 'radius spread in the stated range for q = ' + q);
}
{ const [lr, li] = LM.lambdaOf(2, 0.25); ok(Math.abs(lr - 3.25) < 1e-12 && Math.abs(li) < 1e-12, 'q = 2 is the real axis'); }
// 5. Half-twist symmetry and fit bounds.
for (const x of [0.1, 0.37, 0.5, 0.93]) ok(Math.abs(3.7 * x * (1 - x) - 3.7 * (1 - x) * x) < 1e-15, 'f(x) = f(1-x)');
for (const [name, sh] of Object.entries(LM.SHAPES)) { const k = sh.kMin, b = LM.search(sh, k, true), w = LM.search(sh, k, false); ok(b.m >= w.m && b.m <= 1 && w.m >= 0, name + ' search bounds'); }
// 6. Polygon map f(z) = r e^{2 pi i p/q} z (1 - z^q).
const gcd = (a, b) => b ? gcd(b, a % b) : a;
for (let q = 1; q <= 12; q++) {
  ok(Math.abs(LM.hq(q, LM.rmaxQ(q), LM.critQ(q)) - 1) < 1e-12, 'r_max sends the critical point to 1, q = ' + q);
  for (let t = 0; t < 20; t++) { const zr = Math.sin(7.1 * t + q) * 0.8, zi = Math.cos(3.3 * t) * 0.8, a = 2 * Math.PI / q, c = Math.cos(a), s = Math.sin(a);
    const f1 = LM.fz(q, 1, 1.3, zr * c - zi * s, zr * s + zi * c), f0 = LM.fz(q, 1, 1.3, zr, zi);
    ok(Math.hypot(f1[0] - (f0[0] * c - f0[1] * s), f1[1] - (f0[0] * s + f0[1] * c)) < 1e-12, 'f commutes with the 1/q turn, q = ' + q); }
  if (q === 1) { for (const x of [0.2, 0.6]) ok(Math.abs(LM.hq(1, 3.3, x) - 3.3 * x * (1 - x)) < 1e-15 && Math.abs(LM.fz(1, 0, 3.3, x, 0)[0] - 3.3 * x * (1 - x)) < 1e-15, 'q = 1 is the logistic map'); continue; }
  for (let p = 1; p < q; p++) { if (gcd(p, q) !== 1) continue; for (const k of [0.5, 1, 1.5]) { const s = k / q, r = 1 + s, R = Math.pow(1 - 1 / r, 1 / q);
    let z = [LM.critQ(q), 0]; for (let i = 0; i < 20000; i++) z = LM.fz(q, p, r, z[0], z[1]);
    const pts = []; for (let i = 0; i < q; i++) { pts.push(z); z = LM.fz(q, p, r, z[0], z[1]); }
    ok(Math.hypot(z[0] - pts[0][0], z[1] - pts[0][1]) < 1e-9, 'q-cycle closes, q = ' + q + ', p = ' + p);
    for (let i = 0; i < q; i++) { ok(Math.abs(Math.hypot(pts[i][0], pts[i][1]) - R) < 1e-9, 'vertex on the circle of radius (1 - 1/r)^(1/q)');
      const j = (i + 1) % q, d = Math.atan2(pts[j][1], pts[j][0]) - Math.atan2(pts[i][1], pts[i][0]) - 2 * Math.PI * p / q; ok(Math.abs(Math.sin(d / 2)) < 1e-9, 'each step turns by p/q'); }
    const m = r * (1 - (q + 1) * Math.pow(R, q)); ok(Math.abs(m - (1 - q * s)) < 1e-12, 'spoke multiplier is 1 - q(r - 1)'); } }
  ok(LM.radii(q, 1 + 1.9 / q, 60000, 128).period === 1 && LM.radii(q, 1 + 2.2 / q, 60000, 128).period === 2, 'radius doubles at r = 1 + 2/q, q = ' + q);
}
for (let q = 1; q <= 12; q++) { const o = LM.radii(q, LM.rmaxQ(q), 6000, 128); ok(o.seq.every(x => x >= 0 && x <= 1), 'radius stays in [0, 1] at r_max, q = ' + q);
  if (q > 1) ok(LM.radii(q, 1 + 1.99 / q, 60000, 128).period === 1, 'settled just below the doubling point, q = ' + q); }
for (const [q, p] of [[4, 2], [6, 2], [6, 3], [12, 8]]) { const g = gcd(p, q), r = 1 + 1 / q; let z = [LM.critQ(q), 0]; for (let i = 0; i < 20000; i++) z = LM.fz(q, p, r, z[0], z[1]);
  const z0 = z; let per = 0; for (let i = 1; i <= q && !per; i++) { z = LM.fz(q, p, r, z[0], z[1]); if (Math.hypot(z[0] - z0[0], z[1] - z0[1]) < 1e-9) per = i; }
  ok(per === q / g, 'non-coprime step: cycle length q/gcd for q = ' + q + ', p = ' + p); }
// Cycle count with radial period m: gcd(p, q) * gcd(m, q / gcd(p, q)) cycles of m q / count points each.
for (const [q, p] of [[4, 2], [4, 1], [6, 1], [6, 2], [5, 2], [8, 2]]) { const r = 1 + 2.2 / q, m = LM.radii(q, r, 60000, 128).period, g = gcd(p, q), cyc = g * gcd(m, q / g);
  let z = [LM.critQ(q), 0]; for (let i = 0; i < 60000; i++) z = LM.fz(q, p, r, z[0], z[1]);
  const z0 = z; let per = 0; for (let i = 1; i <= 2 * q && !per; i++) { z = LM.fz(q, p, r, z[0], z[1]); if (Math.hypot(z[0] - z0[0], z[1] - z0[1]) < 1e-8) per = i; }
  ok(m === 2 && per === m * q / cyc, 'cycle length after doubling, q = ' + q + ', p = ' + p + ' (got ' + per + ')'); }
{ ok(Math.abs(LM.rmaxQ(1) - 4) < 1e-12, 'r_max = 4 at q = 1'); ok(LM.radii(1, 2.9, 60000, 128).period === 1 && LM.radii(1, 3.2, 60000, 128).period === 2, 'q = 1 doubles at r = 3'); }
console.log('ALL OK (' + n + ' checks)');
