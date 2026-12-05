/* Zeta branching: the recursive kernel of EncapsulatorP/zeta_branching, in double precision. Pure functions; no DOM.
 *   s = (z - a)^alpha + b      power taken with the branch cut on the ray arg(z - a) = cut + pi
 *   w = zeta(s)
 *   r = lam / (1 + exp(w))
 *   f(z) = r + r^2 + ... + r^N
 * The map is iterated: z -> f(z) -> f(f(z)) -> ...
 *
 * zeta: Euler-Maclaurin summation for Re s >= 0, the functional equation for Re s < 0.
 * Where zeta is too large for a double, the kernel uses the limit of r (0 or lam) instead of an overflow.
 * Near zeta's pole the difference s - 1 is carried separately, and a very small f(z) is carried as
 * (ln|f|, arg f), so an orbit that collapses onto the pole keeps its direction instead of rounding to 0.
 */
(function (root) {
  'use strict';
  const TAU = 2 * Math.PI, LN2 = Math.LN2, LNPI = Math.log(Math.PI), HALF_LN_TAU = 0.5 * Math.log(TAU);
  // B_2k / (2k)! for k = 1..10
  const EM = [1 / 12, -1 / 720, 1 / 30240, -1 / 1209600, 1 / 47900160, -691 / 1307674368000, 1 / 74724249600,
    -3617 / 10670622842880000, 43867 / 5109094217170944000, -174611 / 802857662698291200000];
  const DEFAULTS = { a: 0, b: 1.25, alpha: 0.5, N: 3, lam: 1, cut: 0 };

  // zeta(s) for Re s >= 0 by Euler-Maclaurin; returns [re, im]. (mr, mi) = s - 1, when known more precisely.
  function zetaDirect(sr, si, mr, mi) {
    if (mr === undefined) { mr = sr - 1; mi = si; }
    const size = Math.hypot(sr, si), n = Math.min(20000, Math.max(24, Math.ceil(size * 0.75)));
    let re = 0, im = 0;
    for (let k = 1; k < n; k++) { const l = Math.log(k), m = Math.exp(-sr * l); re += m * Math.cos(si * l); im -= m * Math.sin(si * l); }
    const ln = Math.log(n), m = Math.exp(-sr * ln), pr = m * Math.cos(si * ln), pi = -m * Math.sin(si * ln); // n^-s
    re += pr / 2; im += pi / 2;
    // n^(1-s) / (s - 1)
    const qr = n * pr, qi = n * pi, dr = mr, di = mi, dd = dr * dr + di * di;
    re += (qr * dr + qi * di) / dd; im += (qi * dr - qr * di) / dd;
    // tail: sum B_2k/(2k)! * s(s+1)...(s+2k-2) * n^(-s-2k+1)
    let tr = (sr * pr - si * pi) / n, ti = (sr * pi + si * pr) / n; // s * n^(-s-1)
    for (let k = 1; k <= EM.length; k++) {
      re += EM[k - 1] * tr; im += EM[k - 1] * ti;
      const ar = sr + 2 * k - 1, br = sr + 2 * k, xr = (ar * br - si * si) / (n * n), xi = (si * (ar + br)) / (n * n);
      const nr = tr * xr - ti * xi; ti = tr * xi + ti * xr; tr = nr;
    }
    return [re, im];
  }

  // log Gamma(z) for Re z > 0 (Stirling after an upward shift); returns [re, im], im defined modulo 2 pi.
  function logGamma(zr, zi) {
    let sr = 0, si = 0;
    while (zr < 12) { sr += 0.5 * Math.log(zr * zr + zi * zi); si += Math.atan2(zi, zr); zr += 1; }
    const lr = 0.5 * Math.log(zr * zr + zi * zi), li = Math.atan2(zi, zr);
    let re = (zr - 0.5) * lr - zi * li - zr + HALF_LN_TAU, im = (zr - 0.5) * li + zi * lr - zi;
    const d = zr * zr + zi * zi, ir = zr / d, ii = -zi / d, i2r = ir * ir - ii * ii, i2i = 2 * ir * ii;
    let pr = ir, pi = ii;
    const C = [1 / 12, -1 / 360, 1 / 1260, -1 / 1680, 1 / 1188];
    for (let k = 0; k < C.length; k++) { re += C[k] * pr; im += C[k] * pi; const nr = pr * i2r - pi * i2i; pi = pr * i2i + pi * i2r; pr = nr; }
    return [re - sr, im - si];
  }

  // zeta(s) in polar form [ln|zeta|, arg zeta]; finite even where zeta itself overflows.
  function zetaPolar(sr, si, mr, mi) {
    if (sr >= 0) { const v = zetaDirect(sr, si, mr, mi); return [0.5 * Math.log(v[0] * v[0] + v[1] * v[1]), Math.atan2(v[1], v[0])]; }
    // zeta(s) = 2^s pi^(s-1) sin(pi s / 2) Gamma(1 - s) zeta(1 - s)
    const v = zetaDirect(1 - sr, -si, -sr, -si), g = logGamma(1 - sr, -si);
    const x = Math.PI * sr / 2, y = Math.PI * si / 2, e = Math.exp(-2 * Math.abs(y)), sg = y >= 0 ? 1 : -1;
    // sin(x + iy) = exp(|y|) * q, with q bounded
    const cr = Math.cos(x), ci = Math.sin(x);
    const ur = e * cr - cr, ui = sg * (e * ci + ci);            // y>=0: e*e^{ix} - e^{-ix};  y<0: e^{ix} - e*e^{-ix}, sign folded below
    const qr = sg * ui / 2, qi = -sg * ur / 2;                  // divide by 2i
    const lnq = 0.5 * Math.log(qr * qr + qi * qi), aq = Math.atan2(qi, qr);
    return [sr * LN2 + (sr - 1) * LNPI + Math.abs(y) + lnq + g[0] + 0.5 * Math.log(v[0] * v[0] + v[1] * v[1]),
      si * LN2 + si * LNPI + aq + g[1] + Math.atan2(v[1], v[0])];
  }
  function zeta(sr, si) { const p = zetaPolar(sr, si), m = Math.exp(p[0]); return [m * Math.cos(p[1]), m * Math.sin(p[1])]; }

  // (z - a)^alpha with the phase discontinuity on the ray arg = cut + pi.
  function branchPow(zr, zi, a, alpha, cut) {
    const wr = zr - a, mag = Math.pow(Math.hypot(wr, zi), alpha), ph = Math.atan2(zi, wr);
    let t = (ph - cut + Math.PI) % TAU; if (t < 0) t += TAU;
    const th = alpha * (t - Math.PI + cut);
    return [mag * Math.cos(th), mag * Math.sin(th)];
  }

  // One step z -> f(z). Returns [re, im, ln|f|, arg f]; the last two are set only when f is tiny.
  // (ln, ar) may give z - a in polar form when z itself is too small to hold it (used when a = 0).
  function kernel(zr, zi, p, ln, ar) {
    p = p || DEFAULTS;
    let mag, ph;
    if (ln !== undefined && p.a === 0) { mag = Math.exp(p.alpha * ln); ph = Math.atan2(Math.sin(ar), Math.cos(ar)); }
    else { const wr = zr - p.a; mag = Math.pow(Math.hypot(wr, zi), p.alpha); ph = Math.atan2(zi, wr); }
    let t = (ph - p.cut + Math.PI) % TAU; if (t < 0) t += TAU;
    const th = p.alpha * (t - Math.PI + p.cut), pr = mag * Math.cos(th), pi = mag * Math.sin(th), mr = pr + (p.b - 1);
    // exactly on zeta's pole: zeta ~ 1/(s - 1), with the direction the orbit arrived from
    const z = mr === 0 && pi === 0 ? [Infinity, -th] : zetaPolar(pr + p.b, pi, mr, pi);
    const c = Math.cos(z[1]), sn = Math.sin(z[1]);
    let rr, ri, lnr, arr;
    if (z[0] > 700) { if (c > 0) { rr = 0; ri = 0; lnr = -Infinity; arr = 0; } else { rr = p.lam; ri = 0; } }
    else {
      const m = Math.exp(z[0]), wr = m * c, wi = m * sn;
      if (wr > 30) { lnr = Math.log(p.lam) - wr; arr = -wi; }
      if (wr > 700) { rr = 0; ri = 0; }
      else { const e = Math.exp(wr), dr = 1 + e * Math.cos(wi), di = e * Math.sin(wi), dd = dr * dr + di * di; rr = p.lam * dr / dd; ri = -p.lam * di / dd; }
    }
    let fr = 0, fi = 0;
    for (let n = 0; n < p.N; n++) { const tr = 1 + fr, ti = fi; fr = rr * tr - ri * ti; fi = rr * ti + ri * tr; }
    return [fr, fi, lnr, arr];
  }

  function recursion(zr, zi, depth, p) {
    let v = [zr, zi];
    for (let d = 0; d < depth; d++) { v = kernel(v[0], v[1], p, v[2], v[3]); if (!isFinite(v[0]) || !isFinite(v[1])) return [NaN, NaN]; }
    return v;
  }

  // The orbit z0, f(z0), f(f(z0)), ... (count + 1 points, shorter if f is undefined on the way).
  function orbit(zr, zi, count, p) {
    const out = [[zr, zi]]; let v = out[0];
    for (let n = 0; n < count; n++) { v = kernel(v[0], v[1], p, v[2], v[3]); if (!isFinite(v[0]) || !isFinite(v[1])) break; out.push(v); }
    return out;
  }

  // |f'(z)| by central difference (f is holomorphic away from the cut and its preimages).
  function multiplier(zr, zi, p) {
    const h = 1e-6 * Math.max(1, Math.hypot(zr, zi)), u = kernel(zr + h, zi, p), v = kernel(zr - h, zi, p);
    return Math.hypot(u[0] - v[0], u[1] - v[1]) / (2 * h);
  }

  // What a finite orbit does: settles on a point, on a cycle, or neither within the run.
  function classify(points, p, tol) {
    tol = tol || 1e-9;
    const n = points.length - 1, last = points[n];
    if (n < 4) return { kind: 'short', steps: n };
    // collapsed onto zeta's pole: f carried only as ln|f| below every double
    if (last[2] !== undefined && last[0] === 0 && last[1] === 0 && p.a === 0 && p.b === 1) {
      let settled = n; while (settled > 0 && points[settled - 1][0] === 0 && points[settled - 1][1] === 0) settled--;
      return { kind: 'wall', point: last, settled };
    }
    for (let q = 1; q <= 16 && q * 2 <= n; q++) {
      let ok = true;
      for (let j = 0; j < q && ok; j++) { const u = points[n - j], v = points[n - j - q]; if (Math.hypot(u[0] - v[0], u[1] - v[1]) > tol * Math.max(1, Math.hypot(u[0], u[1]))) ok = false; }
      if (!ok) continue;
      let mult = 1; for (let j = 0; j < q; j++) mult *= multiplier(points[n - j][0], points[n - j][1], p);
      let settled = n; const ref = points.slice(n - q + 1);
      for (let m = n - q; m >= 0; m--) { const u = points[m], v = ref[((m - (n - q + 1)) % q + q) % q]; if (Math.hypot(u[0] - v[0], u[1] - v[1]) > 1e-6 * Math.max(1, Math.hypot(v[0], v[1]))) break; settled = m; }
      return { kind: q === 1 ? 'fixed' : 'cycle', period: q, point: last, multiplier: mult, settled };
    }
    return { kind: 'wandering', steps: n };
  }

  const api = { DEFAULTS, zeta, zetaPolar, zetaDirect, logGamma, branchPow, kernel, recursion, orbit, multiplier, classify };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ZetaBranching = api;
}(typeof self !== 'undefined' ? self : this));
