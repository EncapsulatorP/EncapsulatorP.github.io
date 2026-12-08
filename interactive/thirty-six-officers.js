/* Thirty-six officers, six sixth powers (view 18). The golden AME(4,6) matrix is the work of Rather, Burchardt, Bruzda,
   Rajchel-Mieldzioć, Lakshminarayan and Życzkowski (officers-data.js); the T(6,6) search figures come from the supplied
   program in sources/t66-rational-cube-search/. Maths between MATH-BEGIN and MATH-END is checked by verify_thirty_six_officers.cjs. */
(function () {
'use strict';
/*MATH-BEGIN*/
const MAG = { a: Math.sqrt(1 - 1 / Math.sqrt(5)) / 2, b: Math.sqrt(1 + 1 / Math.sqrt(5)) / 2, c: Math.SQRT1_2 };
// Dense 36 × 36 complex matrix from the sparse entries.
function buildU(entries) { const re = new Float64Array(1296), im = new Float64Array(1296); for (const [r, c, m, e] of entries) { re[r * 36 + c] = MAG[m] * Math.cos(2 * Math.PI * e / 20); im[r * 36 + c] = MAG[m] * Math.sin(2 * Math.PI * e / 20); } return { re, im }; }
// Index maps: U[6i+j][6k+l] = T[i,j,k,l]. Reshuffle: R[6i+j][6k+l] = T[i,k,j,l]. Partial transpose: Γ[6i+j][6k+l] = T[i,l,k,j].
const REARRANGE = { U: (i, j, k, l) => [6 * i + j, 6 * k + l], reshuffle: (i, j, k, l) => [6 * i + k, 6 * j + l], transpose: (i, j, k, l) => [6 * i + l, 6 * k + j] };
function rearrange(U, kind) { const re = new Float64Array(1296), im = new Float64Array(1296), f = REARRANGE[kind];
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) for (let k = 0; k < 6; k++) for (let l = 0; l < 6; l++) { const [r, c] = f(i, j, k, l), s = (6 * i + j) * 36 + 6 * k + l; re[r * 36 + c] = U.re[s]; im[r * 36 + c] = U.im[s]; } return { re, im }; }
// Largest entry of |M·M† − 1|.
function unitarityError(M) { let worst = 0; for (let r = 0; r < 36; r++) for (let s = r; s < 36; s++) { let x = 0, y = 0; for (let c = 0; c < 36; c++) { const a = M.re[r * 36 + c], b = M.im[r * 36 + c], p = M.re[s * 36 + c], q = M.im[s * 36 + c]; x += a * p + b * q; y += b * p - a * q; } worst = Math.max(worst, Math.hypot(x - (r === s ? 1 : 0), y)); } return worst; }
// Number of cards (non-zero entries) carried by each officer.
function cardCounts(entries) { const n = new Array(36).fill(0); for (const e of entries) n[e[0]]++; return n; }
// Figures of the supplied T(6,6) search (sum of six sixth powers equal to a sixth power), reproduced on 8 December 2026.
const T66 = { exactLimit: 60000, denominators: 17143, prefixes: 8755091, rejectedNextDigit: 3701138, rejectedZeroDigit: 1235678, solutions: 0, filterLimit: 730000,
  funnel: [['coprime to 7', 65252688775], ['pass mod 7⁶', 3780228], ['next digit ≠ 6', 3226951], ['zero-digit rule', 2766295]], zeroDigit: 460678, survivors: 22, smallest: [128231, 25271], literature: 730000, seven: [1141, [74, 234, 402, 474, 702, 894, 1077]] };
/*MATH-END*/

const $ = id => document.getElementById(id), canvas = $('ofCanvas'), ctx = canvas.getContext('2d'), stage = $('ofStage');
const embedded = window.parent !== window; if (embedded) document.documentElement.classList.add('ix-embedded');
const PAL = [[40, 76, 173], [108, 70, 196], [224, 69, 127], [238, 154, 18], [47, 143, 216]], REG = [[40, 76, 173], [47, 143, 216], [108, 70, 196], [224, 69, 127], [238, 154, 18], [24, 36, 58]], RANK = ['A', 'K', 'Q', 'J', '10', '9'];
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`, hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');
const phaseColor = t => { const g = ((t % 1) + 1) % 1 * PAL.length, i = Math.floor(g), u = g - i, A = PAL[i], B = PAL[(i + 1) % PAL.length]; return A.map((v, j) => Math.round(v + u * (B[j] - v))); };
const U = buildU(window.AME46_ENTRIES), MATS = { U, reshuffle: rearrange(U, 'reshuffle'), transpose: rearrange(U, 'transpose') };
const state = { view: 'matrix', kind: 'U', pick: 0 };
const fmt = v => v.toLocaleString('en-US');
function drawMatrix(w, h) {
  const M = MATS[state.kind], S = Math.min(w, h) - 56, x0 = (w - S) / 2, y0 = 40, cs = S / 36;
  for (let r = 0; r < 36; r++) for (let c = 0; c < 36; c++) { const a = M.re[r * 36 + c], b = M.im[r * 36 + c], m = Math.hypot(a, b); if (m < 1e-9) continue; ctx.fillStyle = rgba(phaseColor(Math.atan2(b, a) / (2 * Math.PI)), 0.35 + 0.9 * m); ctx.fillRect(x0 + c * cs + 0.5, y0 + r * cs + 0.5, cs - 1, cs - 1); }
  ctx.strokeStyle = '#dde2ef'; ctx.lineWidth = 1; for (let i = 0; i <= 6; i++) { ctx.beginPath(); ctx.moveTo(x0 + i * 6 * cs, y0); ctx.lineTo(x0 + i * 6 * cs, y0 + S); ctx.moveTo(x0, y0 + i * 6 * cs); ctx.lineTo(x0 + S, y0 + i * 6 * cs); ctx.stroke(); }
  if (state.kind === 'U') { ctx.strokeStyle = '#18243a'; ctx.lineWidth = 1.6; ctx.strokeRect(x0 - 1, y0 + state.pick * cs, S + 2, cs); }
  ctx.font = '700 11px ui-monospace, monospace'; ctx.fillStyle = '#18243a'; ctx.fillText({ U: 'U: rows (position i, j), columns (rank k, regiment l)', reshuffle: 'Reshuffle: rows (i, k), columns (j, l)', transpose: 'Partial transpose: rows (i, l), columns (k, j)' }[state.kind], x0, 24);
  for (let i = 0; i < PAL.length * 8; i++) { ctx.fillStyle = hex(phaseColor(i / (PAL.length * 8))); ctx.fillRect(x0 + S - 200 + i * 5, 12, 5, 10); } ctx.fillStyle = '#525c74'; ctx.font = '600 10px ui-monospace, monospace'; ctx.fillText('phase 0 → 2π', x0 + S - 290, 21);
}
function drawOfficers(w, h) {
  const S = Math.min(w, h) - 56, x0 = (w - S) / 2, y0 = 40, cs = S / 6; ctx.font = '700 11px ui-monospace, monospace'; ctx.fillStyle = '#18243a'; ctx.fillText('The 36 officers: each cell is one officer, a superposition of 3 or 4 (rank, regiment) cards', x0, 24);
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const row = 6 * i + j, cx = x0 + j * cs, cy = y0 + i * cs; ctx.strokeStyle = row === state.pick ? '#18243a' : '#dde2ef'; ctx.lineWidth = row === state.pick ? 2 : 1; ctx.strokeRect(cx + 2, cy + 2, cs - 4, cs - 4);
    const cards = []; for (let c = 0; c < 36; c++) { const m = Math.hypot(U.re[row * 36 + c], U.im[row * 36 + c]); if (m > 1e-9) cards.push([Math.floor(c / 6), c % 6, m]); }
    cards.forEach(([k, l, m], q) => { const px = cx + 8 + (q % 2) * (cs - 12) / 2, py = cy + 8 + Math.floor(q / 2) * (cs - 12) / 2, size = Math.max(9, Math.min(cs / 3.4, 12 + 16 * m)); ctx.fillStyle = hex(REG[l]); ctx.font = `700 ${size}px ui-monospace, monospace`; ctx.fillText(RANK[k], px, py + size); ctx.beginPath(); ctx.arc(px + size * (RANK[k].length > 1 ? 1.45 : 0.95), py + size * 0.62, size * 0.24, 0, Math.PI * 2); ctx.fill(); }); }
}
function drawSearch(w, h) {
  const L = 190, R = 110, T = 60, bar = 34, gap = 22, W = w - L - R, max = Math.log10(T66.funnel[0][1]); ctx.font = '700 11px ui-monospace, monospace'; ctx.fillStyle = '#18243a';
  ctx.fillText(`Is b⁶ a sum of six sixth powers? Pairs (b, a) with b ≤ ${fmt(T66.filterLimit)} left after each 7-adic test (log scale)`, 24, 30);
  T66.funnel.concat([['zero digit, pass mod 7¹²', T66.survivors]]).forEach(([name, n], i) => { const y = T + i * (bar + gap), len = Math.max(4, Math.log10(n) / max * W); ctx.fillStyle = hex(i === 4 ? PAL[2] : PAL[i % 2 ? 1 : 0]); ctx.fillRect(L, y, len, bar); ctx.fillStyle = '#525c74'; ctx.font = '600 11px ui-monospace, monospace'; ctx.textAlign = 'right'; ctx.fillText(name, L - 10, y + bar / 2 + 4); ctx.textAlign = 'left'; ctx.fillStyle = '#18243a'; ctx.fillText(fmt(n), L + len + 8, y + bar / 2 + 4); });
  const y = T + 5 * (bar + gap) + 6; ctx.fillStyle = '#18243a'; ctx.font = '700 12px ui-monospace, monospace';
  [`Exhaustive search through b = ${fmt(T66.exactLimit)}: ${T66.solutions} solutions.`, `Published search (Resta and Meyrignac, 2003): none with b ≤ ${fmt(T66.literature)}.`, `Seven terms do work: ${T66.seven[1].join('⁶ + ')}⁶ = ${T66.seven[0]}⁶.`].forEach((s, i) => ctx.fillText(s, 24, y + i * 22));
}
function render() { const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return; ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h); ({ matrix: drawMatrix, officers: drawOfficers, search: drawSearch })[state.view](w, h); }
function resize() { const r = stage.getBoundingClientRect(), dpr = Math.min(devicePixelRatio || 1, 2); canvas.width = Math.max(1, Math.floor(r.width * dpr)); canvas.height = Math.max(1, Math.floor(r.height * dpr)); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); render(); }
function showPick() {
  const row = state.pick, i = Math.floor(row / 6), j = row % 6, parts = window.AME46_ENTRIES.filter(e => e[0] === row);
  $('pickBox').innerHTML = `<b>Officer at row ${i + 1}, column ${j + 1}</b><br>` + parts.map(e => `${e[2]}·ω<sup>${e[3]}</sup> |${RANK[Math.floor(e[1] / 6)]}, regiment ${e[1] % 6 + 1}⟩`).join(' + ');
}
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => { document.querySelectorAll('[data-view]').forEach(x => x.classList.toggle('on', x === b)); state.view = b.dataset.view; $('kindGroup').style.display = state.view === 'matrix' ? '' : 'none'; render(); }));
document.querySelectorAll('[data-kind]').forEach(b => b.addEventListener('click', () => { document.querySelectorAll('[data-kind]').forEach(x => x.classList.toggle('on', x === b)); state.kind = b.dataset.kind; render(); }));
canvas.addEventListener('click', e => { const r = canvas.getBoundingClientRect(), w = stage.clientWidth, h = stage.clientHeight, S = Math.min(w, h) - 56, x = e.clientX - r.left - (w - S) / 2, y = e.clientY - r.top - 40; if (x < 0 || y < 0 || x >= S || y >= S || state.view === 'search') return;
  state.pick = state.view === 'officers' ? 6 * Math.floor(y / (S / 6)) + Math.floor(x / (S / 6)) : state.kind === 'U' ? Math.floor(y / (S / 36)) : state.pick; showPick(); render(); });
$('errBody').innerHTML = [['U', 'U'], ['reshuffle', 'Reshuffle U<sup>R</sup>'], ['transpose', 'Partial transpose U<sup>Γ</sup>']].map(([k, name]) => `<tr><td>${name}</td><td>${unitarityError(MATS[k]).toExponential(1)}</td></tr>`).join('');
$('statEntries').textContent = window.AME46_ENTRIES.length; $('statPhi').textContent = (MAG.b / MAG.a).toFixed(12); $('statHalf').textContent = (MAG.a ** 2 + MAG.b ** 2).toFixed(12);
{ const n = cardCounts(window.AME46_ENTRIES); $('statOfficer').textContent = `${n.filter(v => v === 3).length} with 3 cards, ${n.filter(v => v === 4).length} with 4`; }
$('t66Body').innerHTML = [['denominators b ≤ 60,000 coprime to 42', T66.denominators], ['partial assignments reaching the 7-adic test', T66.prefixes], ['rejected: next digit too large', T66.rejectedNextDigit], ['rejected: zero-digit rule', T66.rejectedZeroDigit], ['solutions', T66.solutions], ['pairs to 730,000 with zero next digit', T66.zeroDigit], ['of those passing mod 7¹²', T66.survivors]].map(([n, v]) => `<tr><td>${n}</td><td>${fmt(v)}</td></tr>`).join('') + `<tr><td>smallest surviving pair (b, a)</td><td>${fmt(T66.smallest[0])}, ${fmt(T66.smallest[1])}</td></tr>`;
new ResizeObserver(resize).observe(stage);
window.addEventListener('message', event => { if (event.source !== window.parent || event.origin !== location.origin || !event.data) return; if (event.data.type === 'atlas-interactive-viewport' && Number.isFinite(event.data.height)) document.documentElement.style.setProperty('--ix-fit', Math.round(event.data.height) + 'px'); });
if (embedded) { const announce = () => window.parent.postMessage({ type: 'atlas-interactive-size', height: Math.ceil(document.body.getBoundingClientRect().height) + 2 }, location.origin); new ResizeObserver(announce).observe(document.body); window.addEventListener('load', announce); window.parent.postMessage({ type: 'atlas-interactive-ready' }, location.origin); }
window.addEventListener('pageshow', () => { if (embedded) window.parent.postMessage({ type: 'atlas-interactive-ready' }, location.origin); });
showPick(); resize();
}());
