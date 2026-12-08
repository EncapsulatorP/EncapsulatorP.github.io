/* Checks for Thirty-six officers, six sixth powers (view 18). Run: node interactive/verify_thirty_six_officers.cjs */
const assert = require('assert'), fs = require('fs'), path = require('path');
global.window = {}; eval(fs.readFileSync(path.join(__dirname, 'officers-data.js'), 'utf8'));
const E = window.AME46_ENTRIES, J = JSON.parse(fs.readFileSync(path.join(__dirname, 'sources', 'golden-ame46-matrix.json'), 'utf8'));
assert.deepStrictEqual(E, J.entries); assert.ok(J.license.startsWith('MIT License')); assert.strictEqual(E.length, 112);
const src = fs.readFileSync(path.join(__dirname, 'thirty-six-officers.js'), 'utf8'), math = src.slice(src.indexOf('/*MATH-BEGIN*/'), src.indexOf('/*MATH-END*/')), M = {};
new Function('M', math + ';Object.assign(M,{MAG,buildU,rearrange,unitarityError,cardCounts,REARRANGE,T66});')(M);
// floating point: three unitaries, golden ratio, card counts
const U = M.buildU(E); for (const k of ['U', 'reshuffle', 'transpose']) assert.ok(M.unitarityError(M.rearrange(U, k)) < 1e-14);
assert.ok(Math.abs(M.MAG.b / M.MAG.a - (1 + Math.sqrt(5)) / 2) < 1e-14); assert.ok(Math.abs(M.MAG.a ** 2 + M.MAG.b ** 2 - 0.5) < 1e-15);
{ const n = M.cardCounts(E); assert.deepStrictEqual([n.filter(v => v === 3).length, n.filter(v => v === 4).length], [32, 4]); }

// exact: Q(ζ20) = Q[t]/(t^8 − t^6 + t^4 − t^2 + 1), elements as 8 rationals [numerators BigInt] over a common denominator
const red = v => { v = v.slice(); for (let i = v.length - 1; i >= 8; i--) { const c = v[i]; if (c === 0n) continue; v[i] = 0n; v[i - 2] += c; v[i - 4] -= c; v[i - 6] += c; v[i - 8] -= c; } return v.slice(0, 8).concat(Array(Math.max(0, 8 - v.length)).fill(0n)).slice(0, 8); };
const mul = (x, y) => { const v = Array(15).fill(0n); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) v[i + j] += x[i] * y[j]; return red(v); };
const pw = e => { e = ((e % 20) + 20) % 20; const v = Array(20).fill(0n); v[e] = 1n; return red(v); };
const add = (x, y) => x.map((c, i) => c + y[i]), ONE = pw(0), isZero = x => x.every(c => c === 0n), eq = (x, y) => isZero(add(x, y.map(c => -c)));
assert.ok(isZero(add(pw(10), ONE)));                                    // ζ^10 = −1
// s1 = ω + ω⁻¹, s3 = ω³ + ω⁻³. Exact facts: (s1·s3)² = 5, s1² + s3² = 5, hence 1/s1 = s3·(s1 s3)/5 and 1/s3 = s1·(s1 s3)/5.
const s1 = add(pw(1), pw(-1)), s3 = add(pw(3), pw(-3)), r5 = mul(s1, s3), five = ONE.map(c => 5n * c);
assert.ok(eq(mul(r5, r5), five)); assert.ok(eq(add(mul(s1, s1), mul(s3, s3)), five));
// entries are (1/√2)·α with α = ω^e/s1 (a), ω^e/s3 (b), ω^e (c). Store 5α to stay in integers: 5/s1 = s3·r5, 5/s3 = s1·r5.
const inv1 = mul(s3, r5), inv3 = mul(s1, r5); assert.ok(eq(mul(inv1, s1), five)); assert.ok(eq(mul(inv3, s3), five));
const alpha5 = (m, e) => mul(pw(e), m === 'a' ? inv1 : m === 'b' ? inv3 : five), conj = (m, e) => mul(pw(-e), m === 'a' ? inv1 : m === 'b' ? inv3 : five);   // s1, s3, r5 are real
// b/a = s1/s3 = golden ratio: (s1/s3)² = s1/s3 + 1  ⇔  s1² = s1·s3 + s3²
assert.ok(eq(mul(s1, s1), add(mul(s1, s3), mul(s3, s3))));
// a² + b² = ½(1/s1² + 1/s3²) = ½ ⇔ s1² + s3² = (s1 s3)²: both equal 5 (above)
const T = {}; for (const [r, c, m, e] of E) T[[Math.floor(r / 6), r % 6, Math.floor(c / 6), c % 6]] = [m, e];
for (const kind of ['U', 'reshuffle', 'transpose']) {
  const rows = Array.from({ length: 36 }, () => []);
  for (const key in T) { const [i, j, k, l] = key.split(',').map(Number), [r, c] = M.REARRANGE[kind](i, j, k, l); rows[r].push([c, T[key][0], T[key][1]]); }
  for (let r = 0; r < 36; r++) for (let s = 0; s < 36; s++) {
    let g = Array(8).fill(0n); for (const [c, m, e] of rows[r]) for (const [c2, m2, e2] of rows[s]) if (c === c2) g = add(g, mul(alpha5(m, e), conj(m2, e2)));
    // (M·M†)[r][s] = ½·g/25, so g must be exactly 50·δ
    assert.ok(eq(g, ONE.map(c => (r === s ? 50n : 0n) * c)), `${kind} rows ${r}, ${s}`);
  }
}

// six sixth powers: residues, the 22 pairs, the seven-term identity, a small filter-free search
for (const [m, p] of [[8, 2], [9, 3], [7, 7]]) for (let x = 0; x < m * 3; x++) assert.strictEqual(Number(BigInt(x) ** 6n % BigInt(m)), x % p === 0 ? 0 : 1);
{ const P = 7n ** 12n, roots = []; for (let r = 1n; r < 7n; r++) { let x = r; for (let e = 2n; e <= 12n; e++) { const m = 7n ** e; let inv = 1n, base = 6n * x ** 5n % m, ex = 6n * 7n ** (e - 1n) - 1n; while (ex > 0n) { if (ex & 1n) inv = inv * base % m; base = base * base % m; ex >>= 1n; } x = ((x - (x ** 6n - 1n) * inv) % m + m) % m; } assert.strictEqual(x ** 6n % P, 1n); roots.push(x); }
  const g = (a, b) => { while (b) [a, b] = [b, a % b]; return a; }; let count = 0, best = null;
  for (let b = 1; b <= 730000; b++) { if (g(b, 42) !== 1) continue; for (const r of roots) { const a = Number(r * BigInt(b) % P); if (a > 0 && a < b) { count++; if (!best || b < best[0]) best = [b, a]; } } }
  assert.strictEqual(count, M.T66.survivors); assert.deepStrictEqual(best, M.T66.smallest); }
assert.strictEqual(M.T66.seven[1].reduce((s, a) => s + BigInt(a) ** 6n, 0n), BigInt(M.T66.seven[0]) ** 6n);
{ const B = 60, p = Array.from({ length: B + 1 }, (_, i) => i ** 6), S = new Set(); for (let x = 1; x < B; x++) for (let y = 1; y <= x; y++) for (let z = 1; z <= y; z++) S.add(p[x] + p[y] + p[z]);
  let hits = 0; for (let b = 2; b <= B; b++) for (let x = 1; x < b; x++) for (let y = 1; y <= x; y++) for (let z = 1; z <= y; z++) { const s = p[x] + p[y] + p[z]; if (s < p[b] && S.has(p[b] - s)) hits++; } assert.strictEqual(hits, 0); }
assert.deepStrictEqual(fs.readFileSync(path.join(__dirname, 'sources', 't66-rational-cube-search', 't66-final-results.txt.txt'), 'utf8').match(/solutions=(\d+)/)[1], '0');
assert.ok(M.T66.funnel[1][1] - 553277 === M.T66.funnel[2][1] && M.T66.funnel[2][1] - M.T66.zeroDigit + M.T66.survivors === M.T66.funnel[3][1]);
console.log('ALL OK');
