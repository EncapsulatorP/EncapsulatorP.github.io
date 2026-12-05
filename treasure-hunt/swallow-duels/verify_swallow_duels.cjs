/* Checks the on-demand twin-prime sieve of The swallow duels against trial division.
 * Run from the repository root:  node treasure-hunt/swallow-duels/verify_swallow_duels.cjs
 */
const fs = require('fs'), path = require('path');
const source = fs.readFileSync(path.join(__dirname, 'swallow-duels.js'), 'utf8');
const start = source.indexOf('let sieveLimit = 0;'), end = source.indexOf('2. APPLICATION STATE');
if (start < 0 || end < 0) throw new Error('sieve section not found');
const section = source.slice(start, source.lastIndexOf('/*', end));
const sieve = new Function(section + '; return { grow: ensureSieveUpTo, twins: discoveredTwins, isPrime: n => isPrimeArr[n] === 1, limit: () => sieveLimit };')();

const trial = n => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
// Grow in many uneven steps, the way the arena does while 2N climbs.
for (let target = 24; target <= 60000; target += 2 + (target % 7) * 31) sieve.grow(target);
const limit = sieve.limit(), expected = [];
for (let p = 3; p + 2 <= limit; p += 2) if (trial(p) && trial(p + 2)) expected.push(p);
const got = sieve.twins.map(t => t.p);
let ok = got.length === expected.length && got.every((p, i) => p === expected[i]);
for (let n = 0; n <= limit && ok; n++) if (sieve.isPrime(n) !== trial(n)) ok = false;
if (!ok) { console.error('FAIL: sieve differs from trial division', got.length, expected.length); process.exit(1); }
console.log('swallow duels sieve: ' + got.length + ' twin pairs to ' + limit + ', each once and in order; primes match trial division');
