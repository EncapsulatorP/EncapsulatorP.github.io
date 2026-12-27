/* Zeta branching: the XO2 kernel of EncapsulatorP/zeta_branching as a live iterated map.
 * The plane is drawn on the GPU (single precision); orbits, the real-axis diagram and every readout
 * use the double-precision functions in zeta-branching-math.js. No network calls.
 */
(function () {
  'use strict';
  const A = window.ZetaBranchingAnalysis;
  const M = window.ZetaBranching, lab = document.getElementById('zb-lab');
  if (!M || !lab) return;
  const embedded = window.parent !== window;
  if (embedded) document.documentElement.classList.add('ix-embedded');
  if (!embedded && window.top === window) {
    const wordmark = document.createElement('script');
    wordmark.src = new URL('../assets/pq-wordmark.js?v=violet-unify-1', document.currentScript.src); wordmark.setAttribute('data-pq-standalone', ''); document.head.append(wordmark);
  }
  const $ = id => document.getElementById(id);
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const TAU = 2 * Math.PI, HOME = { cx: 0, cy: 0, half: 3 };
  // Opens on the wall case b = 1 (zeta's pole at the origin); the repository default is one tap away.
  const state = { a: 0, b: 1, alpha: 0.5, N: 3, lam: 1, cut: 0, depth: 4, mode: 0, palette: 0, cx: 0, cy: 0, half: 3, probe: [1.2, -0.8], playing: !reducedMotion };
  const params = () => ({ a: state.a, b: state.b, alpha: state.alpha, N: state.N, lam: state.lam, cut: state.cut });

  /* ---------- colour: the same rule on the GPU and in the fallback ---------- */
  const WHEEL = [[0.157, 0.298, 0.678], [0.424, 0.275, 0.769], [0.878, 0.271, 0.498], [0.933, 0.604, 0.071], [0.184, 0.561, 0.847]];
  const mix = (u, v, t) => [u[0] + (v[0] - u[0]) * t, u[1] + (v[1] - u[1]) * t, u[2] + (v[2] - u[2]) * t];
  function shade(vr, vi, palette, mode, ln, ar) {
    if (!(Math.abs(vr) < 1e30 && Math.abs(vi) < 1e30)) return [0.851, 0.867, 0.925];
    let h = (Math.atan2(vi, vr) + Math.PI) / TAU, L = 0.5 * Math.log(vr * vr + vi * vi + 1e-300);
    if (!mode && ln !== undefined) { L = Math.max(ln, -1e4); h = (Math.atan2(Math.sin(ar), Math.cos(ar)) + Math.PI) / TAU; }
    if (palette === 1) { // the repository's domain colouring: hue = argument, value from log10 |f|
      const V = 0.3 + 0.7 * Math.min(1, Math.max(0, (L / Math.LN10 + 2) / 4)), S = 0.85, x = h * 6, i = Math.floor(x) % 6, f = x - Math.floor(x);
      const p = V * (1 - S), q = V * (1 - S * f), t = V * (1 - S * (1 - f));
      return [[V, t, p], [q, V, p], [p, V, t], [p, q, V], [t, p, V], [V, p, q]][i];
    }
    const x = ((h + 0.5) % 1) * 5, i = Math.floor(x) % 5; let c = mix(WHEEL[i], WHEEL[(i + 1) % 5], x - Math.floor(x));
    const q = 3 * L / Math.LN2, band = q - Math.floor(q), g = 16 * h - Math.floor(16 * h), line = Math.min(g, 1 - g), floorL = mode ? 16 : 9;
    c = mix([0.078, 0.129, 0.224], c, (0.38 + 0.62 * Math.min(1, Math.max(0, (L + floorL) / floorL))) * Math.min(1, Math.max(0, (L + 70) / 40)));
    const e = Math.min(1, Math.max(0, line / 0.14)), k = (0.74 + 0.26 * band) * (0.86 + 0.14 * e * e * (3 - 2 * e));
    return mix(c.map(u => u * k), [1, 1, 1], 0.82 * Math.min(1, Math.max(0, L / 4)));
  }

  /* ---------- GPU renderer ---------- */
  let glCanvas = $('zb-gl');
  const overlay = $('zb-overlay');
  const FRAG = `
#ifdef GL_OES_standard_derivatives
#extension GL_OES_standard_derivatives : enable
#endif
precision highp float;
uniform vec2 uRes, uCenter; uniform float uPx, uAlpha, uCut, uB, uLam, uA, uN, uDepth, uMode, uPal;
const float PI = 3.141592653589793, TAU = 6.283185307179586, LN2 = 0.6931471805599453, LNPI = 1.1447298858494002;
const int NMAX = 384;
bool gBeyond = false;   // set when zeta is asked for an argument outside the range this sum resolves
vec2 cmul(vec2 a, vec2 b) { return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
vec2 cdiv(vec2 a, vec2 b) { return vec2(a.x * b.x + a.y * b.y, a.y * b.x - a.x * b.y) / dot(b, b); }
vec2 clog(vec2 a) { return vec2(0.5 * log(dot(a, a)), atan(a.y, a.x)); }
// sm1 = s - 1, passed separately so the pole term keeps its precision
vec2 zetaDirect(vec2 s, vec2 sm1) {
  if (s.x > 30.0) return vec2(1.0, 0.0);
  // Euler-Maclaurin needs about |s|/2 terms: 20 near the origin, more as the argument grows.
  float size = length(s), n = clamp(ceil(0.5 * size), 20.0, float(NMAX));
  if (size > 2.0 * float(NMAX) && s.x < 3.0) gBeyond = true;
  vec2 sum = vec2(0.0);
  for (int k = 1; k < NMAX; k++) { if (float(k) >= n) break; float l = log(float(k)), m = exp(-s.x * l), ph = -s.y * l; sum += m * vec2(cos(ph), sin(ph)); }
  float ln = log(n), m = exp(-s.x * ln);
  vec2 p = m * vec2(cos(-s.y * ln), sin(-s.y * ln));
  sum += 0.5 * p + cdiv(n * p, sm1);
  if (size <= 2.0 * float(NMAX)) {
    float n2 = n * n; vec2 t = cmul(s, p) / n;
    sum += t / 12.0; t = cmul(t, cmul(s + vec2(1.0, 0.0), s + vec2(2.0, 0.0))) / n2;
    sum -= t / 720.0; t = cmul(t, cmul(s + vec2(3.0, 0.0), s + vec2(4.0, 0.0))) / n2;
    sum += t / 30240.0; t = cmul(t, cmul(s + vec2(5.0, 0.0), s + vec2(6.0, 0.0))) / n2;
    sum -= t / 1209600.0; t = cmul(t, cmul(s + vec2(7.0, 0.0), s + vec2(8.0, 0.0))) / n2;
    sum += t / 47900160.0;
  }
  return sum;
}
vec2 zetaPolar(vec2 s, vec2 sm1) {
  if (s.x >= 0.0) return clog(zetaDirect(s, sm1));
  vec2 q = vec2(1.0 - s.x, -s.y), v = zetaDirect(q, -s), z = q, acc = vec2(0.0);
  for (int i = 0; i < 12; i++) { if (z.x < 12.0) { acc += clog(z); z.x += 1.0; } }
  vec2 lz = clog(z), lg = cmul(z - vec2(0.5, 0.0), lz) - z + vec2(0.9189385332046727, 0.0);
  vec2 iz = cdiv(vec2(1.0, 0.0), z), iz2 = cmul(iz, iz), iz3 = cmul(iz, iz2);
  lg += iz / 12.0 - iz3 / 360.0 + cmul(iz3, iz2) / 1260.0 - acc;
  float x = PI * s.x * 0.5, y = PI * s.y * 0.5, e = exp(-2.0 * abs(y)), sg = y >= 0.0 ? 1.0 : -1.0;
  float cr = cos(x), ci = sin(x), ur = e * cr - cr, ui = sg * (e * ci + ci);
  vec2 lq = clog(vec2(sg * ui * 0.5, -sg * ur * 0.5)), lv = clog(v);
  return vec2(s.x * LN2 + (s.x - 1.0) * LNPI + abs(y) + lq.x + lg.x + lv.x, s.y * (LN2 + LNPI) + lq.y + lg.y + lv.y);
}
// state = (f, ln|f|, arg f); the last two are used only when ln|f| < 0.5 marks f as tiny (see the math file)
vec4 kernel(vec4 st) {
  vec2 w = st.xy - vec2(uA, 0.0); float r2 = dot(w, w), mag, ph;
  if (st.z < 0.5 && uA == 0.0) { mag = exp(uAlpha * st.z); ph = atan(sin(st.w), cos(st.w)); }
  else { mag = r2 > 0.0 ? pow(r2, 0.5 * uAlpha) : 0.0; ph = r2 > 0.0 ? atan(w.y, w.x) : 0.0; }
  float th = uAlpha * (mod(ph - uCut + PI, TAU) - PI + uCut);
  vec2 pw = mag * vec2(cos(th), sin(th)), sm1 = pw + vec2(uB - 1.0, 0.0);
  vec2 zp = dot(sm1, sm1) > 0.0 ? zetaPolar(pw + vec2(uB, 0.0), sm1) : vec2(1e30, -th);
  float c = cos(zp.y), sn = sin(zp.y), lnr = 1.0, arr = 0.0; vec2 r;
  if (zp.x > 80.0) { if (c > 0.0) { r = vec2(0.0); lnr = -1e30; } else r = vec2(uLam, 0.0); }
  else {
    float m = exp(zp.x), wr = m * c, wi = m * sn;
    if (wr > 20.0) { lnr = log(uLam) - wr; arr = -wi; }
    if (wr > 80.0) r = vec2(0.0);
    else { float e = exp(wr); vec2 d = vec2(1.0 + e * cos(wi), e * sin(wi)); r = uLam * vec2(d.x, -d.y) / dot(d, d); }
  }
  vec2 f = vec2(0.0);
  for (int n = 0; n < 8; n++) { if (float(n) < uN) f = cmul(r, vec2(1.0, 0.0) + f); }
  return vec4(f, lnr, arr);
}
vec3 wheel(float h) {
  float x = fract(h) * 5.0; float i = floor(x), f = x - i;
  vec3 c0 = vec3(0.157, 0.298, 0.678), c1 = vec3(0.424, 0.275, 0.769), c2 = vec3(0.878, 0.271, 0.498), c3 = vec3(0.933, 0.604, 0.071), c4 = vec3(0.184, 0.561, 0.847);
  if (i < 0.5) return mix(c0, c1, f); if (i < 1.5) return mix(c1, c2, f); if (i < 2.5) return mix(c2, c3, f); if (i < 3.5) return mix(c3, c4, f); return mix(c4, c0, f);
}
vec3 hsv(float h, float s, float v) { vec3 k = clamp(abs(fract(h + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0); return v * mix(vec3(1.0), k, s); }
void main() {
  vec4 st = vec4(uCenter + (gl_FragCoord.xy - 0.5 * uRes) / uPx, 1.0, 0.0); vec2 prev = st.xy;
  for (int d = 0; d < 8; d++) { if (float(d) < uDepth) { prev = st.xy; st = kernel(st); } }
  vec2 v = uMode > 0.5 ? st.xy - prev : st.xy;
  if (gBeyond || !(abs(v.x) < 1e30 && abs(v.y) < 1e30)) { gl_FragColor = vec4(0.851, 0.867, 0.925, 1.0); return; }
  float h = (atan(v.y, v.x) + PI) / TAU, L = 0.5 * log(dot(v, v) + 1e-37);
  if (uMode < 0.5 && st.z < 0.5) { L = max(st.z, -1e4); h = (atan(sin(st.w), cos(st.w)) + PI) / TAU; }   // a tiny value keeps its own size and direction
  vec3 col;
  if (uPal > 0.5) col = hsv(h, 0.85, 0.3 + 0.7 * clamp((L / 2.302585093 + 2.0) / 4.0, 0.0, 1.0));
  else {
    float q = 3.0 * L / LN2, band = fract(q), g = fract(16.0 * h), line = min(g, 1.0 - g), keep = 1.0, keepLine = 1.0;
#ifdef GL_OES_standard_derivatives
    float fw = fwidth(q), fl = fwidth(16.0 * h);
    band *= 1.0 - smoothstep(1.0 - 1.5 * clamp(fw, 1e-4, 0.5), 1.0, band);
    keep = 1.0 - smoothstep(0.3, 0.9, fw); keepLine = 1.0 - smoothstep(0.3, 0.9, fl);
#endif
    float floorL = uMode > 0.5 ? 16.0 : 9.0;
    col = mix(vec3(0.078, 0.129, 0.224), wheel(h + 0.5), (0.38 + 0.62 * clamp((L + floorL) / floorL, 0.0, 1.0)) * clamp((L + 70.0) / 40.0, 0.0, 1.0));
    col *= mix(0.87, 0.74 + 0.26 * band, keep);
    col *= mix(1.0, 0.86 + 0.14 * smoothstep(0.0, 0.14, line), keepLine);
    col = mix(col, vec3(1.0), 0.82 * clamp(L / 4.0, 0.0, 1.0));
  }
  gl_FragColor = vec4(col, 1.0);
}`;
  let gl = null, uniforms = null, quality = 1;
  // A canvas that has handed out a WebGL context cannot draw in 2D: the fallback needs a fresh one.
  function freshCanvas() { const next = glCanvas.cloneNode(false); glCanvas.replaceWith(next); glCanvas = next; gl = null; return false; }
  function buildGL() {
    try { gl = glCanvas.getContext('webgl', { antialias: false, alpha: false, preserveDrawingBuffer: true }); } catch (error) { gl = null; }
    if (!gl) return false;
    const precision = gl.getShaderPrecisionFormat(gl.FRAGMENT_SHADER, gl.HIGH_FLOAT);
    if (!precision || precision.precision < 23) return freshCanvas();
    gl.getExtension('OES_standard_derivatives');
    const compile = (type, source) => { const s = gl.createShader(type); gl.shaderSource(s, source); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
    const vs = compile(gl.VERTEX_SHADER, 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }'), fs = compile(gl.FRAGMENT_SHADER, FRAG);
    if (!vs || !fs) return freshCanvas();
    const program = gl.createProgram(); gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return freshCanvas();
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const at = gl.getAttribLocation(program, 'p'); gl.enableVertexAttribArray(at); gl.vertexAttribPointer(at, 2, gl.FLOAT, false, 0, 0);
    uniforms = {}; ['uRes', 'uCenter', 'uPx', 'uAlpha', 'uCut', 'uB', 'uLam', 'uA', 'uN', 'uDepth', 'uMode', 'uPal'].forEach(name => { uniforms[name] = gl.getUniformLocation(program, name); });
    glCanvas.addEventListener('webglcontextlost', event => { event.preventDefault(); });
    glCanvas.addEventListener('webglcontextrestored', () => { buildGL(); invalidate(); });
    return true;
  }

  /* ---------- view geometry ---------- */
  let cssW = 1, cssH = 1, dpr = 1;
  const unit = () => Math.min(cssW, cssH) / (2 * state.half);                       // CSS px per plane unit
  const toScreen = (x, y) => [cssW / 2 + (x - state.cx) * unit(), cssH / 2 - (y - state.cy) * unit()];
  const toPlane = (px, py) => [state.cx + (px - cssW / 2) / unit(), state.cy - (py - cssH / 2) / unit()];

  function drawPlane() {
    if (gl) {
      const w = Math.max(2, Math.round(cssW * dpr * quality)), h = Math.max(2, Math.round(cssH * dpr * quality));
      if (glCanvas.width !== w || glCanvas.height !== h) { glCanvas.width = w; glCanvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uniforms.uRes, w, h); gl.uniform2f(uniforms.uCenter, state.cx, state.cy); gl.uniform1f(uniforms.uPx, unit() * dpr * quality);
      gl.uniform1f(uniforms.uAlpha, state.alpha); gl.uniform1f(uniforms.uCut, state.cut); gl.uniform1f(uniforms.uB, state.b); gl.uniform1f(uniforms.uLam, state.lam);
      gl.uniform1f(uniforms.uA, state.a); gl.uniform1f(uniforms.uN, state.N); gl.uniform1f(uniforms.uDepth, state.depth); gl.uniform1f(uniforms.uMode, state.mode); gl.uniform1f(uniforms.uPal, state.palette);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    } else startSoftware();
  }
  // Without WebGL the same picture is computed in double precision, a few rows per frame.
  let soft = null, softTimer = 0;
  function renderSoftware(w, h) {
    const image = new ImageData(w, h), p = params(), px = Math.min(w, h) / (2 * state.half);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      let v = [state.cx + (i + 0.5 - w / 2) / px, state.cy - (j + 0.5 - h / 2) / px], zr = v[0], zi = v[1], pr = zr, pi = zi;
      for (let d = 0; d < state.depth; d++) { pr = zr; pi = zi; v = M.kernel(zr, zi, p, v[2], v[3]); zr = v[0]; zi = v[1]; }
      const c = state.mode ? shade(zr - pr, zi - pi, state.palette, 1) : shade(zr, zi, state.palette, 0, v[2], v[3]), o = 4 * (j * w + i);
      image.data[o] = 255 * c[0]; image.data[o + 1] = 255 * c[1]; image.data[o + 2] = 255 * c[2]; image.data[o + 3] = 255;
    }
    return image;
  }
  function startSoftware() {
    clearTimeout(softTimer);
    softTimer = setTimeout(() => {
      const w = Math.max(40, Math.round(cssW / 3.2)), h = Math.max(40, Math.round(cssH / 3.2));
      glCanvas.width = w; glCanvas.height = h; soft = glCanvas.getContext('2d'); if (soft) soft.putImageData(renderSoftware(w, h), 0, 0);
    }, state.playing ? 0 : 60);
  }

  /* ---------- the pole of zeta, seen from the z plane ---------- */
  function poles() {
    const T = 1 - state.b, rho = Math.abs(T), phi = T >= 0 ? 0 : Math.PI, out = [];
    if (rho === 0) return [[state.a, 0]];
    const lo = state.cut - Math.PI, hi = state.cut + Math.PI, radius = Math.pow(rho, 1 / state.alpha);
    for (let k = Math.ceil((state.alpha * lo - phi) / TAU - 1e-12); k < 40; k++) {
      const psi = (phi + TAU * k) / state.alpha; if (psi >= hi - 1e-12) break; if (psi < lo - 1e-12) continue;
      out.push([state.a + radius * Math.cos(psi), radius * Math.sin(psi)]);
    }
    return out;
  }

  /* ---------- overlay: axes, cut, pole, orbit ---------- */
  let orbit = [], verdict = { kind: 'short' };
  function recomputeOrbit() { orbit = M.orbit(state.probe[0], state.probe[1], 240, params()); verdict = M.classify(orbit, params()); }
  function drawOverlay() {
    const c = overlay.getContext('2d'); if (!c) return;
    const w = Math.round(cssW * dpr), h = Math.round(cssH * dpr);
    if (overlay.width !== w || overlay.height !== h) { overlay.width = w; overlay.height = h; }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, cssW, cssH);
    // axes with a few ticks
    const o = toScreen(0, 0); c.lineWidth = 1; c.strokeStyle = '#ffffff73';
    c.beginPath(); c.moveTo(0, o[1]); c.lineTo(cssW, o[1]); c.moveTo(o[0], 0); c.lineTo(o[0], cssH); c.stroke();
    const step = Math.pow(10, Math.floor(Math.log10(state.half))) * (state.half / Math.pow(10, Math.floor(Math.log10(state.half))) >= 5 ? 2 : 1);
    c.font = '600 10px ui-monospace,monospace'; c.fillStyle = '#ffffffd9'; c.textAlign = 'center'; c.textBaseline = 'top';
    const first = toPlane(0, 0), lastP = toPlane(cssW, cssH), digits = Math.max(0, -Math.floor(Math.log10(step)));
    for (let x = Math.ceil(first[0] / step) * step; x <= lastP[0]; x += step) { if (Math.abs(x) < step / 2) continue; const s = toScreen(x, 0); c.fillRect(s[0] - 0.5, o[1] - 3, 1, 6); c.fillText(x.toFixed(digits), s[0], Math.min(cssH - 14, Math.max(2, o[1] + 5))); }
    // branch cut: the ray arg(z - a) = cut + pi
    const base = toScreen(state.a, 0), far = Math.hypot(cssW, cssH), ang = state.cut + Math.PI;
    c.setLineDash([7, 5]); c.lineWidth = 2.5; c.strokeStyle = '#ffffff'; c.beginPath(); c.moveTo(base[0], base[1]); c.lineTo(base[0] + far * Math.cos(ang), base[1] - far * Math.sin(ang)); c.stroke();
    c.lineWidth = 1.5; c.strokeStyle = '#e0457f'; c.stroke(); c.setLineDash([]);
    // zeta's pole
    poles().forEach(p => { const s = toScreen(p[0], p[1]); c.lineWidth = 3.5; c.strokeStyle = '#fff'; c.beginPath(); c.arc(s[0], s[1], 7, 0, TAU); c.stroke(); c.lineWidth = 1.8; c.strokeStyle = '#18213a'; c.stroke(); c.beginPath(); c.moveTo(s[0] - 3, s[1] - 3); c.lineTo(s[0] + 3, s[1] + 3); c.moveTo(s[0] + 3, s[1] - 3); c.lineTo(s[0] - 3, s[1] + 3); c.stroke(); });
    // orbit path
    const shown = Math.min(orbit.length, 64);
    if (shown > 1) {
      c.lineJoin = 'round'; c.lineCap = 'round';
      for (let pass = 0; pass < 2; pass++) {
        c.beginPath(); for (let n = 0; n < shown; n++) { const s = toScreen(orbit[n][0], orbit[n][1]); if (n) c.lineTo(s[0], s[1]); else c.moveTo(s[0], s[1]); }
        c.lineWidth = pass ? 1.6 : 4; c.strokeStyle = pass ? '#18213a' : '#ffffffe6'; c.stroke();
      }
      for (let n = shown - 1; n >= 0; n--) { const s = toScreen(orbit[n][0], orbit[n][1]), r = n === 0 ? 6 : Math.max(2.2, 4.4 - n * 0.12); c.beginPath(); c.arc(s[0], s[1], r, 0, TAU); c.fillStyle = n === 0 ? '#ee9a12' : '#ffffff'; c.fill(); c.lineWidth = 1.4; c.strokeStyle = '#18213a'; c.stroke(); }
    }
    if (verdict.kind === 'fixed' || verdict.kind === 'cycle' || verdict.kind === 'wall') {
      for (let j = 0; j < (verdict.period || 1); j++) { const q = orbit[orbit.length - 1 - j], s = toScreen(q[0], q[1]); c.beginPath(); c.arc(s[0], s[1], 9, 0, TAU); c.lineWidth = 4; c.strokeStyle = '#fff'; c.stroke(); c.lineWidth = 2; c.strokeStyle = '#e0457f'; c.stroke(); }
    }
  }

  /* ---------- the map on the positive real axis: attractor against the shift b ---------- */
  const diagram = $('zb-diagram'), B_LO = -1.2, B_HI = 2.5;
  let diagramData = null, diagramJob = 0;
  const analytic = $('zb-analytic'), panel = $('zb-branch-panel');
  let analytical = null, analyticKey = '', panelKey = '', panelTimer, surfaceKey = '', surfaceData = [];
  const realParams = () => ({a:0,cut:0,b:state.b,alpha:state.alpha,N:state.N,lam:state.lam});
  function refreshAnalysis() {
    if (!A) return;
    const p = realParams(), key = [p.alpha,p.N,p.lam].join('/');
    if (key === analyticKey) return;
    analyticKey=key;
    analytical={fixed:A.fixedCurves(p), pairs:A.pairCurves(p)};
  }
  function segment(c, q, r, project, color, stable, width=1.7) {
    if(!q||!r||!Number.isFinite(q.b)||!Number.isFinite(r.b)||Math.abs(q.b-r.b)>.18)return;
    const u=project(q),v=project(r);
    if(!u.every(Number.isFinite)||!v.every(Number.isFinite))return;
    c.strokeStyle=color;c.lineWidth=width;c.setLineDash(stable?[]:[3,3]);
    c.beginPath();c.moveTo(...u);c.lineTo(...v);c.stroke();
  }
  function drawBranchLines(c, project, pairs=true) {
    if(!analytical)return;
    for(const curve of analytical.fixed)for(let i=1;i<curve.length;i++)
      segment(c,curve[i-1],curve[i],project,'#a65300',Math.abs(curve[i].mu)<1);
    if(pairs)for(let i=1;i<analytical.pairs.length;i++){
      const q=analytical.pairs[i-1],r=analytical.pairs[i];
      if(!q||!r)continue;
      for(const side of ['left','right'])segment(c,{b:q.b,...q[side]},{b:r.b,...r[side]},project,'#8048ac',Math.abs(r.mu)<1,1.5);
    }
    c.setLineDash([]);
  }
  function canvasSetup(id) {
    const el=$(id), w=el.clientWidth, h=el.clientHeight;
    if(!w||!h)return null;
    const ratio=Math.min(window.devicePixelRatio||1,2);
    if(el.width!==Math.round(w*ratio)||el.height!==Math.round(h*ratio)){el.width=Math.round(w*ratio);el.height=Math.round(h*ratio);}
    const c=el.getContext('2d');if(!c)return null;
    c.setTransform(ratio,0,0,ratio,0,0);c.clearRect(0,0,w,h);c.font='10px system-ui';c.fillStyle='#52617a';
    return {c,w,h};
  }
  const logHeight=g=>Math.max(-30,Math.min(Math.log10(Math.max(seriesTop(),1)),g.log/Math.LN10));
  function logPlot() {
    const z=canvasSetup('zb-log-branches');if(!z)return;
    const {c,w,h}=z, X=b=>32+(b-B_LO)/(B_HI-B_LO)*(w-44), max=Math.log10(Math.max(seriesTop(),1)), Y=y=>h-23-(y+30)/(max+30)*(h-35);
    c.strokeStyle='#dce2ef';c.lineWidth=1;
    for(const y of [-30,-20,-10,0]){c.beginPath();c.moveTo(32,Y(y));c.lineTo(w-12,Y(y));c.stroke();c.fillText('10^'+y,2,Y(y)+3);}
    for(const b of [-1.2,0,1,2.5])c.fillText(b.toString(),X(b)-8,h-7);
    c.save();c.beginPath();c.rect(32,8,w-44,h-31);c.clip();
    drawBranchLines(c,q=>[X(q.b),Y(logHeight(q))]);
    c.strokeStyle='#e0457f';c.setLineDash([4,4]);c.beginPath();c.moveTo(X(1),8);c.lineTo(X(1),h-23);c.stroke();
    c.setLineDash([]);c.strokeStyle='#5860a1';c.beginPath();c.moveTo(X(state.b),8);c.lineTo(X(state.b),h-23);c.stroke();
    c.restore();
  }
  function surfacePlot(p) {
    const z=canvasSetup('zb-surface');if(!z)return;
    const {c,w,h}=z,key=[p.N,p.lam].join('/');
    if(key!==surfaceKey){surfaceKey=key;surfaceData=[];for(let i=0;i<=14;i++){const a=.25+i*1.75/14;surfaceData.push({a,curves:A.fixedCurves({...p,alpha:a},200)});}}
    const X=(b,a)=>38+(b-B_LO)/(B_HI-B_LO)*(w-110)+(a-.25)/1.75*58;
    const Y=(g,a)=>h-24-(logHeight(g)+30)/(30+Math.log10(Math.max(seriesTop(),1)))*(h-65)-(a-.25)/1.75*32;
    c.save();c.beginPath();c.rect(28,6,w-35,h-25);c.clip();
    for(const slice of [...surfaceData,{a:p.alpha,curves:analytical.fixed}]){
      const selected=slice.curves===analytical.fixed;
      for(const curve of slice.curves)for(let i=1;i<curve.length;i++){
        const q=curve[i-1],r=curve[i];if(q.b<B_LO||q.b>B_HI||r.b<B_LO||r.b>B_HI)continue;
        segment(c,q,r,g=>[X(g.b,slice.a),Y(g,slice.a)],selected?'#a65300':'#8e9ecb',Math.abs(r.mu)<1,selected?2:0.85);
      }
    }
    c.restore();c.setLineDash([]);c.fillText('b: −1.2',34,h-7);c.fillText('2.5',w-84,h-7);c.fillText('α 2',w-28,h-43);c.fillText('log x',4,12);
  }
  function drawCantors(p) {
    const z=canvasSetup('zb-cantor');if(!z)return;
    const {c,w,h}=z,res=A.cantors(p,state.depth),out=$('zb-cantor-status');
    if(!res){c.fillText('Choose 0 ≤ b < 0.95 and a positive pole inside the output range.',8,h/2);out.textContent='No sampled inverse disk for these parameters.';return;}
    const {pole,radius,k,levels,maxError}=res,scale=Math.min(w,h)*.44/radius;
    const X=x=>w/2+(x-pole)*scale,Y=y=>h/2-y*scale;
    c.strokeStyle='#dbe2ef';c.beginPath();c.arc(X(pole),Y(0),radius*scale,0,Math.PI*2);c.stroke();
    c.beginPath();c.moveTo(8,Y(0));c.lineTo(w-8,Y(0));c.moveTo(X(pole),8);c.lineTo(X(pole),h-8);c.stroke();
    c.fillStyle='#db5682';c.fillRect(X(pole)-2,Y(0)-2,4,4);
    for(let d=0;d<levels.length;d++){c.fillStyle=d===levels.length-1?'#a65300':'#8090bc';for(const q of levels[d]){c.beginPath();c.arc(X(q[0]),Y(q[1]),d===0?3:2,0,Math.PI*2);c.fill();}}
    c.fillStyle='#52617a';c.fillText('local inverse disk · pole at center',8,13);
    const end=levels[levels.length-1], distinct=new Set(end.map(q=>q.map(v=>v.toPrecision(14)).join(','))).size;
    out.textContent='k = ±'+k+' · '+end.length+' words at depth '+levels.length+' · '+distinct+' distinct rounded coordinates · worst sampled |F(preimage) − target| = '+maxError.toExponential(2);
  }
  function updatePanel() {
    if(!A||!panel.open)return;
    refreshAnalysis();
    const p=realParams(), roots=A.fixedAt(p.b,p);
    logPlot();surfacePlot(p);drawCantors(p);
    $('zb-fixed-list').textContent='b = '+p.b.toFixed(3)+' · '+roots.length+' bracketed fixed roots'+(roots.length?'\n'+roots.map(q=>'x = '+(q.x>0?q.x.toExponential(5):'exp('+q.log.toPrecision(6)+')')+' · μ ≈ '+q.mu.toPrecision(4)+' · '+(Math.abs(q.mu)<1?'attracting':'repelling / neutral')).join('\n'):'')+'\nFinite sampling may miss tangent or extremely close roots.';
    const iter=A.mirrorSequence(.7137,p.b,p,Math.max(2,state.depth+1));
    $('zb-mirror-links').textContent='n  side  sₙ          R(sₙ)\n'+iter.map((q,i)=>i+'  '+q.side+'     '+q.s.toPrecision(6).padEnd(12)+' '+q.m.toPrecision(6)).join('\n');
    const delta=.01, rec=A.recovery(p.b,p,delta), cap=A.rightCap(p);
    $('zb-recovery').textContent='Right-side ceiling: '+cap.toPrecision(6)+'\n'+(p.b>=1?'Lifted recovery at s = 0.99: |z| = '+rec.radius.toPrecision(5)+', lifted arg/π = '+(rec.theta/Math.PI).toPrecision(5)+', G(s) ≈ '+rec.x.toPrecision(5)+' (one step, not an attractor).':'Pole on axis at x = '+(1-p.b)**(1/p.alpha)+'; s→1⁻ gives G→'+A.top(p).toPrecision(5)+'.');
  }
  function schedulePanel(force=false) {
    if(!A||!panel.open)return;
    const key=[state.alpha,state.b,state.N,state.lam,state.depth].join('/');
    if(!force&&key===panelKey)return;panelKey=key;
    clearTimeout(panelTimer);panelTimer=setTimeout(updatePanel,100);
  }
  if(A){
    analytic.addEventListener('change',drawDiagram);
    panel.addEventListener('toggle',()=>schedulePanel(true));
    $('zb-hidden-preset').addEventListener('click',()=>{
      setPlaying(false);Object.assign(state,{alpha:.35,b:1.06,cut:0,N:3,lam:1});
      syncFields();recomputeOrbit();describe();clearTimeout(diagramTimer);diagramTimer=setTimeout(buildDiagram,60);invalidate();
    });
    new ResizeObserver(()=>schedulePanel(true)).observe(panel);
  }
  const seriesTop = () => { let s = 0, t = 1; for (let n = 0; n < state.N; n++) { t *= state.lam; s += t; } return s; };
  function buildDiagram() {
    const job = ++diagramJob, cols = Math.max(60, Math.round(diagram.clientWidth)), data = new Array(cols), p = { a: 0, alpha: state.alpha, N: state.N, lam: state.lam, cut: 0, b: 0 };
    refreshAnalysis(); schedulePanel();
    let col = 0;
    (function chunk() {
      if (job !== diagramJob) return;
      const until = performance.now() + 10;
      while (col < cols && performance.now() < until) {
        p.b = B_LO + (B_HI - B_LO) * (col + 0.5) / cols; let x = 0.7137, ok = true; const pts = [];
        let v = [x, 0]; for (let n = 0; n < 260 && ok; n++) { v = M.kernel(v[0], v[1], p, v[2], v[3]); if (!isFinite(v[0])) ok = false; else if (n >= 212) pts.push(v[0]); }
        data[col++] = ok ? pts : [];
      }
      diagramData = { cols, data, done: col }; drawDiagram();
      if (col < cols) setTimeout(chunk, 0);
    }());
  }
  function drawDiagram() {
    const c = diagram.getContext('2d'), w = diagram.clientWidth, h = diagram.clientHeight; if (!c || !w || !h) return;
    if (diagram.width !== Math.round(w * dpr) || diagram.height !== Math.round(h * dpr)) { diagram.width = Math.round(w * dpr); diagram.height = Math.round(h * dpr); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, h);
    const top = seriesTop() * 1.04, X = b => (b - B_LO) / (B_HI - B_LO) * w, Y = x => h - 14 - x / top * (h - 20);
    c.fillStyle = '#284cad';
    if (diagramData) for (let i = 0; i < diagramData.done; i++) { const px = (i + 0.5) / diagramData.cols * w; diagramData.data[i].forEach(x => c.fillRect(px - 0.6, Y(x) - 0.6, 1.3, 1.3)); }
    if(A && analytical && analytic.checked){
      c.save();c.beginPath();c.rect(0,0,w,h-14);c.clip();
      const p=realParams(), cap=A.rightCap(p), lower=A.sum(p.lam/2,p.N);
      c.fillStyle='#e89a2215';
      c.fillRect(X(0),Y(lower),X(1)-X(0),Y(cap)-Y(lower));
      c.fillRect(X(1),Y(seriesTop()),X(B_HI)-X(1),Y(cap)-Y(seriesTop()));
      drawBranchLines(c,q=>[X(q.b),Y(q.x)]);c.restore();
    }
    c.setLineDash([4, 3]); c.strokeStyle = '#e0457f'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(X(1), 0); c.lineTo(X(1), h - 12); c.stroke(); c.setLineDash([]);
    c.strokeStyle = '#6c46c4'; c.lineWidth = 2; c.beginPath(); c.moveTo(X(state.b), 0); c.lineTo(X(state.b), h - 12); c.stroke();
    c.font = '600 9.5px ui-monospace,monospace'; c.fillStyle = '#525c74'; c.textBaseline = 'bottom'; c.textAlign = 'left'; c.fillText('b = ' + B_LO, 2, h); c.textAlign = 'right'; c.fillText(String(B_HI), w - 2, h);
    c.fillStyle = '#e0457f'; c.textAlign = 'center'; c.fillText('1', X(1), h);
  }
  function diagramPointer(event) {
    const rect = diagram.getBoundingClientRect(); setParam('b', Math.min(B_HI, Math.max(B_LO, B_LO + (B_HI - B_LO) * (event.clientX - rect.left) / rect.width)));
  }
  diagram.addEventListener('pointerdown', event => { diagram.setPointerCapture(event.pointerId); diagramPointer(event); });
  diagram.addEventListener('pointermove', event => { if (event.buttons || event.pointerType === 'touch') { if (diagram.hasPointerCapture(event.pointerId)) diagramPointer(event); } });

  /* ---------- controls and readouts ---------- */
  const fmt = (x, d) => (Math.abs(x) < 5e-7 ? 0 : x).toFixed(d === undefined ? 4 : d);
  const cx = (re, im, d) => fmt(re, d) + (Math.abs(im) < 5e-7 ? '' : (im < 0 ? ' − ' : ' + ') + fmt(Math.abs(im), d) + 'i');
  const piLabel = t => { const q = t / Math.PI; return Math.abs(q) < 0.005 ? '0' : q.toFixed(2) + 'π'; };
  const fields = { depth: $('zb-depth'), alpha: $('zb-alpha'), cut: $('zb-cut'), b: $('zb-b'), N: $('zb-n'), lam: $('zb-lam') };
  const outs = { depth: $('zb-depth-out'), alpha: $('zb-alpha-out'), cut: $('zb-cut-out'), b: $('zb-b-out'), N: $('zb-n-out'), lam: $('zb-lam-out') };
  function syncFields() {
    fields.depth.value = state.depth; fields.alpha.value = state.alpha; fields.cut.value = state.cut; fields.b.value = state.b; fields.N.value = state.N; fields.lam.value = state.lam;
    outs.depth.value = String(state.depth); outs.alpha.value = state.alpha.toFixed(2); outs.cut.value = piLabel(state.cut); outs.b.value = state.b.toFixed(3); outs.N.value = String(state.N); outs.lam.value = state.lam.toFixed(2);
    document.querySelectorAll('.zb-presets button').forEach(button => { const p = JSON.parse(button.dataset.preset); button.setAttribute('aria-pressed', String(Object.keys(p).every(k => Math.abs(state[k] - p[k]) < 1e-9))); });
  }
  let diagramTimer = 0;
  function setParam(key, value, quiet) {
    state[key] = value;
    if (key === 'alpha' || key === 'N' || key === 'lam') { clearTimeout(diagramTimer); diagramTimer = setTimeout(buildDiagram, 140); }
    if (!quiet) syncFields();
    recomputeOrbit(); describe(); invalidate();
  }
  Object.keys(fields).forEach(key => fields[key].addEventListener('input', () => { if (key === 'cut' && state.playing) setPlaying(false); setParam(key, Number(fields[key].value)); }));
  document.querySelectorAll('.zb-presets button').forEach(button => button.addEventListener('click', () => {
    const p = JSON.parse(button.dataset.preset); setPlaying(false); Object.assign(state, p); clearTimeout(diagramTimer); diagramTimer = setTimeout(buildDiagram, 60);
    syncFields(); recomputeOrbit(); describe(); invalidate();
  }));
  const playButton = $('zb-play'), caption = $('zb-caption');
  function setPlaying(on) { state.playing = on; playButton.setAttribute('aria-pressed', String(on)); playButton.textContent = on ? '❚❚ Pause the cut' : '▶ Turn the cut'; if (on) wake(); else invalidate(); }
  playButton.addEventListener('click', () => setPlaying(!state.playing));
  $('zb-home').addEventListener('click', () => { Object.assign(state, HOME); describe(); invalidate(); });
  $('zb-zoom-in').addEventListener('click', () => zoomAt(cssW / 2, cssH / 2, 1 / 1.6));
  $('zb-zoom-out').addEventListener('click', () => zoomAt(cssW / 2, cssH / 2, 1.6));
  const CAPTIONS = [
    'Colour is the direction of f applied d times to each point; each band doubles its size. The dashed ray is the branch cut: turn it and the seam travels through every layer. Tap anywhere to follow one orbit.',
    'Colour is the last step, fᵈ(z) − fᵈ⁻¹(z). Where orbits settle, every band is one more doubling of the remaining distance, so the bands trace the map’s own coordinate around its resting point.'
  ];
  document.querySelectorAll('.zb-modes button').forEach(button => button.addEventListener('click', () => {
    if (button.dataset.mode !== undefined) state.mode = Number(button.dataset.mode); else state.palette = state.palette ? 0 : 1;
    syncModes(); invalidate();
  }));
  function syncModes() {
    document.querySelectorAll('.zb-modes button').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.mode !== undefined ? Number(button.dataset.mode) === state.mode : state.palette === 1)));
    caption.textContent = CAPTIONS[state.mode];
  }
  const readOrbit = $('zb-orbit'), readPull = $('zb-pull'), readPole = $('zb-pole'), readView = $('zb-view'), sheetNote = $('zb-sheet');
  function describe() {
    const start = cx(state.probe[0], state.probe[1], 3);
    if (verdict.kind === 'fixed') readOrbit.textContent = 'From ' + start + ': rests at ' + cx(verdict.point[0], verdict.point[1], 5) + ' after ' + verdict.settled + ' steps';
    else if (verdict.kind === 'cycle') { const pts = []; for (let j = verdict.period - 1; j >= 0; j--) { const q = orbit[orbit.length - 1 - j]; pts.push(cx(q[0], q[1], 3)); } readOrbit.textContent = 'From ' + start + ': cycle of ' + verdict.period + ' · ' + pts.slice(0, 6).join(' → ') + (pts.length > 6 ? ' → …' : ''); }
    else if (verdict.kind === 'wall') readOrbit.textContent = 'From ' + start + ': collapses onto ζ’s pole at z = 0 within ' + verdict.settled + ' steps';
    else if (verdict.kind === 'short') readOrbit.textContent = 'From ' + start + ': f is undefined along this orbit';
    else readOrbit.textContent = 'From ' + start + ': still moving after ' + verdict.steps + ' steps';
    readPull.textContent = verdict.kind === 'wall' ? 'faster than any fixed ratio' : verdict.multiplier === undefined ? '–' : (verdict.multiplier < 1e-12 ? '< 10⁻¹²' : verdict.multiplier.toPrecision(4)) + (verdict.multiplier < 1 ? ' · attracting' : ' · repelling');
    const ps = poles(); readPole.textContent = ps.length ? ps.slice(0, 2).map(p => 'z = ' + cx(p[0], p[1], 4)).join(' ; ') + (ps.length > 2 ? ' ; +' + (ps.length - 2) : '') : 'on another sheet';
    readView.textContent = '×' + (HOME.half / state.half).toPrecision(3) + ' at ' + cx(state.cx, state.cy, 3);
    schedulePanel();
    const wrapped = ((state.cut % TAU) + TAU) % TAU; sheetNote.hidden = !(wrapped > Math.PI + 1e-9);
  }

  /* ---------- pointer: drag to move, pinch or wheel to zoom, tap to place the orbit ---------- */
  const pointers = new Map(); let gesture = null;
  function zoomAt(px, py, factor) {
    const before = toPlane(px, py); state.half = Math.min(40, Math.max(0.002, state.half * factor));
    const after = toPlane(px, py); state.cx += before[0] - after[0]; state.cy += before[1] - after[1]; describe(); invalidate();
  }
  const local = event => { const rect = overlay.getBoundingClientRect(); return [event.clientX - rect.left, event.clientY - rect.top]; };
  overlay.addEventListener('pointerdown', event => {
    overlay.setPointerCapture(event.pointerId); pointers.set(event.pointerId, local(event));
    const pts = [...pointers.values()];
    gesture = pts.length === 1 ? { kind: 'drag', start: pts[0], moved: 0, cx: state.cx, cy: state.cy } : { kind: 'pinch', distance: Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]) };
  });
  overlay.addEventListener('pointermove', event => {
    if (!pointers.has(event.pointerId)) return; const p = local(event); pointers.set(event.pointerId, p);
    if (!gesture) return;
    if (gesture.kind === 'drag' && pointers.size === 1) {
      const dx = p[0] - gesture.start[0], dy = p[1] - gesture.start[1]; gesture.moved = Math.max(gesture.moved, Math.hypot(dx, dy));
      if (gesture.moved > 6) { state.cx = gesture.cx - dx / unit(); state.cy = gesture.cy + dy / unit(); describe(); invalidate(); }
    } else if (gesture.kind === 'pinch' && pointers.size >= 2) {
      const pts = [...pointers.values()], d = Math.hypot(pts[0][0] - pts[1][0], pts[0][1] - pts[1][1]);
      if (d > 0 && gesture.distance > 0) zoomAt((pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2, gesture.distance / d);
      gesture.distance = d;
    }
  });
  function release(event) {
    if (!pointers.has(event.pointerId)) return; const p = pointers.get(event.pointerId); pointers.delete(event.pointerId);
    if (gesture && gesture.kind === 'drag' && gesture.moved <= 6 && event.type === 'pointerup') { state.probe = toPlane(p[0], p[1]); recomputeOrbit(); describe(); invalidate(); }
    gesture = null;
  }
  overlay.addEventListener('pointerup', release); overlay.addEventListener('pointercancel', release);
  overlay.addEventListener('wheel', event => { event.preventDefault(); const p = local(event); zoomAt(p[0], p[1], Math.exp(Math.min(1, Math.max(-1, event.deltaY / 240)))); }, { passive: false });
  overlay.addEventListener('keydown', event => {
    const move = state.half * 0.12, keys = { ArrowLeft: [-move, 0], ArrowRight: [move, 0], ArrowUp: [0, move], ArrowDown: [0, -move] };
    if (keys[event.key]) { event.preventDefault(); state.cx += keys[event.key][0]; state.cy += keys[event.key][1]; describe(); invalidate(); }
    else if (event.key === '+' || event.key === '=') zoomAt(cssW / 2, cssH / 2, 1 / 1.4); else if (event.key === '-') zoomAt(cssW / 2, cssH / 2, 1.4);
  });

  /* ---------- loop, visibility, embedding ---------- */
  let raf = 0, last = 0, dirty = true, sharpenAt = 0, remoteActive = !embedded, inView = true;
  const active = () => remoteActive && inView && !document.hidden;
  function invalidate() { dirty = true; quality = gl ? 0.55 : 1; sharpenAt = performance.now() + 170; wake(); }
  function wake() { if (active() && !raf) raf = requestAnimationFrame(tick); }
  function tick(now) {
    raf = 0; if (!active()) { last = 0; return; }
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016; last = now;
    if (state.playing) {
      state.cut = (state.cut + dt * TAU / 26) % TAU; fields.cut.value = state.cut; outs.cut.value = piLabel(state.cut);
      recomputeOrbit(); describe(); dirty = true; quality = gl ? 0.55 : 1;
    } else if (sharpenAt && now >= sharpenAt) { sharpenAt = 0; quality = 1; dirty = true; }
    if (dirty) { dirty = false; drawPlane(); drawOverlay(); drawDiagram(); }
    if (state.playing || sharpenAt) raf = requestAnimationFrame(tick); else last = 0;
  }
  function visibility() { if (active()) { dirty = true; wake(); } else { cancelAnimationFrame(raf); raf = 0; last = 0; } }
  document.addEventListener('visibilitychange', visibility);
  if ('IntersectionObserver' in window) new IntersectionObserver(entries => { inView = entries[0].isIntersecting; visibility(); }, { rootMargin: '120px 0px' }).observe(lab);
  window.addEventListener('message', event => {
    if (event.source !== window.parent || event.origin !== location.origin || !event.data) return;
    if (event.data.type === 'atlas-interactive-visibility') { remoteActive = event.data.active === true; visibility(); }
    if (event.data.type === 'atlas-interactive-viewport' && Number.isFinite(event.data.height)) document.documentElement.style.setProperty('--ix-fit', Math.round(event.data.height) + 'px');
  });
  if (embedded) {
    const announce = () => window.parent.postMessage({ type: 'atlas-interactive-size', height: Math.ceil(document.body.getBoundingClientRect().height) + 2 }, location.origin);
    new ResizeObserver(announce).observe(document.body); window.addEventListener('load', announce);
    window.parent.postMessage({ type: 'atlas-interactive-ready' }, location.origin);
  }
  window.addEventListener('pageshow', () => { if (!embedded) { remoteActive = true; visibility(); } else window.parent.postMessage({ type: 'atlas-interactive-ready' }, location.origin); });
  window.addEventListener('pagehide', () => { remoteActive = false; visibility(); });
  let resizeTimer = 0;
  function resize() { const rect = overlay.getBoundingClientRect(); cssW = Math.max(1, rect.width); cssH = Math.max(1, rect.height); dpr = Math.min(window.devicePixelRatio || 1, 2); }
  new ResizeObserver(() => { resize(); clearTimeout(resizeTimer); resizeTimer = setTimeout(buildDiagram, 160); invalidate(); }).observe(lab);

  /* ---------- start ---------- */
  resize();
  if (!buildGL()) { $('zb-fallback').hidden = false; state.playing = false; }
  syncFields(); syncModes(); recomputeOrbit(); describe(); setPlaying(state.playing); buildDiagram();
  window.__zetaLab = { state, shade, renderSoftware, setParam, setPlaying, invalidate, get gpu() { return !!gl; }, get orbit() { return orbit; }, get verdict() { return verdict; } };
  invalidate();
}());
