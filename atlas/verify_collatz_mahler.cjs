// Run with node atlas/verify_collatz_mahler.cjs. No browser or npm dependency.
"use strict";
const assert = require("node:assert/strict");
const {coefficients, example, minimum, iterate} = require("../assets/atlas-mahler.js");
let checked = 0, minima = 0;
for (const id of ["3p1", "3m1", "5p1"]) {
  // Independent shortcut implementation on x = 2u + 1 gives 3u+2, 3u+1 or 5u+3.
  function orbit(x, depth) {
    for (let step=0; step<depth; ++step) {
      const u = Math.floor(x/2);
      x = x % 2 === 0 ? u : id === "3p1" ? 3*u+2 : id === "3m1" ? 3*u+1 : 5*u+3;
    }
    assert.ok(Number.isSafeInteger(x));
    return BigInt(x);
  }
  for (let depth=1; depth<=7; ++depth) {
    const q = 2 ** depth;
    const a = coefficients(depth,id);
    if (id === "3p1") assert.deepEqual(coefficients(depth),a);
    for (let x=-2*q; x<=2*q; ++x) assert.equal(iterate(BigInt(x),depth,id),orbit(x,depth));

    // Determine all 13 minimum degrees independently from direct finite differences.
    // Every row satisfies (E^q - I)^2 = 0. Check the last nonzero row and the zero
    // successor at 2q consecutive origins, covering every input for this map/depth.
    const last = 7*q;
    let row = Array.from({length: last+2*q+1}, (_,i) => orbit(i,depth));
    const top = Array(14).fill(-1);
    for (let n=0; n<=last; n++) {
      assert.equal(a[n],row[0]);
      for (let b=1; b<=13; b++) if (row[0] % (1n << BigInt(b))) top[b] = n;
      row = row.slice(1).map((v,i) => v-row[i]);
      for (let b=1; b<=13; b++) if (minimum(depth,b,id) === n) {
        const mod = 1n << BigInt(b);
        assert.notEqual(a[n] % mod, 0n);
        // The signed top difference distinguishes 3n+1 from 3n−1.
        // Equal degrees alone would not detect a swap of the two rules.
        if (b % 2 === 0) {
          const m = BigInt(b / 2 - 1);
          const endpoint = id === "5p1" ? 2n * 4n ** m :
            (id === "3p1" ? 1n : -1n) * (-4n) ** m;
          assert.equal(BigInt.asUintN(b, a[n]), BigInt.asUintN(b, endpoint));
        }
        for (let x=0; x<2*q; x++) assert.equal(row[x]%mod,0n);
        minima++;
      }
    }
    for (let b=1; b<=13; ++b) assert.equal(minimum(depth,b,id),top[b]);

    // Evaluate each retained fit forwards, independently of the tool's tail sum.
    const first = new Map();
    const precision = a.map((_,n) => top.filter((d,b) => b && d <= n).length);
    for (let x=0; x<=last; x++) {
      const actual = orbit(x,depth);
      let fit = 0n, choose = 1n;
      for (let n=0; n<=x; n++) {
        fit += choose * a[n];
        choose = choose * BigInt(x - n) / BigInt(n + 1);
        const error = actual - fit;
        const scale = 1n << BigInt(precision[n]);
        assert.equal(error % scale, 0n);
        if (error % (scale * 2n) && !first.has(n)) first.set(n,{x,fit,actual,error});
      }
      assert.equal(fit, actual);
    }
    for (let n=0; n<=6*q; n++) {
      const state = example(depth,n,id);
      const {x,fit,actual,error,bits,end} = state;
      assert.deepEqual({x,fit,actual,error},first.get(n));
      assert.equal(bits,precision[n]);
      assert.equal(end,top[bits+1]);
      assert.ok(x>n && x<=end);
      if (id === "3p1") assert.deepEqual(example(depth,n),state);
      checked++;
    }
  }
}
for (const [r,n] of [[0,0],[8,0],[2,-1],[2,25],[1.5,0],[3,NaN]]) {
  assert.throws(() => example(r,n),RangeError);
}
for (const b of [0,-1,1.5,14,NaN,Infinity]) assert.throws(() => minimum(1,b),RangeError);
assert.throws(() => example(3,24,"invalid"),RangeError);
assert.throws(() => coefficients(3,"constructor"),RangeError);
assert.throws(() => minimum(3,6,"__proto__"),RangeError);
assert.deepEqual(["3p1","3m1","5p1"].map(id=>minimum(3,6,id)), [24,24,28]);
console.log("Passed " + checked + " witness settings, " + minima + " minimum degrees and 15 invalid inputs.");
