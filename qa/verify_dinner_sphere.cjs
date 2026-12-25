// Run with node qa/verify_dinner_sphere.cjs. No DOM or network required.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const read = file => fs.readFileSync(path.join(__dirname, '..', file), 'utf8');
const original = read('interactive/banquet-after-conquest.js').split('/*MATH-BEGIN*/')[1].split('/*MATH-END*/')[0];
const { arrivals, guestPath, SHAPES } = Function(original + '\nreturn { arrivals, guestPath, SHAPES };')();
const source = read('assets/pirates-in-motion.js');
const implementation = source.slice(source.indexOf('function dinnerPath('), source.indexOf('const chart ='));
const dinnerPath = Function(implementation + '\nreturn dinnerPath;')();
const html = read('index.html');
assert.match(html, /id="dinner-sphere"/);
assert.doesNotMatch(html, /id="jump-ship"/);
assert.match(html, /href="interactive\/banquet-after-conquest\.html"/);
const { steps, rule } = SHAPES.sphere;
const max = Number(html.match(/id="jump-step"[^>]*max="(\d+)"/)[1]);
assert.equal(max, steps);
const { rows } = arrivals(3, 1, 512, rule);
for (const { n, step } of rows) {
  const { points, arrival } = dinnerPath(n, steps);
  assert.equal(arrival, step, 'Arrival for seed ' + n);
  assert.deepEqual(points, guestPath(n, 3, 1, steps, SHAPES.sphere), 'Positions for seed ' + n);
}
console.log(rows.length, 'arrivals and', rows.length * (steps + 1), 'positions agree with view 16.');
