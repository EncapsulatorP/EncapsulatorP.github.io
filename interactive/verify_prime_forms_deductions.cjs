/* Checks for the Prime Forms deductions page (c3.2z tour: lattice, Recamán walls, mirror knot,
   Ω layers, Hopf detector). Run: node interactive/verify_prime_forms_deductions.cjs
   Add --print to list the numbers quoted on interactive/prime-forms-deductions.html.
   Needs only Node. Whole-number statements use BigInt; the rest are double precision with the
   tolerances written beside each assertion. */
const assert = require('assert');
const out = {}, PRINT = process.argv.includes('--print');
const close = (a, b, tol, label) => assert.ok(Math.abs(a - b) <= tol, `${label}: ${a} vs ${b}`);

/* ---------- A. Digit towers and unit systems ---------- */
const C = 299792458n;
const HEIGHT = [0, 0, 1, 1, 2, 1, 2, 1, 3, 2];          // prime factors with multiplicity; 0 and 1 carry none
const BASE = { 2: 2, 3: 3, 4: 2, 5: 5, 7: 7, 8: 2, 9: 3 };
const digits = [...String(C)].map(Number);
const raw = digits.map(d => HEIGHT[d]).join(''), capped = digits.map(d => Math.min(2, HEIGHT[d])).join('');
assert.strictEqual(raw, '122121213'); assert.strictEqual(capped, '122121212');
assert.strictEqual([...raw].filter((h, i) => h !== capped[i]).length, 1);           // only the final 8 = 2³ is capped
assert.strictEqual(digits.map(d => d === 6 ? 6 : BASE[d] ? BASE[d] ** HEIGHT[d] : d).join(''), String(C));
// the heights add up to Ω of the digit product
const bigOmega = n => { let k = 0; for (let p = 2n; p * p <= n; p++) while (n % p === 0n) { n /= p; k++; } return n > 1n ? k + 1 : k; };
const digitProduct = digits.reduce((a, d) => a * BigInt(d), 1n);
assert.strictEqual(digitProduct, 3265920n);
assert.strictEqual(bigOmega(digitProduct), [...raw].reduce((a, h) => a + Number(h), 0));
assert.strictEqual(bigOmega(digitProduct), 15);
out.digitProduct = String(digitProduct);

const gcd = (a, b) => { while (b) [a, b] = [b, a % b]; return a; };
const strip = d => { let v2 = 0, v5 = 0; while (d % 2n === 0n) { d /= 2n; v2++; } while (d % 5n === 0n) { d /= 5n; v5++; } return { q: d, run: Math.max(v2, v5) }; };
const order = (b, q) => { if (q === 1n) return 0; let x = b % q, n = 1; while (x !== 1n) { x = x * b % q; n++; } return n; };
function expand(n, d) {                                   // long division, exact
  const g = gcd(n, d); n /= g; d /= g;
  const seen = new Map(); let r = n % d, k = 0;
  while (r && !seen.has(r)) { seen.set(r, k++); r = r * 10n % d; }
  return { n, d, runIn: r ? seen.get(r) : k, period: r ? k - seen.get(r) : 0 };
}
// [id, metres numerator, metres denominator, seconds]: c in that unit = C·seconds·den / num
const UNITS = [['m/s', 1, 1, 1], ['km/s', 1000, 1, 1], ['cm/s', 1, 100, 1], ['mm/s', 1, 1000, 1], ['km/h', 1000, 1, 3600],
  ['in/s', 127, 5000, 1], ['ft/s', 381, 1250, 1], ['yd/s', 1143, 1250, 1], ['mi/s', 201168, 125, 1], ['mph', 201168, 125, 3600],
  ['nmi/s', 1852, 1, 1], ['kn', 1852, 1, 3600], ['c/c', 299792458, 1, 1]];
out.units = {};
for (const [id, num, den, sec] of UNITS) {
  const e = expand(C * BigInt(sec) * BigInt(den), BigInt(num)), s = strip(e.d);
  assert.strictEqual(e.period, order(10n, s.q), id + ' period = order of 10');   // A3
  assert.strictEqual(e.runIn, s.run, id + ' run-in = max(v2, v5)');
  out.units[id] = { d: String(e.d), period: e.period, runIn: e.runIn };
}
assert.strictEqual(order(10n, 127n), 42); assert.strictEqual(order(10n, 463n), 154);
assert.strictEqual(order(10n, 3n), 1); assert.strictEqual(order(10n, 9n), 1); assert.strictEqual(order(10n, 11n), 2);
for (const id of ['in/s', 'ft/s', 'yd/s', 'mi/s', 'mph']) assert.strictEqual(out.units[id].period, 42);
for (const id of ['nmi/s', 'kn']) assert.strictEqual(out.units[id].period, 154);
for (const id of ['m/s', 'km/s', 'cm/s', 'mm/s', 'km/h', 'c/c']) assert.strictEqual(out.units[id].period, 0);
assert.strictEqual(C, 2n * 7n * 73n * 293339n);            // so 3, 11, 127 and 463 never cancel
for (const p of [3n, 11n, 127n, 463n]) assert.notStrictEqual(C % p, 0n);
// A4: doubling and the logistic map. sin²(2πθ) = 4 sin²(πθ)(1 − sin²(πθ)); θ and 1 − θ give the same x.
for (let i = 1; i < 200; i++) { const th = i / 211, x = Math.sin(Math.PI * th) ** 2; close(Math.sin(2 * Math.PI * th) ** 2, 4 * x * (1 - x), 1e-14, 'logistic conjugacy'); }
const logisticCycle = q => { const o = order(2n, q); let x = 1n; for (let k = 1; k <= o; k++) { x = x * 2n % q; if (x === q - 1n) return k; } return o; };
assert.strictEqual(order(2n, 127n), 7); assert.strictEqual(logisticCycle(127n), 7);
out.order2 = { 127: order(2n, 127n), 463: order(2n, 463n) }; out.logistic = { 127: logisticCycle(127n), 463: logisticCycle(463n) };
// direct count: orbit of sin²(π/q) under x → 4x(1−x), followed as the residue ±2^k
for (const q of [127n, 463n]) { const seen = new Set(); let r = 1n; for (;;) { const key = r < q - r ? r : q - r; if (seen.has(key)) break; seen.add(key); r = r * 2n % q; } assert.strictEqual(seen.size, logisticCycle(q)); }

/* ---------- B. Coarse-graining lattice ---------- */
function lattice(t, word, kR, kE, rawHeights) {
  const digs = [...word].map(d => (rawHeights ? HEIGHT[d] : Math.min(2, HEIGHT[d])) / 3), L = digs.length;
  const amp = kR > 1 ? Math.sqrt((kR - 1) / kE) : 0.25, f = new Float64Array(1024);
  for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) {
    const wave = 0.5 + 0.5 * Math.sin(t * 1.15 + x * 0.42 - y * 0.37 + amp * Math.cos(t * 0.8 + ((x * 7) ^ (y * 11)) * 0.22));
    f[y * 32 + x] = Math.max(0, Math.min(1, 0.42 * digs[(x + y * 3) % L] + 0.22 * digs[(x * 5 + y * 7) % L] + 0.36 * wave));
  }
  return f;
}
function coarsen(f, side) { const h = side / 2, g = new Float64Array(h * h); for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) g[y * h + x] = (f[2 * y * side + 2 * x] + f[2 * y * side + 2 * x + 1] + f[(2 * y + 1) * side + 2 * x] + f[(2 * y + 1) * side + 2 * x + 1]) / 4; return g; }
const mean = f => f.reduce((a, v) => a + v, 0) / f.length;
const variance = f => { const m = mean(f); return f.reduce((a, v) => a + (v - m) ** 2, 0) / f.length; };
function withinBlock(f, side) { let s = 0; const h = side / 2; for (let y = 0; y < h; y++) for (let x = 0; x < h; x++) { const c = [f[2 * y * side + 2 * x], f[2 * y * side + 2 * x + 1], f[(2 * y + 1) * side + 2 * x], f[(2 * y + 1) * side + 2 * x + 1]], m = (c[0] + c[1] + c[2] + c[3]) / 4; s += c.reduce((a, v) => a + (v - m) ** 2, 0) / 4; } return s / (h * h); }
function retained(t, word, kR, kE, rawHeights) {
  let f = lattice(t, word, kR, kE, rawHeights), side = 32; const v0 = variance(f), m0 = mean(f), r = [1];
  for (let k = 1; k <= 3; k++) {
    const g = coarsen(f, side);
    close(variance(f), variance(g) + withinBlock(f, side), 1e-13, 'B2 total variance');   // exact identity
    close(mean(g), m0, 1e-13, 'B2 mean kept');
    assert.ok(variance(g) <= variance(f) + 1e-15);
    f = g; side /= 2; r.push(variance(f) / v0);
  }
  return r;
}
// B2 holds for every field: the lattice at many times, units and knots, and 200 random fields
// The exhibit's digit window: the integer part, then up to nine decimals. c in m/s is an integer, so the word is its nine digits.
const WORD_MS = String(C);
for (let i = 0; i < 400; i++) retained(i * 0.173, WORD_MS, 0.55 + (i % 131) * 0.01, 0.25 + (i % 201) * 0.01, i % 2 === 1);
let seed = 12345; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
for (let i = 0; i < 200; i++) { let f = Float64Array.from({ length: 1024 }, rnd), side = 32; for (let k = 0; k < 3; k++) { const g = coarsen(f, side); close(variance(f), variance(g) + withinBlock(f, side), 1e-13, 'B2 random'); f = g; side /= 2; } }
// B4: the opening frame (m/s, r = 1.22, e = 0.70, cap on, t = 0), then its range over one long run
const exactT0 = retained(0, WORD_MS, 1.22, 0.70, false);
out.latticeT0 = exactT0.map(v => +(100 * v).toFixed(1));
const range = [[1, 0], [1, 0], [1, 0], [1, 0]];
for (let i = 0; i <= 20000; i++) retained(i * 0.01, WORD_MS, 1.22, 0.70, false).forEach((v, k) => { range[k][0] = Math.min(range[k][0], v); range[k][1] = Math.max(range[k][1], v); });
out.latticeRange = range.map(r => r.map(v => +(100 * v).toFixed(1)));
// B4: the exhibit's readout, from unrounded fractions: log2(1024/cells) + ½·log2(1/max(0.01, retained)), 0 at layer 0
const infoLost = (v, k) => k === 0 ? 0 : 2 * k + Math.max(0, -0.5 * Math.log2(Math.max(0.01, v)));
out.infoLostT0 = exactT0.map((v, k) => +infoLost(v, k).toFixed(2));
assert.strictEqual(infoLost(0.001, 3), 6 + 0.5 * Math.log2(100));          // the 1% floor caps the second term at 3.32 bits

/* ---------- C. Recamán walls and the three dedup protocols ---------- */
function run(id, n) {
  const hits = new Map(), seq = [0]; hits.set(0, 1);
  let dup = 0, maxMult = 1, firstDup = null, lowest = 0; const codes = [0, 0, 0];
  const h = v => hits.get(v) || 0;
  for (let i = 1; i <= n; i++) {
    const prev = seq[i - 1], down = prev - i; let next;
    if (down < 0) codes[1]++; else if (h(down) > 0) codes[2]++; else codes[0]++;
    if (down >= 0 && h(down) === 0) next = down;
    else if (id === 'standard') next = prev + i;
    else if (id === 'strict') { next = prev + i; while (h(next) > 0) next++; }
    else if (id === 'voidfill') { next = prev + i; if (h(next) > 0) { while (h(lowest) > 0) lowest++; next = lowest; } }
    else { next = prev + i; while (h(next) >= 2) next++; }
    seq.push(next); const now = h(next) + 1; hits.set(next, now);
    if (now > 1) { dup++; if (!firstDup) firstDup = [next, i]; } if (now > maxMult) maxMult = now;
  }
  let minVoid = 0; while (h(minVoid) > 0) minVoid++;
  return { seq, dup, maxMult, firstDup, minVoid, codes };
}
const std64 = run('standard', 64);
assert.deepStrictEqual(std64.seq.slice(0, 26), [0, 1, 3, 6, 2, 7, 13, 20, 12, 21, 11, 22, 10, 23, 9, 24, 8, 25, 43, 62, 42, 63, 41, 18, 42, 17]);
assert.strictEqual(std64.seq[20], 42); assert.strictEqual(std64.seq[24], 42);
assert.deepStrictEqual(std64.firstDup, [42, 24]);          // the first repeated value
out.recaman = {};
for (const n of [64, 256, 1024, 4096, 16384]) {
  const s = run('standard', n), a = run('strict', n), b = run('voidfill', n), c = run('capped', n);
  assert.strictEqual(a.dup, 0); assert.strictEqual(b.dup, 0); assert.ok(c.maxMult <= 2);      // C2
  assert.strictEqual(s.codes[0] + s.codes[1] + s.codes[2], n);                                  // C3: the codes partition the steps
  out.recaman[n] = { standardDup: s.dup, standardMaxMult: s.maxMult, minVoid: s.minVoid, cappedDup: c.dup, voidfillMinVoid: b.minVoid, strictMinVoid: a.minVoid,
    free: +(100 * s.codes[0] / n).toFixed(1), floor: +(100 * s.codes[1] / n).toFixed(1), memory: +(100 * s.codes[2] / n).toFixed(1) };
}
assert.strictEqual(out.recaman[64].standardDup, 4);        // the figure on the tour card

/* ---------- D. Odd mirror knot ξ → rξ − eξ³ ---------- */
const knot = (x, r, e) => r * x - e * x ** 3;
for (let r = 1.01; r <= 3.0001; r += 0.01) for (const e of [0.25, 0.7, 1, 2.25]) {
  const x = Math.sqrt((r - 1) / e);
  close(knot(x, r, e), x, 1e-13, 'D1 fixed point'); close(knot(-x, r, e), -x, 1e-13, 'D1 mirror');
  close(r - 3 * e * x * x, 3 - 2 * r, 1e-12, 'D2 multiplier');                         // independent of e
  const z = 0.37; close(Math.sqrt(e) * knot(z / Math.sqrt(e), r, e), r * z - z ** 3, 1e-13, 'D3 rescaling');
  const edge = Math.sqrt((r + 1) / e); close(knot(edge, r, e), -edge, 1e-12, 'D4 edge two-cycle');
  const peak = (2 * r / 3) * Math.sqrt(r / (3 * e)); close(knot(Math.sqrt(r / (3 * e)), r, e), peak, 1e-12, 'D4 peak');
  assert.strictEqual(peak <= edge + 1e-12, r <= 3 + 1e-9);                             // interval kept exactly for r ≤ 3
}
for (let r = -5; r <= 5; r += 0.25) close(4 * r ** 3 - 27 * r - 27, (r - 3) * (2 * r + 3) ** 2, 1e-9, 'D4 factorisation');
// orbits: settle on ±√((r−1)/e) for 1 < r < 2; a two-cycle just above r = 2
for (const r of [1.05, 1.22, 1.5, 1.85, 1.99]) { let x = 0.2; for (let i = 0; i < 200000; i++) x = knot(x, r, 0.7); close(x, Math.sqrt((r - 1) / 0.7), 1e-6, 'D2 attraction'); }
// at r = 2 the slope is −1 and the level still attracts: with η = √e·ξ, f(f(1 + δ)) − 1 = δ − 16δ³ − …
for (const d of [1e-2, -1e-2, 3e-3, -3e-3]) { const f = z => 2 * z - z ** 3, two = f(f(1 + d)) - 1; close(two, d - 16 * d ** 3, 200 * Math.abs(d) ** 4, 'D2 second iterate at r = 2'); assert.ok(Math.abs(two) < Math.abs(d)); }
{ let x = 0.9 / Math.sqrt(0.7); for (let i = 0; i < 4e6; i++) x = knot(x, 2, 0.7); assert.ok(Math.abs(Math.abs(x) - 1 / Math.sqrt(0.7)) < 5e-4, 'D2 attraction at r = 2'); }
{ let x = 0.2; for (let i = 0; i < 100000; i++) x = knot(x, 2.1, 0.7); const y = knot(x, 2.1, 0.7); assert.ok(Math.abs(y - x) > 0.1); close(knot(y, 2.1, 0.7), x, 1e-9, 'D2 two-cycle'); }
out.knotDefault = { root: +Math.sqrt(0.22 / 0.70).toFixed(6), multiplier: +(3 - 2 * 1.22).toFixed(2) };

/* ---------- E. Ω layers, the light loop and the critical gains ---------- */
function lambertW(g) { let w = g < 1 ? g : Math.log(g + 1); for (let i = 0; i < 80; i++) { const e = Math.exp(w); w -= (w * e - g) / (e * (w + 1)); } return w; }
const OMEGA = lambertW(1), layer = (p, x) => OMEGA * Math.pow(p, OMEGA - x);
close(OMEGA, Math.exp(-OMEGA), 1e-15, 'E1 Ω = e^(−Ω)'); close(OMEGA, 0.5671432904097838, 1e-15, 'Ω');
const PRIMES = [2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31];
const d1 = (f, x, h = 1e-5) => (f(x + h) - f(x - h)) / (2 * h), d2 = (f, x, h = 1e-4) => (f(x + h) - 2 * f(x) + f(x - h)) / (h * h);
for (const p of PRIMES) { close(layer(p, OMEGA), OMEGA, 1e-15, 'E1 layer fixes Ω'); close(d1(x => layer(p, x), OMEGA), -OMEGA * Math.log(p), 1e-9, 'E2 slope'); }
const threshold = Math.exp(1 / OMEGA);                       // single layer attracts exactly for p < e^(1/Ω)
close(1 / OMEGA, Math.exp(OMEGA), 1e-14, '1/Ω = e^Ω'); assert.ok(5 < threshold && threshold < 7);
out.omega = { omega: +OMEGA.toFixed(10), singleThreshold: +threshold.toFixed(4), pairThreshold: +(1 / OMEGA ** 2).toFixed(4), pairs: {} };
for (const p of PRIMES) { let x = 1.11; for (let i = 0; i < 400000; i++) x = layer(p, x); assert.strictEqual(Math.abs(x - OMEGA) < 1e-9, p < threshold, 'E2 single layer p=' + p); }
for (const [p, q] of [[2, 7], [5, 7], [3, 5], [2, 3], [3, 7], [5, 11], [7, 11]]) {
  const lp = Math.log(p), lq = Math.log(q), F = x => layer(q, layer(p, x)), G = x => layer(p, layer(q, x));
  const mult = OMEGA ** 2 * lp * lq, cpq = OMEGA ** 2 * lp * lp * lq * (OMEGA * lq - 1), cqp = OMEGA ** 2 * lq * lq * lp * (OMEGA * lp - 1);
  close(d1(F, OMEGA), mult, 1e-8, 'E3 pair slope'); close(d1(G, OMEGA), mult, 1e-8, 'E3 pair slope, other order');
  close(d2(F, OMEGA), cpq, 2e-6, 'E4 curvature'); close(d2(G, OMEGA), cqp, 2e-6, 'E4 curvature, other order');
  close(cpq - cqp, OMEGA ** 2 * lp * lq * (lq - lp), 1e-14, 'E4 curvature gap');
  const end = f => { let x = 1.11; for (let i = 0; i < 20000; i++) x = f(x); return x; };
  const ep = end(F), eq = end(G);
  if (mult < 0.999) { close(ep, OMEGA, 1e-9, 'E3 pair settles on Ω'); close(eq, OMEGA, 1e-9, 'E3 pair settles on Ω'); }
  else { assert.ok(Math.abs(ep - OMEGA) > 1e-3); close(F(ep), ep, 1e-9, 'E3 other rest level'); }
  out.omega.pairs[p + '→' + q] = { multiplier: +mult.toFixed(4), curvPQ: +cpq.toFixed(4), curvQP: +cqp.toFixed(4), endPQ: +ep.toFixed(6), endQP: +eq.toFixed(6) };
}
assert.ok(out.omega.pairs['5→7'].multiplier > 1 && out.omega.pairs['5→7'].multiplier < 1.01);
// E3b: past the threshold the pair keeps Ω as a rest level and gains one on each side of it
{ const F = x => layer(7, layer(5, x)), hi = out.omega.pairs['5→7'].endPQ, lo = layer(7, out.omega.pairs['5→7'].endQP);
  close(F(lo), lo, 1e-6, 'E3b lower rest level'); assert.ok(lo < OMEGA && OMEGA < hi); assert.ok(d1(F, lo) < 1 && d1(F, hi) < 1);
  out.omega.rest57 = [+lo.toFixed(6), +OMEGA.toFixed(6), +hi.toFixed(6)]; out.omega.rest57slopes = [+d1(F, lo).toFixed(4), +d1(F, hi).toFixed(4)]; }
// E2b: a single layer past e^(1/Ω) settles on a two-cycle around Ω
out.omega.twoCycles = {};
for (const p of [7, 11, 13]) { let x = 1.11; for (let i = 0; i < 400000; i++) x = layer(p, x); const y = layer(p, x); close(layer(p, y), x, 1e-9, 'E2b two-cycle'); assert.ok(Math.min(x, y) < OMEGA && OMEGA < Math.max(x, y)); out.omega.twoCycles[p] = [+Math.min(x, y).toFixed(6), +Math.max(x, y).toFixed(6)]; }
// E5: second harmonic. ½(F − G)(Ω + A sin s) = (κ/4)·A²·sin² s + O(A³), κ = Ω² ln p ln q (ln q − ln p)
{ const p = 5, q = 7, A = 1e-3, N = 4096, kappa = OMEGA ** 2 * Math.log(p) * Math.log(q) * (Math.log(q) - Math.log(p));
  let c1 = 0, c2 = 0, m = 0; const v = [];
  for (let i = 0; i < N; i++) { const s = 2 * Math.PI * i / N, x = OMEGA + A * Math.sin(s); v.push(0.5 * (layer(q, layer(p, x)) - layer(p, layer(q, x)))); m += v[i] / N; }
  for (let i = 0; i < N; i++) { const s = 2 * Math.PI * i / N; c1 += 2 * (v[i] - m) * Math.sin(s) / N; c2 += 2 * (v[i] - m) * Math.cos(2 * s) / N; }
  close(c2, -kappa * A * A / 8, 1e-11, 'E5 second harmonic'); close(m, kappa * A * A / 8, 1e-11, 'E5 mean'); assert.ok(Math.abs(c1) < Math.abs(c2) * 0.01);
  out.omega.kappa57 = +kappa.toFixed(5); }
// E6: light loop x → e^(−g x): rest level W(g)/g, slope −W(g), attracting exactly for g < e
out.loop = {};
for (const g of [0.25, 0.5, 1, 2, 2.5, Math.E, 3, 4]) {
  const w = lambertW(g), rest = w / g; close(Math.exp(-g * rest), rest, 1e-14, 'E6 rest level'); close(d1(x => Math.exp(-g * x), rest), -w, 1e-9, 'E6 slope');
  let x = 0.5; for (let i = 0; i < 200000; i++) x = Math.exp(-g * x);
  if (g < Math.E - 1e-9) close(x, rest, 1e-9, 'E6 settles'); else if (g > Math.E + 1e-9) assert.ok(Math.abs(Math.exp(-g * x) - x) > 1e-3, 'E6 two-cycle');
  out.loop[+g.toFixed(4)] = { rest: +rest.toFixed(6), slope: +(-w).toFixed(6) };
}
close(lambertW(Math.E), 1, 1e-15, 'W(e) = 1'); close(lambertW(1), OMEGA, 0, 'W(1) = Ω');
// E7: gain towers x → exp(g ln p · x) started at 0: bounded exactly for g ≤ 1/(e ln p); pairs by tangency
const crit = p => 1 / (Math.E * Math.log(p));
for (const p of [2, 3, 5, 7]) for (const [f, bounded] of [[0.999, true], [1.001, false]]) { const g = crit(p) * f; let x = 0; for (let i = 0; i < 2e6 && x < 1e6; i++) x = Math.exp(g * Math.log(p) * x); assert.strictEqual(x < 1e6, bounded, 'E7 gain p=' + p); }
function critPair(p, q) { const lp = Math.log(p), lq = Math.log(q), target = Math.log(lp / lq); let lo = 0.01, hi = 100; for (let s = 0; s < 80; s++) { const a = (lo + hi) / 2; if (2 * Math.log(a) + a - 1 / a < target) lo = a; else hi = a; } const a = (lo + hi) / 2; return { g: a * Math.exp(-1 / a) / lp, a }; }
for (const [p, q] of [[2, 7], [3, 5], [2, 3], [5, 11]]) {
  const { g, a } = critPair(p, q), swapped = critPair(q, p);
  close(g, swapped.g, 1e-13, 'E7 order does not move the threshold'); close(a * swapped.a, 1, 1e-12, 'E7 a ↔ 1/a');
  const lp = Math.log(p), lq = Math.log(q), x = Math.exp(a), F = z => Math.exp(g * lp * Math.exp(g * lq * z));
  close(F(x), x, 1e-10, 'E7 tangency: fixed'); close(d1(F, x), 1, 1e-6, 'E7 tangency: slope 1');
}
out.gains = { 2: +crit(2).toFixed(4), 3: +crit(3).toFixed(4), 5: +crit(5).toFixed(4), 7: +crit(7).toFixed(4), '2,7': +critPair(2, 7).g.toFixed(4), '3,5': +critPair(3, 5).g.toFixed(4) };
assert.ok(crit(2) > crit(3) && crit(3) > crit(5) && crit(5) > crit(7));

/* ---------- F. Hopf detector ṙ = μr − r³ ---------- */
for (const mu of [-0.6, -0.1, 0, 0.18, 0.48, 0.6]) for (const r0 of [0.05, 0.4, 1.3]) {
  let r = r0; const dt = 1e-3, T = mu === 0 ? 40 : 60, f = x => mu * x - x ** 3;
  for (let i = 0; i < T / dt; i++) { const k1 = f(r), k2 = f(r + dt * k1 / 2), k3 = f(r + dt * k2 / 2), k4 = f(r + dt * k3); r += dt * (k1 + 2 * k2 + 2 * k3 + k4) / 6; }
  const exact = mu === 0 ? r0 / Math.sqrt(1 + 2 * r0 * r0 * T) : Math.sqrt(mu / (1 + (mu / (r0 * r0) - 1) * Math.exp(-2 * mu * T)));
  close(r, exact, 1e-9, 'F2 closed form');                                             // F2
  if (mu !== 0) close(r * r, Math.max(0, mu), 1e-6, 'F1 R² = max(0, μ)');               // F1
}
// F3: what each detector keeps of the cycle (cos φ, sin φ)·R
{ const R = Math.sqrt(0.18), pts = Array.from({ length: 720 }, (_, i) => [R * Math.cos(i * Math.PI / 360), R * Math.sin(i * Math.PI / 360)]);
  const wind = pts.reduce((a, p, i) => { const q = pts[(i + 1) % 720]; let d = Math.atan2(q[1], q[0]) - Math.atan2(p[1], p[0]); if (d > Math.PI) d -= 2 * Math.PI; if (d < -Math.PI) d += 2 * Math.PI; return a + d; }, 0) / (2 * Math.PI);
  close(wind, 1, 1e-9, 'both quadratures wind once');
  const line = pts.map(p => p[0] + p[0]); close(Math.max(...line), 2 * R, 1e-12, 'mirror sum z + z̄ = 2R cos φ'); close(Math.min(...line), -2 * R, 1e-12, 'mirror sum spans [−2R, 2R]');
  const power = pts.map(p => p[0] ** 2 + p[1] ** 2); assert.ok(Math.max(...power) - Math.min(...power) < 1e-15); }
// F4: the wired pump. Final digit of c in m/s is 8: capped height 2, uncapped 3.
close(0.18 + 0.30 * (Math.min(2, HEIGHT[8]) - 2), 0.18, 0, 'F4 capped'); close(0.18 + 0.30 * (HEIGHT[8] - 2), 0.48, 1e-15, 'F4 uncapped');

/* ---------- The numbers printed on the page, compared one by one ---------- */
const PAGE = {
  latticeT0: [100, 63.2, 41.8, 10.4], latticeRange: [[100, 100], [60.2, 66.1], [38.1, 45], [1.5, 20.1]], infoLostT0: [0, 2.33, 4.63, 7.63],
  recaman: { 64: [4, 2, 45.3, 35.9, 18.8, 4, 4], 256: [39, 3, 48, 29.3, 22.7, 19, 26], 1024: [176, 5, 49.3, 28.4, 22.3, 19, 156], 4096: [717, 5, 49.8, 30.1, 20.1, 19, 674], 16384: [4170, 8, 50, 29.8, 20.2, 19, 2356] },
  knotDefault: { root: 0.560612, multiplier: 0.56 }, order2: { 127: 7, 463: 231 }, logistic: { 127: 7, 463: 231 },
  omega: { singleThreshold: 5.8312, pairThreshold: 3.109, kappa57: 0.33895, rest57: [0.503136, 0.567143, 0.827107], rest57slopes: [0.9906, 0.9668], twoCycles: { 7: [0.127425, 1.334436], 11: [0.012998, 2.141784] } },
  pairs: { '2→3': [0.2449, -0.064, -0.1633, 0.567143, 0.567143], '2→7': [0.4338, 0.0312, -0.5123, 0.567143, 0.567143], '3→5': [0.5687, -0.0545, -0.345, 0.567143, 0.567143], '3→7': [0.6876, 0.0783, -0.5044, 0.567143, 0.567143],
    '5→7': [1.0074, 0.168, -0.171, 0.827107, 0.628683], '5→11': [1.2413, 0.7191, -0.2596, 1.86929, 1.086311], '7→11': [1.5009, 1.0512, 0.3729, 2.047194, 1.5339] },
  loop: { 0.25: [0.815553, -0.2039], 0.5: [0.703467, -0.3517], 1: [0.567143, -0.5671], 2: [0.426303, -0.8526], 2.5: [0.383435, -0.9586], 2.7183: [0.367879, -1], 3: [0.34997, -1.0499] },
  gains: { 2: 0.5307, 3: 0.3349, 5: 0.2286, 7: 0.1891, '2,7': 0.3064, '3,5': 0.2754 },
};
assert.deepStrictEqual(out.latticeT0, PAGE.latticeT0); assert.deepStrictEqual(out.latticeRange, PAGE.latticeRange); assert.deepStrictEqual(out.infoLostT0, PAGE.infoLostT0);
for (const [n, row] of Object.entries(PAGE.recaman)) { const r = out.recaman[n]; assert.deepStrictEqual([r.standardDup, r.standardMaxMult, r.free, r.floor, r.memory, r.minVoid, r.cappedDup], row, 'Recamán row ' + n); }
assert.deepStrictEqual(out.knotDefault, PAGE.knotDefault); assert.deepStrictEqual(out.order2, PAGE.order2); assert.deepStrictEqual(out.logistic, PAGE.logistic);
for (const k of ['singleThreshold', 'pairThreshold', 'kappa57', 'rest57', 'rest57slopes']) assert.deepStrictEqual(out.omega[k], PAGE.omega[k], k);
for (const p of [7, 11]) assert.deepStrictEqual(out.omega.twoCycles[p], PAGE.omega.twoCycles[p]);
for (const [k, row] of Object.entries(PAGE.pairs)) { const r = out.omega.pairs[k]; assert.deepStrictEqual([r.multiplier, r.curvPQ, r.curvQP, r.endPQ, r.endQP], row, 'pair ' + k); }
for (const [g, row] of Object.entries(PAGE.loop)) { const r = out.loop[g]; assert.deepStrictEqual([r.rest, +r.slope.toFixed(4)], row, 'loop g=' + g); }
assert.deepStrictEqual(out.gains, PAGE.gains);
close(Math.sqrt(0.18), 0.4243, 5e-5, 'F4 radius'); close(Math.sqrt(0.48), 0.6928, 5e-5, 'F4 radius, third layer');

if (PRINT) console.log(JSON.stringify(out, null, 1));
console.log('Prime Forms deductions: all checks passed (digit towers, 13 unit systems, lattice variance, Recamán protocols to n = 16384, mirror knot, Ω layers, light loop, gains, Hopf).');
