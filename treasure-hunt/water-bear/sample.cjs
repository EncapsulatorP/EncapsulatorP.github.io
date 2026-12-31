// Recompute one upper half-plane sample from the site's own XO₂ kernel.
// Node.js, no npm packages. The first output byte is nearest the real axis.
'use strict';
const { kernel, DEFAULTS } = require('../../interactive/zeta-branching-math.js');
const [alpha, b, depth, w] = process.argv.slice(2).map(Number);
const p = { ...DEFAULTS, a: 0, lam: 1, N: 3, cut: 0, b, alpha };
const mask = Buffer.alloc(w * w / 4);
for (let j = 0; j < w / 4; ++j) {
  for (let i = 0; i < w; ++i) {
    let v = [-.5 + 4 * ((i + .5) / w - .5), 4 * (j + .5) / w];
    for (let k = 0; k < depth; ++k) v = kernel(v[0], v[1], p, v[2], v[3]);
    mask[j * w + i] = Number(v[0] ** 2 + v[1] ** 2 < 1);
  }
}
process.stdout.write(mask);
