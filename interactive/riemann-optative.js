/* Riemann hypersphere 15b: repunit towers, the quarter-witness chain and the ternary digit map.
   Adapted from Gemini's workbench (sources/gemini-optative-cantor-original.html.txt) and analyses
   (sources/gemini-repunit-identities-analysis.md.txt, sources/gemini-quarter-witness-analysis.md.txt).
   The functions between MATH-BEGIN and MATH-END are checked by verify_riemann_optative.cjs.
   Local sources only; pauses when hidden. */
(function () {
'use strict';
/*MATH-BEGIN*/
// Repunit R_k^(b) = (b^k - 1)/(b - 1), in BigInt.
function repunit(b, k) { let s = 0n, p = 1n; const B = BigInt(b); for (let i = 0; i < k; i++) { s += p; p *= B; } return s; }
// One odd Collatz step and one Syracuse step T(x) = (3x + 1)/2^v with v the full power of two.
const collatzOdd = x => 3n * x + 1n;
function syracuse(x) { let y = 3n * x + 1n, v = 0; while (y % 2n === 0n) { y /= 2n; v++; } return { value: y, v }; }

// Exact identities that land on repunits. Each row carries the seed, the steps taken and the target.
function repunitIdentities() {
  const rows = [];
  for (let k = 2; k <= 6; k++) rows.push({ family: 'Base 3 tower', rule: '3·R(k−1, 3) + 1 = R(k, 3)', seed: repunit(3, k - 1), steps: 'C', result: collatzOdd(repunit(3, k - 1)), target: repunit(3, k), label: `R(${k}, 3)` });
  for (let m = 1; m <= 5; m++) rows.push({ family: 'Base 4 collapse', rule: '3·R(m, 4) + 1 = 4^m', seed: repunit(4, m), steps: 'C', result: collatzOdd(repunit(4, m)), target: 4n ** BigInt(m), label: `4^${m}` });
  for (let m = 1; m <= 5; m++) rows.push({ family: 'Mersenne by one affine step', rule: '3·(2·R(m, 4)) + 1 = R(2m+1, 2)', seed: 2n * repunit(4, m), steps: 'C', result: collatzOdd(2n * repunit(4, m)), target: repunit(2, 2 * m + 1), label: `R(${2 * m + 1}, 2)` });
  for (const m of [1, 2, 3]) for (const j of [1, 2, 3]) { const R = repunit(2, 2 * j + 1), x = (4n ** BigInt(m) * R - 1n) / 3n, s = syracuse(x);
    rows.push({ family: 'Odd seed to Mersenne', rule: 'T((4^m·R(2j+1, 2) − 1)/3) = R(2j+1, 2)', seed: x, steps: `T, v = ${s.v}`, result: s.value, target: R, label: `R(${2 * j + 1}, 2)`, odd: x % 2n === 1n, v: s.v, expectV: 2 * m }); }
  for (let m = 1; m <= 4; m++) { const k = 3 * m + 1, n = 10n * (10n ** BigInt(3 * m) - 1n) / 27n; rows.push({ family: 'Decimal by one affine step', rule: '3·(10(10^(3m) − 1)/27) + 1 = R(3m+1, 10)', seed: n, steps: 'C', result: collatzOdd(n), target: repunit(10, k), label: `R(${k}, 10)` }); }
  for (const k of [4, 13, 22]) { const R = repunit(10, k), x0 = (8n * R - 5n) / 9n, a = syracuse(x0), b = syracuse(a.value);
    rows.push({ family: 'Decimal in two Syracuse steps', rule: 'T²((8·R(k, 10) − 5)/9) = R(k, 10), k ≡ 4 (mod 9)', seed: x0, steps: `T, T (v = ${a.v}, ${b.v})`, result: b.value, target: R, label: `R(${k}, 10)`, odd: x0 % 2n === 1n, word: [a.v, b.v] }); }
  // A is the affine map n ↦ 3n + 1. It is the Collatz odd step C only on an odd seed; an even seed is halved instead.
  for (const r of rows) if (r.steps === 'C' && r.seed % 2n === 0n) { r.steps = 'A · seed even'; r.affineOnly = true; }
  return rows;
}
// 3n + 1 = R(k, b) has a solution exactly when b^k = b (mod 3(b - 1)); the least such k >= 2 for a base.
function leastRepunitStep(b) {
  const mod = BigInt(3 * (b - 1)), B = BigInt(b);
  for (let k = 2; k <= 200; k++) if ((B ** BigInt(k) - B) % mod === 0n) return { k, n: (B ** BigInt(k) - B) / mod, target: repunit(b, k) };
  return null;
}

// Erdős–Straus gate: 4/n = 1/a + 1/b + 1/c with a = n·m, searched as in erdos_straus_collatz.py.
// Generalised to k/n = 1/a + 1/b + 1/c with gate modulus k·m − 1 (Gemini's multi-k atlas); k = 4 is the quarter witness.
function gateWitness(k, n, maxDepth = 128) {
  for (let m = 1; m <= maxDepth; m++) {
    const mod = k * m - 1, a = n * m, sq = m * m, divs = [];
    for (let d = 1; d <= m; d++) if (sq % d === 0) { divs.push(d); if (d * d !== sq) divs.push(sq / d); }
    divs.sort((x, y) => x - y);
    for (const baseD of divs) for (const mult of [1, n]) {
      const d = baseD * mult;
      if ((a + d) % mod !== 0) continue;
      const q = (a * a) / d;
      if (!Number.isInteger(q) || (a + q) % mod !== 0) continue;
      let b = (a + d) / mod, c = (a + q) / mod; if (b > c) [b, c] = [c, b];
      const A = BigInt(a), Bb = BigInt(b), C = BigInt(c);
      if (BigInt(k) * A * Bb * C !== BigInt(n) * (A * Bb + A * C + Bb * C)) continue;
      // Multiplying 4/n = 1/a + 1/b + 1/c by n/4 gives three shares that sum to 1.
      return { k, n, m, mod, a, b, c, pa: n / (k * a), pb: n / (k * b), pc: n / (k * c) };
    }
  }
  return null;
}
const quarterWitness = (n, maxDepth = 128) => gateWitness(4, n, maxDepth);

// Two chains on depths 0..K. Depth 0 is the reservoir; from depth k the chain climbs, holds or resets to 0.
//  plain:   climb 2^-s (1 - 2^-k), hold (1 - 2^-s) 2^-k
//  quarter: climb 4^-s (1 - 4^-k), hold (pb + (1 - 4^-s) pa) 4^-k, entry min(0.95, 4^-s (1 + pa))
// Every probability here is a choice of the construction.
function buildChain(kind, w, sigma, K, k = 4) {
  const base = kind === 'plain' ? 2 : k, q = Math.pow(base, -sigma);
  const P = Array.from({ length: K + 1 }, () => new Float64Array(K + 1)), rows = [];
  const enter = kind === 'plain' ? q : Math.min(0.95, q * (1 + w.pa));
  P[0][1] = enter; P[0][0] = 1 - enter; rows.push({ k: 0, climb: enter, hold: 1 - enter, reset: 0 });
  for (let k = 1; k <= K; k++) {
    const climb = k < K ? q * (1 - Math.pow(base, -k)) : 0;
    const hold = kind === 'plain' ? (1 - q) * Math.pow(2, -k) : (w.pb + (1 - q) * w.pa) * Math.pow(base, -k);
    const reset = Math.max(0, 1 - climb - hold);
    if (k < K) P[k][k + 1] = climb; P[k][k] = hold; P[k][0] = reset; rows.push({ k, climb, hold, reset });
  }
  const step = v => { const out = new Float64Array(K + 1); for (let i = 0; i <= K; i++) if (v[i]) for (let j = 0; j <= K; j++) out[j] += v[i] * P[i][j]; return out; };
  let pi = new Float64Array(K + 1).fill(1 / (K + 1)); for (let it = 0; it < 4000; it++) pi = step(pi);
  // |lambda_2| as the long-run growth rate of a zero-sum vector (zero-sum vectors stay zero-sum).
  let v = new Float64Array(K + 1); for (let i = 0; i <= K; i++) v[i] = Math.sin(1.7 * i + 0.3); let logSum = 0, count = 0;
  for (let it = 0; it < 3000; it++) {
    let sum = 0; for (const x of v) sum += x; for (let i = 0; i <= K; i++) v[i] -= sum * pi[i];
    let norm = 0; for (const x of v) norm += x * x; norm = Math.sqrt(norm) || 1; for (let i = 0; i <= K; i++) v[i] /= norm;
    v = step(v); let grown = 0; for (const x of v) grown += x * x;
    if (it >= 1000) { logSum += 0.5 * Math.log(grown); count++; }
  }
  let depth = 0; for (let k = 0; k <= K; k++) depth += k * pi[k];
  return { P, rows, pi, gap: 1 - Math.exp(logSum / count), depth, q, K };
}

// Ternary digit map: with n = sum d_j 3^j, S(n) = 1/2 + 1/2 sum (d_j - 1) 3^-(j+1). A number whose base-3
// digits are all 1 (a base-3 repunit) lands exactly on 1/2.
function digitMap(n) {
  let t = BigInt(n), sum = 0, j = 0; const digits = [];
  while (t > 0n) { const d = Number(t % 3n); digits.push(d); sum += (d - 1) * Math.pow(3, -(j + 1)); t /= 3n; j++; }
  return { value: 0.5 + 0.5 * sum, digits };
}
// Gate moduli that are Mersenne numbers: m = 2^(2j-1) gives 4m - 1 = 2^(2j+1) - 1, whose odd preimage under (3x+1)/4 is (4q - 1)/3.
function dyadicGates(count) { const out = []; for (let j = 1; j <= count; j++) { const m = 2 ** (2 * j - 1), q = 4 * m - 1; out.push({ j, m, q, seed: (4 * q - 1) / 3 }); } return out; }
// The six residue classes mod 840 left open by Mordell's identities, each with its least prime.
const MORDELL = [{ res: 1, lead: 2521 }, { res: 121, lead: 1801 }, { res: 169, lead: 1009 }, { res: 289, lead: 1129 }, { res: 361, lead: 1201 }, { res: 529, lead: 3049 }];
const REF_PRIMES = [5, 11, 17, 23, 29, 41, 47, 53, 59, 71, 83, 89, 101, 107, 113, 131, 137, 149, 167, 173, 179, 191, 197, 227, 233, 239];
// Three maps of the same shape: x/2 on even x, (q·x + c)/2 on odd x.
const MAPS = { '3+1': { q: 3, c: 1, name: '3n + 1', taus: [1, 3, 8, 19] }, '3-1': { q: 3, c: -1, name: '3n − 1', taus: [1, 3, 8, 19] }, '5+1': { q: 5, c: 1, name: '5n + 1', taus: [2, 7, 14, 28] } };
const mapStep = (x, q, c) => (x % 2 ? (q * x + c) / 2 : x / 2);
// Odd seeds that reach a power of two in one odd step: q·n + c = 2^k.
function collapseSeeds(q, c, count) { const out = []; for (let k = 1; out.length < count && k < 50; k++) { const v = 2 ** k - c; if (v % q === 0 && (v / q) % 2 === 1) out.push({ n: v / q, k }); } return out; }
const jacobsthal = k => (2 ** k - (k % 2 ? -1 : 1)) / 3;
// Cycles met by seeds 1..N, and the seeds that pass `bound` first.
function findCycles(q, c, N, bound = 1e12, maxSteps = 5000) {
  const cycles = new Map(); let escaped = 0, firstEscape = null;
  for (let n = 1; n <= N; n++) {
    let x = n; const seen = new Map(); let t = 0;
    while (!seen.has(x) && x <= bound && t < maxSteps) { seen.set(x, t++); x = mapStep(x, q, c); }
    if (!seen.has(x)) { escaped++; if (firstEscape === null) firstEscape = n; continue; }
    const cyc = [x]; for (let y = mapStep(x, q, c); y !== x; y = mapStep(y, q, c)) cyc.push(y);
    const min = Math.min(...cyc); if (!cycles.has(min)) { const at = cyc.indexOf(min); cycles.set(min, { min, members: cyc.slice(at).concat(cyc.slice(0, at)), seeds: 0 }); }
    cycles.get(min).seeds++;
  }
  return { cycles: [...cycles.values()].sort((a, b) => a.min - b.min), escaped, firstEscape };
}
// Finite-time Lyapunov exponent in bits per step over every window of length tau that starts off the cycles:
// measured log2(x_{t+tau}/x_t)/tau, and the derivative value (j log2 q - tau)/tau for j odd steps.
function lyapunovWindows(N, tau, steps = 46, q = 3, c = 1) {
  const Lq = Math.log2(q), onCycle = new Set(findCycles(q, c, N).cycles.flatMap(cy => cy.members));
  let sum = 0, count = 0, positive = 0, maxExcess = -Infinity, minExcess = Infinity; const byJ = new Map();
  for (let n = 2; n <= N; n++) {
    const xs = [n]; for (let t = 0, x = n; t < steps && x < 2 ** 50; t++) { x = mapStep(x, q, c); xs.push(x); }
    for (let t = 0; t + tau < xs.length && !onCycle.has(xs[t]); t++) {
      let j = 0; for (let i = t; i < t + tau; i++) if (xs[i] % 2) j++;
      const lam = Math.log2(xs[t + tau] / xs[t]) / tau, excess = lam - (j * Lq - tau) / tau;
      sum += lam; count++; if (lam > 0) positive++; maxExcess = Math.max(maxExcess, excess); minExcess = Math.min(minExcess, excess); byJ.set(j, (byJ.get(j) || 0) + 1);
    }
  }
  let jStar = 0, best = Infinity; for (let j = 0; j <= tau; j++) { const v = Math.abs(j * Lq - tau); if (v < best) { best = v; jStar = j; } }
  return { tau, count, mean: sum / count, positive: positive / count, maxExcess, minExcess, jStar, neutral: (jStar * Lq - tau) / tau, neutralShare: (byJ.get(jStar) || 0) / count, coin: (Lq - 2) / 2 };
}
/*MATH-END*/

// ============================================================================ state
const $ = id => document.getElementById(id);
const canvas = $('ocCanvas'), ctx = canvas.getContext('2d'), stage = $('ocStage'), lab = $('oc-lab');
const embedded = window.parent !== window;
if (embedded) document.documentElement.classList.add('ix-embedded');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const C = { blue: [40, 76, 173], sky: [47, 143, 216], violet: [108, 70, 196], amber: [238, 154, 18], pink: [224, 69, 127], ink: '#18243a', mut: '#525c74', line: '#dde2ef', grid: 'rgba(100,116,139,0.22)' };
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`, hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const K = 10, CLASS_COLORS = [C.pink, C.sky, C.violet, C.blue, C.amber, [24, 36, 58]], K_COLORS = { 4: C.sky, 5: C.blue, 6: C.amber, 7: C.violet };
const state = { view: 'tower', seed: 237, base: 2, sigma: 0.5, policy: 'quarter', k: 4, map: '3+1', playing: !reduceMotion, yaw: -0.52, pitch: 0.3, zoom: 1, dragging: false,
  witness: null, chain: null, depth: 0, history: [0], pulses: [], bands: [], clock: 0, last: 0, dirty: true };

// Background: the same Recamán–Collatz delay bands as view 15 (Shortcut rule, seeds 2, 5, ..., 95, default settings).
function bandFor(seed, phase, lift, steps) {
  const mu = 4.43; {
    let x = seed, r = 0, B = 0; const visited = new Set([0]), pts = [];
    for (let t = 0; t <= steps; t++) {
      const u = t === 0 ? 0 : r / B, cand = r - x, v = (cand >= 0 && visited.has(cand)) ? 1 : 0, nextR = (cand >= 0 && !v) ? cand : r + x;
      const nextX = mapStep(x, MAPS[state.map].q, MAPS[state.map].c);
      const m1 = Math.exp(0.42 * (Math.log2(Math.max(1, x)) - mu)), m2 = Math.exp(0.42 * (Math.log2(Math.max(1, nextX)) - mu)), t1 = 4 * Math.PI * u + phase, t2 = 4 * Math.PI * nextR / (B + x) + phase;
      const a = m1 * Math.cos(t1), b = m1 * Math.sin(t1), c = m2 * Math.cos(t2), d = m2 * Math.sin(t2), n = a * a + b * b + c * c + d * d, den = 1 + n;
      const X1 = 2 * a / den, X3 = 2 * c / den, X4 = 2 * d / den, X5 = (n - 1) / den, cP = Math.cos(0.55), sP = Math.sin(0.55);
      const r3 = X3 * cP - X4 * sP, t4 = X3 * sP + X4 * cP, r4 = t4 * cP - X5 * sP, r5 = t4 * sP + X5 * cP, sc = 1.42 / Math.max(0.45, 1.65 - r4);
      const vx = X1 * sc, vy = r5 * sc, vz = r3 * sc, len = Math.hypot(vx, vy, vz) || 1, R = 1 + 0.11 * (2 * v - 1) + lift;
      pts.push([vx / len * R, vy / len * R, vz / len * R]);
      visited.add(nextR); B += x; r = nextR; x = nextX;
    }
    return pts;
  }
}
function buildBands() { const out = []; for (let seed = 2; seed <= 96; seed += 3) out.push(bandFor(seed, 0, 0, 22)); state.bands = out; }
// Gemini's fold: each prime's band is turned by the spoke phase 2π(p mod 840)/840 and lifted by η(π0 − π0 of depth 1). Both are choices.
const ETA = 2.5;
function buildFold() {
  const base = buildChain('quarter', { pa: 1 / state.k, pb: 1 - 1 / state.k }, state.sigma, K, state.k).pi[0], spoke = n => 2 * Math.PI * (n % 840) / 840;
  state.fold = { refs: REF_PRIMES.map(n => bandFor(n, spoke(n), 0, 42)), classes: state.mordell.map(c => { const lift = c.chain ? ETA * (c.chain.pi[0] - base) : 0, pts = bandFor(c.lead, spoke(c.lead), lift, 42), mean = [0, 1, 2].map(i => pts.reduce((a, q) => a + q[i], 0) / pts.length); return { ...c, pts, mean }; }),
    active: MORDELL.some(c => c.lead === state.seed) ? null : bandFor(state.seed, spoke(state.seed), state.witness && state.chain && state.policy === 'quarter' ? ETA * (state.chain.pi[0] - base) : 0, 42) };
}

function recompute() {
  const w = gateWitness(state.k, state.seed);
  state.witness = w;
  state.chain = (w || state.policy === 'plain') ? buildChain(state.policy, w, state.sigma, K, state.k) : null;
  state.cross = [4, 5, 6, 7].map(k => { const g = gateWitness(k, state.seed); return { k, w: g, chain: g ? buildChain('quarter', g, state.sigma, K, k) : null }; });
  state.mordell = MORDELL.map((c, i) => { const g = gateWitness(state.k, c.lead); return { ...c, color: CLASS_COLORS[i], w: g, chain: g ? buildChain('quarter', g, state.sigma, K, state.k) : null }; });
  state.refs = REF_PRIMES.map(n => gateWitness(state.k, n)).filter(Boolean);
  state.curves = [4, 5, 6, 7].map(k => { const pts = []; for (let i = 0; i <= 40; i++) { const sg = 0.1 + 0.02 * i; pts.push([sg, buildChain('quarter', { pa: 1 / k, pb: 1 - 1 / k }, sg, K, k).pi[0]]); } return { k, pts, half: buildChain('quarter', { pa: 1 / k, pb: 1 - 1 / k }, 0.5, K, k).pi[0] }; });
  buildFold();
  if (state.depth > K) state.depth = 0;
  updateRail(); state.dirty = true;
}
function stepChain() {
  const ch = state.chain; if (!ch) return;
  const row = ch.P[state.depth]; let u = Math.random(), next = 0, acc = 0;
  for (let j = 0; j < row.length; j++) { acc += row[j]; if (u <= acc) { next = j; break; } }
  state.pulses.push({ from: state.depth, to: next, mode: next > state.depth ? 'climb' : (next === 0 && state.depth > 0 ? 'reset' : 'hold'), az: Math.random() * Math.PI * 2, t: 0 });
  if (state.pulses.length > 28) state.pulses.shift();
  state.depth = next; state.history.push(next); if (state.history.length > 24) state.history.shift();
  updateRail(); state.dirty = true;
}

// ============================================================================ rail
const fmt = v => v.toLocaleString('en-US');
function updateRail() {
  const w = state.witness, ch = state.chain, kq = state.policy === 'plain' ? 2 : state.k, q = Math.pow(kq, -state.sigma);
  $('valSigma').textContent = state.sigma.toFixed(3); $('valQ').textContent = kq + '^−σ = ' + q.toFixed(4);
  $('statQ').textContent = q.toFixed(4); $('statDepth').textContent = state.depth; $('statGap').textContent = ch ? ch.gap.toFixed(4) : '—';
  if (w) {
    const mers = ((w.mod + 1) & w.mod) === 0 && w.mod > 1;
    $('witnessBox').innerHTML = `<b>${w.k}/${w.n} = 1/${fmt(w.a)} + 1/${fmt(w.b)} + 1/${fmt(w.c)}</b> ✓ exact<br>depth m = ${w.m}, gate ${w.k}m − 1 = ${w.mod}${mers ? ' = 2<sup>' + Math.log2(w.mod + 1) + '</sup> − 1' : ''}; n ≡ ${w.n % 840} (mod 840)`;
    $('tilePa').textContent = w.pa.toFixed(5); $('tilePb').textContent = w.pb.toFixed(5); $('tilePc').textContent = w.pc.toFixed(5);
  } else {
    $('witnessBox').innerHTML = `<b>${state.k}/${state.seed}</b>: the gate a = n·m has no witness for m ≤ 128. Decompositions of other forms are not searched here.`;
    ['tilePa', 'tilePb', 'tilePc'].forEach(id => { $(id).textContent = '—'; });
  }
  $('valDepth').textContent = ch ? ch.depth.toFixed(4) : '—';
  $('chainBody').innerHTML = ch ? ch.rows.slice(0, 8).map(r =>
    `<tr class="${r.k === state.depth ? 'cur' : ''}"><td>${r.k === 0 ? '0 · reservoir' : r.k}</td><td>${r.k === 0 ? '—' : fmt(repunit(state.base, r.k))}</td><td>${(100 * r.climb).toFixed(1)}%</td><td>${(100 * r.hold).toFixed(1)}%</td><td>${(100 * r.reset).toFixed(1)}%</td><td>${(100 * ch.pi[r.k]).toFixed(2)}%</td></tr>`).join('')
    : '<tr><td colspan="6">The witness chain needs a gate witness. Pick another n, another k or the plain chain.</td></tr>';
  const last = state.history.length < 2 ? 'start at depth 0' : (h => h[h.length - 1] > h[h.length - 2] ? 'climb' : (h[h.length - 1] === 0 && h[h.length - 2] > 0 ? 'reset to 0' : 'hold'))(state.history);
  $('chainLog').innerHTML = `Last move: <b>${last}</b><br>Walk: ${state.history.slice(-12).join(' → ')}`;
  $('crossBody').innerHTML = state.cross.map(r => `<tr class="${r.k === state.k ? 'cur' : ''}"><td>k = ${r.k}</td>` + (r.w ? `<td>${r.w.m}</td><td>${r.w.mod}</td><td>${r.w.pa.toFixed(4)}</td><td>${(100 * r.chain.pi[0]).toFixed(2)}%</td><td>${r.chain.depth.toFixed(3)}</td><td>${r.chain.gap.toFixed(3)}</td>` : '<td colspan="6">no gate witness for m ≤ 128</td>') + '</tr>').join('');
  $('mordellBody').innerHTML = state.mordell.map(r => `<tr class="${r.lead === state.seed ? 'cur' : ''}"><td><i class="sw" style="background:${hex(r.color)}"></i>${r.res}</td><td>${r.lead}</td>` + (r.w ? `<td>${r.w.m}</td><td>${r.w.pb.toFixed(4)}</td><td>${(100 * r.chain.pi[0]).toFixed(2)}%</td>` : '<td colspan="3">no gate witness for m ≤ 128</td>') + '</tr>').join('');
  $('mordellK').textContent = state.k;
  const rows = []; for (let k = 1; k <= 7; k++) { const R = repunit(state.base, k), d = digitMap(R); rows.push(`<tr><td>R(${k}, ${state.base})</td><td>${fmt(R)}</td><td>${d.digits.slice().reverse().join('')}</td><td>${d.value.toFixed(6)}</td></tr>`); }
  $('digitBody').innerHTML = rows.join('');
}
function buildIdentityTable() {
  const rows = repunitIdentities(); let family = '', html = '';
  for (const r of rows) {
    if (r.family !== family) { family = r.family; html += `<tr class="fam"><td colspan="4"><b>${r.family}.</b> <span class="mono">${r.rule}</span></td></tr>`; }
    html += `<tr><td>${fmt(r.seed)}</td><td>${r.steps}</td><td>${fmt(r.result)}</td><td>${r.result === r.target ? '✓ ' + r.label : '✗'}</td></tr>`;
  }
  $('identityBody').innerHTML = html;
  buildMapTables();
  $('baseBody').innerHTML = [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 16].map(b => { const s = leastRepunitStep(b); return `<tr><td>${b}</td><td>${s.k}</td><td>${fmt(s.n)}</td><td>${fmt(s.target)}</td></tr>`; }).join('');
}

function buildMapTables() {
  const M = MAPS[state.map], sign = M.c > 0 ? '+ 1' : '− 1';
  $('lyapMap').textContent = M.name; $('mapName').textContent = M.name;
  const rows = M.taus.map(tau => lyapunovWindows(1024, tau, 46, M.q, M.c));
  $('lyapBody').innerHTML = rows.map(L => `<tr><td>${L.tau}</td><td>${fmt(L.count)}</td><td>${(L.mean >= 0 ? '+' : '') + L.mean.toFixed(4)}</td><td>${(100 * L.positive).toFixed(1)}%</td><td>j = ${L.jStar}: ${(L.neutral >= 0 ? '+' : '') + L.neutral.toFixed(4)}</td><td>${(100 * L.neutralShare).toFixed(1)}%</td></tr>`).join('');
  $('lyapCoin').textContent = (rows[0].coin >= 0 ? '+' : '') + rows[0].coin.toFixed(4);
  const col = collapseSeeds(M.q, M.c, 5), cy = findCycles(M.q, M.c, 1000);
  $('mapBody').innerHTML = `<tr class="fam"><td colspan="3"><b>Straight to a power of two.</b> <span class="mono">${M.q}·n ${sign} = 2^k</span></td></tr>` + col.map(r => `<tr><td>${fmt(r.n)}</td><td>${M.q}·${fmt(r.n)} ${sign}</td><td>= 2^${r.k} = ${fmt(2 ** r.k)}</td></tr>`).join('')
    + `<tr class="fam"><td colspan="3"><b>Cycles met by seeds 1..1000</b> (x/2 on even x, (${M.q}x ${sign})/2 on odd x)</td></tr>` + cy.cycles.map(r => `<tr><td>least member ${r.min}</td><td>${r.members.length} steps: ${r.members.slice(0, 8).join(' → ')}${r.members.length > 8 ? ' → …' : ''}</td><td>${r.seeds} seeds</td></tr>`).join('')
    + `<tr><td>past 10¹²</td><td>${cy.escaped ? 'first seed ' + cy.firstEscape : '—'}</td><td>${cy.escaped} seeds</td></tr>`;
}

// ============================================================================ drawing
let cam = null;
function project(x, y, z) { const x1 = x * cam.cY - z * cam.sY, z1 = x * cam.sY + z * cam.cY, y2 = y * cam.cP - z1 * cam.sP, z2 = y * cam.sP + z1 * cam.cP, p = 3.6 / (3.6 + z2); return { sx: cam.cx + x1 * cam.R * p, sy: cam.cy - y2 * cam.R * p, z: z2 }; }
const shellY = k => (k === 0 ? 0 : Math.tanh(state.sigma * (k - 2.5)));
function ring(y, style, width) {
  const r = Math.sqrt(Math.max(0, 1 - y * y)); ctx.strokeStyle = style; ctx.lineWidth = width; ctx.beginPath();
  for (let s = 0; s <= 72; s++) { const a = s / 72 * Math.PI * 2, p = project(r * Math.cos(a), y, r * Math.sin(a)); if (s) ctx.lineTo(p.sx, p.sy); else ctx.moveTo(p.sx, p.sy); }
  ctx.stroke();
}
function drawTower(w, h) {
  cam = { cY: Math.cos(state.yaw), sY: Math.sin(state.yaw), cP: Math.cos(state.pitch), sP: Math.sin(state.pitch), R: Math.min(w, h) * 0.36 * state.zoom, cx: w / 2, cy: h * 0.5 };
  const c0 = project(0, 0, 0); ctx.strokeStyle = C.grid; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(c0.sx, c0.sy, cam.R, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = rgba(C.blue, 0.15); ctx.lineWidth = 1;
  for (const band of state.bands) { ctx.beginPath(); band.forEach((p, i) => { const q = project(p[0], p[1], p[2]); if (i) ctx.lineTo(q.sx, q.sy); else ctx.moveTo(q.sx, q.sy); }); ctx.stroke(); }
  ctx.font = '600 10px ui-monospace, monospace';
  for (let k = 1; k <= 7; k++) {
    const on = k === state.depth; ring(shellY(k), on ? hex(C.violet) : rgba(C.violet, 0.3), on ? 2.4 : 1);
    const p = project(Math.sqrt(1 - shellY(k) ** 2) * Math.cos(-state.yaw), shellY(k), Math.sqrt(1 - shellY(k) ** 2) * Math.sin(-state.yaw));
    ctx.fillStyle = on ? hex(C.violet) : C.mut; ctx.fillText('k=' + k, p.sx + 6, p.sy + 3);
  }
  ring(0, hex(C.sky), state.depth === 0 ? 3 : 2);
  for (const pu of state.pulses) {
    const y0 = shellY(pu.from), y1 = shellY(pu.to), y = y0 + (y1 - y0) * pu.t, r0 = Math.sqrt(1 - y0 * y0), r = Math.sqrt(Math.max(0, 1 - y * y));
    const a = project(r0 * Math.cos(pu.az), y0, r0 * Math.sin(pu.az)), b = project(r * Math.cos(pu.az), y, r * Math.sin(pu.az)), col = pu.mode === 'reset' ? C.pink : pu.mode === 'climb' ? C.violet : C.amber;
    ctx.strokeStyle = rgba(col, 1 - pu.t * 0.7); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke();
    ctx.fillStyle = hex(col); ctx.beginPath(); ctx.arc(b.sx, b.sy, 4.2, 0, Math.PI * 2); ctx.fill();
  }
}
function drawStrip(w, h) {
  const L = 92, R = 30, T = 34, B = 74, W = w - L - R, H = h - T - B, xOf = s => L + s * W, yOf = k => T + H * (1 - k / 8);
  ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.strokeRect(L, T, W, H);
  ctx.font = '700 10px ui-monospace, monospace';
  for (const [s, col, dash, label] of [[0.25, C.amber, [4, 4], 'σ = ¼'], [0.5, C.sky, [], 'σ = ½'], [0.75, C.amber, [4, 4], 'σ = ¾']]) {
    ctx.save(); ctx.setLineDash(dash); ctx.strokeStyle = hex(col); ctx.lineWidth = s === 0.5 ? 2.4 : 1.2; ctx.beginPath(); ctx.moveTo(xOf(s), T); ctx.lineTo(xOf(s), T + H); ctx.stroke(); ctx.restore();
    ctx.fillStyle = hex(col); ctx.fillText(label, xOf(s) + 5, T + 13);
  }
  let segs = [[0, 1]];
  for (let lvl = 1; lvl <= 5; lvl++) { const next = [], y = T + H + 10 + (lvl - 1) * 8; ctx.fillStyle = rgba(C.pink, 0.25 + lvl * 0.14);
    for (const [a, b] of segs) { const l = a + (b - a) / 3, r = a + 2 * (b - a) / 3; next.push([a, l], [r, b]); ctx.fillRect(xOf(a), y, Math.max(1, (l - a) * W), 4); ctx.fillRect(xOf(r), y, Math.max(1, (b - r) * W), 4); } segs = next; }
  ctx.fillStyle = hex(C.pink); ctx.font = '600 10px ui-monospace, monospace'; ctx.fillText('Middle-thirds Cantor set, five levels', L, T + H + 62);
  for (let k = 1; k <= 8; k++) {
    const y = yOf(k), Rk = repunit(state.base, k), d = digitMap(Rk);
    ctx.strokeStyle = C.grid; ctx.beginPath(); ctx.moveTo(L, y); ctx.lineTo(L + W, y); ctx.stroke();
    ctx.fillStyle = C.mut; ctx.fillText(`k=${k}: ${Rk > 99999999n ? Rk.toString().slice(0, 6) + '…' : Rk}`, 8, y + 3);
    ctx.strokeStyle = rgba(C.pink, 0.6); ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(xOf(d.value), y); ctx.lineTo(xOf(0.5), y); ctx.stroke();
    ctx.fillStyle = hex(C.pink); ctx.beginPath(); ctx.arc(xOf(d.value), y, 4.4, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = hex(C.violet); ctx.beginPath(); ctx.arc(xOf(state.sigma), yOf(Math.min(8, state.depth)), 7.5, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.stroke();
}
function drawGate(w, h) {
  const L = 30, R = 30, T = 44, B = 30, W = w - L - R, H = h - T - B, rows = dyadicGates(5);
  ctx.font = '700 11px ui-monospace, monospace'; ctx.fillStyle = C.ink; ctx.fillText('m = 2^(2j−1)   →   gate 4m − 1 = 2^(2j+1) − 1   →   odd seed x with (3x + 1)/4 = gate', L, T - 16);
  rows.forEach((r, i) => {
    const y = T + (i + 0.6) / rows.length * H, xs = [L + 0.14 * W, L + 0.5 * W, L + 0.84 * W];
    ctx.strokeStyle = rgba(C.sky, 0.55); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(xs[0], y); ctx.lineTo(xs[2], y); ctx.stroke();
    [[C.amber, `m = 2^${2 * r.j - 1} = ${r.m}`, `share 1/(4m) = 1/${4 * r.m}`], [C.sky, `4m − 1 = ${r.q}`, `= 2^${2 * r.j + 1} − 1`], [C.violet, `x = ${r.seed}`, `(3x + 1)/4 = ${(3 * r.seed + 1) / 4}`]].forEach(([col, top, bot], c) => {
      ctx.fillStyle = hex(col); ctx.beginPath(); ctx.arc(xs[c], y, 6.5, 0, Math.PI * 2); ctx.fill(); ctx.font = '700 10px ui-monospace, monospace'; ctx.fillText(top, xs[c] - 52, y - 12); ctx.fillStyle = C.mut; ctx.fillText(bot, xs[c] - 52, y + 19);
    });
  });
}
function drawFold(w, h) {
  cam = { cY: Math.cos(state.yaw), sY: Math.sin(state.yaw), cP: Math.cos(state.pitch), sP: Math.sin(state.pitch), R: Math.min(w, h) * 0.34 * state.zoom, cx: w / 2, cy: h * 0.52 };
  const c0 = project(0, 0, 0); ctx.strokeStyle = C.grid; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(c0.sx, c0.sy, cam.R, 0, Math.PI * 2); ctx.stroke(); ring(0, C.grid, 1);
  const path = pts => { ctx.beginPath(); pts.forEach((p, i) => { const q = project(p[0], p[1], p[2]); if (i) ctx.lineTo(q.sx, q.sy); else ctx.moveTo(q.sx, q.sy); }); ctx.stroke(); };
  ctx.strokeStyle = 'rgba(138,147,168,0.3)'; ctx.lineWidth = 0.9; state.fold.refs.forEach(path);
  ctx.font = '700 10px ui-monospace, monospace';
  for (const c of state.fold.classes) { ctx.strokeStyle = rgba(c.color, 0.75); ctx.lineWidth = c.lead === state.seed ? 2.6 : 1.7; path(c.pts);
    const q = project(c.mean[0], c.mean[1], c.mean[2]); ctx.fillStyle = hex(c.color); ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(q.sx, q.sy, 6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillText(`${c.res} · p = ${c.lead}` + (c.chain ? ` · share at 0: ${(100 * c.chain.pi[0]).toFixed(1)}%` : ' · no gate witness'), q.sx + 9, q.sy + 3); }
  if (state.fold.active) { ctx.strokeStyle = rgba(C.pink, 0.95); ctx.lineWidth = 2.4; ctx.setLineDash([5, 3]); path(state.fold.active); ctx.setLineDash([]); }
  ctx.fillStyle = C.mut; ctx.fillText(`gate k = ${state.k} · spoke phase 2π(p mod 840)/840 · lift η = ${ETA} · grey: 26 reference primes` + (state.fold.active ? ` · dashed: n = ${state.seed}` : ''), 12, h - 12);
}
function drawSimplex(w, h) {
  const cx = w / 2, cy = h * 0.55, R = Math.min(w, h) * 0.38, vA = [cx, cy - R * 0.95], vC = [cx - R * 0.95, cy + R * 0.66], vB = [cx + R * 0.95, cy + R * 0.66];
  const at = (pa, pb, pc) => [pa * vA[0] + pb * vB[0] + pc * vC[0], pa * vA[1] + pb * vB[1] + pc * vC[1]];
  ctx.strokeStyle = C.line; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(...vA); ctx.lineTo(...vB); ctx.lineTo(...vC); ctx.closePath(); ctx.stroke();
  ctx.font = '700 11px ui-monospace, monospace';
  ctx.textAlign = 'right'; for (let m = 1; m <= 4; m++) { const pa = 1 / (state.k * m), l = at(pa, 0, 1 - pa), r = at(pa, 1 - pa, 0); ctx.save(); ctx.setLineDash([5, 4]); ctx.strokeStyle = rgba(C.sky, m === 1 ? 0.9 : 0.4); ctx.lineWidth = m === 1 ? 1.8 : 1; ctx.beginPath(); ctx.moveTo(...l); ctx.lineTo(...r); ctx.stroke(); ctx.restore(); if (m < 3) { ctx.fillStyle = hex(C.sky); ctx.fillText(`m = ${m}: share a = 1/${state.k * m}`, l[0] - 8, l[1] + 4); } } ctx.textAlign = 'left';
  ctx.fillStyle = hex(C.sky); ctx.fillText('share a = 1', vA[0] - 34, vA[1] - 10); ctx.fillStyle = hex(C.violet); ctx.fillText('share b = 1', vB[0] - 40, vB[1] + 18); ctx.fillStyle = hex(C.amber); ctx.fillText('share c = 1', vC[0] - 40, vC[1] + 18);
  for (const g of state.refs) { const [x, y] = at(g.pa, g.pb, g.pc); ctx.fillStyle = rgba(C.blue, 0.45); ctx.beginPath(); ctx.arc(x, y, 3.6, 0, Math.PI * 2); ctx.fill(); }
  ctx.font = '700 10px ui-monospace, monospace';
  state.mordell.forEach((c, i) => { if (!c.w) return; const [x, y] = at(c.w.pa, c.w.pb, c.w.pc); ctx.fillStyle = hex(c.color); ctx.strokeStyle = '#fff'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y, 6.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); ctx.fillText(`${c.res} mod 840 · p = ${c.lead} · m = ${c.w.m}`, vC[0] - 10, vA[1] + 6 + 15 * i); });
  const g = state.witness; if (g) { const [x, y] = at(g.pa, g.pb, g.pc); ctx.strokeStyle = hex(C.pink); ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(x, y, 10, 0, Math.PI * 2); ctx.stroke(); ctx.fillStyle = hex(C.pink); ctx.fillText(`n = ${g.n}`, x - 18, y - 15); }
  ctx.fillStyle = C.mut; ctx.fillText(`gate k = ${state.k} · small dots: 26 reference primes · ring: the current n`, 12, h - 12);
}
function drawCurve(w, h) {
  const L = 64, R = 30, T = 30, B = 46, W = w - L - R, H = h - T - B, xOf = s => L + (s - 0.1) / 0.8 * W, yOf = v => T + (1 - v) * H;
  ctx.strokeStyle = C.line; ctx.lineWidth = 1; ctx.strokeRect(L, T, W, H); ctx.font = '600 10px ui-monospace, monospace'; ctx.fillStyle = C.mut;
  for (let v = 0; v <= 1.0001; v += 0.2) { ctx.strokeStyle = C.grid; ctx.beginPath(); ctx.moveTo(L, yOf(v)); ctx.lineTo(L + W, yOf(v)); ctx.stroke(); ctx.fillText((100 * v).toFixed(0) + '%', 26, yOf(v) + 3); }
  for (const sg of [0.1, 0.3, 0.5, 0.7, 0.9]) ctx.fillText('σ = ' + sg.toFixed(1), xOf(sg) - 18, T + H + 16);
  ctx.fillText('long-run share of depth 0, for a depth-1 witness (share a = 1/k)', L, T + H + 34);
  ctx.save(); ctx.setLineDash([4, 4]); ctx.strokeStyle = hex(C.pink); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(xOf(0.5), T); ctx.lineTo(xOf(0.5), T + H); ctx.stroke(); ctx.restore();
  ctx.strokeStyle = C.ink; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(xOf(state.sigma), T); ctx.lineTo(xOf(state.sigma), T + H); ctx.stroke();
  state.curves.forEach((cv, i) => { const col = K_COLORS[cv.k]; ctx.strokeStyle = hex(col); ctx.lineWidth = cv.k === state.k ? 3 : 1.5; ctx.beginPath(); cv.pts.forEach(([sg, v], j) => { if (j) ctx.lineTo(xOf(sg), yOf(v)); else ctx.moveTo(xOf(sg), yOf(v)); }); ctx.stroke();
    ctx.fillStyle = hex(col); ctx.beginPath(); ctx.arc(xOf(0.5), yOf(cv.half), 4.5, 0, Math.PI * 2); ctx.fill(); ctx.font = '700 10px ui-monospace, monospace'; ctx.fillText(`k = ${cv.k}: ${(100 * cv.half).toFixed(2)}% at σ = ½`, L + 12, T + 18 + 15 * i); });
}
function render() {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
  ({ tower: drawTower, strip: drawStrip, gate: drawGate, fold: drawFold, simplex: drawSimplex, curve: drawCurve })[state.view](w, h);
}
function resize() { const r = stage.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.max(1, Math.floor(r.width * dpr)); canvas.height = Math.max(1, Math.floor(r.height * dpr)); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); state.dirty = true; }

// ============================================================================ loop and events
let remoteActive = !embedded, inView = true, raf = 0;
const active = () => remoteActive && inView && !document.hidden;
function wake() { if (active() && !raf) { state.last = 0; raf = requestAnimationFrame(frame); } }
function frame(ts) {
  raf = 0; if (!active()) return;
  const dt = state.last ? Math.min(0.05, (ts - state.last) / 1000) : 0; state.last = ts;
  if ((state.view === 'tower' || state.view === 'fold') && state.playing && !state.dragging) { state.yaw += dt * 0.2; state.dirty = true; }
  if (state.playing) { state.clock += dt; if (state.clock > 0.55) { state.clock = 0; stepChain(); } }
  for (let i = state.pulses.length - 1; i >= 0; i--) { state.pulses[i].t += dt * 1.4; state.dirty = true; if (state.pulses[i].t >= 1) state.pulses.splice(i, 1); }
  if (state.dirty) { render(); state.dirty = false; }
  raf = requestAnimationFrame(frame);
}
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => { document.querySelectorAll('[data-view]').forEach(x => x.classList.toggle('on', x === b)); state.view = b.dataset.view; state.dirty = true; }));
document.querySelectorAll('[data-policy]').forEach(b => b.addEventListener('click', () => { document.querySelectorAll('[data-policy]').forEach(x => x.classList.toggle('on', x === b)); state.policy = b.dataset.policy; state.depth = 0; state.history = [0]; recompute(); }));
document.querySelectorAll('[data-map]').forEach(b => b.addEventListener('click', () => { document.querySelectorAll('[data-map]').forEach(x => x.classList.toggle('on', x === b)); state.map = b.dataset.map; buildBands(); buildMapTables(); recompute(); }));
document.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', () => { document.querySelectorAll('[data-k]').forEach(x => x.classList.toggle('on', x === b)); state.k = +b.dataset.k; state.depth = 0; state.history = [0]; recompute(); }));
document.querySelectorAll('[data-n]').forEach(b => b.addEventListener('click', () => { state.seed = +b.dataset.n; $('inputSeed').value = state.seed; syncSeeds(); recompute(); }));
const syncSeeds = () => document.querySelectorAll('[data-n]').forEach(x => x.classList.toggle('on', +x.dataset.n === state.seed));
$('inputSeed').addEventListener('change', e => { state.seed = Math.min(100000, Math.max(2, parseInt(e.target.value, 10) || 237)); e.target.value = state.seed; syncSeeds(); recompute(); });
$('selectBase').addEventListener('change', e => { state.base = +e.target.value; updateRail(); state.dirty = true; });
$('sliderSigma').addEventListener('input', e => { state.sigma = parseFloat(e.target.value); recompute(); });
$('btnHalf').addEventListener('click', () => { state.sigma = 0.5; $('sliderSigma').value = 0.5; recompute(); });
$('btnPlay').addEventListener('click', e => { state.playing = !state.playing; e.target.classList.toggle('on', state.playing); e.target.textContent = state.playing ? '❚❚ Running' : '▶ Run'; });
$('btnStep').addEventListener('click', stepChain);
$('btnReset').addEventListener('click', () => { state.yaw = -0.52; state.pitch = 0.3; state.zoom = 1; state.depth = 0; state.history = [0]; state.pulses = []; updateRail(); state.dirty = true; });
let px = 0, py = 0;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); state.dragging = true; px = e.clientX; py = e.clientY; });
canvas.addEventListener('pointermove', e => { if (!state.dragging) return; state.yaw += (e.clientX - px) * 0.008; state.pitch = Math.max(-1.42, Math.min(1.42, state.pitch + (e.clientY - py) * 0.008)); px = e.clientX; py = e.clientY; state.dirty = true; });
const drop = () => { state.dragging = false; }; canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
canvas.addEventListener('wheel', e => { if (state.view !== 'tower' && state.view !== 'fold') return; e.preventDefault(); state.zoom = Math.max(0.5, Math.min(2.6, state.zoom * (e.deltaY < 0 ? 1.08 : 0.92))); state.dirty = true; }, { passive: false });
new ResizeObserver(resize).observe(stage);
document.addEventListener('visibilitychange', wake);
if ('IntersectionObserver' in window) new IntersectionObserver(e => { inView = e[0].isIntersecting; wake(); }, { rootMargin: '120px 0px' }).observe(lab);
window.addEventListener('message', event => {
  if (event.source !== window.parent || event.origin !== location.origin || !event.data) return;
  if (event.data.type === 'atlas-interactive-visibility') { remoteActive = event.data.active === true; wake(); }
  if (event.data.type === 'atlas-interactive-viewport' && Number.isFinite(event.data.height)) document.documentElement.style.setProperty('--ix-fit', Math.round(event.data.height) + 'px');
});
if (embedded) {
  const announce = () => window.parent.postMessage({ type: 'atlas-interactive-size', height: Math.ceil(document.body.getBoundingClientRect().height) + 2 }, location.origin);
  new ResizeObserver(announce).observe(document.body); window.addEventListener('load', announce);
  window.parent.postMessage({ type: 'atlas-interactive-ready' }, location.origin);
}
window.addEventListener('pageshow', () => { if (!embedded) { remoteActive = true; wake(); } else window.parent.postMessage({ type: 'atlas-interactive-ready' }, location.origin); });

$('btnPlay').classList.toggle('on', state.playing); $('btnPlay').textContent = state.playing ? '❚❚ Running' : '▶ Run';
buildBands(); buildIdentityTable(); syncSeeds(); recompute(); resize(); wake();
}());
