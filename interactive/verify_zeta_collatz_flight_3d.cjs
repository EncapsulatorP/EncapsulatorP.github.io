'use strict';
// Checks for the 3D shared-flight lab: zeta at any height, exact abc data, the never-stopping
// flights, the lazy panel, and the application code under a Three.js/DOM double (not a GPU test).
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const M = require('./zeta-collatz-neverstop-math.js');
const A = require('./zeta-collatz-abc-math.js');
const read = name => fs.readFileSync(path.join(__dirname, name), 'utf8');
const near = (x, y, e) => assert.ok(Math.abs(x - y) <= e, `${x} != ${y} ± ${e}`);

// 1. zeta, zeta' and zeta(1 − σ + it): mpmath 40-digit references, then the repository evaluator.
const reference = [ // sigma, t, Re ζ, Im ζ, Re ζ′, Im ζ′ (mpmath, 40 digits)
  [0.5, 14.134725, 1.767429841384903915e-8, -1.110202893092311675e-7, 0.7832964792987118022, 0.1246999168313522481],
  [0.5, 48, -0.006058168095158761042, -0.005369758200077689945, 1.051051999719353648, -1.173390382032822698],
  [0.5, 70, 0.2756553026742760187, 0.9424580888253197137, 1.612532826996780624, -1.704769633745021871],
  [0.1, 48, -0.5251982520435692615, 0.8306086096833145652, 1.577932459831980874, -3.319368204864125147],
  [0.9, 48, 0.3381175519094387719, -0.2748244871290541197, 0.6933478142314425212, -0.307311705234946932],
  [0.3, 5000, -0.1763348127636533863, -2.276777947920080773, 5.721743946731761062, 14.30906472085512018]
];
for (const [s, t, re, im, dre, dim] of reference) {
  const z = M.zeta(s, t);
  near(z.re, re, 5e-7); near(z.im, im, 5e-7); near(z.dre, dre, 5e-6); near(z.dim, dim, 5e-6);
  if (t <= 70) { near(z.re, re, 5e-9); near(z.im, im, 5e-9); near(z.dre, dre, 5e-8); near(z.dim, dim, 5e-8); }
}
for (const s of [0.1, 0.5, 0.9]) for (const t of [0, 0.5, 14.134725, 31, 48, 70]) {
  const z = M.zetaPair(s, t), r = A.zeta(s, t), d = A.zeta(1 - s, t);
  near(z.re, r.re, 5e-9); near(z.im, r.im, 5e-9); near(z.mre, d.re, 5e-9); near(z.mim, d.im, 5e-9);
  if (t > 0) near(z.dre, A.coefficients(s, t, 0).d, 2e-6);          // Re ζ′ = ∂Im ζ/∂t
}
for (const t of [500, 5000, 20000]) {                                 // functional equation at height
  const z = M.zetaPair(0.3, t);
  assert.ok([z.re, z.im, z.dre, z.dim, z.mre, z.mim].every(Number.isFinite));
  // |ζ(s)| = |χ(s)| |ζ(1−s)|, |χ(σ+it)| = (t/2π)^(1/2−σ) (1 + O(1/t))
  near(Math.hypot(z.re, z.im) / Math.hypot(z.mre, z.mim) / Math.pow(t / (2 * Math.PI), 0.2), 1, 2 / t);
}

// 2. Exact abc data agrees with the repository's BigInt implementation on a finite cohort.
let odd = 0, high = 0;
for (let seed = 2; seed <= 3000; seed++) for (const n of M.orbit(seed)) {
  if (n === 1 || n % 2 === 0) continue;
  const d = M.oddData(n), e = A.oddData(BigInt(n));
  assert.equal(d.R, e.R); assert.equal(d.high, e.high); assert.equal(d.v, e.v); near(d.q, e.q, 1e-12);
  odd++; high += Number(d.high);
}
assert.ok(odd > 50000 && high > 0);
assert.equal(M.orbit(27).length - 1, 111);
assert.equal(M.oddData(9375).high, true); near(M.oddData(9375).q, 1.1306491510134913, 1e-12);

// 3. Never-stopping flights.
// 3a. Guard: 2^⌊jθ⌋ < 3^j for every j ≥ 1 (and 3^j < 2^(⌊j log₂3⌋+1): the hover is the lowest such flight).
for (const theta of [1, 1.25, 1.5, M.LOG2_3]) {
  let p3 = 1n;
  for (let j = 1; j <= 3000; j++) {
    p3 *= 3n;
    assert.ok((1n << BigInt(M.beattyA(theta, j))) < p3);
    if (theta === M.LOG2_3) assert.ok((1n << BigInt(M.beattyA(theta, j) + 1)) > p3);
  }
  assert.ok(M.word(theta, 0, 3000).every(a => a === 1 || a === 2));
}
// 3b. Truncations follow their word exactly, stay above their start for J + A_J steps, and then land on 1.
for (const theta of [1, 1.25, 1.5, M.LOG2_3]) for (let J = 1; J <= 40; J++) {
  const w = M.word(theta, 0, J), x = M.truncation(theta, J);
  assert.equal(x.M, w.reduce((a, b) => a + b, 0));
  assert.ok(M.follows(x.value, w));
  const stop = M.stoppingTime(x.value, 100000);
  assert.ok(stop !== null && stop > J + x.M, `stopping time ${stop} of ${x.value}`);
  let n = x.value, steps = 0;
  while (n !== 1n && steps < 100000) { n = n % 2n === 0n ? n / 2n : 3n * n + 1n; steps++; }
  assert.equal(n, 1n);
}
// 3c. θ = 1 is the 2-adic integer −1, θ = 3/2 is −5; their shadows are 2^k − 1 and 2^k − 5.
for (let J = 1; J <= 40; J++) {
  const a = M.truncation(1, J), b = M.truncation(1.5, J);
  assert.equal(a.value, (1n << BigInt(a.M + 1)) - 1n);
  if (J > 1) assert.equal(b.value, (1n << BigInt(b.M + 1)) - 5n);
}
assert.deepEqual([1, 2, 3, 4, 5].map(J => Number(M.truncation(1.5, J).value)), [3, 11, 27, 123, 251]);
assert.deepEqual([1, 2, 3, 4, 5].map(J => Number(M.truncation(M.LOG2_3, J).value)), [3, 11, 27, 123, 251]);
assert.equal(M.stoppingTime(27n, 1000), 96);
// 3d. Laps: exact replay, consecutive laps are consecutive blocks, values stay in the exact range.
let maxQ = 0;
for (const theta of [1, 1.3, 1.5, M.LOG2_3]) for (const k of [0, 1, 2, 50, 1000, 100000]) {
  const lap = M.lap(theta, k);
  assert.ok(M.follows(lap.shadow, lap.halvings));
  assert.equal(lap.values.length, 1 + lap.halvings.length + lap.M);
  assert.equal(lap.firstBlock, k * M.LAP_BLOCKS + 1);
  assert.deepEqual(lap.halvings, M.word(theta, k * M.LAP_BLOCKS, M.LAP_BLOCKS));
  // every performed odd step has v = a_j ∈ {1, 2}; the last value only closes the lap
  lap.values.slice(0, -1).filter(n => n % 2 === 1).forEach((n, j) => { const d = M.oddData(n); assert.equal(d.v, lap.halvings[j]); maxQ = Math.max(maxQ, d.q); });
}
assert.ok(maxQ < 1);       // observed on these laps only; not a theorem
assert.throws(() => M.word(1.6, 0, 4)); assert.throws(() => M.oddData(4)); assert.throws(() => M.orbit(1));

// 3e. Klein frame: one turn reverses the frame, two turns restore it; (sin v, sin 2v) is the figure-8 bottle.
for (const U of [0, 0.7, 2.9, 5.5]) for (const [p, q] of [[1, 0], [0.3, -2], [-1.7, 0.4]]) {
  const k = M.kleinPoint(U, p, q, 7.5, 0.6), turn = M.kleinPoint(U + 2 * Math.PI, -p, -q, 7.5, 0.6), two = M.kleinPoint(U + 4 * Math.PI, p, q, 7.5, 0.6);
  for (let i = 0; i < 3; i++) { near(k[i], turn[i], 1e-12); near(k[i], two[i], 1e-12); }
}
for (const v of [0.4, 1.9, 4.4]) {             // K(u + 2π, v) = K(u, −v): the gluing of the Klein bottle
  const a = M.kleinPoint(1.1 + 2 * Math.PI, Math.sin(v), Math.sin(2 * v), 3, 1), b = M.kleinPoint(1.1, Math.sin(-v), Math.sin(-2 * v), 3, 1);
  for (let i = 0; i < 3; i++) near(a[i], b[i], 1e-12);
}
// 3f. Heights: bounded, and equal on both sides of every lap seam, so the flight is seamless on the bottle.
for (const theta of [1, 1.3, 1.5, M.LOG2_3]) for (let k = 0; k < 60; k++) {
  const a = M.lap(theta, k), b = M.lap(theta, k + 1);
  assert.equal(a.heights.length, a.values.length);
  assert.ok(a.heights.every(h => h > -1e-9 && h < 1 + M.LOG2_3));
  near(a.heights.at(-1), b.heights[0], 1e-9);
}

// 4. Parent page and lazy panel.
const parent = read('zeta-branching.html');
assert.ok(parent.indexOf('id="zb-complementary-panel"') < parent.indexOf('id="zb-flight-panel"'));
assert.ok(parent.indexOf('id="zb-flight-panel"') < parent.indexOf('id="zb-branch-panel"'));
assert.ok(!parent.includes('src="zeta-collatz-flight-3d.html"'));
const panel = { open: true, addEventListener(k, f) { this.toggle = f; } };
const host = { firstElementChild: null, append(x) { this.firstElementChild = x; }, replaceChildren() { this.firstElementChild = null; } };
let frames = 0, observer = null;
vm.runInNewContext(read('zeta-shared-flight-panel.js'), {
  IntersectionObserver: class { constructor(f) { observer = f; } observe() {} },
  document: { getElementById: id => id === 'zb-flight-panel' ? panel : host, createElement() { frames++; return { style: {}, attrs: {}, setAttribute(k, v) { this.attrs[k] = v; } }; } }
});
assert.equal(frames, 0);                                  // nothing is fetched before the panel is near
observer([{ isIntersecting: true }]);
assert.equal(frames, 1); assert.equal(host.firstElementChild.src, 'zeta-collatz-flight-3d.html#klein');
assert.equal(host.firstElementChild.attrs.sandbox, 'allow-scripts');
panel.open = false; panel.toggle(); assert.equal(host.firstElementChild, null);
panel.open = true; panel.toggle(); assert.equal(frames, 2);

// 5. The lab page is self-hosted, and its code runs under a Three.js/DOM double.
const child = read('zeta-collatz-flight-3d.html'), js = read('zeta-collatz-flight-3d.js'), css = read('zeta-collatz-flight-3d.css');
assert.doesNotMatch(child, /https?:\/\//);
assert.match(child, /Helium · Astra · Fable — Zolton/); assert.match(parent, /Helium · Astra · Fable — Zolton/);
assert.match(child, /Fold \(4a³\+27b²=0\)/); assert.doesNotMatch(child, /Cusp \(4a³/); // discriminant crossings are folds
assert.match(child, /script-src 'self'/); assert.match(child, /vendor\/three-r146\.min\.js/);
for (const m of child.matchAll(/class="([^"]+)"/g)) for (const c of m[1].split(/\s+/)) {
  if (/^(view-btn|mode-btn|theta-btn|preset-btn|hidden|glass-panel|panel-scroll|font-mono-tech|accent-(teal|orange|amber|crimson))$/.test(c)) continue;
  assert.ok(css.includes('.' + c.replace(/[^\w-]/g, ch => '\\' + ch)), 'missing utility ' + c);
}
const noop = () => {};
class Node {
  constructor() { this.events = {}; this.style = {}; this.textContent = ''; this.value = ''; this.dataset = {}; this.clientWidth = 800; this.clientHeight = 600; this.className = ''; this.checked = true; this.hidden = true;
    this.classList = { remove: () => { this.hidden = false; }, toggle: (c, force) => (this.hidden = force === undefined ? !this.hidden : force) }; }
  addEventListener(k, f) { this.events[k] = f; }
  setAttribute() {} appendChild() {} append() {} replaceChildren() {}
}
const nodes = {};
for (const [, id] of child.matchAll(/\bid="([^"]+)"/g)) nodes[id] = new Node();
const groups = { '.view-btn': ['line', 'klein'].map(view => Object.assign(new Node(), { dataset: { view } })), '.mode-btn': ['stop', 'relay', 'never'].map(mode => Object.assign(new Node(), { dataset: { mode } })), '.theta-btn': ['1', '1.5', 'max'].map(theta => Object.assign(new Node(), { dataset: { theta } })), '.preset-btn': ['27', '97'].map(n0 => Object.assign(new Node(), { dataset: { n0 } })) };
const geometries = [];
const vec = () => ({ set(...v) { v.forEach(x => assert.ok(Number.isFinite(x))); } });
class Geometry { constructor() { this.attributes = {}; geometries.push(this); } setAttribute(k, v) { this.attributes[k] = v; } setDrawRange(s, n) { this.drawRange = [s, n]; } rotateX() {} }
class Attr { constructor(array) { this.array = array; } }
class Obj { constructor(geometry) { this.geometry = geometry; this.position = vec(); this.scale = vec(); this.rotation = { y: 0 }; this.target = vec(); this.visible = true; } add() {} updateProjectionMatrix() {} update() {} }
class Color { constructor() { this.r = 0.1; this.g = 0.2; this.b = 0.3; } copy() { return this; } lerp() { return this; } }
class Renderer { constructor() { this.domElement = {}; } setPixelRatio() {} setSize() {} render() {} }
let delta = 0.05;
const three = { Scene: Obj, Fog: Obj, PerspectiveCamera: Obj, WebGLRenderer: Renderer, OrbitControls: Obj, AmbientLight: Obj, DirectionalLight: Obj, GridHelper: Obj, BufferGeometry: Geometry, BufferAttribute: Attr, LineSegments: Obj, LineBasicMaterial: Obj, Line: Obj, Group: Obj, Mesh: Obj, MeshStandardMaterial: Obj, MeshBasicMaterial: Obj, OctahedronGeometry: Geometry, SphereGeometry: Geometry, CylinderGeometry: Geometry, TorusGeometry: Geometry, Color, Clock: class { getDelta() { return delta; } } };
let queue = [];
const win = { THREE: three, NeverStopFlight: M, devicePixelRatio: 1, console, performance: { now: () => 0 }, requestAnimationFrame: f => queue.push(f), events: {}, addEventListener(k, f) { this.events[k] = f; },
  document: { getElementById: id => nodes[id], querySelectorAll: s => groups[s] || [], createElement: () => new Node() } };
win.window = win;
vm.runInNewContext(js, win);
win.events.load();
assert.equal(nodes['webgl-fallback'].hidden, true);
const tick = (n = 1) => { for (let i = 0; i < n; i++) { const q = queue; queue = []; q.forEach(f => f()); } };
const finite = () => { for (const g of geometries) for (const a of Object.values(g.attributes)) assert.ok(Array.from(a.array).every(Number.isFinite)); };
tick(3); assert.equal(nodes['val-orbit-len'].textContent, '111 steps'); assert.equal(nodes['stat-step'].textContent.split('/')[1], '111'); finite();
// ordinary flight replays on the same window
nodes['slider-speed'].events.input({ target: { value: '4.0' } });
tick(70); assert.ok(Number(nodes['stat-t'].textContent) < 48);
// never-stopping flight: laps follow one another and t keeps growing
groups['.mode-btn'][2].events.click();
assert.match(nodes['stat-lift'].textContent, /^blocks 1–22 · shown mod 2\^35$/);
assert.equal(nodes['stat-max-q'].textContent, '0.601');
tick(70 * 6); finite();
assert.ok(Number(nodes['stat-t'].textContent) > 5 * 48); assert.match(nodes['val-orbit-len'].textContent, /lap [67]$/);
assert.ok(Number(nodes['stat-step'].textContent) > 5 * 56);
groups['.theta-btn'][1].events.click(); tick(2);
assert.equal(nodes['hud-n0'].textContent, 'N(θ = 1.500)'); assert.equal(nodes['stat-max-q'].textContent, '0.507'); // lap endpoint excluded assert.ok(Number(nodes['stat-t'].textContent) < 48);
nodes['btn-flight-reset'].events.click(); tick(1); assert.equal(nodes['stat-collatz-n'].textContent, String(2 ** 34 - 5));
// relay: the next seed takes off
groups['.mode-btn'][1].events.click(); tick(70 * 3); finite();
assert.match(nodes['stat-lift'].textContent, /^relay · seed (29|30|31) lands on 1/);
// pause holds the flight
nodes['btn-flight-play'].events.click({ target: nodes['btn-flight-play'] }); tick(1);
const held = nodes['stat-t'].textContent; tick(5); assert.equal(nodes['stat-t'].textContent, held);
// exact threshold and a lower one
nodes['slider-q-thresh'].events.input({ target: { value: '0.40' } }); assert.ok(Number(nodes['stat-spike-count'].textContent) > 0);
// Klein bottle view: every buffer stays finite, laps leave a ghost, and a lap seam does not move the traveller
nodes['btn-flight-play'].events.click({ target: nodes['btn-flight-play'] });
groups['.mode-btn'][2].events.click(); groups['.view-btn'][1].events.click();
assert.match(nodes['view-note'].textContent, /Klein bottle/);
tick(70 * 3); finite();
assert.ok(geometries.some(g => g.drawRange && g.drawRange[1] === 360));          // ghost of the previous lap
assert.ok(Number(nodes['stat-t'].textContent) > 96);
{ // rendered seam: the ghost of the lap just flown ends where the current lap starts, for ζ and for the flight
  const arrays = len => geometries.map(g => g.attributes.position).filter(a => a && a.array.length === len);
  const [zNow, , zGhost] = arrays(360 * 3), [fGhost, fNow] = arrays(512 * 3);
  const ghostLen = geometries.find(g => g.attributes.position === fGhost).drawRange[1];
  for (let c = 0; c < 3; c++) {
    near(zGhost.array[359 * 3 + c], zNow.array[c], 1e-4);
    near(fGhost.array[(ghostLen - 1) * 3 + c], fNow.array[c], 1e-4);
  }
  assert.ok(Math.hypot(zNow.array[0], zNow.array[2]) > 3);     // on the bottle, not at the origin
}
groups['.view-btn'][0].events.click(); tick(3); finite();
// the #klein address opens straight on the bottle with the never-stopping flight
const hashed = { ...win, location: { hash: '#klein' }, events: {}, addEventListener(k, f) { this.events[k] = f; } }; hashed.window = hashed;
vm.runInNewContext(js, hashed); hashed.events.load();
assert.match(nodes['stat-lift'].textContent, /^blocks 1–22/); assert.match(nodes['view-note'].textContent, /Klein bottle/);
// missing renderer shows the fallback
const bare = { ...win, THREE: undefined, events: {}, addEventListener(k, f) { this.events[k] = f; }, console: { error: noop } }; bare.window = bare;
vm.runInNewContext(js, bare); bare.events.load(); assert.equal(nodes['webgl-fallback'].hidden, false);
console.log(`PASS: zeta against mpmath and the repository evaluator, ${odd} exact odd steps, never-stopping truncations J ≤ 40 for four slopes, laps, lazy panel, and simulated 3D playback in all three flight modes.`);
