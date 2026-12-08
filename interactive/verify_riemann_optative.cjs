/* Checks for Riemann hypersphere 15b (repunit towers, quarter-witness chain, ternary digit map).
   Run: node interactive/verify_riemann_optative.cjs */
const assert = require('assert'), fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, 'riemann-optative.js'), 'utf8');
const math = src.slice(src.indexOf('/*MATH-BEGIN*/'), src.indexOf('/*MATH-END*/'));
const M = {};
new Function('M', math + ';Object.assign(M,{repunit,syracuse,repunitIdentities,leastRepunitStep,quarterWitness,gateWitness,lyapunovWindows,MORDELL,MAPS,collapseSeeds,jacobsthal,findCycles,buildChain,digitMap,dyadicGates});')(M);

// identities: every row lands on its repunit; odd seeds are odd; valuations as stated
const rows = M.repunitIdentities();
assert.strictEqual(rows.length, 31);
assert.ok(rows.every(r => r.result === r.target));
assert.ok(rows.filter(r => 'odd' in r).every(r => r.odd));
assert.ok(rows.filter(r => 'expectV' in r).every(r => r.v === r.expectV));
assert.ok(rows.filter(r => r.word).every(r => r.word.join() === '1,2'));
assert.strictEqual(M.syracuse(987n).value, 1481n); assert.strictEqual(M.syracuse(1481n).value, 1111n);

// every base 2..60 has a one-step repunit; least k for the bases in the table
for (let b = 2; b <= 60; b++) { const s = M.leastRepunitStep(b); assert.ok(s && 3n * s.n + 1n === s.target); }
assert.deepStrictEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 16].map(b => M.leastRepunitStep(b).k), [3, 2, 4, 3, 2, 4, 3, 2, 4, 2, 4]);

// lifting the exponent: v2(R(2m, 3)) = v2(m) + 2
for (let m = 1; m <= 40; m++) { let R = M.repunit(3, 2 * m), v = 0; while (R % 2n === 0n) { R /= 2n; v++; } let t = m, vm = 0; while (t % 2 === 0) { t /= 2; vm++; } assert.strictEqual(v, vm + 2); }

// quarter witnesses, shares, depth-1 rule, coverage
const W = n => { const w = M.quarterWitness(n); return [w.a, w.b, w.c, w.m]; };
assert.deepStrictEqual(W(237), [237, 158, 158, 1]); assert.deepStrictEqual(W(325), [650, 93, 60450, 2]);
assert.deepStrictEqual(W(73), [146, 21, 3066, 2]); assert.deepStrictEqual(W(1009), [3027, 276, 92828, 3]);
assert.strictEqual(1009 % 840, 169); assert.ok(![1, 121, 169, 289, 361, 529].includes(73 % 840));
const none = [];
for (let n = 2; n <= 3000; n++) {
  const w = M.quarterWitness(n); if (!w) { none.push(n); continue; }
  assert.strictEqual(4n * BigInt(w.a) * BigInt(w.b) * BigInt(w.c), BigInt(n) * (BigInt(w.a) * BigInt(w.b) + BigInt(w.a) * BigInt(w.c) + BigInt(w.b) * BigInt(w.c)));
  assert.ok(Math.abs(w.pa + w.pb + w.pc - 1) < 1e-12); assert.ok(Math.abs(w.pa - 1 / (4 * w.m)) < 1e-15);
  assert.strictEqual(w.m === 1, n % 3 !== 1);
}
assert.deepStrictEqual(none, [4, 16, 64, 256, 1024]);

// chains: rows are probability rows; gap, mean depth and reservoir share at K = 10, sigma = 1/2
const f = (v, d = 4) => v.toFixed(d);
for (const [n, gap, depth, pi0] of [[237, '0.5024', '1.0181', '0.4446'], [325, '0.4936', '1.0468', '0.4344'], [73, '0.4938', '1.0459', '0.4348'], [1009, '0.4933', '1.0332', '0.4419']]) {
  const c = M.buildChain('quarter', M.quarterWitness(n), 0.5, 10);
  for (const row of c.P) { assert.ok(Math.abs(row.reduce((s, x) => s + x, 0) - 1) < 1e-12); assert.ok(row.every(x => x >= 0)); }
  assert.ok(Math.abs(c.pi.reduce((s, x) => s + x, 0) - 1) < 1e-9);
  assert.deepStrictEqual([f(c.gap), f(c.depth), f(c.pi[0])], [gap, depth, pi0]);
}
assert.deepStrictEqual([0.25, 0.75, 1].map(s => f(M.buildChain('quarter', M.quarterWitness(237), s, 10).gap)), ['0.2914', '0.6446', '0.7425']);
const p = M.buildChain('plain', null, 0.5, 12);
assert.strictEqual(f(p.gap), '0.3337'); assert.deepStrictEqual([...p.pi.slice(0, 4)].map(v => f(v)), ['0.3764', '0.3119', '0.1190', '0.0655']);
assert.ok(Math.abs(p.pi[11] / p.pi[10] - Math.SQRT1_2) < 0.002);

// digit map: base-3 repunits land exactly on 1/2
for (let k = 1; k <= 12; k++) assert.ok(Math.abs(M.digitMap(M.repunit(3, k)).value - 0.5) < 1e-15);
assert.strictEqual(f(M.digitMap(7n).value), '0.5556'); assert.strictEqual(f(M.digitMap(111n).value), '0.3148');

// Mersenne gates
assert.deepStrictEqual(M.dyadicGates(5).map(g => [g.m, g.q, g.seed]), [[2, 7, 9], [8, 31, 41], [32, 127, 169], [128, 511, 681], [512, 2047, 2729]]);
for (const g of M.dyadicGates(5)) { const s = M.syracuse(BigInt(g.seed)); assert.strictEqual(s.v, 2); assert.strictEqual(s.value, BigInt(g.q)); }

// gates k = 4..7: depth-1 and share-b-1 values, primes to 50,000, deeper hits
const pct = v => (100 * v).toFixed(2);
assert.deepStrictEqual([4, 5, 6, 7].map(k => pct(M.buildChain('quarter', { pa: 1 / k, pb: 1 - 1 / k }, 0.5, 10, k).pi[0])), ['41.40', '47.86', '52.82', '56.73']);
assert.deepStrictEqual([4, 5, 6, 7].map(k => pct(M.buildChain('quarter', { pa: 0, pb: 1 }, 0.5, 10, k).pi[0])), ['45.77', '51.82', '56.29', '59.75']);
const isPrime = n => { for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return n > 1; }, primes = [];
for (let p = 7; p <= 50000; p++) if (isPrime(p)) primes.push(p);
assert.strictEqual(primes.length, 5130);
const misses = k => primes.filter(p => !M.gateWitness(k, p, 128));
assert.deepStrictEqual(misses(4), []); assert.deepStrictEqual(misses(5), [12601]);
assert.deepStrictEqual(misses(6), [37, 73, 193, 397, 457, 601, 613, 1093, 2521, 6481, 15373, 17981, 30757, 35911, 36721, 36791, 37633, 44983]);
assert.deepStrictEqual(misses(7), [7, 127, 211, 421, 463, 631, 12601, 44101]);
assert.deepStrictEqual([[5, 12601], [6, 37], [6, 73], [7, 127], [7, 463], [7, 44101]].map(([k, p]) => M.gateWitness(k, p, 1500).m), [286, 216, 1302, 490, 860, 195]);
for (const [k, p] of [[6, 1093], [6, 2521], [7, 7], [7, 211], [7, 421], [7, 631], [7, 12601]]) assert.strictEqual(M.gateWitness(k, p, 1500), null);
for (const [k, n, a, b, c] of [[7, 7, 2, 3, 6], [7, 127, 20, 196, 62230], [6, 1093, 183, 40004, 8001560076]]) assert.strictEqual(BigInt(k) * BigInt(a) * BigInt(b) * BigInt(c), BigInt(n) * (BigInt(a) * BigInt(b) + BigInt(a) * BigInt(c) + BigInt(b) * BigInt(c)));
assert.ok(M.MORDELL.every(c => c.lead % 840 === c.res && isPrime(c.lead)));

// Lyapunov: finite-time exponents, neutral rings, chain decay rate, gate depth against odd share
const LY = [1, 3, 8, 19].map(t => M.lyapunovWindows(1024, t));
assert.deepStrictEqual(LY.map(L => [L.count, L.mean.toFixed(4), (100 * L.positive).toFixed(1)]), [[31325, '-0.1598', '52.7'], [30622, '-0.1627', '52.2'], [28749, '-0.1564', '22.3'], [23733, '-0.1347', '31.9']]);
assert.deepStrictEqual(LY.slice(1).map(L => [L.jStar, L.neutral.toFixed(4), (100 * L.neutralShare).toFixed(1)]), [[2, '0.0566', '37.8'], [5, '-0.0094', '20.9'], [12, '0.0010', '8.5']]);
assert.ok(LY.every(L => L.minExcess >= 0 && L.maxExcess < 0.2));
assert.deepStrictEqual([8, 10, 12, 16, 24, 40].map(K => f(M.buildChain('plain', null, 0.5, K).gap)), ['0.3702', '0.3481', '0.3337', '0.3172', '0.3035', '0.2962']);
assert.ok(Math.abs(M.buildChain('quarter', M.quarterWitness(237), 0.5, 24).gap - 0.5) < 0.001);

// three maps: straight falls, Jacobsthal numbers, cycles, exponents
assert.deepStrictEqual(M.collapseSeeds(3, 1, 5).map(r => r.n), [1, 5, 21, 85, 341]); assert.deepStrictEqual(M.collapseSeeds(3, -1, 5).map(r => r.n), [1, 3, 11, 43, 171]);
assert.deepStrictEqual(M.collapseSeeds(5, 1, 4).map(r => r.n), [3, 51, 819, 13107]);
for (let k = 1; k <= 20; k++) { assert.strictEqual(3 * M.jacobsthal(k) + (k % 2 ? -1 : 1), 2 ** k); if (k % 2) { let alt = 0; for (let i = 0; i < k; i++) alt += (-2) ** i; assert.strictEqual(alt, M.jacobsthal(k)); } else assert.strictEqual(BigInt(M.jacobsthal(k)), M.repunit(4, k / 2)); }
for (let m = 1; m <= 5; m++) assert.strictEqual(BigInt(M.collapseSeeds(5, 1, 5)[m - 1].n), 3n * M.repunit(16, m));
const cyc = (q, c) => { const r = M.findCycles(q, c, 1000); return [r.cycles.map(x => [x.min, x.members.length, x.seeds]), r.escaped, r.firstEscape]; };
assert.deepStrictEqual(cyc(3, 1), [[[1, 2, 1000]], 0, null]);
assert.deepStrictEqual(cyc(3, -1), [[[1, 1, 349], [5, 3, 306], [17, 11, 345]], 0, null]);
assert.deepStrictEqual(cyc(5, 1), [[[1, 5, 81], [13, 7, 63], [17, 7, 23]], 833, 7]);
assert.strictEqual(M.findCycles(5, 1, 1000, 1e15, 20000).escaped, 833);
const LM = M.MAPS['3-1'].taus.map(t => M.lyapunovWindows(1024, t, 46, 3, -1));
assert.deepStrictEqual(LM.map(L => L.mean.toFixed(4)), ['-0.3187', '-0.3050', '-0.2771', '-0.2129']); assert.ok(LM.every(L => L.maxExcess <= 1e-12));
const L5 = M.MAPS['5+1'].taus.map(t => M.lyapunovWindows(1024, t, 46, 5, 1));
assert.ok(L5.every(L => L.mean > 0.19 && L.mean < 0.2 && L.minExcess >= 0 && L.coin.toFixed(4) === '0.1610'));
assert.deepStrictEqual([L5[1].jStar, L5[1].neutral.toFixed(4), (100 * L5[1].neutralShare).toFixed(1)], [3, '-0.0049', '26.3']);
const ms = [], share = []; for (const p of primes) { let x = p, t = 0, j = 0; while (x !== 1) { if (x % 2) { x = (3 * x + 1) / 2; j++; } else x /= 2; t++; } ms.push(M.gateWitness(4, p).m); share.push(j / t); }
const mean = a => a.reduce((s, x) => s + x, 0) / a.length, ma = mean(ms), mb = mean(share);
const corr = ms.reduce((s, x, i) => s + (x - ma) * (share[i] - mb), 0) / Math.sqrt(ms.reduce((s, x) => s + (x - ma) ** 2, 0) * share.reduce((s, x) => s + (x - mb) ** 2, 0));
assert.strictEqual(corr.toFixed(4), '0.0128'); assert.ok(Math.abs(corr) < 2 / Math.sqrt(primes.length));
assert.deepStrictEqual([f(mean(share.filter((_, i) => ms[i] === 1))), f(mean(share.filter((_, i) => ms[i] > 1)))], ['0.4730', '0.4724']);
console.log('ALL OK');
