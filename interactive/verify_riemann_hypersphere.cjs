/* Checks for the Exponential Riemann hypersphere. Run: node interactive/verify_riemann_hypersphere.cjs */
const assert = require('assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'riemann-hypersphere.js'), 'utf8');
const math = src.slice(src.indexOf('/*MATH-BEGIN*/'), src.indexOf('/*MATH-END*/'));
const M = {};
new Function('M', math + ';Object.assign(M,{getErdosStrausWitness,verifyWitness,computeRawOrbit,embedPointOnHypersphere,findTwinMerge,ensembleStats});')(M);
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

console.log('merge 237@23 = 325@17 at (2, 10, 1656) | 97 two-way states, H = ' + stats.hBase.toFixed(4) + ' -> 0 | parity rings hold to N = 2048 | branches ' + counts.join(' ') + ' | ' + (2047 - noHit.length) + ' exact 4/n witnesses\nALL OK');
