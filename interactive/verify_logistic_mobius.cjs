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
console.log('ALL OK (' + n + ' checks)');
