/* Pure helpers for the 3D shared-flight lab: zeta by Euler–Maclaurin at any height,
   exact abc data for odd Collatz steps, and the never-stopping 2-adic flights.
   No DOM, no renderer. Runs in the browser and under node. */
(function (root) {
  'use strict';

  // ------------------------------------------------------------------
  // 1. zeta(s) and zeta'(s) by Euler–Maclaurin (DLMF 25.2.9), any t.
  // ------------------------------------------------------------------
  // B_{2k}/(2k)! for k = 1..6
  const BERN = [1 / 12, -1 / 720, 1 / 30240, -1 / 1209600, 1 / 47900160, -691 / 1307674368000];
  let LOGS = new Float64Array(0);
  function logs(n) {
    if (LOGS.length > n) return LOGS;
    const size = Math.max(64, 2 * n), next = new Float64Array(size);
    next.set(LOGS);
    for (let k = Math.max(1, LOGS.length); k < size; k++) next[k] = Math.log(k);
    LOGS = next;
    return LOGS;
  }
  function terms(t) { return Math.max(16, Math.ceil(Math.abs(t) / 2) + 16); }

  // Tail of the sum from N on, with its s-derivative, added into out = [re, im, dre, dim].
  function tail(sr, si, N, out) {
    const ln = Math.log(N), mag = Math.exp(-sr * ln), c = Math.cos(si * ln), sn = Math.sin(si * ln);
    const pr = mag * c, pi = -mag * sn;                    // N^{-s}
    // A = N^{1-s}/(s-1);  A' = -(ln N + 1/(s-1)) A
    const dr = sr - 1, di = si, dd = dr * dr + di * di;
    const ar = N * (pr * dr + pi * di) / dd, ai = N * (pi * dr - pr * di) / dd;
    const kr = ln + dr / dd, ki = -di / dd;
    out[0] += ar; out[1] += ai;
    out[2] -= kr * ar - ki * ai; out[3] -= kr * ai + ki * ar;
    // B = N^{-s}/2;  B' = -ln N · B
    out[0] += pr / 2; out[1] += pi / 2;
    out[2] -= ln * pr / 2; out[3] -= ln * pi / 2;
    // T_k = b_k · s(s+1)…(s+2k−2) · N^{-s-2k+1};  T_k' = T_k (Σ 1/(s+j) − ln N)
    let qr = 1, qi = 0, hr = 0, hi = 0, j = 0, scale = 1 / N;
    for (let k = 0; k < BERN.length; k++) {
      const upto = 2 * k;                                   // factors j = 0 … 2k
      for (; j <= upto; j++) {
        const fr = sr + j, fi = si, fd = fr * fr + fi * fi;
        const nr = qr * fr - qi * fi; qi = qr * fi + qi * fr; qr = nr;
        hr += fr / fd; hi -= fi / fd;
      }
      const tr = BERN[k] * scale * (qr * pr - qi * pi), ti = BERN[k] * scale * (qr * pi + qi * pr);
      out[0] += tr; out[1] += ti;
      out[2] += tr * (hr - ln) - ti * hi; out[3] += tr * hi + ti * (hr - ln);
      scale /= N * N;
    }
  }

  /* zeta(sigma + it), zeta'(sigma + it) and zeta(1 − sigma + it) in one pass
     (the two real parts share every cosine and sine). */
  function zetaPair(sigma, t) {
    const N = terms(t), L = logs(N), a = [0, 0, 0, 0], b = [0, 0, 0, 0];
    for (let n = 1; n < N; n++) {
      const ln = L[n], c = Math.cos(t * ln), s = Math.sin(t * ln);
      const m = Math.exp(-sigma * ln), m2 = Math.exp((sigma - 1) * ln);
      a[0] += m * c; a[1] -= m * s; a[2] -= ln * m * c; a[3] += ln * m * s;
      b[0] += m2 * c; b[1] -= m2 * s;
    }
    tail(sigma, t, N, a);
    tail(1 - sigma, t, N, b);
    return { re: a[0], im: a[1], dre: a[2], dim: a[3], mre: b[0], mim: b[1], terms: N };
  }
  function zeta(sigma, t) { const z = zetaPair(sigma, t); return { re: z.re, im: z.im, dre: z.dre, dim: z.dim }; }

  // ------------------------------------------------------------------
  // 2. Exact radicals and abc data for the triple (1, 3n, 3n+1).
  // ------------------------------------------------------------------
  const SAFE = Number.MAX_SAFE_INTEGER;
  function rad(n) {
    if (!Number.isSafeInteger(n) || n < 1) throw new RangeError('positive safe integer required');
    let m = n, r = 1;
    for (const p of [2, 3]) if (m % p === 0) { r *= p; do m /= p; while (m % p === 0); }
    for (let d = 5, step = 2; d * d <= m; d += step, step = 6 - step) {
      if (m % d === 0) { r *= d; do m /= d; while (m % d === 0); }
    }
    return r * m;
  }
  /* For odd n: 3n+1 = 2^v m with m odd, gcd(3n, m) = 1, so
     rad(3n(3n+1)) = 2 · rad(3n) · rad(m)  and  q > 1  ⇔  2^(v−1) · m/rad(m) > rad(3n). */
  function oddData(n) {
    if (!Number.isSafeInteger(n) || n < 1 || n % 2 === 0 || n > (SAFE - 1) / 3) throw new RangeError('odd n with 3n+1 below 2^53 required');
    const b = 3 * n, c = b + 1;
    let m = c, v = 0;
    while (m % 2 === 0) { m /= 2; v++; }
    const rn = rad(b), rm = rad(m);
    const R = 2n * BigInt(rn) * BigInt(rm);
    const lhs = (1n << BigInt(v - 1)) * BigInt(m / rm), rhs = BigInt(rn);
    const q = Math.log(c) / (Math.LN2 + Math.log(rn) + Math.log(rm));
    return { n, b, c, m, v, rn, rm, R, rad: R.toString(), q, high: lhs > rhs };
  }
  function spike(d, threshold) { return threshold === 1 ? d.high : d.q > threshold; }

  // ------------------------------------------------------------------
  // 3. The ordinary flight: stops at 1.
  // ------------------------------------------------------------------
  const MAX_STEPS = 512;
  function orbit(start) {
    if (!Number.isInteger(start) || start < 2 || start > 100000) throw new RangeError('seed 2–100000');
    const out = [start];
    let n = start;
    while (n !== 1 && out.length < MAX_STEPS) { n = n % 2 === 0 ? n / 2 : 3 * n + 1; out.push(n); }
    return out;
  }

  // ------------------------------------------------------------------
  // 4. Never-stopping flights.
  //    A flight is written as blocks: one odd step 3n+1, then a_j ≥ 1 halvings.
  //    After j blocks,  2^{A_j} · n_j = 3^j · n_0 + S_j,   A_j = a_1 + … + a_j.
  //    Beatty word of slope θ:  A_j = ⌊jθ⌋.  For 1 ≤ θ ≤ log₂3 this gives
  //    2^{A_j} < 3^j for every j ≥ 1, hence n_j > n_0: the flight never comes
  //    back below its start. Exactly one 2-adic integer follows a given word.
  // ------------------------------------------------------------------
  const LOG2_3 = Math.log2(3);
  /* Exact floors. A decimal slope such as 1.4 is read as the rational it was typed as,
     since Math.floor(45 * 1.4) is 62 while ⌊45·7/5⌋ = 63. The critical slope uses log₂3
     to 160 binary places and refuses any index where that precision cannot decide the floor. */
  const FIX = 160n, LOG2_3_FIX = 2316425289912052156459349012948135070413798762147n, DEN = 1000000000n;
  function slopeParts(theta, j) {               // jθ as [integer part, fraction in [0, 1)]
    if (!Number.isSafeInteger(j) || j < 0) throw new RangeError('block index must be a non-negative safe integer');
    const J = BigInt(j);
    if (theta === LOG2_3) {
      const lo = J * LOG2_3_FIX, hi = lo + J, one = 1n << FIX;
      if (lo >> FIX !== hi >> FIX) throw new RangeError('index too close to an integer multiple for 160-bit log₂3');
      return [Number(lo >> FIX), Number((lo & (one - 1n)) >> (FIX - 53n)) / 2 ** 53];
    }
    const num = Math.round(theta * 1e9);
    if (Math.abs(theta - num / 1e9) > 1e-12) throw new RangeError('slope must be log₂3 or a decimal with at most nine places');
    const prod = J * BigInt(num);
    return [Number(prod / DEN), Number(prod % DEN) / 1e9];
  }
  function beattyA(theta, j) { return slopeParts(theta, j)[0]; }
  function phase(theta, j) { return slopeParts(theta, j)[1]; }
  function word(theta, from, count) {
    if (!(theta >= 1 && theta <= LOG2_3)) throw new RangeError('slope must lie in [1, log2 3]');
    const out = [];
    for (let i = 1; i <= count; i++) out.push(beattyA(theta, from + i) - beattyA(theta, from + i - 1));
    return out;
  }
  function inverseMod2k(a, k) {                 // a odd; Newton doubling of correct bits
    const mod = 1n << BigInt(k), mask = mod - 1n;
    let x = 1n;
    for (let bits = 1; bits < k; bits *= 2) x = (x * (2n - a * x)) & mask;
    return ((x % mod) + mod) % mod;
  }
  /* The integer below 2^{M+1} that follows the halving word exactly
     (M = total halvings) and lands on an odd number after the last block. */
  function lift(halvings) {
    const J = halvings.length;
    let S = 0n, A = 0, pow3 = 1n;
    for (let i = 0; i < J; i++) { S = 3n * S + (1n << BigInt(A)); pow3 *= 3n; A += halvings[i]; }
    const k = A + 1, mod = 1n << BigInt(k);
    const target = ((1n << BigInt(A)) - S) % mod;
    const y = (((target + mod) % mod) * inverseMod2k(pow3, k)) % mod;
    return { value: y, M: A, J };
  }
  function follows(start, halvings) {           // exact replay with BigInt
    let n = start;
    for (const a of halvings) {
      if (n % 2n === 0n) return false;
      n = 3n * n + 1n;
      for (let h = 0; h < a; h++) { if (n % 2n !== 0n) return false; n /= 2n; }
    }
    return n % 2n === 1n;
  }
  /* x_J(θ): the truncation of the never-stopping flight after J blocks, from the origin.
     Its first J blocks all stay above x_J, so its stopping time exceeds J + A_J. */
  function truncation(theta, J) { return lift(word(theta, 0, J)); }
  function stoppingTime(n, limit) {             // first step below the start; null if none within limit
    let x = n;
    for (let step = 1; step <= limit; step++) {
      x = x % 2n === 0n ? x / 2n : 3n * x + 1n;
      if (x < n) return step;
    }
    return null;
  }
  /* One lap of the display: blocks lap·J+1 … (lap+1)·J of the flight, shown through the
     smallest positive integer that follows them. All values stay below 2^53. */
  const LAP_BLOCKS = 22;
  function lap(theta, index, blocks) {
    const J = blocks || LAP_BLOCKS, halvings = word(theta, index * J, J), l = lift(halvings);
    let n = Number(l.value);
    // heights: the phase of the halving schedule. At block j it is the fractional part of jθ, so it is
    // the same number on both sides of a lap seam. It is not the log of the integers shown: the
    // drift-adjusted log height of a lap is this phase minus the lap's starting phase, plus
    // Σ log₂(1 + 1/(3n)) over its odd steps (below 5·10⁻⁶ bits for every 22-block lap).
    let h = phase(theta, index * J);
    const values = [n], heights = [h];
    for (const a of halvings) {
      n = 3 * n + 1; h += theta; values.push(n); heights.push(h);
      for (let k = 0; k < a; k++) { n /= 2; h -= 1; values.push(n); heights.push(h); }
    }
    if (!values.every(Number.isSafeInteger) || Math.max(...values) > (SAFE - 1) / 3) throw new RangeError('lap leaves the exact range');
    return { values, heights, halvings, shadow: l.value, M: l.M, firstBlock: index * J + 1, lastBlock: (index + 1) * J };
  }

  // ------------------------------------------------------------------
  // 5. Figure-8 Klein bottle frame.
  //    A point (p, q) of the cross-section plane at longitude U sits at
  //    R = a + s (p cos U/2 − q sin U/2),  (R cos U, s (p sin U/2 + q cos U/2), R sin U).
  //    One full turn reverses the frame:  K(U + 2π, p, q) = K(U, −p, −q).
  //    With (p, q) = (sin v, sin 2v) this is the figure-8 immersion of the Klein bottle.
  // ------------------------------------------------------------------
  function kleinPoint(U, p, q, a, s) {
    const c = Math.cos(U / 2), d = Math.sin(U / 2), R = a + s * (p * c - q * d);
    return [R * Math.cos(U), s * (p * d + q * c), R * Math.sin(U)];
  }

  const api = { kleinPoint, zeta, zetaPair, terms, rad, oddData, spike, orbit, MAX_STEPS, LOG2_3, beattyA, phase, word, inverseMod2k, lift, follows, truncation, stoppingTime, lap, LAP_BLOCKS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NeverStopFlight = api;
})(typeof self !== 'undefined' ? self : this);
