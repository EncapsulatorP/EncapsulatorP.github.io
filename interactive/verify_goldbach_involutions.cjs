/* Checks for Goldbach involutions. Run: node interactive/verify_goldbach_involutions.cjs */
const assert = require('assert');
// the figure-8 Klein immersion of the exhibit: K(u + 2pi, -v) = K(u, v); K(u + pi, -v) is a different point
const RM = 2.35, Rm = 0.90;
function K(u, v) { const cu2 = Math.cos(u / 2), su2 = Math.sin(u / 2), sv = Math.sin(v), s2 = Math.sin(2 * v), r = RM + Rm * (cu2 * sv - su2 * s2 * 0.5); return [r * Math.cos(u), r * Math.sin(u), Rm * (su2 * sv + cu2 * s2 * 0.5)]; }
let glue = 0, wrong = 0;
for (let i = 0; i < 4000; i++) { const u = (i * 0.7548776662) % 12.566, v = ((i * 0.5698402909) % 2 - 1) * Math.PI, a = K(u, v), b = K(u + 2 * Math.PI, -v), c = K(u + Math.PI, -v); glue = Math.max(glue, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])); wrong = Math.max(wrong, Math.hypot(a[0] - c[0], a[1] - c[1], a[2] - c[2])); }
assert(glue < 1e-12 && wrong > 5, 'gluing');
const L = 5200, comp = new Uint8Array(L + 5); comp[0] = comp[1] = 1; for (let i = 2; i * i <= L + 4; i++) if (!comp[i]) for (let j = i * i; j <= L + 4; j += i) comp[j] = 1;
const P = n => n > 1 && n <= L + 4 && !comp[n], tw = p => P(p) && (P(p + 2) || P(p - 2));
function counts(M) { let G = 0, both = 0, dbl = 0; for (let p = 2; p <= M / 2; p++) { const q = M - p; if (!P(p) || !P(q)) continue; G++; if (tw(p) && tw(q)) both++; if ((P(p + 2) && P(q - 2)) || (P(p - 2) && P(q + 2))) dbl++; } return { G, both, dbl }; }
assert.deepStrictEqual(counts(210), { G: 19, both: 12, dbl: 12 }); assert.strictEqual(counts(96).both, 0); assert.strictEqual(counts(60).G, 6);
const noPair = [], noBoth = [], noDbl6 = []; let rule = 0, ruleAll = 0, forced = 0, split = 0;
for (let M = 4; M <= 5000; M += 2) {
  const c = counts(M); if (!c.G) noPair.push(M); if (!c.both) noBoth.push(M);
  if (M % 6 === 0) { if (!c.dbl) noDbl6.push(M); } else { ruleAll++; if ((P(M - 5) && P(M - 3)) === (c.dbl > 0)) rule++; }
  for (let p = 3; p < M; p++) if (P(p) && M % p === 0 && M !== 2 * p && P(M - p)) forced++;
  let s = false; for (let p = 3; p <= M - 5 && !s; p += 2) if (P(p) && P(p + 2) && P(M - p) !== P(M - p - 2)) s = true; if (s) split++;
}
assert.strictEqual(noPair.length, 0);
assert.deepStrictEqual(noBoth, [4, 94, 96, 98, 400, 402, 404, 514, 516, 518, 784, 786, 788, 904, 906, 908, 1114, 1116, 1118, 1144, 1146, 1148, 1264, 1266, 1268, 1354, 1356, 1358, 3244, 3246, 3248, 4204, 4206, 4208]);
assert.deepStrictEqual(noDbl6, [6, 96, 402, 516, 786, 906, 1116, 1146, 1266, 1356, 3246, 4206]);
// the one exception to 'a prime dividing 2N has no partner': N itself when N is prime
assert(P(13) && counts(26).G >= 1 && P(26 - 13));
assert.strictEqual(rule, ruleAll); assert.strictEqual(ruleAll, 1666); assert.strictEqual(forced, 0); assert.strictEqual(split, 2495);
console.log('gluing gap', glue.toExponential(1), '| wrong-shift gap', wrong.toFixed(2), '| 210 → 19 pairs, 12 double-twins | no twin-prime pair at', noBoth.length, 'numbers | no double-twin at', noDbl6.length, 'multiples of 6 | 3,5 rule', rule + '/' + ruleAll, '\nALL OK');
