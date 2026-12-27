/* Zeta–logistic cusp & shared Collatz flight, 3D lab.
   Three flight modes: the ordinary flight (stops at 1), a relay (the next seed takes off
   when one lands), and the never-stopping 2-adic flights. Laps of 48 units of t follow
   one another, so the flight keeps running beside zeta. */
(function () {
  'use strict';
  const F = window.NeverStopFlight;

  const COLORS = { bg: 0xF8FAFC, gridMain: 0xCBD5E1, gridSub: 0xE2E8F0, axis: 0x64748B, zlog: 0x1D4ED8, dual: 0x0E7490, cusp: 0xEA580C, collatz: 0xD97706, spike: 0xE11D48 };
  const NUM_SAMPLES = 360, T_SPAN = 48.0, MAX_CUSPS = 28, MAX_COLLATZ_STEPS = 512, MAX_SPIKES = 128, ESCAPE_STEPS = 60;
  const $ = (id) => document.getElementById(id);

  function safeNum(v, fallback) { return (typeof v === 'number' && Number.isFinite(v)) ? v : (fallback || 0); }
  function sigmoid(x) { return 1.0 / (1.0 + Math.exp(-Math.max(-30, Math.min(30, safeNum(x, 0))))); }
  function clamp8(re, im) {
    const abs = Math.hypot(re, im);
    if (!Number.isFinite(abs)) return { re: 0, im: 0, abs: 0 };
    if (abs > 8) { const k = 8 / abs; return { re: re * k, im: im * k, abs: 8 }; }
    return { re, im, abs };
  }

  const state = {
    sigma: 0.50, beta: 4.0, eta: 0.65, alpha: 0.0, qThreshold: 1.00,
    mode: 'stop', view: 'line', n0: 27, theta: F.LOG2_3, lap: 0, stepBase: 0,
    flightPlaying: true, flightSpeed: 1.0, flightProgress: 0.0,
    showDual: true, showCusps: true, showCollatz: true, showSpikes: true
  };
  let lapInfo = null;
  const zLogAbsArr = new Float32Array(NUM_SAMPLES), discArr = new Float32Array(NUM_SAMPLES);
  const collatzCoords = [];
  let activeSpikeItems = [];

  let scene, camera, renderer, controls, clock;
  let zLogLine, dualLine, escapeLine, cuspFoldLines, cuspMarkersGroup, collatzLine, travelerSphere, travelerHalo, spikesGroup, oddDotsGroup;
  let zLogPos, dualPos, escapePos, escapeCol, cuspFoldPos, collatzPos;
  const cuspMeshes = [], spikePool = [], oddDotPool = [];

  function tStart() { return state.mode === 'stop' ? 0 : state.lap * T_SPAN; }
  function tToZ(tVal) { return ((tVal - tStart()) / T_SPAN - 0.5) * 20.0; }
  // Straight view: (p, q) across, t along. Klein view: the same (p, q) in the half-twisting frame
  // of a figure-8 Klein bottle, one lap of t per turn, so a lap ends where the next one starts.
  const KLEIN_A = 7.5, KLEIN_S = 0.6;
  function place(arr, i, p, q, tVal) {
    p = safeNum(p, 0); q = safeNum(q, 0);
    if (state.view === 'klein') {
      const k = F.kleinPoint(2 * Math.PI * tVal / T_SPAN, p, q, KLEIN_A, KLEIN_S);
      arr[i * 3] = k[0]; arr[i * 3 + 1] = k[1]; arr[i * 3 + 2] = k[2];
    } else { arr[i * 3] = p; arr[i * 3 + 1] = q; arr[i * 3 + 2] = tToZ(tVal); }
  }
  const zLogLocal = new Float32Array(NUM_SAMPLES), tmp3 = [0, 0, 0];
  let straightGuides = [], bottle, ghostZeta, ghostFlight, ghostZetaPos, ghostFlightPos;

  function initScene() {
    const container = $('canvas-container');
    if (!window.THREE || !window.THREE.OrbitControls) throw new Error('Three.js or OrbitControls failed to load.');
    scene = new THREE.Scene();
    scene.background = new THREE.Color(COLORS.bg);
    scene.fog = new THREE.Fog(COLORS.bg, 32, 82);
    const width = Math.max(container.clientWidth, 1), height = Math.max(container.clientHeight, 1);
    camera = new THREE.PerspectiveCamera(44, width / height, 0.1, 160);
    camera.position.set(11.5, 8.2, 16.5);
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    container.appendChild(renderer.domElement);
    controls = new THREE.OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = 0.06; controls.minDistance = 4; controls.maxDistance = 48;

    scene.add(new THREE.AmbientLight(0xffffff, 0.8));
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.65);
    dirLight.position.set(10, 18, 12);
    scene.add(dirLight);
    const grid = new THREE.GridHelper(32, 32, COLORS.gridMain, COLORS.gridSub);
    grid.position.y = -3.6;
    scene.add(grid);
    straightGuides.push(grid);
    const axisGeom = new THREE.BufferGeometry();
    axisGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-10, 0, 0, 10, 0, 0, 0, -3.6, 0, 0, 6.5, 0, 0, 0, -14, 0, 0, 14]), 3));
    const axes = new THREE.LineSegments(axisGeom, new THREE.LineBasicMaterial({ color: COLORS.axis, transparent: true, opacity: 0.35 }));
    scene.add(axes);
    straightGuides.push(axes);

    // Figure-8 Klein bottle, drawn as a light wireframe: rings of the cross-section and the lines that carry them round.
    const RINGS = 48, SEG = 40, wire = [];
    const surf = (u, v) => F.kleinPoint(u, 3.3 * Math.sin(v), 1.9 * Math.sin(2 * v), KLEIN_A, KLEIN_S);
    for (let i = 0; i < RINGS; i++) for (let j = 0; j < SEG; j++) {
      const u0 = 2 * Math.PI * i / RINGS, u1 = 2 * Math.PI * (i + 1) / RINGS, v0 = 2 * Math.PI * j / SEG, v1 = 2 * Math.PI * (j + 1) / SEG;
      wire.push(...surf(u0, v0), ...surf(u0, v1));
      if (j % 4 === 0) wire.push(...surf(u0, v0), ...surf(u1, v0));
    }
    const bottleGeom = new THREE.BufferGeometry();
    bottleGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array(wire), 3));
    bottle = new THREE.LineSegments(bottleGeom, new THREE.LineBasicMaterial({ color: 0x7C3AED, transparent: true, opacity: 0.3 }));
    bottle.frustumCulled = false;
    bottle.visible = false;
    scene.add(bottle);

    const line = (pos, material) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      const l = new THREE.Line(g, material);
      l.frustumCulled = false;
      scene.add(l);
      return l;
    };
    zLogPos = new Float32Array(NUM_SAMPLES * 3);
    zLogLine = line(zLogPos, new THREE.LineBasicMaterial({ color: COLORS.zlog, linewidth: 2 }));
    dualPos = new Float32Array(NUM_SAMPLES * 3);
    dualLine = line(dualPos, new THREE.LineBasicMaterial({ color: COLORS.dual, transparent: true, opacity: 0.82 }));
    escapePos = new Float32Array(ESCAPE_STEPS * 3);
    escapeCol = new Float32Array(ESCAPE_STEPS * 3);
    escapeLine = line(escapePos, new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.9 }));
    escapeLine.geometry.setAttribute('color', new THREE.BufferAttribute(escapeCol, 3));

    cuspFoldPos = new Float32Array(MAX_CUSPS * 2 * 3);
    const cfGeom = new THREE.BufferGeometry();
    cfGeom.setAttribute('position', new THREE.BufferAttribute(cuspFoldPos, 3));
    cuspFoldLines = new THREE.LineSegments(cfGeom, new THREE.LineBasicMaterial({ color: COLORS.cusp, transparent: true, opacity: 0.72 }));
    cuspFoldLines.frustumCulled = false;
    scene.add(cuspFoldLines);
    cuspMarkersGroup = new THREE.Group();
    const octGeom = new THREE.OctahedronGeometry(0.24, 0);
    const octMat = new THREE.MeshStandardMaterial({ color: COLORS.cusp, roughness: 0.3, metalness: 0.15, emissive: 0x9A3412, emissiveIntensity: 0.25 });
    for (let i = 0; i < MAX_CUSPS; i++) { const m = new THREE.Mesh(octGeom, octMat); m.visible = false; cuspMarkersGroup.add(m); cuspMeshes.push(m); }
    scene.add(cuspMarkersGroup);

    // The lap just flown, kept faint: on the bottle it lies on the reversed side of the lap being flown.
    ghostZetaPos = new Float32Array(NUM_SAMPLES * 3);
    ghostZeta = line(ghostZetaPos, new THREE.LineBasicMaterial({ color: COLORS.zlog, transparent: true, opacity: 0.28 }));
    ghostFlightPos = new Float32Array(MAX_COLLATZ_STEPS * 3);
    ghostFlight = line(ghostFlightPos, new THREE.LineBasicMaterial({ color: COLORS.collatz, transparent: true, opacity: 0.3 }));
    ghostZeta.geometry.setDrawRange(0, 0); ghostFlight.geometry.setDrawRange(0, 0);
    collatzPos = new Float32Array(MAX_COLLATZ_STEPS * 3);
    collatzLine = line(collatzPos, new THREE.LineBasicMaterial({ color: COLORS.collatz, linewidth: 2 }));

    oddDotsGroup = new THREE.Group();
    const oddDotGeom = new THREE.SphereGeometry(0.08, 10, 10);
    const oddDotMat = new THREE.MeshBasicMaterial({ color: 0xB45309, transparent: true, opacity: 0.5 });
    for (let i = 0; i < MAX_COLLATZ_STEPS; i++) { const d = new THREE.Mesh(oddDotGeom, oddDotMat); d.visible = false; oddDotsGroup.add(d); oddDotPool.push(d); }
    scene.add(oddDotsGroup);

    spikesGroup = new THREE.Group();
    const pillarGeom = new THREE.CylinderGeometry(0.045, 0.09, 1.0, 10);
    const markerGeom = new THREE.SphereGeometry(0.18, 14, 14);
    const haloGeom = new THREE.TorusGeometry(0.28, 0.032, 8, 24);
    haloGeom.rotateX(Math.PI / 2);
    const spikePillarMat = new THREE.MeshStandardMaterial({ color: COLORS.spike, emissive: COLORS.spike, emissiveIntensity: 0.45, transparent: true, opacity: 0.78, roughness: 0.25 });
    const spikeMarkerMat = new THREE.MeshStandardMaterial({ color: 0xFB7185, emissive: COLORS.spike, emissiveIntensity: 0.7, roughness: 0.15 });
    const spikeHaloMat = new THREE.MeshBasicMaterial({ color: COLORS.spike, transparent: true, opacity: 0.65 });
    for (let i = 0; i < MAX_SPIKES; i++) {
      const holder = new THREE.Group();
      const pillar = new THREE.Mesh(pillarGeom, spikePillarMat), marker = new THREE.Mesh(markerGeom, spikeMarkerMat), halo = new THREE.Mesh(haloGeom, spikeHaloMat);
      holder.add(pillar, marker, halo);
      holder.visible = false;
      spikesGroup.add(holder);
      spikePool.push({ holder, pillar, marker, halo, phase: i * 0.7 });
    }
    scene.add(spikesGroup);

    travelerSphere = new THREE.Mesh(new THREE.SphereGeometry(0.26, 20, 20), new THREE.MeshStandardMaterial({ color: 0xF59E0B, emissive: COLORS.collatz, emissiveIntensity: 0.65, roughness: 0.2 }));
    scene.add(travelerSphere);
    travelerHalo = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 16), new THREE.MeshBasicMaterial({ color: COLORS.collatz, transparent: true, opacity: 0.22 }));
    travelerSphere.add(travelerHalo);

    clock = new THREE.Clock();
    window.addEventListener('resize', onResize, false);
  }

  function onResize() {
    const container = $('canvas-container');
    if (!container || !renderer || !camera) return;
    const w = Math.max(container.clientWidth, 1), h = Math.max(container.clientHeight, 1);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }

  // ------------------------------------------------------------------
  // Zeta–logistic curve, dual and cusp markers for the current lap.
  // ------------------------------------------------------------------
  function rebuildZetaAndCusps() {
    const scaleXY = 1.45, t0w = tStart(), t1w = t0w + T_SPAN;
    const zetaVals = new Array(NUM_SAMPLES), dualVals = new Array(NUM_SAMPLES);
    for (let i = 0; i < NUM_SAMPLES; i++) {
      const tVal = t0w + (i / (NUM_SAMPLES - 1)) * T_SPAN;
      const p = F.zetaPair(state.sigma, tVal);
      const z = clamp8(p.re, p.im), zd = clamp8(p.mre, -p.mim);   // zeta(1 − s) for s = σ + it
      zetaVals[i] = z; dualVals[i] = zd;
      const a = safeNum(p.dre, 0) - state.alpha, b = z.im;          // Re ζ′(s) = ∂Im ζ/∂t
      discArr[i] = safeNum(4 * a * a * a + 27 * b * b, 0);
    }
    // Breakpoints of the sigmoid windows: local minima of |ζ| below 0.72 on the global sample lattice,
    // keeping the deepest within 2.2 of each other. The rule looks only at ζ near t (the search runs
    // half a lap past both ends), so two laps give the same blend at their common boundary.
    const step = T_SPAN / (NUM_SAMPLES - 1), PAD = Math.round(24 / step), first = Math.max(-PAD, -Math.round(t0w / step));
    const absAt = [];
    for (let g = first; g < NUM_SAMPLES + PAD; g++) {
      if (g >= 0 && g < NUM_SAMPLES) { absAt.push(zetaVals[g].abs); continue; }
      const p = F.zetaPair(state.sigma, t0w + g * step);
      absAt.push(clamp8(p.re, p.im).abs);
    }
    const minima = [];
    for (let k = 2; k < absAt.length - 2; k++) {
      const cur = absAt[k];
      if (cur < absAt[k - 1] && cur <= absAt[k + 1] && cur < 0.72) minima.push({ t: t0w + (first + k) * step, abs: cur });
    }
    const breakpoints = [t0w + first * step];
    for (const m of minima) {
      if (m.t - breakpoints[0] <= 2.2 && breakpoints[0] === 0) continue;                      // too close to the true start t = 0
      if (minima.some(o => o !== m && Math.abs(o.t - m.t) <= 2.2 && (o.abs < m.abs || (o.abs === m.abs && o.t < m.t)))) continue;
      breakpoints.push(m.t);
    }
    breakpoints.push(t0w + (NUM_SAMPLES - 1 + PAD) * step);

    for (let i = 0; i < NUM_SAMPLES; i++) {
      const tVal = t0w + (i / (NUM_SAMPLES - 1)) * T_SPAN, z = zetaVals[i], zd = dualVals[i];
      let weightSum = 0, accRe = 0, accIm = 0;
      for (let k = 0; k < breakpoints.length - 1; k++) {
        const t0 = breakpoints[k], t1 = breakpoints[k + 1];
        const wk = sigmoid(state.beta * (tVal - t0)) * (1.0 - sigmoid(state.beta * (tVal - t1)));
        if (wk < 1e-4) continue;
        const tau = Math.max(0, Math.min(1, (tVal - t0) / Math.max(t1 - t0, 0.001)));
        const Lk = sigmoid(state.beta * 1.4 * (tau - 0.5));
        accRe += wk * (z.re * (1.0 - state.eta * Lk) + state.eta * Lk * (-zd.im));
        accIm += wk * (z.im * (1.0 - state.eta * Lk) + state.eta * Lk * (zd.re));
        weightSum += wk;
      }
      const finalRe = weightSum > 1e-6 ? accRe / weightSum : z.re, finalIm = weightSum > 1e-6 ? accIm / weightSum : z.im;
      zLogLocal[i] = safeNum(finalRe * scaleXY, 0);
      place(zLogPos, i, finalRe * scaleXY, finalIm * scaleXY * 0.72, tVal);
      zLogAbsArr[i] = safeNum(Math.hypot(finalRe, finalIm), 0);
      place(dualPos, i, -zd.re * scaleXY, -zd.im * scaleXY * 0.72, tVal);
    }

    const cDual = new THREE.Color(COLORS.dual), cBg = new THREE.Color(COLORS.bg), tmp = new THREE.Color();
    for (let k = 0; k < ESCAPE_STEPS; k++) {
      const u = k / (ESCAPE_STEPS - 1), tVal = t1w + u * 22.0;
      const p = F.zetaPair(state.sigma, tVal), zd = clamp8(p.mre, -p.mim);
      const peel = Math.pow(u, 1.4) * (1.1 + state.eta * 0.8);
      place(escapePos, k, -zd.re * scaleXY + Math.cos(tVal * 0.25) * peel, -zd.im * scaleXY * 0.72 + Math.sin(tVal * 0.25) * peel * 0.7, tVal);
      tmp.copy(cDual).lerp(cBg, Math.pow(u, 1.2));
      escapeCol[k * 3] = tmp.r; escapeCol[k * 3 + 1] = tmp.g; escapeCol[k * 3 + 2] = tmp.b;
    }

    cuspFoldPos.fill(0);
    for (let m = 0; m < MAX_CUSPS; m++) cuspMeshes[m].visible = false;
    let cuspCount = 0, lastCuspIdx = -12;
    for (let i = 1; i < NUM_SAMPLES - 1 && cuspCount < MAX_CUSPS; i++) {
      const d0 = discArr[i - 1], d1 = discArr[i];
      const crossed = (d0 <= 0 && d1 >= 0) || (d0 >= 0 && d1 <= 0) || Math.abs(d1) < 0.08;
      if (crossed && (i - lastCuspIdx >= 8)) {
        lastCuspIdx = i;
        const cx = zLogPos[i * 3], cy = zLogPos[i * 3 + 1], cz = zLogPos[i * 3 + 2];
        cuspMeshes[cuspCount].position.set(cx, cy, cz);
        cuspMeshes[cuspCount].visible = true;
        const off = cuspCount * 6;
        if (state.view === 'klein') {               // a spoke from the bottle's core circle to the marker
          place(tmp3, 0, 0, 0, t0w + (i / (NUM_SAMPLES - 1)) * T_SPAN);
          cuspFoldPos[off] = tmp3[0]; cuspFoldPos[off + 1] = tmp3[1]; cuspFoldPos[off + 2] = tmp3[2];
          cuspFoldPos[off + 3] = cx; cuspFoldPos[off + 4] = cy; cuspFoldPos[off + 5] = cz;
        } else {
          cuspFoldPos[off] = cx; cuspFoldPos[off + 1] = -3.6; cuspFoldPos[off + 2] = cz;
          cuspFoldPos[off + 3] = cx; cuspFoldPos[off + 4] = cy + 1.85; cuspFoldPos[off + 5] = cz;
        }
        cuspCount++;
      }
    }
    for (const l of [zLogLine, dualLine, escapeLine, cuspFoldLines]) l.geometry.attributes.position.needsUpdate = true;
    escapeLine.geometry.attributes.color.needsUpdate = true;
  }

  // ------------------------------------------------------------------
  // The flight of the current lap, its odd steps and abc spikes.
  // ------------------------------------------------------------------
  function currentValues() {
    if (state.mode === 'never') {
      lapInfo = F.lap(state.theta, state.lap);
      return lapInfo.values;
    }
    lapInfo = null;
    const seed = state.mode === 'relay' ? 2 + ((state.n0 - 2 + state.lap) % 99999) : state.n0;
    lapInfo = { seed };
    return F.orbit(seed);
  }

  function rebuildCollatzAndSpikes() {
    const values = currentValues(), len = values.length, never = state.mode === 'never';
    $('val-orbit-len').textContent = (len - 1) + ' steps' + (state.mode === 'stop' ? '' : ' · lap ' + (state.lap + 1));
    $('hud-n0').textContent = never ? 'N(θ = ' + state.theta.toFixed(3) + ')' : String(lapInfo.seed);

    let maxLog = 1.0, minLog = Infinity;
    for (let i = 0; i < len; i++) { const lg = Math.log2(Math.max(values[i], 1)); if (lg > maxLog) maxLog = lg; if (lg < minLog) minLog = lg; }
    collatzCoords.length = 0;
    collatzPos.fill(0);
    for (let i = 0; i < MAX_COLLATZ_STEPS; i++) oddDotPool[i].visible = false;
    for (let i = 0; i < MAX_SPIKES; i++) spikePool[i].holder.visible = false;
    activeSpikeItems = [];
    let maxQ = 0.0, spikeIdx = 0;

    for (let i = 0; i < len; i++) {
      const n = values[i], u = len > 1 ? i / (len - 1) : 0, tVal = tStart() + u * T_SPAN;
      const isOdd = (n % 2 !== 0 && n !== 1);
      const zIdx = Math.min(NUM_SAMPLES - 1, Math.floor(u * (NUM_SAMPLES - 1)));
      const lg = Math.log2(Math.max(n, 1));
      // never-stopping flights use their own continuous height, so a lap seam shows no jump
      const liftY = never ? (lapInfo.heights[i] / (1 + F.LOG2_3)) * 4.2 - 0.6 : (lg / maxLog) * 4.8 - 1.2;
      const localX = zLogLocal[zIdx] * 0.45 + (isOdd ? 2.25 : -1.85);
      place(collatzPos, i, localX, liftY, tVal);
      const lateralX = collatzPos[i * 3], worldY = collatzPos[i * 3 + 1], zCoord = collatzPos[i * 3 + 2];

      let abc = null;
      // On a never-stopping lap the last value only closes the path: its outgoing step belongs to the next lap.
      if (isOdd && !(never && i === len - 1)) {
        abc = F.oddData(n);
        if (abc.q > maxQ) maxQ = abc.q;
        oddDotPool[i].position.set(lateralX, worldY, zCoord);
        oddDotPool[i].visible = true;
        if (F.spike(abc, state.qThreshold)) {
          activeSpikeItems.push({ step: state.stepBase + i, n, abc });
          if (spikeIdx < MAX_SPIKES) {
            const sp = spikePool[spikeIdx], excess = Math.max(0.02, abc.q - state.qThreshold), pillarHeight = 1.0 + Math.min(excess * 7.5, 4.2);
            sp.holder.position.set(lateralX, worldY, zCoord);
            sp.pillar.scale.set(1, pillarHeight, 1);
            sp.pillar.position.y = pillarHeight * 0.5;
            sp.marker.position.y = pillarHeight;
            const mScale = 0.85 + Math.min(excess * 2.5, 1.35);
            sp.marker.scale.set(mScale, mScale, mScale);
            sp.halo.position.y = 0.02;
            sp.holder.visible = true;
            spikeIdx++;
          }
        }
      }
      collatzCoords.push({ x: lateralX, y: worldY, z: zCoord, n, isOdd, tVal, abc, step: state.stepBase + i });
    }
    collatzLine.geometry.setDrawRange(0, len);
    collatzLine.geometry.attributes.position.needsUpdate = true;

    $('stat-max-q').textContent = maxQ.toFixed(3);
    $('stat-spike-count').textContent = String(activeSpikeItems.length);
    $('table-threshold-badge').textContent = 'q > ' + state.qThreshold.toFixed(2);
    $('stat-lift').textContent = never
      ? 'blocks ' + lapInfo.firstBlock + '–' + lapInfo.lastBlock + ' · shown mod 2^' + (lapInfo.M + 1)
      : (state.mode === 'relay' ? 'relay · seed ' + lapInfo.seed + ' lands on 1, then ' + (2 + ((lapInfo.seed - 1) % 99999)) + ' takes off' : 'lands on 1 and replays');
    renderSpikesTable();
  }

  function cell(text, cls) { const td = document.createElement('td'); td.className = cls; td.textContent = text; return td; }
  function renderSpikesTable() {
    const tbody = $('spikes-table-body');
    tbody.replaceChildren();
    if (activeSpikeItems.length === 0) {
      const tr = document.createElement('tr'), td = cell('No step of this lap exceeds q > ' + state.qThreshold.toFixed(2), 'py-2 text-center text-slate-400');
      td.colSpan = 5; tr.append(td); tbody.append(tr);
      return;
    }
    for (const item of activeSpikeItems.slice().sort((a, b) => b.abc.q - a.abc.q).slice(0, 12)) {
      const tr = document.createElement('tr');
      tr.append(
        cell(String(item.step), 'py-1 pr-1.5 text-slate-500'),
        cell(String(item.n), 'py-1 pr-1.5 font-semibold text-amber-700'),
        cell('(1,' + item.abc.b + ',' + item.abc.c + ')', 'py-1 pr-1.5 text-slate-700'),
        cell(item.abc.rad, 'py-1 pr-1.5 text-slate-600'),
        cell(item.abc.q.toFixed(3), 'py-1 text-right font-bold text-rose-600'));
      tbody.append(tr);
    }
  }

  function applyVisibility() {
    dualLine.visible = state.showDual; escapeLine.visible = state.showDual;
    cuspFoldLines.visible = state.showCusps; cuspMarkersGroup.visible = state.showCusps;
    collatzLine.visible = state.showCollatz; travelerSphere.visible = state.showCollatz; oddDotsGroup.visible = state.showCollatz;
    spikesGroup.visible = state.showSpikes;
    const klein = state.view === 'klein';
    for (const g of straightGuides) g.visible = !klein;
    bottle.visible = klein;
    ghostZeta.visible = klein; ghostFlight.visible = klein && state.showCollatz;
  }

  function rebuildAll() { rebuildZetaAndCusps(); rebuildCollatzAndSpikes(); }
  function clearGhost() { ghostZeta.geometry.setDrawRange(0, 0); ghostFlight.geometry.setDrawRange(0, 0); }
  function restart() { state.lap = 0; state.stepBase = 0; state.flightProgress = 0.0; clearGhost(); rebuildAll(); }
  function nextLap() {
    ghostZetaPos.set(zLogPos); ghostFlightPos.set(collatzPos);
    ghostZeta.geometry.setDrawRange(0, NUM_SAMPLES); ghostFlight.geometry.setDrawRange(0, collatzCoords.length);
    ghostZeta.geometry.attributes.position.needsUpdate = true; ghostFlight.geometry.attributes.position.needsUpdate = true;
    state.stepBase += collatzCoords.length - (state.mode === 'never' ? 1 : 0);
    state.lap += 1;
    rebuildAll();
  }

  // ------------------------------------------------------------------
  // Animation and live telemetry.
  // ------------------------------------------------------------------
  function updateTraveler(dt) {
    if (collatzCoords.length === 0) return;
    if (state.flightPlaying) {
      state.flightProgress += dt * 0.075 * state.flightSpeed;
      if (state.flightProgress >= 1.0) {
        state.flightProgress -= 1.0;
        if (state.mode !== 'stop') nextLap();
      }
    }
    const len = collatzCoords.length, fIdx = state.flightProgress * (len - 1), i0 = Math.min(len - 1, Math.floor(fIdx)), i1 = Math.min(len - 1, i0 + 1), frac = fIdx - i0;
    const p0 = collatzCoords[i0], p1 = collatzCoords[i1];
    travelerSphere.position.set(safeNum(p0.x + (p1.x - p0.x) * frac, 0), safeNum(p0.y + (p1.y - p0.y) * frac, 0), safeNum(p0.z + (p1.z - p0.z) * frac, 0));

    const now = performance.now() * 0.005, pulse = 1.0 + 0.14 * Math.sin(now * 1.2);
    travelerHalo.scale.set(pulse, pulse, pulse);
    for (let i = 0; i < MAX_SPIKES; i++) {
      const sp = spikePool[i];
      if (sp.holder.visible) { const h = 1.0 + 0.25 * Math.sin(now * 1.6 + sp.phase); sp.halo.scale.set(h, h, h); }
    }
    for (let m = 0; m < MAX_CUSPS; m++) if (cuspMeshes[m].visible) cuspMeshes[m].rotation.y += dt * 0.9;

    $('stat-step').textContent = state.mode === 'stop' ? p0.step + '/' + (len - 1) : String(p0.step);
    $('stat-collatz-n').textContent = String(p0.n);
    $('stat-t').textContent = p0.tVal.toFixed(2);
    const parityEl = $('stat-parity'), tripleEl = $('stat-triple'), radEl = $('stat-rad'), qEl = $('stat-q');
    if (p0.n === 1) {
      parityEl.textContent = '1 (Cycle)';
      parityEl.className = 'px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-mono-tech text-[9px] font-semibold';
      tripleEl.textContent = '—'; radEl.textContent = '—'; qEl.textContent = '—';
      qEl.className = 'font-mono-tech font-bold text-slate-400';
    } else if (p0.isOdd && p0.abc) {
      parityEl.textContent = 'Odd 3n+1';
      parityEl.className = 'px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-mono-tech text-[9px] font-semibold';
      tripleEl.textContent = '(1, ' + p0.abc.b + ', ' + p0.abc.c + ')';
      radEl.textContent = p0.abc.rad;
      qEl.textContent = p0.abc.q.toFixed(3);
      qEl.className = F.spike(p0.abc, state.qThreshold) ? 'font-mono-tech font-bold text-rose-600' : 'font-mono-tech font-bold text-slate-800';
    } else if (p0.isOdd) {
      parityEl.textContent = 'Odd · re-lift';
      parityEl.className = 'px-1.5 py-0.5 rounded bg-slate-200 text-slate-700 font-mono-tech text-[9px] font-semibold';
      tripleEl.textContent = '(next lap)'; radEl.textContent = '—'; qEl.textContent = '—';
      qEl.className = 'font-mono-tech font-bold text-slate-400';
    } else {
      parityEl.textContent = 'Even n/2';
      parityEl.className = 'px-1.5 py-0.5 rounded bg-cyan-100 text-cyan-800 font-mono-tech text-[9px] font-semibold';
      tripleEl.textContent = '(even step)'; radEl.textContent = '—'; qEl.textContent = '—';
      qEl.className = 'font-mono-tech font-bold text-slate-400';
    }
  }

  function animate() {
    requestAnimationFrame(animate);
    try {
      updateTraveler(Math.min(clock.getDelta(), 0.05));
      controls.update();
      renderer.render(scene, camera);
    } catch (err) { console.error('Render error:', err); }
  }

  // ------------------------------------------------------------------
  // Controls.
  // ------------------------------------------------------------------
  const ON = 'px-2 py-0.5 rounded bg-amber-600 text-white font-mono-tech text-[10px] font-semibold cursor-pointer';
  const OFF = 'px-2 py-0.5 rounded bg-white text-amber-900 border border-amber-300 hover:bg-amber-100 font-mono-tech text-[10px] font-semibold cursor-pointer';
  function mark(selector, key, value) {
    document.querySelectorAll(selector).forEach((btn) => {
      const on = btn.dataset[key] === value;
      btn.className = selector.slice(1) + ' ' + (on ? ON : OFF);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
  }
  function thetaOf(raw) { return raw === 'max' ? F.LOG2_3 : Math.max(1, Math.min(F.LOG2_3, safeNum(parseFloat(raw), F.LOG2_3))); }
  function thetaKey() { return state.theta >= F.LOG2_3 - 1e-9 ? 'max' : String(state.theta); }

  function homeCamera() {
    if (state.view === 'klein') camera.position.set(0, 13.5, 21); else camera.position.set(11.5, 8.2, 16.5);
    controls.target.set(0, 0, 0);
    controls.update();
  }
  function setView(view) {
    state.view = view;
    mark('.view-btn', 'view', view);
    $('view-note').textContent = view === 'klein'
      ? 'One lap of t is one turn of a figure-8 Klein bottle. The frame makes half a twist per turn, so a lap ends exactly where the next begins, on the reversed side: what climbed now plunges. The faint curves are the lap just flown.'
      : 'Straight view: t runs along the axis and each lap replaces the last.';
    clearGhost();
    rebuildAll();
    applyVisibility();
    homeCamera();
  }
  function setMode(mode) {
    state.mode = mode;
    mark('.mode-btn', 'mode', mode);
    $('row-seed').classList.toggle('hidden', mode === 'never');
    $('row-presets').classList.toggle('hidden', mode === 'never');
    $('row-theta').classList.toggle('hidden', mode !== 'never');
    $('mode-note').textContent = mode === 'never'
      ? 'One odd step, then ⌊(j+1)θ⌋ − ⌊jθ⌋ halvings. Since 2^⌊jθ⌋ < 3^j the flight never returns below its start. θ = 1 is the cycle of −1, θ = 1.5 the cycle of −5; each lap shows the smallest integer that flies the same blocks.'
      : (mode === 'relay' ? 'Each seed lands on 1; the next integer takes off on the next 48 units of t.' : 'The ordinary flight: n₀ lands on 1 and the lap replays.');
    restart();
  }
  function setTheta(raw) {
    state.theta = thetaOf(raw);
    $('slider-theta').value = String(state.theta);
    $('val-theta').textContent = state.theta >= F.LOG2_3 - 1e-9 ? 'log₂3' : state.theta.toFixed(3);
    mark('.theta-btn', 'theta', thetaKey());
    restart();
  }
  function setCollatzStart(val) {
    const parsed = Math.max(2, Math.min(100000, Math.floor(safeNum(parseInt(val, 10), 27))));
    state.n0 = parsed;
    $('input-n0').value = String(parsed);
    mark('.preset-btn', 'n0', String(parsed));
    restart();
  }

  function bindUI() {
    const panel = $('control-panel'), chevron = $('panel-chevron');
    $('btn-toggle-panel').addEventListener('click', () => { chevron.style.transform = panel.classList.toggle('hidden') ? 'rotate(180deg)' : 'rotate(0deg)'; });
    $('btn-toggle-table').addEventListener('click', (e) => { e.target.textContent = $('spikes-table-panel').classList.toggle('hidden') ? 'Top Spikes ▾' : 'Top Spikes ▴'; });

    const slider = (id, key, digits, out, after) => $(id).addEventListener('input', (e) => {
      state[key] = parseFloat(e.target.value);
      for (const o of out) $(o).textContent = state[key].toFixed(digits);
      after();
    });
    slider('slider-sigma', 'sigma', 2, ['val-sigma', 'hud-sigma'], rebuildAll);
    slider('slider-beta', 'beta', 1, ['val-beta'], rebuildAll);
    slider('slider-eta', 'eta', 2, ['val-eta'], rebuildAll);
    slider('slider-alpha', 'alpha', 2, ['val-alpha'], rebuildZetaAndCusps);
    slider('slider-q-thresh', 'qThreshold', 2, ['val-q-thresh'], rebuildCollatzAndSpikes);

    document.querySelectorAll('.mode-btn').forEach((btn) => btn.addEventListener('click', () => setMode(btn.dataset.mode)));
    document.querySelectorAll('.theta-btn').forEach((btn) => btn.addEventListener('click', () => setTheta(btn.dataset.theta)));
    $('slider-theta').addEventListener('input', (e) => setTheta(e.target.value));
    $('btn-apply-n0').addEventListener('click', () => setCollatzStart($('input-n0').value));
    $('input-n0').addEventListener('keydown', (e) => { if (e.key === 'Enter') setCollatzStart(e.target.value); });
    document.querySelectorAll('.preset-btn').forEach((btn) => btn.addEventListener('click', () => setCollatzStart(btn.dataset.n0)));

    $('btn-flight-play').addEventListener('click', (e) => { state.flightPlaying = !state.flightPlaying; e.target.textContent = state.flightPlaying ? 'Pause Flight' : 'Play Flight'; });
    $('btn-flight-reset').addEventListener('click', restart);
    $('slider-speed').addEventListener('input', (e) => { state.flightSpeed = parseFloat(e.target.value); $('val-speed').textContent = state.flightSpeed.toFixed(1) + '×'; });

    for (const [id, key] of [['toggle-dual', 'showDual'], ['toggle-cusps', 'showCusps'], ['toggle-collatz', 'showCollatz'], ['toggle-spikes', 'showSpikes']]) {
      $(id).addEventListener('change', (e) => { state[key] = e.target.checked; applyVisibility(); });
    }
    $('btn-reset-view').addEventListener('click', homeCamera);
    document.querySelectorAll('.view-btn').forEach((btn) => btn.addEventListener('click', () => setView(btn.dataset.view)));
  }

  window.addEventListener('load', function () {
    try {
      initScene();
      bindUI();
      rebuildAll();
      applyVisibility();
      if (/klein/.test(window.location ? window.location.hash : '')) { setMode('never'); setView('klein'); }
      animate();
    } catch (err) {
      console.error('Initialization failed:', err);
      const msg = $('webgl-fallback-msg');
      if (msg) msg.textContent = String(err.message || err);
      $('webgl-fallback').classList.remove('hidden');
    }
  });
})();
