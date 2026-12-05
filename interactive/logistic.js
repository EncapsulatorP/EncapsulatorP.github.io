/* Logistic swallows: one flock driven by x -> r x (1 - x), flown on a Möbius band,
 * unfolded onto the donut skin, read as Collatz parities, then released into a
 * two-dimensional Navier–Stokes flow on the same skin. Local scripts only.
 */
(function () {
  'use strict';
  const lab = document.getElementById('swallow-lab');
  if (!lab || !window.LogisticMath || !window.LogisticFluid) return;
  const M = window.LogisticMath, TAU = Math.PI * 2;
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const mix = (a, b, t) => a + (b - a) * t;
  const ramp = (v, a, b) => clamp((v - a) / (b - a), 0, 1);
  const ease = t => t * t * (3 - 2 * t);
  const wrapPi = a => a - TAU * Math.floor((a + Math.PI) / TAU);
  const embedded = window.parent !== window;
  if (embedded) document.documentElement.classList.add('ix-embedded');

  /* ---------- model constants ---------- */
  const RING = 2, TUBE = 1, NX = 256, NY = 128, GATES = 6, MAX_FLOCK = 48, OCEAN = 150, BIRDS = MAX_FLOCK + OCEAN;
  const OMEGA0 = 26, NU_SMOOTH = 4e-3;
  const fluid = new window.LogisticFluid.Fluid(NX, NY, TAU * RING, TAU * TUBE);

  const state = {
    r: 3.83, flock: 24, nu: Math.pow(10, -4.7), tau: 0, target: 0, journey: false, journeyClock: 0, paused: false,
    roll: 0, klein: 0, kleinShown: 0, fluidOn: false, release: 0, clock: 0, inkScale: 1, rough: 0, rough0: 0, enstrophy: 0, lyap: 0
  };
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- flock ---------- */
  const birds = [];
  for (let i = 0; i < BIRDS; i++) {
    const x = 0.08 + 0.84 * ((i * 0.6180339887) % 1);
    birds.push({ ocean: i >= MAX_FLOCK, U: (i / MAX_FLOCK) * 2 * TAU % (2 * TAU), x, xPrev: x, speed: 0.5 + 0.05 * ((i * 7) % 5), u: 0, p: 0, fu: 0, fp: 0, hx: 1, hy: 0.4, fold: 0, xs: x, phase: i * 1.7 });
  }
  function flightPosition(b, dt) {
    const gateSpan = TAU / GATES, before = Math.floor(b.U / gateSpan);
    b.U += b.speed * dt;
    if (Math.floor(b.U / gateSpan) !== before) { b.xPrev = b.x; b.x = M.f(state.r, b.x); if (!(b.x > 1e-9 && b.x < 1 - 1e-9)) b.x = 0.137 + 0.7 * Math.random(); }
    if (b.U >= 2 * TAU) b.U -= 2 * TAU;
    const within = (b.U % gateSpan) / gateSpan;
    b.xs = mix(b.xPrev, b.x, ease(ramp(within, 0, 0.38)));
    const beta = Math.acos(clamp(2 * b.xs - 1, -1, 1));
    b.fu = wrapPi(b.U);
    const secondLap = b.U > Math.PI && b.U < 3 * Math.PI;
    // Donut gluing puts the second lap at beta + PI, Klein gluing at PI - beta. The swallow slides
    // between the two around the rim (through PI) instead of jumping when the slider passes 50%.
    const kleinTarget = state.klein > 0.5 && state.tau < 1.03 ? 1 : 0;
    b.glue = b.glue === undefined ? kleinTarget : b.glue + clamp(kleinTarget - b.glue, -dt / 0.7, dt / 0.7);
    b.fp = (secondLap ? mix(beta + Math.PI, Math.PI - beta, ease(b.glue)) : beta) + b.fu / 2;
  }

  /* ---------- 2D instruments ---------- */
  const rIn = $('sw-r'), rOut = $('sw-r-out'), nuIn = $('sw-nu'), nuOut = $('sw-nu-out'), countIn = $('sw-count'), countOut = $('sw-count-out');
  const bifCanvas = $('sw-bif'), bifFrame = $('sw-bif-frame'), bitsEl = $('sw-bits'), collatzEl = $('sw-collatz');
  const regimeEl = $('sw-regime'), lyapEl = $('sw-lyap'), roughEl = $('sw-rough'), enstEl = $('sw-enst');
  const captionEl = $('sw-caption'), leadEl = $('sw-lead'), journeyBtn = $('sw-journey'), pauseBtn = $('sw-pause');
  const actButtons = Array.from(lab.querySelectorAll('.sw-acts button')), presetButtons = Array.from(lab.querySelectorAll('.sw-presets button'));
  const R_MIN = 2.8, R_MAX = 4;
  let bifImage = null;

  function buildBifurcation() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.max(60, Math.floor(bifFrame.clientWidth * dpr)), h = Math.max(60, Math.floor(bifFrame.clientHeight * dpr));
    bifCanvas.width = w; bifCanvas.height = h;
    const off = document.createElement('canvas'); off.width = w; off.height = h;
    const c = off.getContext('2d'); if (!c) return;
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
    const img = c.getImageData(0, 0, w, h), d = img.data;
    for (let px = 0; px < w; px++) {
      const r = R_MIN + (R_MAX - R_MIN) * px / (w - 1); let x = 0.5;
      for (let i = 0; i < 400; i++) x = r * x * (1 - x);
      for (let i = 0; i < 140; i++) {
        x = r * x * (1 - x);
        const py = Math.round((1 - x) * (h - 1)), k = (py * w + px) * 4, blue = x > 0.5;
        const a = 0.34; d[k] = d[k] * (1 - a) + (blue ? 40 : 224) * a; d[k + 1] = d[k + 1] * (1 - a) + (blue ? 76 : 69) * a; d[k + 2] = d[k + 2] * (1 - a) + (blue ? 173 : 127) * a;
      }
    }
    c.putImageData(img, 0, 0); bifImage = off; drawBifurcation();
  }
  function drawBifurcation() {
    const c = bifCanvas.getContext('2d'); if (!c || !bifImage) return;
    const w = bifCanvas.width, h = bifCanvas.height, s = w / Math.max(1, bifFrame.clientWidth);
    c.drawImage(bifImage, 0, 0);
    c.strokeStyle = '#8a93ad'; c.setLineDash([4 * s, 4 * s]); c.lineWidth = s; c.beginPath(); c.moveTo(0, h / 2); c.lineTo(w, h / 2); c.stroke(); c.setLineDash([]);
    const x = (state.r - R_MIN) / (R_MAX - R_MIN) * (w - 1);
    c.strokeStyle = '#ee9a12'; c.lineWidth = 2 * s; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke();
    for (let i = 0; i < state.flock; i++) { const b = birds[i]; c.fillStyle = b.xs > 0.5 ? '#284cad' : '#e0457f'; c.beginPath(); c.arc(x, (1 - b.xs) * (h - 1), (i === 0 ? 4 : 2.6) * s, 0, TAU); c.fill(); }
    c.fillStyle = '#525c74'; c.font = (10 * s) + 'px ui-monospace,monospace'; c.fillText('x = ½', 5 * s, h / 2 - 4 * s); c.fillText('r = ' + R_MIN, 5 * s, h - 5 * s); c.textAlign = 'right'; c.fillText('r = 4', w - 5 * s, h - 5 * s); c.textAlign = 'left';
  }
  function scrub(event) { const rect = bifFrame.getBoundingClientRect(); setR(R_MIN + (R_MAX - R_MIN) * clamp((event.clientX - rect.left) / rect.width, 0, 1)); }
  bifFrame.addEventListener('pointerdown', e => { bifFrame.setPointerCapture(e.pointerId); scrub(e); });
  bifFrame.addEventListener('pointermove', e => { if (e.buttons) scrub(e); });

  function describeMap() {
    const r = state.r, att = r >= 3.99995 ? { period: 0, points: Array.from(M.orbit(4, 600, 24, 0.2137)) } : M.attractor(r);
    state.lyap = M.lyapunov(r === 4 ? 3.9999999 : r);
    lyapEl.textContent = (state.lyap >= 0 ? '+' : '−') + Math.abs(state.lyap).toFixed(3);
    bitsEl.replaceChildren(); collatzEl.replaceChildren();
    const chip = bit => { const i = document.createElement('i'); i.textContent = bit; if (bit) i.className = 'one'; return i; };
    const small = text => { const s = document.createElement('small'); s.textContent = text; return s; };
    if (att.period) {
      const cyc = M.collatzCycle(M.foldWord(att.points));
      regimeEl.textContent = att.period === 1 ? 'Fixed point' : 'Period ' + att.period;
      cyc.bits.forEach(bit => bitsEl.append(chip(bit)));
      const tail = document.createElement('span'); tail.textContent = 'repeats'; bitsEl.append(tail);
      collatzEl.append(cyc.cycle.map(M.fraction).join(' → ') + (cyc.period > 1 ? ' → …' : ' (fixed)'));
      collatzEl.append(small('Start c/(2^' + cyc.period + ' − 3^' + cyc.ones + '). 1 = odd step (3x+1)/2, 0 = even step x/2.'));
    } else {
      const bits = M.foldWord(att.points).slice(0, 16);
      regimeEl.textContent = state.lyap > 0 ? 'Aperiodic sample' : 'Long period';
      bits.forEach(bit => bitsEl.append(chip(bit)));
      const tail = document.createElement('span'); tail.textContent = '…'; bitsEl.append(tail);
      collatzEl.append('n ≡ ' + M.terras(bits) + ' (mod 2¹⁶)');
      collatzEl.append(small('The one residue whose first 16 Collatz parities match this word.'));
    }
  }
  let describeTimer = 0;
  function setR(value) {
    state.r = clamp(Math.round(value * 10000) / 10000, R_MIN, R_MAX);
    rIn.value = state.r; rOut.value = state.r.toFixed(4);
    presetButtons.forEach(b => b.setAttribute('aria-pressed', String(Math.abs(parseFloat(b.dataset.r) - state.r) < 5e-5)));
    clearTimeout(describeTimer); describeTimer = setTimeout(describeMap, 40);
    wake();
  }
  rIn.addEventListener('input', () => setR(parseFloat(rIn.value)));
  presetButtons.forEach(b => b.addEventListener('click', () => setR(parseFloat(b.dataset.r))));
  nuIn.addEventListener('input', () => { state.nu = Math.pow(10, parseFloat(nuIn.value)); nuOut.value = state.nu.toExponential(1); wake(); });
  const kleinIn = $('sw-klein'), kleinOut = $('sw-klein-out');
  kleinIn.addEventListener('input', () => {
    state.klein = parseFloat(kleinIn.value) / 100; kleinOut.value = Math.round(state.klein * 100) + '%';
    if (state.klein > 0 && state.target > 1) goTo(1); else wake();
  });
  countIn.addEventListener('input', () => { state.flock = parseInt(countIn.value, 10); countOut.value = String(state.flock); wake(); });

  /* ---------- acts ---------- */
  const captions = [
    ['Flight.', ' Every swallow is one orbit: its lane across the band is xₙ and each gate applies x → r·x(1 − x). The half-twist swaps x with 1 − x, and the map sends both to the same place, so the flock closes up on a Möbius band.'],
    ['Unfold.', ' The paper opens: the two faces of the band peel apart into the skin of the donut. A lane x becomes an angle φ with x = (1 − cos φ)/2. At r = 4 the map is exactly φ → 2φ, a binary shift. Read the folds as Collatz parities: each flight names one Collatz cycle.'],
    ['Navier–Stokes.', ' The wakes are vortex sheets, blue turning one way and pink the other. The donut skin is a periodic sheet, so the wakes now obey the 2D Navier–Stokes equation. Sheets one cell wide roll up into spirals: rough data.'],
    ['Ocean.', ' Viscosity rounds every edge. On this periodic sheet the flow is smooth for all t > 0, and the roughness readout falls. The flock drifts as tracers among swallows scattered at random.']
  ];
  const kleinCaption = ['Klein bottle.', ' Cut the donut at the dashed seam, flip one end and glue it back: the round tube becomes a figure-8 and the surface has one side. The flip sends x to 1 − x, the map’s own symmetry, so the flock flies on unchanged. The crease x = ½ is the circle where the surface passes through itself, and every wake is one colour because there is no second face.'];
  let shownAct = -1;
  function showAct(act) {
    const klein = act <= 1 && state.kleinShown > 0.5, key = act + (klein ? 10 : 0);
    if (key === shownAct) return; shownAct = key;
    actButtons.forEach(b => b.setAttribute('aria-pressed', String(Number(b.dataset.act) === act)));
    const text = klein ? kleinCaption : captions[act];
    const strong = document.createElement('strong'); strong.textContent = text[0];
    captionEl.replaceChildren(strong, text[1]);
  }
  function goTo(act, fromJourney) { state.target = act; if (!fromJourney) setJourney(false); cameraAuto = true; wake(); }
  function setJourney(on) { state.journey = on; state.journeyClock = 0; journeyBtn.setAttribute('aria-pressed', String(on)); journeyBtn.textContent = on ? '■ Stop the journey' : '▶ Play the journey'; if (on) { state.paused = false; syncPause(); } }
  function syncPause() { pauseBtn.setAttribute('aria-pressed', String(state.paused)); pauseBtn.textContent = state.paused ? 'Resume' : 'Pause'; }
  actButtons.forEach(b => b.addEventListener('click', () => goTo(Number(b.dataset.act))));
  journeyBtn.addEventListener('click', () => { setJourney(!state.journey); if (state.journey) { cameraAuto = true; if (state.target === 3) state.target = 0; } wake(); });
  pauseBtn.addEventListener('click', () => { state.paused = !state.paused; syncPause(); wake(); });
  const DWELL = [7, 8, 11, 12];

  /* ---------- fluid coupling ---------- */
  function splat(gx, gy, amount) {
    const i = Math.floor(gx), j = Math.floor(gy), fx = gx - i, fy = gy - j;
    const i0 = ((i % NX) + NX) % NX, i1 = (i0 + 1) % NX, j0 = ((j % NY) + NY) % NY, j1 = (j0 + 1) % NY, w = fluid.w;
    w[j0 * NX + i0] += amount * (1 - fx) * (1 - fy); w[j0 * NX + i1] += amount * fx * (1 - fy);
    w[j1 * NX + i0] += amount * (1 - fx) * fy; w[j1 * NX + i1] += amount * fx * fy;
  }
  function startFluid() {
    let max = 0; const w = fluid.w; for (let k = 0; k < w.length; k++) { const a = Math.abs(w[k]); if (a > max) max = a; }
    const gain = max > 1e-9 ? OMEGA0 / max : 0; for (let k = 0; k < w.length; k++) w[k] *= gain;
    fluid.hasPrev = false; fluid.time = 0; fluid.solve(0, 0);
    state.fluidOn = true; state.rough0 = fluid.diagnostics().maxGrad;
    for (let i = 0; i < BIRDS; i++) { const b = birds[i]; if (b.ocean) { b.u = wrapPi(Math.random() * TAU); b.p = Math.random() * TAU; } else { b.u = b.fu; b.p = b.fp; } }
  }
  function stopFluid() { state.fluidOn = false; fluid.hasPrev = false; }

  /* ---------- simulation step ---------- */
  function simulate(dt) {
    state.clock += dt;
    // act timeline
    if (state.journey) {
      if (Math.abs(state.tau - state.target) < 1e-3) { state.journeyClock += dt; if (state.journeyClock > DWELL[state.target]) { state.journeyClock = 0; state.target = (state.target + 1) % 4; cameraAuto = true; } }
    }
    const rate = state.target < state.tau ? 0.9 : 0.34;
    state.tau += clamp(state.target - state.tau, -rate * dt, rate * dt);
    if (!state.fluidOn && state.tau > 1.03) startFluid();
    if (state.fluidOn && state.tau < 0.97) stopFluid();
    state.release = state.fluidOn ? Math.min(1, state.release + dt / 1.6) : Math.max(0, state.release - dt / 1.2);
    showAct(state.tau < 0.5 ? 0 : state.tau < 1.5 ? 1 : state.tau < 2.5 ? 2 : 3);
    if (!state.fluidOn) state.roll += dt * (0.1 + 0.22 * Math.max(0, state.lyap)) * (1 - ramp(state.tau, 0.6, 1));

    // flight: always advancing, so the flock is ready to refold
    for (let i = 0; i < MAX_FLOCK; i++) flightPosition(birds[i], dt);

    const oceanMix = ease(ramp(state.tau, 2, 3));
    if (state.fluidOn) {
      const nu = Math.exp(mix(Math.log(state.nu), Math.log(Math.max(state.nu, NU_SMOOTH)), oceanMix));
      const steps = oceanMix > 0.3 && dt < 0.022 ? 2 : 1; let advanced = 0;
      for (let s = 0; s < steps; s++) advanced += fluid.step(0.02, nu, 0.012);
      const sx = advanced / fluid.dx, sy = advanced / fluid.dy;
      for (let i = 0; i < BIRDS; i++) {
        const b = birds[i]; if (!b.ocean && i >= state.flock) continue;
        const gx = (b.u / TAU) * NX, gy = (b.p / TAU) * NY;
        const uu = fluid.sample(fluid.u, gx, gy), vv = fluid.sample(fluid.v, gx, gy);
        b.u = wrapPi(b.u + uu * sx * TAU / NX); b.p = ((b.p + vv * sy * TAU / NY) % TAU + TAU) % TAU;
        b.fluidU = uu; b.fluidV = vv; b.fluidW = fluid.sample(fluid.w, gx, gy);
      }
    } else {
      // wake ink: deposit and fade
      const fade = Math.exp(-dt / 5.5), w = fluid.w; for (let k = 0; k < w.length; k++) w[k] *= fade;
      for (let i = 0; i < state.flock; i++) {
        const b = birds[i], sign = Math.sin(b.fp - b.fu / 2) >= 0 ? 1 : -1;
        splat((b.fu / TAU) * NX, (b.fp / TAU) * NY, sign * dt * 6);
      }
    }
    // positions, headings, folds
    for (let i = 0; i < BIRDS; i++) {
      const b = birds[i], m = b.ocean ? 1 : ease(state.release);
      if (b.ocean) { if (!state.fluidOn) continue; }
      else if (i >= state.flock) continue;
      const prevU = b.du === undefined ? b.fu : b.du, prevP = b.dp === undefined ? b.fp : b.dp;
      if (b.ocean) { b.du = b.u; b.dp = b.p; }
      else { b.du = wrapPi(b.fu + wrapPi(b.u - b.fu) * m); b.dp = b.fp + wrapPi(b.p - b.fp) * m; }
      let hx = wrapPi(b.du - prevU) * RING, hy = wrapPi(b.dp - prevP) * TUBE;
      if (state.fluidOn && m > 0.6) { hx = b.fluidU || 0; hy = b.fluidV || 0; }
      const len = Math.hypot(hx, hy);
      if (len > 1e-7) { const k = 1 - Math.exp(-dt * 6); b.hx = mix(b.hx, hx / len, k); b.hy = mix(b.hy, hy / len, k); }
      const flightFold = (1 - 2 * b.xs) * 0.95 + 0.16 * Math.sin(state.clock * 5 + b.phase);
      const fluidFold = 0.25 + 0.75 * Math.tanh((b.fluidW || 0) / 9) + 0.2 * Math.sin(state.clock * 3 + b.phase);
      b.fold = mix(b.ocean ? fluidFold : flightFold, fluidFold, b.ocean ? 1 : m);
    }
  }

  /* ---------- WebGL scene ---------- */
  const host = $('sw-canvas');
  let renderer = null, scene, camera, controls, paperUniforms, birdUniforms, inkTexture, inkData, inkHalf, birdMeshes = [], iPos, iHead, iParam, cameraAuto = true, webgl2 = false;

  const EMBED = `
    uniform float uInflate; uniform float uKlein; uniform float uRoll; uniform float uBend; uniform float uRollOut; uniform vec2 uTile; uniform float uTileOn;
    const float RING = 2.0; const float TUBE = 1.0; const float PI = 3.14159265358979;
    float wrapPi(float a) { return a - 2.0 * PI * floor((a + PI) / (2.0 * PI)); }
    float sOverK(float k, float p) { return abs(k) < 1e-4 ? p : sin(k * p) / k; }
    float cmOverK(float k, float p) { return abs(k) < 1e-4 ? 0.5 * k * p * p : (1.0 - cos(k * p)) / k; }
    /* u: toroidal angle in [-PI, PI]. q: poloidal angle measured from the top of the tube, in [-PI, PI]. */
    vec3 embed(float u, float q) {
      float d; float y;
      if (uRollOut > 0.0) {
        float k2 = (1.0 - uRollOut) / TUBE; float s = TUBE * q;
        d = -sOverK(k2, s); y = TUBE - cmOverK(k2, s) - TUBE * uRollOut;
      } else {
        float th = 0.5 * u + uRoll; float b = q + 0.5 * PI - uRoll - 0.5 * u;
        float cw = TUBE * cos(b); float sn = TUBE * (uInflate * sin(b) * (1.0 - uKlein) + uKlein * 0.8 * sin(2.0 * b));
        d = cw * cos(th) - sn * sin(th); y = cw * sin(th) + sn * cos(th);
      }
      float k1 = (1.0 - uBend) / RING; float p = RING * u;
      vec3 pos = vec3(d * cos(k1 * p) - cmOverK(k1, p) + RING * (1.0 - uBend), y, d * sin(k1 * p) + sOverK(k1, p));
      return pos + uTileOn * vec3(2.0 * PI * TUBE * uTile.x, 0.0, 2.0 * PI * RING * uTile.y);
    }
    void frame(float u, float q, out vec3 P, out vec3 Tu, out vec3 Tq, out vec3 N) {
      const float e = 0.012;
      P = embed(u, q);
      vec3 du = embed(u + e, q) - embed(u - e, q); vec3 dq = embed(u, q + e) - embed(u, q - e);
      Tu = normalize(du); N = normalize(cross(dq, du)); Tq = normalize(cross(Tu, N));
    }`;

  const PAPER_VERT = EMBED + `
    attribute vec2 aGrid; attribute float aParity; uniform float uCrumple;
    varying vec2 vAngles; varying vec3 vWorld;
    void main() {
      float u = (aGrid.x - 0.5) * 2.0 * PI; float q = (aGrid.y - 0.5) * 2.0 * PI;
      vec3 P; vec3 Tu; vec3 Tq; vec3 N; frame(u, q, P, Tu, Tq, N);
      P += N * aParity * uCrumple;
      vAngles = vec2(u, q + 0.5 * PI - uRoll); vWorld = P;
      gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.0);
    }`;
  const PAPER_FRAG = `
    precision highp float;
    uniform float uKleinTint; uniform sampler2D uInk; uniform float uInkGain; uniform float uByte; uniform float uFluidMix; uniform float uOcean; uniform float uGates; uniform vec3 uEye; uniform float uFade;
    varying vec2 vAngles; varying vec3 vWorld;
    const float PI = 3.14159265358979;
    float lineAt(float v, float width) { return 1.0 - smoothstep(0.0, width, abs(v) / max(fwidth(v), 1e-6)); }
    void main() {
      float u = vAngles.x; float psi = vAngles.y; float beta = psi - 0.5 * u;
      float face = sin(beta);
      vec3 dorsal = vec3(0.905, 0.930, 0.992); vec3 ventral = vec3(0.996, 0.925, 0.948);
      vec3 twoFaces = mix(ventral, dorsal, smoothstep(-0.04, 0.04, face));
      vec3 base = mix(mix(twoFaces, vec3(0.93, 0.915, 0.985), uKleinTint), vec3(0.975, 0.98, 0.995), uFluidMix);
      float w = texture2D(uInk, vec2(u / (2.0 * PI), psi / (2.0 * PI))).r;
      if (uByte > 0.5) w = (w - 0.5) * 2.0; else w *= uInkGain;
      float mag = 1.0 - exp(-2.6 * abs(w));
      vec3 warm = mix(vec3(0.957, 0.42, 0.62), vec3(0.42, 0.20, 0.72), smoothstep(0.55, 1.0, mag));
      vec3 cool = mix(vec3(0.20, 0.52, 0.90), vec3(0.09, 0.19, 0.55), smoothstep(0.55, 1.0, mag));
      vec3 col = mix(base, w > 0.0 ? cool : warm, smoothstep(0.02, 0.75, mag));
      float guides = 1.0 - uFluidMix;
      float edge = lineAt(abs(face), 2.2); float crease = lineAt(abs(cos(beta)), 1.3) * step(0.5, fract(u * 18.0 / PI));
      float gates = lineAt(sin(0.5 * uGates * u), 1.0) * 0.5; float seam = lineAt(cos(0.5 * u), 1.6) * step(0.5, fract(psi * 6.0 / PI));
      col = mix(col, vec3(0.42, 0.27, 0.77), crease * 0.75 * guides);
      col = mix(col, vec3(0.55, 0.60, 0.74), gates * 0.55 * guides);
      col = mix(col, vec3(0.93, 0.60, 0.07), max(edge, seam) * 0.95 * guides);
      vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
      vec3 toEye = normalize(uEye - vWorld); if (dot(n, toEye) < 0.0) n = -n;
      float light = 0.80 + 0.20 * clamp(dot(n, normalize(vec3(0.35, 0.85, 0.4))), -1.0, 1.0);
      light += 0.10 * pow(max(dot(n, normalize(toEye + vec3(0.35, 0.85, 0.4))), 0.0), 24.0);
      col *= mix(light, 1.0, uOcean * 0.6);
      float dist = length(uEye - vWorld);
      col = mix(col, vec3(0.955, 0.962, 0.985), clamp(smoothstep(13.0, 34.0, dist) * uOcean + (1.0 - uFade), 0.0, 1.0));
      gl_FragColor = vec4(col, 1.0);
    }`;
  const BIRD_VERT = EMBED + `
    attribute vec3 aModel; attribute float aFoldWeight;
    attribute vec2 iPos; attribute vec2 iHead; attribute vec4 iParam;
    varying vec3 vWorld; varying vec3 vUp; varying float vLead; varying float vAlpha;
    void main() {
      float u = wrapPi(iPos.x); float q = wrapPi(iPos.y + uRoll - 0.5 * PI);
      vec3 P; vec3 Tu; vec3 Tq; vec3 N; frame(u, q, P, Tu, Tq, N);
      vec3 F = normalize(Tu * iHead.x + Tq * iHead.y); vec3 Rv = normalize(cross(F, N));
      float a = iParam.x * aFoldWeight; float size = iParam.y * iParam.w;
      vec3 m = aModel; float span = abs(m.x);
      m.x = m.x * cos(a); m.y = m.y + span * sin(a) * 0.72;
      vec3 world = P + N * (0.03 + 0.8 * size) + size * (Rv * m.x + N * m.y + F * m.z);
      vWorld = world; vUp = N; vLead = iParam.z; vAlpha = iParam.w;
      gl_Position = projectionMatrix * viewMatrix * vec4(world, 1.0);
    }`;
  const BIRD_FRAG = `
    precision highp float;
    uniform vec3 uEye; uniform float uOcean; uniform float uFade;
    varying vec3 vWorld; varying vec3 vUp; varying float vLead; varying float vAlpha;
    void main() {
      if (vAlpha < 0.02) discard;
      vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
      vec3 toEye = normalize(uEye - vWorld); if (dot(n, toEye) < 0.0) n = -n;
      float top = step(0.0, dot(n, vUp));
      float lit = 0.62 + 0.38 * clamp(dot(n, normalize(vec3(0.35, 0.85, 0.4))) * 0.5 + 0.5, 0.0, 1.0);
      float hue = fract(vLead);
      vec3 deep = mix(vec3(0.07, 0.15, 0.46), vec3(0.30, 0.16, 0.60), hue);
      vec3 bright = mix(vec3(0.16, 0.40, 0.88), vec3(0.52, 0.36, 0.90), hue);
      vec3 dorsal = mix(deep, bright, lit);
      vec3 ventral = mix(vec3(0.80, 0.36, 0.05), vec3(0.98, 0.66, 0.16), lit);
      if (vLead > 0.95) { dorsal = mix(vec3(0.86, 0.40, 0.04), vec3(1.0, 0.72, 0.20), lit); ventral = mix(vec3(0.07, 0.15, 0.46), vec3(0.16, 0.40, 0.88), lit); }
      vec3 col = mix(ventral, dorsal, top);
      col = mix(vec3(0.955, 0.962, 0.985), col, uFade);
      float dist = length(uEye - vWorld);
      col = mix(col, vec3(0.955, 0.962, 0.985), smoothstep(13.0, 34.0, dist) * uOcean);
      gl_FragColor = vec4(col, 1.0);
    }`;

  function buildScene() {
    const THREE = window.THREE; if (!THREE) return false;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' }); } catch (error) { return false; }
    webgl2 = renderer.capabilities.isWebGL2;
    if (!webgl2 && !renderer.extensions.get('OES_standard_derivatives')) { renderer.dispose(); renderer = null; return false; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.setClearColor(0xffffff, 0);
    host.append(renderer.domElement); renderer.domElement.tabIndex = 0; renderer.domElement.setAttribute('aria-label', 'Drag to orbit, scroll or pinch to zoom');
    scene = new THREE.Scene(); camera = new THREE.PerspectiveCamera(38, 1, 0.1, 200); camera.position.set(6.4, 4.6, 3.4);
    controls = new THREE.OrbitControls(camera, renderer.domElement); controls.enableDamping = true; controls.enablePan = false; controls.minDistance = 4; controls.maxDistance = 30; controls.maxPolarAngle = 1.5;
    controls.addEventListener('start', () => { cameraAuto = false; wake(); }); controls.addEventListener('change', wake);
    $('sw-camera').addEventListener('click', () => { cameraAuto = true; wake(); });

    // ink texture
    if (webgl2) { inkHalf = new Uint16Array(NX * NY); inkTexture = new THREE.DataTexture(inkHalf, NX, NY, THREE.RedFormat, THREE.HalfFloatType); }
    else { inkData = new Uint8Array(NX * NY * 4); inkTexture = new THREE.DataTexture(inkData, NX, NY, THREE.RGBAFormat, THREE.UnsignedByteType); }
    inkTexture.wrapS = inkTexture.wrapT = THREE.RepeatWrapping; inkTexture.magFilter = inkTexture.minFilter = THREE.LinearFilter; inkTexture.needsUpdate = true;

    const shared = { uKlein: { value: 0 }, uKleinTint: { value: 0 }, uInflate: { value: 0.05 }, uRoll: { value: 0 }, uBend: { value: 0 }, uRollOut: { value: 0 }, uTileOn: { value: 0 }, uEye: { value: new THREE.Vector3() }, uOcean: { value: 0 } };
    // paper: one sheet, Yoshimura-style alternate vertices for the crease pattern
    const SU = 72, SQ = 26, grid = [], parity = [], index = [];
    for (let j = 0; j <= SQ; j++) for (let i = 0; i <= SU; i++) { grid.push(i / SU, j / SQ); parity.push((i + j) % 2 ? 1 : -1); }
    for (let j = 0; j < SQ; j++) for (let i = 0; i < SU; i++) {
      const a = j * (SU + 1) + i, b = a + 1, c = a + SU + 1, d = c + 1;
      if ((i + j) % 2) index.push(a, b, d, a, d, c); else index.push(a, b, c, b, d, c);
    }
    const paperGeometry = new THREE.BufferGeometry();
    paperGeometry.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((SU + 1) * (SQ + 1) * 3), 3));
    paperGeometry.setAttribute('aGrid', new THREE.Float32BufferAttribute(grid, 2)); paperGeometry.setAttribute('aParity', new THREE.Float32BufferAttribute(parity, 1)); paperGeometry.setIndex(index);
    paperUniforms = Object.assign({ uInk: { value: inkTexture }, uInkGain: { value: 1 }, uByte: { value: webgl2 ? 0 : 1 }, uFluidMix: { value: 0 }, uGates: { value: GATES }, uCrumple: { value: 0 } }, shared);
    const tiles = []; for (let tx = -3; tx <= 2; tx++) for (let tz = -1; tz <= 1; tz++) tiles.push([tx, tz]);
    tiles.forEach(([tx, tz]) => {
      const center = tx === 0 && tz === 0;
      const uniforms = Object.assign({}, paperUniforms, { uTile: { value: new THREE.Vector2(tx, tz) }, uFade: { value: center ? 1 : 0 } });
      const material = new THREE.ShaderMaterial({ uniforms, vertexShader: PAPER_VERT, fragmentShader: PAPER_FRAG, side: THREE.DoubleSide, extensions: { derivatives: true } });
      const mesh = new THREE.Mesh(paperGeometry, material); mesh.frustumCulled = false; mesh.userData = { center, uniforms, paper: true }; mesh.visible = center; scene.add(mesh);
    });

    // swallows: Neon's ten-facet origami bird, instanced
    const V = { nose: [0, 0.04, 1.16, 0], spine: [0, 0.14, 0.10, 0], keel: [0, -0.14, 0.15, 0], cL: [-0.64, 0.02, 0.05, 0.55], cR: [0.64, 0.02, 0.05, 0.55], tL: [-1.26, 0, -0.26, 1], tR: [1.26, 0, -0.26, 1], tailMid: [0, 0, -0.55, 0], tailL: [-0.36, 0.03, -1.18, 0], tailR: [0.36, 0.03, -1.18, 0] };
    const facets = [['nose', 'spine', 'cL'], ['nose', 'cR', 'spine'], ['nose', 'cL', 'tL'], ['nose', 'tR', 'cR'], ['spine', 'tailMid', 'cL'], ['spine', 'cR', 'tailMid'], ['nose', 'keel', 'cL'], ['nose', 'cR', 'keel'], ['spine', 'tailMid', 'tailL'], ['spine', 'tailR', 'tailMid']];
    const model = [], foldWeight = [];
    facets.forEach(tri => tri.forEach(name => { const v = V[name]; model.push(v[0], v[1], v[2]); foldWeight.push(v[3]); }));
    const birdGeometry = new THREE.InstancedBufferGeometry();
    birdGeometry.setAttribute('position', new THREE.Float32BufferAttribute(model, 3)); birdGeometry.setAttribute('aModel', new THREE.Float32BufferAttribute(model, 3)); birdGeometry.setAttribute('aFoldWeight', new THREE.Float32BufferAttribute(foldWeight, 1));
    iPos = new THREE.InstancedBufferAttribute(new Float32Array(BIRDS * 2), 2); iHead = new THREE.InstancedBufferAttribute(new Float32Array(BIRDS * 2), 2); iParam = new THREE.InstancedBufferAttribute(new Float32Array(BIRDS * 4), 4);
    [iPos, iHead, iParam].forEach(a => a.setUsage(THREE.DynamicDrawUsage));
    birdGeometry.setAttribute('iPos', iPos); birdGeometry.setAttribute('iHead', iHead); birdGeometry.setAttribute('iParam', iParam); birdGeometry.instanceCount = BIRDS;
    birdUniforms = shared;
    tiles.forEach(([tx, tz]) => {
      const center = tx === 0 && tz === 0;
      const uniforms = Object.assign({}, shared, { uTile: { value: new THREE.Vector2(tx, tz) }, uFade: { value: center ? 1 : 0 } });
      const material = new THREE.ShaderMaterial({ uniforms, vertexShader: BIRD_VERT, fragmentShader: BIRD_FRAG, side: THREE.DoubleSide, extensions: { derivatives: true } });
      const mesh = new THREE.Mesh(birdGeometry, material); mesh.frustumCulled = false; mesh.userData = { center, uniforms }; mesh.visible = center; scene.add(mesh); birdMeshes.push(mesh);
    });
    resize(); return true;
  }
  function resize() {
    if (!renderer) return; const w = Math.max(10, host.clientWidth), h = Math.max(10, host.clientHeight);
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }

  const CAMERA_ACTS = [{ radius: 8.7, polar: 1.0 }, { radius: 8.9, polar: 0.9 }, { radius: 15.5, polar: 0.42, azimuth: Math.PI / 2 }, { radius: 9.5, polar: 0.98, azimuth: Math.PI / 2 }];
  function updateCamera(dt) {
    if (!cameraAuto) { controls.autoRotate = false; controls.update(); return; }
    const THREE = window.THREE, sph = new THREE.Spherical().setFromVector3(camera.position.clone().sub(controls.target));
    const t = clamp(state.tau, 0, 3), i = Math.min(2, Math.floor(t)), f = ease(t - i), a = CAMERA_ACTS[i], b = CAMERA_ACTS[i + 1];
    const k = 1 - Math.exp(-dt * 2.2), flat = ease(ramp(state.tau, 1.15, 1.7));
    sph.radius = mix(sph.radius, mix(a.radius, b.radius, f) * Math.max(1, 1.22 / camera.aspect), k); sph.phi = mix(sph.phi, mix(a.polar, b.polar, f), k);
    if (flat > 0) sph.theta += wrapPi(Math.PI / 2 - sph.theta) * (1 - Math.exp(-dt * 3 * flat)); else sph.theta += dt * 0.07;
    camera.position.setFromSpherical(sph).add(controls.target); camera.lookAt(controls.target);
  }

  function render(dt) {
    if (!renderer) return;
    const tau = state.tau, inflate = mix(0.05, 1, ease(ramp(tau, 0, 1))), bend = ease(ramp(tau, 1.2, 1.68)), rollOut = ease(ramp(tau, 1.5, 2)), ocean = ease(ramp(tau, 2, 3));
    const u = paperUniforms; u.uInflate.value = inflate; u.uKlein.value = ease(state.kleinShown); u.uKleinTint.value = ease(state.kleinShown); u.uRoll.value = state.roll; u.uBend.value = bend; u.uRollOut.value = rollOut; u.uOcean.value = ocean;
    u.uTileOn.value = rollOut >= 1 ? 1 : 0; u.uFluidMix.value = ease(ramp(tau, 1.03, 1.45));
    u.uCrumple.value = (0.035 + 0.075 * Math.sin(Math.PI * ramp(tau, 0, 1))) * (1 - ease(ramp(tau, 1.05, 1.9)));
    scene.children.forEach(mesh => { if (mesh.userData.center) return; mesh.visible = rollOut >= 1 && ocean > 0.01; mesh.userData.uniforms.uFade.value = ocean; });
    // ink upload with automatic exposure
    const w = fluid.w; let max = 0; for (let k = 0; k < w.length; k += 3) { const a = Math.abs(w[k]); if (a > max) max = a; }
    const targetScale = Math.max(max * 0.55, 1e-6); state.inkScale = state.inkScale > targetScale * 4 || state.inkScale < targetScale / 4 ? targetScale : mix(state.inkScale, targetScale, 0.05);
    const inv = 1 / state.inkScale;
    if (webgl2) { const toHalf = window.THREE.DataUtils.toHalfFloat; for (let k = 0; k < w.length; k++) inkHalf[k] = toHalf(clamp(w[k] * inv, -60, 60)); u.uInkGain.value = 1; }
    else for (let k = 0; k < w.length; k++) inkData[k * 4] = 127.5 + 127.5 * clamp(w[k] * inv * 0.5, -1, 1);
    inkTexture.needsUpdate = true;
    // instances
    const pos = iPos.array, head = iHead.array, par = iParam.array, oceanFade = ease(ramp(tau, 1.9, 2.7));
    for (let i = 0; i < BIRDS; i++) {
      const b = birds[i], shown = b.ocean ? oceanFade : (i < state.flock ? 1 : 0);
      pos[i * 2] = b.du || 0; pos[i * 2 + 1] = b.dp || 0; head[i * 2] = b.hx; head[i * 2 + 1] = b.hy;
      par[i * 4] = b.fold; par[i * 4 + 1] = (i === 0 ? 0.3 : b.ocean ? 0.13 + 0.05 * ((i * 13) % 5) / 4 : 0.2) * mix(1, 0.8, ocean); par[i * 4 + 2] = i === 0 ? 1 : ((i * 0.37) % 0.9); par[i * 4 + 3] = shown;
    }
    iPos.needsUpdate = iHead.needsUpdate = iParam.needsUpdate = true;
    updateCamera(dt); u.uEye.value.copy(camera.position);
    renderer.render(scene, camera);
  }

  /* ---------- readouts ---------- */
  let readoutClock = 0;
  function readouts(dt) {
    readoutClock += dt; if (readoutClock < 0.2) return; readoutClock = 0;
    drawBifurcation();
    const lead = birds[0], lap = lead.U < TAU ? 1 : 2;
    leadEl.textContent = 'lead swallow\nx = ' + lead.xs.toFixed(4) + ' · fold ' + (lead.xs > 0.5 ? '1' : '0') + '\nlap ' + lap + ' of 2 · φ = ' + (Math.acos(clamp(1 - 2 * lead.xs, -1, 1)) * 180 / Math.PI).toFixed(0) + '°';
    if (state.fluidOn) {
      const d = fluid.diagnostics(); state.rough = d.maxGrad; state.enstrophy = d.enstrophy;
      roughEl.textContent = d.maxGrad.toFixed(0) + (state.rough0 ? ' · ' + Math.round(100 * d.maxGrad / state.rough0) + '%' : ''); enstEl.textContent = d.enstrophy.toFixed(2);
    } else { roughEl.textContent = 'wakes only'; enstEl.textContent = '–'; }
  }

  /* ---------- loop, visibility, embedding ---------- */
  let raf = 0, last = 0, remoteActive = !embedded, inView = true, idleUntil = 0;
  const active = () => remoteActive && inView && !document.hidden;
  function wake() { idleUntil = performance.now() + 1500; if (active() && !raf) raf = requestAnimationFrame(tick); }
  function tick(now) {
    raf = 0; if (!active()) { last = 0; return; }
    const dt = last ? Math.min((now - last) / 1000, 0.05) : 0.016; last = now;
    // Presentation state is refreshed every frame, so the Klein slider also works while paused.
    state.kleinShown = state.klein * (1 - ease(ramp(state.tau, 1.0, 1.25)));
    if (!state.paused) simulate(dt); else showAct(state.tau < 0.5 ? 0 : state.tau < 1.5 ? 1 : state.tau < 2.5 ? 2 : 3);
    render(dt); readouts(dt);
    // A camera 'change' during render may already have scheduled the next frame: keep exactly one.
    if (!state.paused || now < idleUntil) { if (!raf) raf = requestAnimationFrame(tick); } else if (!raf) last = 0;
  }
  function visibility() { if (active()) wake(); else { cancelAnimationFrame(raf); raf = 0; last = 0; } }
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
  new ResizeObserver(() => { resize(); clearTimeout(resizeTimer); resizeTimer = setTimeout(buildBifurcation, 120); wake(); }).observe(lab);

  /* ---------- start ---------- */
  const hasScene = buildScene();
  if (!hasScene) { const p = document.createElement('p'); p.className = 'sw-fallback'; p.textContent = 'This browser did not provide WebGL, so the 3D flock cannot be drawn here. The bifurcation diagram, fold word and Collatz dictionary on the right still follow r.'; host.append(p); }
  for (let warm = 0; warm < 900; warm++) { for (let i = 0; i < MAX_FLOCK; i++) flightPosition(birds[i], 1 / 60); }
  for (let warm = 0; warm < 420; warm++) simulate(1 / 60);
  state.clock = 0; showAct(0); setR(state.r); describeMap(); nuOut.value = state.nu.toExponential(1); buildBifurcation();
  if (reducedMotion) { state.paused = true; syncPause(); }
  window.__swallowLab = { state, fluid, birds, goTo };
  wake();
}());
