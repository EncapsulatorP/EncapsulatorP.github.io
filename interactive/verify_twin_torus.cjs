/* Checks for Twin primes on a torus. Run: node interactive/verify_twin_torus.cjs */
const assert = require('assert');
const L = 200000, comp = new Uint8Array(L + 3); for (let i = 2; i * i <= L + 2; i++) if (!comp[i]) for (let j = i * i; j <= L + 2; j += i) comp[j] = 1;
const twins = []; for (let p = 11; p <= L; p += 2) if (!comp[p] && !comp[p + 2]) twins.push(p);
assert.strictEqual(twins.length, 2158);
// doubling knots: the r = 4 logistic orbit of sin^2(pi/p) returns first after m steps, m least with 2^m = +-1 (mod p)
const period = p => { let v = 2 % p, m = 1; while (v !== 1 && v !== p - 1) { v = v * 2 % p; m++; } return m; };
for (const p of [5, 7, 11, 13, 17, 19, 29, 31, 41, 43]) { const x0 = Math.sin(Math.PI / p) ** 2; let x = x0, first = 0; for (let n = 1; n <= 40 && !first; n++) { x = 4 * x * (1 - x); if (Math.abs(x - x0) < 1e-7) first = n; } assert.strictEqual(first, period(p), 'period of ' + p); }
assert.strictEqual(period(137), 34); assert.strictEqual(period(139), 69);
// seats: 15 mod 210, 30 mod 420, 60 mod 840, 3 mod 30, 1 mod 6
const seats = M => new Set(twins.map(p => p % M));
assert.deepStrictEqual([210, 420, 840, 30, 6].map(M => seats(M).size), [15, 30, 60, 3, 1]);
assert.deepStrictEqual([...seats(30)].sort((a, b) => a - b), [11, 17, 29]); assert.deepStrictEqual([...seats(6)], [5]);
assert.strictEqual(new Set(twins.slice(0, 400).map(p => p % 840)).size, 60);
// bracelet: first overlap mod 210, then mod 420
const split = []; let s = 0, seen = new Map();
for (let i = 0; i < twins.length && s < 2; i++) { const p = twins[i], M = 210 << s, c = p % M; if (seen.has(c)) { split.push([p, seen.get(c)]); s++; seen = new Map(); for (let j = 0; j <= i; j++) seen.set(twins[j] % (210 << s), twins[j]); } else seen.set(c, p); }
assert.deepStrictEqual(split, [[227, 17], [431, 11]]);
// Hardy-Littlewood comparison at 40,000
let hl = 0; for (let t = 2; t < 40000; t++) hl += 1 / Math.log(t) ** 2; hl *= 2 * 0.6601618158;
const n40 = twins.filter(p => p <= 40000).length; assert.strictEqual(n40, 589); assert.strictEqual(Math.round(hl), 609);
console.log('twin pairs', twins.length, '| seats 15/30/60/3/1 | splits at 227 and 431 | 589 pairs to 40,000 against', Math.round(hl), '\nALL OK');
