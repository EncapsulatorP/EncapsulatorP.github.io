/* The Banquet after Conquest (view 16): the dinner sphere of the Collatz delay atlas beside the Burgers vortex.
   Name and comparison by Zolton; maths between MATH-BEGIN and MATH-END is checked by verify_banquet_after_conquest.cjs.
   Local sources only; pauses when hidden. */
(function () {
'use strict';
/*MATH-BEGIN*/
const MAPS = { '3+1': { q: 3, c: 1, name: '3n + 1' }, '3-1': { q: 3, c: -1, name: '3n − 1' }, '5+1': { q: 5, c: 1, name: '5n + 1' } };
// Shortcut rule: (q·x + c)/2 on odd x. Standard rule: q·x + c on odd x. Both halve an even x.
const mapStep = (x, q, c, rule) => (x % 2 ? (rule === 'standard' ? q * x + c : (q * x + c) / 2) : x / 2);
// Cycles met by seeds 1..N (orbits that pass `bound` first are counted as escaped).
function findCycles(q, c, N, rule, bound = 1e12, maxSteps = 5000) {
  const cycles = new Map(); let escaped = 0;
  for (let n = 1; n <= N; n++) {
    let x = n, t = 0; const seen = new Set();
    while (!seen.has(x) && x <= bound && t++ < maxSteps) { seen.add(x); x = mapStep(x, q, c, rule); }
    if (!seen.has(x)) { escaped++; continue; }
    const cyc = [x]; for (let y = mapStep(x, q, c, rule); y !== x; y = mapStep(y, q, c, rule)) cyc.push(y);
    const min = Math.min(...cyc); if (!cycles.has(min)) cycles.set(min, { min, members: cyc, seeds: 0 }); cycles.get(min).seeds++;
  }
  return { cycles: [...cycles.values()].sort((a, b) => a.min - b.min), escaped };
}
// Arrival step of every seed 2..N: the first step at which the orbit stands on a cycle (the table), or null if it passes 10^12.
function arrivals(q, c, N, rule) {
  const found = findCycles(q, c, N, rule), table = new Map(); found.cycles.forEach((cy, i) => cy.members.forEach(m => table.set(m, i)));
  const rows = []; let last = null, sum = 0, seated = 0;
  for (let n = 2; n <= N; n++) {
    let x = n, t = 0; while (!table.has(x) && x <= 1e12 && t < 5000) { x = mapStep(x, q, c, rule); t++; }
    const ok = table.has(x); rows.push({ n, step: ok ? t : null, table: ok ? table.get(x) : -1 });
    if (ok) { seated++; sum += t; if (!last || t > last.step) last = { n, step: t }; }
  }
  return { rows, cycles: found.cycles, seated, skipped: rows.length - seated, last, mean: seated ? sum / seated : 0 };
}
// Recamán walk driven by the orbit, as in view 15. Two placements:
//  sphere: Riemann sphere, height tanh(σ(log2 x − μ)), longitude 2πω·u, with u = r/B;
//  top:    Hopf view of the delay pair (t, t + τ): height tanh(σ(log2 x_t − log2 x_{t+τ})), longitude 2πω(u_t − u_{t+τ}).
// Shell radius 1 ± δ by the visit bit in both.
const SHAPES = { sphere: { rule: 'shortcut', sigma: 0.42, omega: 2, mu: 4.43, delta: 0.11, tau: 0, steps: 120 }, top: { rule: 'standard', sigma: 1.02, omega: 2, mu: 0, delta: 0.24, tau: 5, steps: 190 }, top13: { rule: 'standard', sigma: 1.02, omega: 2, mu: 0, delta: 0.24, tau: 13, steps: 190 } };
function guestPath(seed, q, c, steps, P) {
  let x = seed, r = 0, B = 0; const visited = new Set([0]), raw = [];
  for (let t = 0; t <= steps + P.tau; t++) {
    const u = t === 0 ? 0 : r / B, cand = r - x, v = (cand >= 0 && visited.has(cand)) ? 1 : 0, nextR = (cand >= 0 && !v) ? cand : r + x;
    raw.push([Math.log2(Math.max(1, x)), u, v, x]);
    visited.add(nextR); B += x; r = nextR; x = x > 2 ** 50 ? x : mapStep(x, q, c, P.rule);
  }
  const pts = [];
  for (let t = 0; t <= steps; t++) {
    const a = raw[t], b = raw[t + P.tau], h = Math.tanh(P.sigma * (P.tau ? a[0] - b[0] : a[0] - P.mu)), rad = Math.sqrt(Math.max(0, 1 - h * h)), ang = 2 * Math.PI * P.omega * (P.tau ? a[1] - b[1] : a[1]), R = 1 + P.delta * (2 * a[2] - 1);
    pts.push([R * rad * Math.cos(ang), R * h, R * rad * Math.sin(ang), a[3]]);
  }
  return pts;
}
// Heights of the rings on which seated guests sit: one per cycle member (sphere) or per member and its partner τ steps on (top).
function tableHeights(members, P) { return members.map((m, i) => Math.tanh(P.sigma * (P.tau ? Math.log2(m) - Math.log2(members[(i + P.tau) % members.length]) : Math.log2(m) - P.mu))); }
// Burgers vortex: u_r = −αr/2, u_z = αz, u_θ = Γ/(2πr)·(1 − exp(−r²/rc²)), rc² = 4ν/α.
// It is an exact steady solution of the Navier–Stokes equations.
function burgers(alpha, nu, gamma) {
  const rc2 = 4 * nu / alpha, uTheta = r => gamma / (2 * Math.PI * r) * (1 - Math.exp(-r * r / rc2)), omega = r => gamma / (Math.PI * rc2) * Math.exp(-r * r / rc2);
  // steady vorticity balance ν(ω'' + ω'/r) + (α/2)·r·ω' + α·ω, which is 0 for this ω
  const residual = r => { const w = omega(r), w1 = -2 * r / rc2 * w, w2 = (-2 / rc2 + 4 * r * r / (rc2 * rc2)) * w; return nu * (w2 + w1 / r) + alpha / 2 * r * w1 + alpha * w; };
  // exact path: r(t) = r0·e^(−αt/2), z(t) = z0·e^(αt); the angle is integrated along the way
  const path = (r0, th0, z0, T, n) => { const pts = []; let th = th0; const dt = T / n; for (let i = 0; i <= n; i++) { const t = i * dt, r = r0 * Math.exp(-alpha * t / 2), z = z0 * Math.exp(alpha * t); pts.push([r * Math.cos(th), z, r * Math.sin(th), r, z]); const rm = r0 * Math.exp(-alpha * (t + dt / 2) / 2); th += uTheta(rm) / rm * dt; } return pts; };
  return { rc: Math.sqrt(rc2), uTheta, omega, residual, path, strain: [-alpha / 2, -alpha / 2, alpha] };
}
/*MATH-END*/

const $ = id => document.getElementById(id), canvas = $('bqCanvas'), ctx = canvas.getContext('2d'), stage = $('bqStage'), lab = $('bq-lab');
const embedded = window.parent !== window; if (embedded) document.documentElement.classList.add('ix-embedded');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const C = { blue: [40, 76, 173], sky: [47, 143, 216], violet: [108, 70, 196], amber: [238, 154, 18], pink: [224, 69, 127], navy: [24, 36, 58], ink: '#18243a', mut: '#525c74', line: '#dde2ef', grid: 'rgba(100,116,139,0.22)' };
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`, hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join(''), TABLE_COLORS = [C.sky, C.amber, C.violet];
let P = SHAPES.sphere, STEPS = P.steps;
const state = { view: 'both', map: '3+1', shape: 'sphere', N: 512, t: 0, playing: !reduceMotion, alpha: 1, nu: 0.02, gamma: 6, yaw: -0.5, pitch: 0.28, zoom: 1, dragging: false, last: 0, dirty: true, arr: null, paths: [], lines: [], flow: null, clock: 0 };
const fmt = v => v.toLocaleString('en-US');

function rebuildGuests() {
  const M = MAPS[state.map]; P = SHAPES[state.shape]; STEPS = P.steps; $('sliderT').max = STEPS; state.arr = arrivals(M.q, M.c, state.N, P.rule);
  state.paths = state.arr.rows.map(r => guestPath(r.n, M.q, M.c, STEPS, P));
  const last = state.arr.last, hist = new Array(STEPS + 1).fill(0); state.arr.rows.forEach(r => { if (r.step !== null) hist[Math.min(STEPS, r.step)]++; }); state.hist = hist;
  $('guestBody').innerHTML = state.arr.cycles.map((cy, i) => `<tr><td><i class="sw" style="background:${hex(TABLE_COLORS[i % 3])}"></i>table ${i + 1}</td><td>${cy.members.length <= 6 ? cy.members.join(' → ') : cy.members.slice(0, 5).join(' → ') + ' → … (' + cy.members.length + ' steps)'}</td><td>${fmt(state.arr.rows.filter(r => r.table === i).length)}</td></tr>`).join('')
    + `<tr><td><i class="sw" style="background:${hex(C.pink)}"></i>skipped</td><td>pass 10¹² before any table</td><td>${fmt(state.arr.skipped)}</td></tr>`;
  $('statLast').textContent = last ? `seed ${last.n} at step ${last.step}` : '—'; $('statMean').textContent = state.arr.seated ? state.arr.mean.toFixed(1) : '—';
  const L = Math.log2(M.q), std = P.rule === 'standard', up = std ? L : L - 1, net = std ? (L - 2) / 3 : (L - 2) / 2; $('rateMap').innerHTML = `<td>${M.name}, ${std ? 'Standard' : 'Shortcut'} rule</td><td>−1 (even step)</td><td>+${up.toFixed(3)} (odd step)</td><td>${(net >= 0 ? '+' : '') + net.toFixed(4)}</td>`;
  updateClock(); state.dirty = true;
}
function rebuildFlow() {
  const F = burgers(state.alpha, state.nu, state.gamma); state.flow = F; state.lines = [];
  for (let k = 0; k < 28; k++) for (const sgn of [1, -1]) state.lines.push(F.path(1.25, 2 * Math.PI * k / 28 + (sgn > 0 ? 0 : 0.11), sgn * 0.012 * (1 + (k % 4) * 0.6), 5.2 / state.alpha, 220));
  $('statCore').textContent = F.rc.toFixed(3); $('statRes').textContent = Math.max(...[0.1, 0.3, 0.6, 1].map(r => Math.abs(F.residual(r)))).toExponential(1);
  $('rateFlow').innerHTML = `<td>Burgers vortex</td><td>${(-state.alpha / 2).toFixed(2)}, ${(-state.alpha / 2).toFixed(2)} (inward)</td><td>+${state.alpha.toFixed(2)} (axial)</td><td>0 (sum of the three)</td>`;
  state.dirty = true;
}
function updateClock() {
  const t = Math.floor(state.t), seated = state.arr.rows.filter(r => r.step !== null && r.step <= t).length;
  $('valT').textContent = t; $('statSeated').textContent = `${fmt(seated)} of ${fmt(state.arr.rows.length)}`; $('sliderT').value = t;
  $('banner').textContent = state.arr.skipped === 0 && seated === state.arr.rows.length ? `Everyone is at the table (step ${state.arr.last.step}).` : state.arr.skipped && t >= STEPS ? `${fmt(state.arr.skipped)} guests are still travelling outward.` : '';
}

let cam = null;
const project = (x, y, z) => { const x1 = x * cam.cY - z * cam.sY, z1 = x * cam.sY + z * cam.cY, y2 = y * cam.cP - z1 * cam.sP, z2 = y * cam.sP + z1 * cam.cP, p = 3.6 / (3.6 + z2); return { sx: cam.cx + x1 * cam.R * p, sy: cam.cy - y2 * cam.R * p, z: z2 }; };
const setCam = (cx, cy, R) => { cam = { cY: Math.cos(state.yaw), sY: Math.sin(state.yaw), cP: Math.cos(state.pitch), sP: Math.sin(state.pitch), R: R * state.zoom, cx, cy }; };
function ring(y, r, style, width) { ctx.strokeStyle = style; ctx.lineWidth = width; ctx.beginPath(); for (let s = 0; s <= 64; s++) { const a = s / 64 * Math.PI * 2, p = project(r * Math.cos(a), y, r * Math.sin(a)); if (s) ctx.lineTo(p.sx, p.sy); else ctx.moveTo(p.sx, p.sy); } ctx.stroke(); }
function drawSphere(x0, y0, w, h) {
  setCam(x0 + w / 2, y0 + h * 0.52, Math.min(w, h) * 0.36);
  const c0 = project(0, 0, 0); ctx.strokeStyle = C.grid; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(c0.sx, c0.sy, cam.R, 0, Math.PI * 2); ctx.stroke();
  const t = Math.floor(state.t), f = state.t - t, stride = Math.max(1, Math.round(state.N / 128));
  ctx.lineWidth = P.tau ? 0.6 : 1; ctx.strokeStyle = rgba(C.blue, P.tau ? 0.05 : 0.13);
  for (let i = 0; i < state.paths.length; i += stride) { const pts = state.paths[i]; ctx.beginPath(); for (let k = 0; k <= Math.min(t, P.tau ? 64 : 46); k++) { const p = project(pts[k][0], pts[k][1], pts[k][2]); if (k) ctx.lineTo(p.sx, p.sy); else ctx.moveTo(p.sx, p.sy); } ctx.stroke(); }
  // the table: the latitude band of the cycles
  state.arr.cycles.forEach((cy, i) => { const hs = tableHeights(cy.members, P), lo = Math.min(...hs), hi = Math.max(...hs); for (const hgt of lo === hi ? [lo] : [lo, hi]) ring(hgt, Math.sqrt(1 - hgt * hgt), rgba(TABLE_COLORS[i % 3], 0.9), 2); });
  state.arr.rows.forEach((r, i) => {
    const pts = state.paths[i], a = pts[Math.min(STEPS, t)], b = pts[Math.min(STEPS, t + 1)], p = project(a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1]), a[2] + f * (b[2] - a[2]));
    const seated = r.step !== null && r.step <= t; ctx.fillStyle = seated ? rgba(TABLE_COLORS[r.table % 3], 0.85) : r.step === null ? rgba(C.pink, 0.8) : rgba(C.navy, 0.55);
    ctx.fillRect(p.sx - 1.3, p.sy - 1.3, 2.6, 2.6);
  });
  ctx.font = '700 11px ui-monospace, monospace'; ctx.fillStyle = C.ink; ctx.fillText((P.tau ? 'Dinner spinning top · ' : 'Dinner sphere · ') + MAPS[state.map].name + (P.tau ? ', Standard rule, lag ' + P.tau : ''), x0 + 12, y0 + 18);
  ctx.font = '600 10px ui-monospace, monospace'; ctx.fillStyle = C.mut; ctx.fillText(P.tau ? `height tanh(σ(log₂x(t) − log₂x(t+${P.tau}))) · two cones on a shared rim` : 'height tanh(σ(log₂x − μ)) · halving spirals down, odd steps jump up', x0 + 12, y0 + 33);
}
function drawVortex(x0, y0, w, h) {
  setCam(x0 + w / 2, y0 + h * 0.52, Math.min(w, h) * 0.3);
  const F = state.flow; for (const y of [-1.2, 0, 1.2]) ring(y, F.rc, rgba(C.amber, 0.9), y === 0 ? 2 : 1.2);
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, p = project(F.rc * Math.cos(a), -1.2, F.rc * Math.sin(a)), q = project(F.rc * Math.cos(a), 1.2, F.rc * Math.sin(a)); ctx.strokeStyle = rgba(C.amber, 0.35); ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.sx, p.sy); ctx.lineTo(q.sx, q.sy); ctx.stroke(); }
  ring(0, 1.25, C.grid, 1);
  const phase = (state.clock * 0.16) % 1;
  state.lines.forEach((pts, i) => {
    ctx.strokeStyle = rgba(i % 2 ? C.sky : C.blue, 0.42); ctx.lineWidth = 1.1; ctx.beginPath(); let started = false;
    for (const q of pts) { if (Math.abs(q[1]) > 1.35) break; const p = project(q[0], q[1], q[2]); if (started) ctx.lineTo(p.sx, p.sy); else { ctx.moveTo(p.sx, p.sy); started = true; } } ctx.stroke();
    const q = pts[Math.floor(((phase + i * 0.037) % 1) * (pts.length - 1))]; if (Math.abs(q[1]) <= 1.35) { const p = project(q[0], q[1], q[2]); ctx.fillStyle = hex(q[3] < F.rc ? C.amber : C.navy); ctx.beginPath(); ctx.arc(p.sx, p.sy, 2.4, 0, Math.PI * 2); ctx.fill(); }
  });
  ctx.font = '700 11px ui-monospace, monospace'; ctx.fillStyle = C.ink; ctx.fillText('Burgers vortex · exact steady Navier–Stokes flow', x0 + 12, y0 + 18);
  ctx.font = '600 10px ui-monospace, monospace'; ctx.fillStyle = C.mut; ctx.fillText('inward spiral −αr/2 · axial stretching αz · core radius √(4ν/α) in amber', x0 + 12, y0 + 33);
}
function drawSchedule(w, h) {
  const L = 56, R = 24, T = 44, B = 46, W = w - L - R, H = h - T - B, max = Math.max(1, ...state.hist), xOf = s => L + s / STEPS * W;
  ctx.strokeStyle = C.line; ctx.strokeRect(L, T, W, H); ctx.font = '600 10px ui-monospace, monospace';
  let cum = 0; ctx.fillStyle = rgba(C.sky, 0.75); state.hist.forEach((v, s) => { ctx.fillRect(xOf(s), T + H - v / max * H, Math.max(1, W / STEPS - 1), v / max * H); });
  ctx.strokeStyle = hex(C.violet); ctx.lineWidth = 2; ctx.beginPath(); state.hist.forEach((v, s) => { cum += v; const y = T + H - cum / state.arr.rows.length * H; if (s) ctx.lineTo(xOf(s) + W / STEPS / 2, y); else ctx.moveTo(xOf(s), y); }); ctx.stroke();
  ctx.strokeStyle = C.ink; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(xOf(state.t), T); ctx.lineTo(xOf(state.t), T + H); ctx.stroke();
  ctx.fillStyle = C.mut; for (let s = 0; s <= STEPS; s += 20) ctx.fillText('step ' + s, xOf(s) - 14, T + H + 16);
  ctx.fillText(`bars: guests arriving at each step (tallest ${max}) · violet: share seated so far · ${MAPS[state.map].name}, seeds 2..${state.N}`, L, T - 12);
  if (state.arr.last) { ctx.fillStyle = hex(C.pink); const x = xOf(Math.min(STEPS, state.arr.last.step)); ctx.fillRect(x - 1, T, 2, H); ctx.fillText(`last guest: ${state.arr.last.n}`, Math.min(x + 6, L + W - 110), T + 14); }
}
function render() {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
  if (state.view === 'schedule') drawSchedule(w, h);
  else if (state.view === 'sphere') drawSphere(0, 0, w, h); else if (state.view === 'vortex') drawVortex(0, 0, w, h);
  else if (w > h * 1.15) { for (const [fn, x0] of [[drawSphere, 0], [drawVortex, w / 2]]) { ctx.save(); ctx.beginPath(); ctx.rect(x0, 0, w / 2, h); ctx.clip(); fn(x0, 0, w / 2, h); ctx.restore(); } ctx.strokeStyle = C.line; ctx.beginPath(); ctx.moveTo(w / 2, 10); ctx.lineTo(w / 2, h - 10); ctx.stroke(); }
  else { drawSphere(0, 0, w, h / 2); drawVortex(0, h / 2, w, h / 2); }
}
function resize() { const r = stage.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.max(1, Math.floor(r.width * dpr)); canvas.height = Math.max(1, Math.floor(r.height * dpr)); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); state.dirty = true; }

let remoteActive = !embedded, inView = true, raf = 0; const active = () => remoteActive && inView && !document.hidden;
function wake() { if (active() && !raf) { state.last = 0; raf = requestAnimationFrame(frame); } }
function frame(ts) {
  raf = 0; if (!active()) return; const dt = state.last ? Math.min(0.05, (ts - state.last) / 1000) : 0; state.last = ts;
  if (state.playing) { state.clock += dt; if (!state.dragging && state.view !== 'schedule') state.yaw += dt * 0.18; state.t += dt * (P.tau ? 9 : 6); if (state.t >= STEPS + 12) state.t = 0; updateClock(); state.dirty = true; }
  if (state.dirty) { render(); state.dirty = false; } raf = requestAnimationFrame(frame);
}
const group = (attr, fn) => document.querySelectorAll(`[data-${attr}]`).forEach(b => b.addEventListener('click', () => { document.querySelectorAll(`[data-${attr}]`).forEach(x => x.classList.toggle('on', x === b)); fn(b.dataset[attr]); state.dirty = true; }));
group('view', v => { state.view = v; }); group('shape', v => { state.shape = v; state.t = 0; rebuildGuests(); }); group('map', v => { state.map = v; state.t = 0; rebuildGuests(); }); group('n', v => { state.N = +v; state.t = 0; rebuildGuests(); });
$('btnPlay').addEventListener('click', e => { state.playing = !state.playing; e.target.classList.toggle('on', state.playing); e.target.textContent = state.playing ? '❚❚ Running' : '▶ Run'; });
$('btnReset').addEventListener('click', () => { state.t = 0; state.yaw = -0.5; state.pitch = 0.28; state.zoom = 1; updateClock(); state.dirty = true; });
$('sliderT').addEventListener('input', e => { state.t = +e.target.value; updateClock(); state.dirty = true; });
for (const [id, key, digits] of [['sliderAlpha', 'alpha', 2], ['sliderNu', 'nu', 3], ['sliderGamma', 'gamma', 1]]) $(id).addEventListener('input', e => { state[key] = +e.target.value; $(id.replace('slider', 'val')).textContent = state[key].toFixed(digits); rebuildFlow(); });
let px = 0, py = 0;
canvas.addEventListener('pointerdown', e => { canvas.setPointerCapture(e.pointerId); state.dragging = true; px = e.clientX; py = e.clientY; });
canvas.addEventListener('pointermove', e => { if (!state.dragging) return; state.yaw += (e.clientX - px) * 0.008; state.pitch = Math.max(-1.42, Math.min(1.42, state.pitch + (e.clientY - py) * 0.008)); px = e.clientX; py = e.clientY; state.dirty = true; });
const drop = () => { state.dragging = false; }; canvas.addEventListener('pointerup', drop); canvas.addEventListener('pointercancel', drop);
canvas.addEventListener('wheel', e => { if (state.view === 'schedule') return; e.preventDefault(); state.zoom = Math.max(0.5, Math.min(2.6, state.zoom * (e.deltaY < 0 ? 1.08 : 0.92))); state.dirty = true; }, { passive: false });
new ResizeObserver(resize).observe(stage); document.addEventListener('visibilitychange', wake);
if ('IntersectionObserver' in window) new IntersectionObserver(e => { inView = e[0].isIntersecting; wake(); }, { rootMargin: '120px 0px' }).observe(lab);
window.addEventListener('message', event => {
  if (event.source !== window.parent || event.origin !== location.origin || !event.data) return;
  if (event.data.type === 'atlas-interactive-visibility') { remoteActive = event.data.active === true; wake(); }
  if (event.data.type === 'atlas-interactive-viewport' && Number.isFinite(event.data.height)) document.documentElement.style.setProperty('--ix-fit', Math.round(event.data.height) + 'px');
});
if (embedded) { const announce = () => window.parent.postMessage({ type: 'atlas-interactive-size', height: Math.ceil(document.body.getBoundingClientRect().height) + 2 }, location.origin); new ResizeObserver(announce).observe(document.body); window.addEventListener('load', announce); window.parent.postMessage({ type: 'atlas-interactive-ready' }, location.origin); }
window.addEventListener('pageshow', () => { if (!embedded) { remoteActive = true; wake(); } else window.parent.postMessage({ type: 'atlas-interactive-ready' }, location.origin); });
$('btnPlay').classList.toggle('on', state.playing); $('btnPlay').textContent = state.playing ? '❚❚ Running' : '▶ Run';
rebuildFlow(); rebuildGuests(); resize(); wake();
}());
