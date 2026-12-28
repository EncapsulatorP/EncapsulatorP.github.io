/* Carry drift: exact arithmetic for base-p digit packets.
 * Digits are least-significant first. Everything here is exact integer work;
 * packets are handled digit by digit so no value leaves the safe range.
 * Runs in the browser (window.CarryDrift) and in Node (module.exports).
 */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CarryDrift = api;
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';
  const DEPTH = 48;               // digits kept for each Teichmüller lift
  const BASES = [2, 3, 5, 7, 11, 13];
  const liftCache = new Map();

  function digitsOf(value, p) {   // BigInt or Number -> digits, low first
    let x = BigInt(value); const b = BigInt(p), out = [];
    if (x === 0n) return [0];
    while (x > 0n) { out.push(Number(x % b)); x /= b; }
    return out;
  }
  function valueOf(digits, p) {   // digits -> BigInt
    let x = 0n; const b = BigInt(p);
    for (let i = digits.length - 1; i >= 0; i--) x = x * b + BigInt(digits[i]);
    return x;
  }
  function powmod(base, exp, mod) {
    let r = 1n, b = base % mod, e = exp;
    while (e > 0n) { if (e & 1n) r = r * b % mod; b = b * b % mod; e >>= 1n; }
    return r;
  }
  /* Teichmüller lifts for odd p: the p-1 roots of x^(p-1) = 1 in Z_p,
   * one above each nonzero residue a. x -> x^p converges to the lift. */
  function lifts(p) {
    if (liftCache.has(p)) return liftCache.get(p);
    const table = [null];
    if (p === 2) {
      table[1] = [1, ...Array(DEPTH - 1).fill(0)];      // +1
      table[-1] = Array(DEPTH).fill(1);                 // -1 = ...1111
    } else {
      const mod = BigInt(p) ** BigInt(DEPTH), bp = BigInt(p);
      for (let a = 1; a < p; a++) {
        let x = BigInt(a);
        for (let i = 0; i < DEPTH + 1; i++) x = powmod(x, bp, mod);
        const d = digitsOf(x, p);
        while (d.length < DEPTH) d.push(0);
        table[a] = d;
      }
    }
    liftCache.set(p, table);
    return table;
  }
  /* The triple of one packet. `at` and `length` select a window of `digits`.
   * Returns {zero:true} for the zero packet. delta is Infinity only when the
   * unit is exactly 1; a unit that agrees with its lift past the cached digits gets its exact depth. */
  function packet(digits, p, at = 0, length = digits.length - at) {
    let j = 0;
    while (j < length && digits[at + j] === 0) j++;
    if (j === length) return { zero: true };
    const T = lifts(p), first = digits[at + j];
    let label = first;
    if (p === 2) label = (j + 1 < length && digits[at + j + 1] === 1) ? -1 : 1;
    const lift = T[label];
    let k = 0;
    while (k < DEPTH) {
      const u = j + k < length ? digits[at + j + k] : 0;
      if (u !== lift[k]) break;
      k++;
    }
    let delta = k;
    if (k === DEPTH) {
      // The cache holds DEPTH digits of the lift. Past it, read the depth off the unit itself:
      // v_p(U^(p-1) - 1) for odd p, v_2(U - 1) or v_2(U + 1) for p = 2. Only U = 1 never parts.
      const bp = BigInt(p), U = valueOf(digits.slice(at + j, at + length), p);
      let gap = p === 2 ? (label === 1 ? U - 1n : U + 1n) : U ** BigInt(p - 1) - 1n;
      if (gap === 0n) delta = Infinity;
      else { delta = 0; while (gap % bp === 0n) { gap /= bp; delta++; } }
    }
    return { zero: false, r: j, label, delta, unitLength: length - j };
  }
  function unitDigits(digits, p) {
    let j = 0; while (j < digits.length && digits[j] === 0) j++;
    const u = digits.slice(j); while (u.length > 1 && u[u.length - 1] === 0) u.pop();
    return u;
  }
  /* Exact laws for uniform digits (long packets). */
  const lawCarry = (p, k) => (p - 1) / p ** (k + 1);            // P(r = k), k >= 0
  function lawDrift(p, k) {                                      // P(delta = k)
    if (p === 2) return k >= 2 ? 2 ** -(k - 1) : 0;
    return k >= 1 ? (p - 1) / p ** k : 0;
  }
  /* Units below p^m with delta = k, 1 <= k < m (odd p): (p-1)^2 p^(m-k-1). */
  const unitCount = (p, m, k) => (p - 1) ** 2 * p ** (m - k - 1);
  /* Exact law for one window of L independent uniform digits, given that the
   * packet is nonzero. Returns probabilities bucketed like scan(): carry[k]
   * for k < top and the rest in carry[top]; drift[k] for k <= top and every
   * deeper value, the infinite one included, in drift[top + 1]. */
  function lawWindow(p, L, top = 6) {
    const total = p ** L - 1, carry = Array(top + 1).fill(0), drift = Array(top + 2).fill(0);
    const T = lifts(p), first = p === 2 ? 2 : 1;
    for (let m = 1; m <= L; m++) {             // m = digits left for the unit
      carry[Math.min(L - m, top)] += (p - 1) * p ** (m - 1) / total;
      for (let k = first; k < m; k++) drift[Math.min(k, top + 1)] += (p === 2 ? 2 ** (m - k) : unitCount(p, m, k)) / total;
      // the units that agree with a lift on all m digits
      const labels = p === 2 ? (m === 1 ? [1] : [1, -1]) : Array.from({ length: p - 1 }, (_, i) => i + 1);
      for (const a of labels) drift[Math.min(packet(T[a].slice(0, m), p).delta, top + 1)] += 1 / total;
    }
    return { carry, drift };
  }

  function rng(seed) {            // mulberry32
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0; let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function primes(count) {
    let limit = Math.max(30, Math.ceil(count * (Math.log(count + 2) + Math.log(Math.log(count + 3)) + 1)));
    for (;;) {
      const sieve = new Uint8Array(limit + 1), out = [];
      for (let i = 2; i <= limit && out.length < count; i++) {
        if (sieve[i]) continue; out.push(i);
        for (let m = i * i; m <= limit; m += i) sieve[m] = 1;
      }
      if (out.length >= count) return out;
      limit *= 2;
    }
  }
  function smallDigits(x, p) { const d = []; do { d.push(x % p); x = Math.floor(x / p); } while (x > 0); return d; }

  /* Streams. Each is a flat digit array built by writing integers one after
   * another, least-significant digit first, as the source script does. */
  function streams(p, count, seed = 20261224) {
    const list = primes(count), rand = rng(seed);
    const prime = [], sameLength = [], sameClass = [];
    for (const q of list) {
      const d = smallDigits(q, p), n = d.length;
      for (const x of d) prime.push(x);
      // same number of digits; last digit nonzero unless the integer is p itself
      for (let i = 0; i < n; i++) {
        const edge = i === n - 1 || (i === 0 && n > 1);
        sameLength.push(edge ? 1 + Math.floor(rand() * (p - 1)) : Math.floor(rand() * p));
      }
      // same residue class modulo 2p, drawn from the neighbourhood of the prime
      let x = q + 2 * p * (Math.floor(rand() * 101) - 50);
      if (x < 1) x = q;
      for (const y of smallDigits(x, p)) sameClass.push(y);
    }
    const uniform = Array.from({ length: prime.length }, () => Math.floor(rand() * p));
    return { prime, sameLength, sameClass, uniform };
  }
  function scan(digits, L, p, top = 6) {
    const carry = Array(top + 1).fill(0), drift = Array(top + 2).fill(0);
    let windows = 0, zero = 0;
    for (let n = 0; n + L <= digits.length; n++) {
      const t = packet(digits, p, n, L);
      if (t.zero) { zero++; continue; }
      windows++;
      carry[Math.min(t.r, top)]++;
      drift[Math.min(t.delta, top + 1)]++;
    }
    return { windows, zero, carry, drift };
  }

  /* The multinomial tower A_n = (6n)! / ((3n)! (n!)^3), odd p only. */
  function factorialMod(d, p) { let f = 1; for (let i = 2; i <= d; i++) f = f * i % p; return f; }
  function inverseMod(a, p) { let r = 1, e = p - 2, b = a % p; while (e) { if (e & 1) r = r * b % p; b = b * b % p; e >>= 1; } return r; }
  function tower(p, N) {
    const rows = []; let A = 1n; const bp = BigInt(p);
    for (let n = 1; n <= N; n++) {
      const m = BigInt(n - 1);
      A = A * (6n * m + 1n) * (6n * m + 2n) * (6n * m + 3n) * (6n * m + 4n) * (6n * m + 5n) * (6n * m + 6n)
        / ((3n * m + 1n) * (3n * m + 2n) * (3n * m + 3n) * (m + 1n) ** 3n);
      let u = A, r = 0;
      while (u % bp === 0n) { u /= bp; r++; }
      const low = digitsOf(u % bp ** BigInt(DEPTH), p);
      const t = packet(low, p);
      const a = smallDigits(6 * n, p), b = smallDigits(3 * n, p), c = smallDigits(n, p);
      const sum = d => d.reduce((s, x) => s + x, 0);
      const carries = (sum(b) + 3 * sum(c) - sum(a)) / (p - 1);
      let num = 1, den = 1;
      for (const d of a) num = num * factorialMod(d, p) % p;
      for (const d of b) den = den * factorialMod(d, p) % p;
      for (const d of c) den = den * factorialMod(d, p) ** 3 % p;
      let predicted = num * inverseMod(den, p) % p;
      if (r % 2) predicted = (p - predicted) % p;
      rows.push({ n, r, carries, unitClass: Number(u % bp), predicted, delta: t.delta, digits6: a, digits3: b, digits1: c });
    }
    return rows;
  }
  return { DEPTH, BASES, digitsOf, valueOf, lifts, packet, unitDigits, lawCarry, lawDrift, lawWindow, unitCount, rng, primes, streams, scan, tower, powmod };
});
