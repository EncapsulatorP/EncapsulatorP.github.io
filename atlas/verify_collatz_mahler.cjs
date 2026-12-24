// Run with node atlas/verify_collatz_mahler.cjs. No browser or npm dependency.
"use strict";
const assert = require("node:assert/strict");
const {coefficients, example} = require("../assets/atlas-mahler.js");
let checked = 0;
for (let depth = 1; depth <= 7; depth++) {
  const q = 2 ** depth;
  const a = coefficients(depth);
  const first = new Map();
  // Independent orbit calculation and forward evaluation of the retained sum.
  // Check all inputs up to the seventh endpoint, including earlier candidates.
  for (let x = 0; x <= 7 * q; x++) {
    let y = x;
    for (let step = 0; step < depth; step++)
      y = y % 2 ? 3 * ((y - 1) / 2) + 2 : y / 2;
    assert.ok(Number.isSafeInteger(y));
    let fit = 0n, choose = 1n;
    for (let n = 0; n <= x; n++) {
      fit += choose * a[n];
      choose = choose * BigInt(x - n) / BigInt(n + 1);
      const error = BigInt(y) - fit;
      const bits = 2 * Math.floor(n / q);
      const scale = 2n ** BigInt(bits);
      assert.equal(error % scale, 0n);
      if (error % (scale * 2n) && !first.has(n)) first.set(n,{x, fit, actual:BigInt(y), error});
    }
    assert.equal(fit, BigInt(y));
  }
  for (let n = 0; n <= 6 * q; n++) {
    const {x, fit, actual, error, bits, end} = example(depth, n);
    assert.deepEqual({x, fit, actual, error}, first.get(n));
    assert.equal(bits, 2 * Math.floor(n / q));
    assert.equal(end, q * (Math.floor(n / q) + 1));
    assert.ok(x > n && x <= end);
    checked++;
  }
}
for (const [r,n] of [[0,0],[8,0],[2,-1],[2,25],[1.5,0],[3,NaN]]) {
  assert.throws(() => example(r,n),RangeError);
}
console.log("Checked all " + checked + " settings and six invalid inputs.");
