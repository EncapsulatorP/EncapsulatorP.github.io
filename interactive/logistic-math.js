/* Logistic map, fold words and the Collatz dictionary. Pure functions; no DOM.
 * Fold word: b_n = 1 when x_n > 1/2, else 0.
 * Dictionary: read b_n as the parity choices of the Collatz map
 *   T(x) = x/2 (even), (3x+1)/2 (odd).
 * A word of period p with m ones fixes exactly one rational x = c / (2^p - 3^m);
 * a finite word of length k fixes exactly one residue mod 2^k (Terras 1976).
 */
(function (root) {
  'use strict';
  const f = (r, x) => r * x * (1 - x);

  function orbit(r, burn, count, x0) {
    let x = x0 === undefined ? 0.5 : x0;
    for (let i = 0; i < burn; i++) x = f(r, x);
    const out = new Float64Array(count);
    for (let i = 0; i < count; i++) { x = f(r, x); out[i] = x; }
    return out;
  }

  function lyapunov(r) {
    let x = 0.5, sum = 0;
    for (let i = 0; i < 600; i++) x = f(r, x);
    const n = 4000;
    for (let i = 0; i < n; i++) { sum += Math.log(Math.max(Math.abs(r * (1 - 2 * x)), 1e-300)); x = f(r, x); }
    return sum / n;
  }

  /* Smallest p <= maxP with |x_{n+p} - x_n| < tol after a long burn-in; 0 when none is found. */
  function attractor(r, maxP, tol) {
    maxP = maxP || 32; tol = tol || 1e-7;
    const tail = orbit(r, 6000, 2 * maxP + 2);
    for (let p = 1; p <= maxP; p++) {
      let ok = true;
      for (let i = 0; i + p < tail.length; i++) if (Math.abs(tail[i + p] - tail[i]) > tol) { ok = false; break; }
      if (ok) return { period: p, points: Array.from(tail.slice(0, p)) };
    }
    return { period: 0, points: Array.from(tail.slice(0, 24)) };
  }

  const foldWord = points => points.map(x => (x > 0.5 ? 1 : 0));

  function primitive(bits) {
    const n = bits.length;
    for (let d = 1; d <= n; d++) {
      if (n % d) continue;
      let ok = true;
      for (let i = d; i < n; i++) if (bits[i] !== bits[i - d]) { ok = false; break; }
      if (ok) return bits.slice(0, d);
    }
    return bits.slice();
  }

  const gcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; while (b) { [a, b] = [b, a % b]; } return a; };

  /* The unique rational cycle of T whose parity word is the given periodic word. */
  function collatzCycle(word) {
    const bits = primitive(word), p = bits.length;
    let A = 1n, B = 0n, m = 0;
    for (let j = 0; j < p; j++) if (bits[j]) { B = 3n * B + (1n << BigInt(j)); A *= 3n; m++; }
    let den = (1n << BigInt(p)) - A, num = B;
    if (den < 0n) { den = -den; num = -num; }
    const g = gcd(num, den) || 1n; num /= g; den /= g;
    const cycle = [];
    let a = num;
    for (let j = 0; j < p; j++) {
      cycle.push({ num: a, den });
      const odd = (a % 2n) !== 0n;
      a = odd ? (3n * a + den) / 2n : a / 2n;
    }
    return { bits, period: p, ones: m, num, den, cycle, closes: a === num, drift: (m / p) * Math.log2(3) - 1 };
  }

  /* The unique residue n mod 2^k whose first k Collatz parities are the given bits. */
  function terras(bits) {
    let n = 0n;
    for (let j = 0; j < bits.length; j++) {
      let a = n;
      for (let i = 0; i < j; i++) a = (a % 2n) ? (3n * a + 1n) / 2n : a / 2n;
      if (Number(a % 2n) !== bits[j]) n += 1n << BigInt(j);
    }
    return n;
  }

  const fraction = q => (q.den === 1n ? String(q.num) : q.num + '/' + q.den);

  const api = { f, orbit, lyapunov, attractor, foldWord, primitive, collatzCycle, terras, fraction };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LogisticMath = api;
}(typeof self !== 'undefined' ? self : this));
