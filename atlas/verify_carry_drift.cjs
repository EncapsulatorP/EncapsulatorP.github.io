/* node atlas/verify_carry_drift.cjs
 * Exact checks for interactive/carry-drift-math.js against direct big-integer arithmetic.
 */
'use strict';
const assert = require('node:assert/strict');
const M = require('../interactive/carry-drift-math.js');
const vp = (x, p) => { let k = 0; const b = BigInt(p); while (x % b === 0n) { x /= b; k++; } return k; };
let checks = 0;

// 1. For odd p the digit-matching depth equals v_p(U^(p-1) - 1) and 1 + v_p(Fermat quotient).
for (const p of [3, 5, 7, 11, 13]) {
  for (let u = 2; u < 6000; u++) {
    if (u % p === 0) continue;
    const U = BigInt(u), power = U ** BigInt(p - 1) - 1n;
    const direct = vp(power, p), quotient = 1 + vp(power / BigInt(p), p);
    const t = M.packet(M.digitsOf(u, p), p);
    assert.equal(t.delta, direct); assert.equal(quotient, direct); assert.equal(t.label, u % p); assert.equal(t.r, 0);
    checks++;
  }
  assert.equal(M.packet([1], p).delta, Infinity);
  // each lift is a root of unity to the stored precision
  const mod = BigInt(p) ** BigInt(M.DEPTH);
  for (let a = 1; a < p; a++) assert.equal(M.powmod(M.valueOf(M.lifts(p)[a], p), BigInt(p - 1), mod), 1n);
}
// 2. p = 2: the two branches, and v_2(U^2 - 1) = delta + 1.
for (let u = 3; u < 40000; u += 2) {
  const t = M.packet(M.digitsOf(u, 2), 2), U = BigInt(u);
  const direct = u % 4 === 1 ? vp(U - 1n, 2) : vp(U + 1n, 2);
  assert.equal(t.delta, direct); assert.equal(t.label, u % 4 === 1 ? 1 : -1);
  assert.ok(direct >= 2); assert.equal(vp(U * U - 1n, 2), direct + 1);
  checks++;
}
// 3. Powers and products (odd p): delta(U^k) = delta(U) + v_p(k); delta(UV) >= min, equal when they differ.
const depth = (x, p) => vp(x ** BigInt(p - 1) - 1n, p);
for (const p of [3, 5, 7]) for (let u = 2; u < 120; u++) {
  if (u % p === 0) continue;
  for (let k = 1; k < 30; k++) { assert.equal(depth(BigInt(u) ** BigInt(k), p), depth(BigInt(u), p) + vp(BigInt(k), p)); checks++; }
  for (let v = 2; v < 120; v++) {
    if (v % p === 0) continue;
    const a = depth(BigInt(u), p), b = depth(BigInt(v), p), c = depth(BigInt(u * v), p);
    assert.ok(c >= Math.min(a, b)); if (a !== b) assert.equal(c, Math.min(a, b)); checks++;
  }
}
// 4. The count law: every packet below p^L, jointly in (r, delta).
for (const [p, L] of [[3, 8], [5, 5], [7, 4]]) {
  const seen = new Map();
  for (let w = 1; w < p ** L; w++) {
    const d = M.digitsOf(w, p); while (d.length < L) d.push(0);
    const t = M.packet(d, p), key = t.r + ',' + t.delta;
    seen.set(key, (seen.get(key) || 0) + 1);
  }
  for (let r = 0; r < L; r++) for (let k = 1; k < L - r; k++) {
    assert.equal(seen.get(r + ',' + k), M.unitCount(p, L - r, k)); checks++;
  }
}
{ // p = 2: odd U below 2^m with delta = k number 2^(m-k), 2 <= k < m
  const m = 13, seen = Array(m + 2).fill(0);
  for (let u = 3; u < 2 ** m; u += 2) seen[M.packet(M.digitsOf(u, 2), 2).delta]++;
  for (let k = 2; k < m; k++) { assert.equal(seen[k], 2 ** (m - k)); checks++; }
}
for (const p of M.BASES) {
  let a = 0, b = 0;
  for (let k = 0; k < 60; k++) { a += M.lawCarry(p, k); b += M.lawDrift(p, k); }
  assert.ok(Math.abs(a - 1) < 1e-12 && Math.abs(b - 1) < 1e-12);
}
// 4b. The finite-window law equals a count over every nonzero packet of that length.
for (const p of [2, 3, 5, 7]) for (let L = 1; L <= (p === 2 ? 12 : p === 3 ? 8 : 5); L++) {
  const top = 6, carry = Array(top + 1).fill(0), drift = Array(top + 2).fill(0), total = p ** L - 1;
  for (let w = 1; w <= total; w++) {
    const d = M.digitsOf(w, p); while (d.length < L) d.push(0);
    const t = M.packet(d, p); carry[Math.min(t.r, top)]++; drift[Math.min(t.delta, top + 1)]++;
  }
  const law = M.lawWindow(p, L, top);
  for (let k = 0; k <= top; k++) { assert.ok(Math.abs(law.carry[k] - carry[k] / total) < 1e-12, 'carry ' + [p, L, k]); checks++; }
  for (let k = 0; k <= top + 1; k++) { assert.ok(Math.abs(law.drift[k] - drift[k] / total) < 1e-12, 'drift ' + [p, L, k]); checks++; }
}
// 5. The multinomial tower: carries (Kummer) and the unit class from digit factorials.
for (const p of [3, 5, 7, 11, 13]) for (const row of M.tower(p, 400)) {
  assert.equal(row.r, row.carries); assert.equal(row.unitClass, row.predicted); checks++;
}
// 6. Streams: sliding windows agree with direct arithmetic; the scan is deterministic.
for (const p of [2, 3, 5]) {
  const s = M.streams(p, 300);
  for (const L of [3, 6]) for (let n = 0; n + L <= 600; n++) {
    const W = M.valueOf(s.prime.slice(n, n + L), p), t = M.packet(s.prime, p, n, L);
    if (W === 0n) { assert.ok(t.zero); continue; }
    const r = vp(W, p), U = W / BigInt(p) ** BigInt(r);
    assert.equal(t.r, r);
    if (U === 1n) assert.equal(t.delta, Infinity);
    else assert.equal(t.delta, p === 2 ? (U % 4n === 1n ? vp(U - 1n, 2) : vp(U + 1n, 2)) : vp(U ** BigInt(p - 1) - 1n, p));
    checks++;
  }
  assert.equal(s.prime.length, s.sameLength.length); assert.ok(Math.abs(s.prime.length - s.sameClass.length) < 40);
  assert.deepEqual(M.scan(s.prime, 6, p), M.scan(M.streams(p, 300).prime, 6, p));
}
console.log('Carry drift verification complete: ' + checks + ' exact checks.');
