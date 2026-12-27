(function () {
      'use strict';
      if (!window.THREE || !window.THREE.OrbitControls || !window.ZetaBranching) {
        document.getElementById('webgl-fallback-msg').textContent = 'The 3D library or shared zeta evaluator failed to load. Try opening the lab in a separate tab.';
        document.getElementById('webgl-fallback').classList.remove('hidden');
        return;
      }
      const MAX_T0 = 256;
      let dirty = true, lastUpdate = -Infinity;
      for (const event of ['input', 'change', 'click']) {
        document.addEventListener(event, () => { dirty = true; });
      }

      // ============================================================
      // 1. SAFETY HELPERS & CONSTANTS
      // ============================================================
      function safeNum(v, fallback) {
        return (typeof v === 'number' && Number.isFinite(v)) ? v : (fallback || 0);
      }

      const COLORS = {
        bg: 0xf8fafc,
        gridMain: 0xcbd5e1,
        gridSub: 0xe2e8f0,
        axis: 0x64748b,
        primary: 0x1d4ed8,    // Royal Blue
        attractor: 0x0891b2,  // Deep Cyan-Teal
        orange: 0xea580c,     // Burnt Orange (90° continuations, bridges, saddles)
        horizon: 0x64748b     // Soft Slate for horizon rings
      };

      const NUM_SAMPLES = 360;
      const T_WINDOW = 48.0;
      const ESCAPE_TAIL_STEPS = 120;
      const MAX_GAPS = 18;
      const RING_COUNT = 5;
      const RING_SEGMENTS = 48;
      const SADDLE_STEPS = 32;

      // ============================================================
      // 2. Shared repository evaluator; geometry uses clipped coordinates, detection does not.
      function zeta(sigma, t) {
        const [re, im] = window.ZetaBranching.zetaDirect(sigma, t);
        const abs = Math.hypot(re, im);
        // The UI keeps sigma strictly between 0 and 1 and evaluates only bounded t.
        if (!Number.isFinite(abs)) return { re: 0, im: 0, abs: Infinity, phase: 0 };
        const scale = abs > 8 ? 8 / abs : 1;
        return { re: re * scale, im: im * scale, abs, phase: Math.atan2(im, re) };
      }

      // Smooth time compression blending Linear <-> Logarithmic horizon
      function compressTime(tRel, horizonScale) {
        const linear = tRel * 0.24;
        const logC = Math.sign(tRel) * Math.log1p(Math.abs(tRel) * 0.22) * 3.85;
        return safeNum(linear * (1.0 - horizonScale) + logC * horizonScale, 0);
      }

      // ============================================================
      // 3. APPLICATION STATE
      // ============================================================
      const state = {
        mode: 'phase',          // 'phase' | 'zero-lift' | 'branch-fold'
        sigma: 0.50,
        threshold: 0.42,
        morph: 1.0,
        morphPlaying: false,
        morphDir: -1,
        coupling: 0.72,
        dualityBlend: 0.0,
        escapePlaying: false,
        escapeTime: 0.0,
        escapeRate: 1.0,
        escapeVelocity: 0.0,
        horizonScale: 0.55,
        autoRotate: false,
        showPrimary: true,
        showAttractor: true,
        showBridges: true
      };

      // ============================================================
      // 4. THREE.JS INIT (WRAPPED IN TRY/CATCH + PRE-ALLOCATED BUFFERS)
      // ============================================================
      let scene, camera, renderer, controls;
      let primaryLine, liftSegments, dualLine, escapeLine;
      let bridgeLines, saddleLines, anchorPoints, horizonRingsGroup;
      let primaryPos, primaryCol;
      let liftPos;
      let dualPos;
      let escapePos, escapeCol;
      let bridgePos;
      let saddlePos;
      let anchorPos;
      let horizonRings = [];
      let clock;

      function initScene() {
        const container = document.getElementById('canvas-container');
        if (!window.THREE || !window.THREE.OrbitControls) {
          throw new Error('Three.js or OrbitControls failed to load from CDN.');
        }

        scene = new THREE.Scene();
        scene.background = new THREE.Color(COLORS.bg);
        scene.fog = new THREE.Fog(COLORS.bg, 28, 72);

        const width = Math.max(container.clientWidth, 1);
        const height = Math.max(container.clientHeight, 1);

        camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 150);
        camera.position.set(10.5, 6.8, 13.5);

        renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setSize(width, height);
        container.appendChild(renderer.domElement);

        controls = new THREE.OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true;
        controls.dampingFactor = 0.06;
        controls.maxDistance = 42;
        controls.minDistance = 3;
        controls.autoRotate = state.autoRotate;
        controls.autoRotateSpeed = 0.6;

        // Subtle mathematical laboratory grid & axes
        const grid = new THREE.GridHelper(28, 28, COLORS.gridMain, COLORS.gridSub);
        grid.position.y = -3.8;
        scene.add(grid);

        const axisLen = 9.0;
        const axisGeom = new THREE.BufferGeometry();
        axisGeom.setAttribute('position', new THREE.BufferAttribute(new Float32Array([
          -axisLen, 0, 0, axisLen, 0, 0,
          0, -4, 0, 0, 5, 0,
          0, 0, -axisLen, 0, 0, axisLen
        ]), 3));
        scene.add(new THREE.LineSegments(
          axisGeom,
          new THREE.LineBasicMaterial({ color: COLORS.axis, transparent: true, opacity: 0.35 })
        ));

        // --- Pre-allocated Primary ζ(s) Curve ---
        primaryPos = new Float32Array(NUM_SAMPLES * 3);
        primaryCol = new Float32Array(NUM_SAMPLES * 3);
        const pGeom = new THREE.BufferGeometry();
        pGeom.setAttribute('position', new THREE.BufferAttribute(primaryPos, 3));
        pGeom.setAttribute('color', new THREE.BufferAttribute(primaryCol, 3));
        primaryLine = new THREE.Line(
          pGeom,
          new THREE.LineBasicMaterial({ vertexColors: true, linewidth: 2 })
        );
        scene.add(primaryLine);

        // --- Pre-allocated 90° Orthogonal Lift Continuations ---
        liftPos = new Float32Array(MAX_GAPS * 2 * 3);
        const lGeom = new THREE.BufferGeometry();
        lGeom.setAttribute('position', new THREE.BufferAttribute(liftPos, 3));
        liftSegments = new THREE.LineSegments(
          lGeom,
          new THREE.LineBasicMaterial({ color: COLORS.orange })
        );
        scene.add(liftSegments);

        // --- Pre-allocated Complementary Dual ζ(1-s) Curve ---
        dualPos = new Float32Array(NUM_SAMPLES * 3);
        const dGeom = new THREE.BufferGeometry();
        dGeom.setAttribute('position', new THREE.BufferAttribute(dualPos, 3));
        dualLine = new THREE.Line(
          dGeom,
          new THREE.LineBasicMaterial({ color: COLORS.attractor, transparent: true, opacity: 0.88 })
        );
        scene.add(dualLine);

        // --- Pre-allocated Infinite Escape Tail (gradient fade) ---
        escapePos = new Float32Array(ESCAPE_TAIL_STEPS * 3);
        escapeCol = new Float32Array(ESCAPE_TAIL_STEPS * 3);
        const eGeom = new THREE.BufferGeometry();
        eGeom.setAttribute('position', new THREE.BufferAttribute(escapePos, 3));
        eGeom.setAttribute('color', new THREE.BufferAttribute(escapeCol, 3));
        escapeLine = new THREE.Line(
          eGeom,
          new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.92 })
        );
        scene.add(escapeLine);

        // --- Pre-allocated Fit-Bridge Dashed Vectors ---
        bridgePos = new Float32Array(MAX_GAPS * 2 * 3);
        const bGeom = new THREE.BufferGeometry();
        bGeom.setAttribute('position', new THREE.BufferAttribute(bridgePos, 3));
        bridgeLines = new THREE.LineSegments(
          bGeom,
          new THREE.LineDashedMaterial({
            color: COLORS.orange,
            dashSize: 0.16,
            gapSize: 0.12,
            transparent: true,
            opacity: 0.85
          })
        );
        scene.add(bridgeLines);

        // --- Pre-allocated Orthogonal Saddle/Attractor Closures ---
        saddlePos = new Float32Array(MAX_GAPS * (SADDLE_STEPS - 1) * 2 * 3);
        const sGeom = new THREE.BufferGeometry();
        sGeom.setAttribute('position', new THREE.BufferAttribute(saddlePos, 3));
        saddleLines = new THREE.LineSegments(
          sGeom,
          new THREE.LineBasicMaterial({ color: COLORS.orange, transparent: true, opacity: 0.72 })
        );
        scene.add(saddleLines);

        // --- Pre-allocated Anchor Nodes at Gap Points ---
        anchorPos = new Float32Array(MAX_GAPS * 3);
        const aGeom = new THREE.BufferGeometry();
        aGeom.setAttribute('position', new THREE.BufferAttribute(anchorPos, 3));
        anchorPoints = new THREE.Points(
          aGeom,
          new THREE.PointsMaterial({ color: COLORS.orange, size: 0.22, sizeAttenuation: true })
        );
        scene.add(anchorPoints);

        // --- Pre-allocated Dynamic Horizon Rings ---
        horizonRingsGroup = new THREE.Group();
        for (let r = 0; r < RING_COUNT; r++) {
          const pts = [];
          for (let k = 0; k <= RING_SEGMENTS; k++) {
            const ang = (k / RING_SEGMENTS) * Math.PI * 2;
            pts.push(Math.cos(ang), Math.sin(ang), 0);
          }
          // Add 4 radial divergence ticks per ring
          for (let t = 0; t < 4; t++) {
            const ang = (t / 4) * Math.PI * 2;
            pts.push(Math.cos(ang), Math.sin(ang), 0);
            pts.push(Math.cos(ang) * 1.24, Math.sin(ang) * 1.24, 0);
          }
          const rGeom = new THREE.BufferGeometry();
          rGeom.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
          const ringMat = new THREE.LineBasicMaterial({
            color: COLORS.horizon,
            transparent: true,
            opacity: 0.36 * (1 - (r / RING_COUNT) * 0.65)
          });
          const ringLine = new THREE.LineSegments(rGeom, ringMat);
          horizonRingsGroup.add(ringLine);
          horizonRings.push(ringLine);
        }
        scene.add(horizonRingsGroup);

        clock = new THREE.Clock();

        window.addEventListener('resize', onResize, false);
      }

      function onResize() {
        const container = document.getElementById('canvas-container');
        if (!container || !renderer || !camera) return;
        const w = Math.max(container.clientWidth, 1);
        const h = Math.max(container.clientHeight, 1);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
      }

      // ============================================================
      // 5. GEOMETRY UPDATE (ZERO ALLOCATIONS, FULLY NaN-GUARDED)
      // ============================================================
      const cPrimary = new THREE.Color(COLORS.primary);
      const cOrange = new THREE.Color(COLORS.orange);
      const cCyan = new THREE.Color(COLORS.attractor);
      const cBg = new THREE.Color(COLORS.bg);
      const tmpColor = new THREE.Color();

      function updateSimulation() {
        const tStart = state.escapeTime;
        const tMid = tStart + T_WINDOW * 0.5;
        const scaleXY = 1.45;
        const phaseRot = state.dualityBlend * Math.PI;
        const cosP = Math.cos(phaseRot);
        const sinP = Math.sin(phaseRot);

        let prevPhase = 0;
        let gapCount = 0;
        let residualSum = 0;
        let lastGapIdx = -999;

        // Zero out reusable dynamic buffers cleanly
        liftPos.fill(0);
        bridgePos.fill(0);
        saddlePos.fill(0);
        anchorPos.fill(0);

        for (let i = 0; i < NUM_SAMPLES; i++) {
          const u = i / (NUM_SAMPLES - 1);
          const tVal = tStart + u * T_WINDOW;
          const z = zeta(state.sigma, tVal);
          const zDual = zeta(1.0 - state.sigma, -tVal);

          const zCoord = compressTime(tVal - tMid, state.horizonScale);
          const px = safeNum(z.re * scaleXY, 0);
          const py = safeNum(z.im * scaleXY * 0.65, 0);

          // Check break/near-zero condition
          const phaseJump = i > 0 ? Math.abs(z.phase - prevPhase) : 0;
          const wrappedJump = Math.min(phaseJump, Math.abs(Math.PI * 2 - phaseJump));
          prevPhase = z.phase;

          const isGap = (z.abs < state.threshold) ||
            (state.mode === 'phase' && wrappedJump > 1.85);

          // Primary curve coordinates & optional 90° fold lift
          let finalX = px;
          let finalY = py;
          let finalZ = zCoord;

          if (isGap) {
            const liftAmt = (state.mode === 'zero-lift' ? 1.55 : 1.15) * state.morph;
            finalY += liftAmt * 0.35;
            tmpColor.copy(cOrange);
          } else {
            tmpColor.copy(cPrimary);
          }

          primaryPos[i * 3] = safeNum(finalX, 0);
          primaryPos[i * 3 + 1] = safeNum(finalY, 0);
          primaryPos[i * 3 + 2] = safeNum(finalZ, 0);
          primaryCol[i * 3] = tmpColor.r;
          primaryCol[i * 3 + 1] = tmpColor.g;
          primaryCol[i * 3 + 2] = tmpColor.b;

          // Complementary dual ζ(1 - s) reflected across σ = 0.5
          const rx = zDual.re * cosP - zDual.im * sinP;
          const ry = zDual.re * sinP + zDual.im * cosP;
          let dx = safeNum(-rx * scaleXY, 0);
          let dy = safeNum(-ry * scaleXY * 0.65, 0);
          let dz = safeNum(zCoord * 0.92, 0);

          // Couple dual toward primary near detected gaps
          const pull = state.coupling * (isGap ? 0.55 : 0.18);
          dx = dx * (1 - pull) + finalX * pull;
          dy = dy * (1 - pull) + finalY * pull;

          dualPos[i * 3] = safeNum(dx, 0);
          dualPos[i * 3 + 1] = safeNum(dy, 0);
          dualPos[i * 3 + 2] = safeNum(dz, 0);

          // Populate 90° Orthogonal Lift, Bridge, Saddle & Anchor at distinct gaps
          if (isGap && (i - lastGapIdx > 14) && gapCount < MAX_GAPS) {
            lastGapIdx = i;
            const gIdx = gapCount;

            // 90° perpendicular continuation vector rotated smoothly by state.morph
            const angle = state.morph * (Math.PI * 0.5);
            const len = state.mode === 'branch-fold' ? 1.85 : 1.45;
            const dirX = Math.cos(angle) * 0.25 + (gIdx % 2 === 0 ? 1 : -1) * Math.sin(angle) * 0.65;
            const dirY = Math.sin(angle) * len;
            const dirZ = Math.cos(angle) * 0.45;

            const lx = safeNum(finalX + dirX, finalX);
            const ly = safeNum(finalY + dirY, finalY);
            const lz = safeNum(finalZ + dirZ, finalZ);

            const lOff = gIdx * 6;
            liftPos[lOff] = finalX;
            liftPos[lOff + 1] = finalY;
            liftPos[lOff + 2] = finalZ;
            liftPos[lOff + 3] = lx;
            liftPos[lOff + 4] = ly;
            liftPos[lOff + 5] = lz;

            // Anchor point at primary gap
            anchorPos[gIdx * 3] = finalX;
            anchorPos[gIdx * 3 + 1] = finalY;
            anchorPos[gIdx * 3 + 2] = finalZ;

            // Fit-bridge vector from primary gap to complementary dual point
            const bOff = gIdx * 6;
            bridgePos[bOff] = finalX;
            bridgePos[bOff + 1] = finalY;
            bridgePos[bOff + 2] = finalZ;
            bridgePos[bOff + 3] = dx;
            bridgePos[bOff + 4] = dy;
            bridgePos[bOff + 5] = dz;

            const dist = Math.hypot(dx - finalX, dy - finalY, dz - finalZ);
            residualSum += safeNum(dist, 0);

            // Orthogonal saddle closure loop around the lift tip
            const sBase = gIdx * (SADDLE_STEPS - 1) * 6;
            const rad = 0.38 + (1.0 - state.coupling) * 0.28;
            for (let k = 0; k < SADDLE_STEPS - 1; k++) {
              const a0 = (k / (SADDLE_STEPS - 1)) * Math.PI * 2;
              const a1 = ((k + 1) / (SADDLE_STEPS - 1)) * Math.PI * 2;
              const segOff = sBase + k * 6;
              saddlePos[segOff] = safeNum(lx + Math.cos(a0) * rad, lx);
              saddlePos[segOff + 1] = safeNum(ly + Math.sin(a0) * rad * 0.35, ly);
              saddlePos[segOff + 2] = safeNum(lz + Math.sin(a0) * rad, lz);
              saddlePos[segOff + 3] = safeNum(lx + Math.cos(a1) * rad, lx);
              saddlePos[segOff + 4] = safeNum(ly + Math.sin(a1) * rad * 0.35, ly);
              saddlePos[segOff + 5] = safeNum(lz + Math.sin(a1) * rad, lz);
            }

            gapCount++;
          }
        }

        // --- Finite time-sweep tail ---
        const tailStartT = tStart + T_WINDOW - 4.0;
        const tailSpan = 38.0;
        for (let k = 0; k < ESCAPE_TAIL_STEPS; k++) {
          const u = k / (ESCAPE_TAIL_STEPS - 1);
          const tVal = tailStartT + u * tailSpan;
          const zD = zeta(1.0 - state.sigma, -tVal);
          const rx = zD.re * cosP - zD.im * sinP;
          const ry = zD.re * sinP + zD.im * cosP;

          const peel = Math.pow(u, 1.5) * (0.9 + state.coupling * 0.7);
          const ex = safeNum(-rx * scaleXY + Math.cos(tVal * 0.2 + phaseRot) * peel, 0);
          const ey = safeNum(-ry * scaleXY * 0.65 + Math.sin(tVal * 0.2 + phaseRot) * peel * 0.7, 0);
          const ez = compressTime(tVal - tMid, state.horizonScale);

          escapePos[k * 3] = ex;
          escapePos[k * 3 + 1] = ey;
          escapePos[k * 3 + 2] = ez;

          // Fade from cyan-teal into crisp white background
          tmpColor.copy(cCyan).lerp(cBg, Math.pow(u, 1.25));
          escapeCol[k * 3] = tmpColor.r;
          escapeCol[k * 3 + 1] = tmpColor.g;
          escapeCol[k * 3 + 2] = tmpColor.b;
        }

        // --- Update Horizon Rings ---
        for (let r = 0; r < RING_COUNT; r++) {
          const frac = (r + 1) / RING_COUNT;
          const tRing = tailStartT + frac * tailSpan * 0.85;
          const zRing = compressTime(tRing - tMid, state.horizonScale);
          const radius = 0.85 + frac * (1.45 + Math.log1p(state.escapeTime * 0.2) * 0.45);
          const ring = horizonRings[r];
          ring.position.set(0, 0, safeNum(zRing, 0));
          ring.scale.set(radius, radius, 1);
          ring.rotation.z = state.escapeTime * 0.04 * (r % 2 === 0 ? 1 : -1);
        }

        // Avoid phantom lines to the origin from unused slots.
        liftSegments.geometry.setDrawRange(0, gapCount * 2);
        bridgeLines.geometry.setDrawRange(0, gapCount * 2);
        saddleLines.geometry.setDrawRange(0, gapCount * (SADDLE_STEPS - 1) * 2);
        anchorPoints.geometry.setDrawRange(0, gapCount);
        // Flag GPU buffers for update
        primaryLine.geometry.attributes.position.needsUpdate = true;
        primaryLine.geometry.attributes.color.needsUpdate = true;
        liftSegments.geometry.attributes.position.needsUpdate = true;
        dualLine.geometry.attributes.position.needsUpdate = true;
        escapeLine.geometry.attributes.position.needsUpdate = true;
        escapeLine.geometry.attributes.color.needsUpdate = true;
        bridgeLines.geometry.attributes.position.needsUpdate = true;
        bridgeLines.computeLineDistances();
        saddleLines.geometry.attributes.position.needsUpdate = true;
        anchorPoints.geometry.attributes.position.needsUpdate = true;

        // Positions change each sweep; don't cull against a stale bounding sphere.
        for (const item of [primaryLine, dualLine, escapeLine, liftSegments, bridgeLines, saddleLines, anchorPoints]) item.frustumCulled = false;
        // Visibility toggles
        primaryLine.visible = state.showPrimary;
        dualLine.visible = state.showAttractor;
        escapeLine.visible = state.showAttractor;
        horizonRingsGroup.visible = state.showAttractor;
        bridgeLines.visible = state.showBridges && state.showAttractor;
        liftSegments.visible = state.showPrimary;
        saddleLines.visible = state.showAttractor;
        anchorPoints.visible = state.showPrimary;

        // Update Telemetry HUD
        const meanRes = gapCount > 0 ? (residualSum / gapCount) : 0;
        const horizonRatio = 1.0 + Math.log1p(state.escapeTime * 0.25) * (0.4 + state.horizonScale * 0.9);

        document.getElementById('hud-sigma').textContent = state.sigma.toFixed(2);
        document.getElementById('hud-t0').textContent = tStart.toFixed(1);
        document.getElementById('hud-t1').textContent = (tStart + T_WINDOW).toFixed(1);
        document.getElementById('stat-gaps').textContent = String(gapCount);
        document.getElementById('stat-angle').textContent = Math.round(state.morph * 90) + '°';
        document.getElementById('stat-residual').textContent = gapCount ? meanRes.toFixed(3) : '—';
        document.getElementById('stat-t').textContent = state.escapeTime.toFixed(2);
        document.getElementById('stat-vel').textContent = state.escapeVelocity.toFixed(2);
        document.getElementById('stat-horizon').textContent = horizonRatio.toFixed(2) + '×';
      }

      // ============================================================
      // 6. ANIMATION LOOP
      // ============================================================
      function animate() {
        requestAnimationFrame(animate);
        try {
          const dt = Math.min(clock.getDelta(), 0.05);

          if (state.morphPlaying) {
            dirty = true;
            state.morph += state.morphDir * dt * 0.7;
            if (state.morph >= 1.0) { state.morph = 1.0; state.morphDir = -1; }
            if (state.morph <= 0.0) { state.morph = 0.0; state.morphDir = 1; }
            document.getElementById('slider-morph').value = state.morph.toFixed(2);
            document.getElementById('val-morph').textContent = Math.round(state.morph * 100) + '%';
          }

          if (state.escapePlaying) {
            state.escapeVelocity = 2.6 * state.escapeRate;
            state.escapeTime = Math.min(MAX_T0, state.escapeTime + state.escapeVelocity * dt);
            if (state.escapeTime === MAX_T0) {
              state.escapePlaying = false;
              state.escapeVelocity = 0;
              document.getElementById('btn-escape-play').textContent = 'Play Escape';
            }
            dirty = true;
          } else {
            state.escapeVelocity = 0.0;
          }

          const now = performance.now();
          if (dirty && now - lastUpdate >= 65) {
            updateSimulation();
            dirty = false;
            lastUpdate = now;
          }
          controls.autoRotate = state.autoRotate;
          controls.update();
          renderer.render(scene, camera);
        } catch (err) {
          // Never allow a single-frame error to halt the UI silently
          console.error('Frame error:', err);
        }
      }

      // ============================================================
      // 7. UI EVENT BINDINGS
      // ============================================================
      function bindUI() {
        // Collapsible panel
        const panel = document.getElementById('control-panel');
        const chevron = document.getElementById('panel-chevron');
        document.getElementById('btn-toggle-panel').addEventListener('click', () => {
          const isHidden = panel.classList.toggle('hidden');
          document.getElementById('btn-toggle-panel').setAttribute('aria-expanded', String(!isHidden));
          chevron.style.transform = isHidden ? 'rotate(180deg)' : 'rotate(0deg)';
        });

        if (window.innerWidth < 760) {
          panel.classList.add('hidden');
          document.getElementById('btn-toggle-panel').setAttribute('aria-expanded', 'false');
          chevron.style.transform = 'rotate(180deg)';
        }

        // Mode buttons
        const modeBtns = document.querySelectorAll('.mode-btn');
        modeBtns.forEach((btn) => {
          btn.addEventListener('click', () => {
            state.mode = btn.dataset.mode;
            modeBtns.forEach((b) => {
              const active = b.dataset.mode === state.mode;
              b.className = active
                ? 'mode-btn px-2.5 py-1.5 rounded-lg text-left font-medium border transition cursor-pointer bg-blue-700 text-white border-blue-700'
                : 'mode-btn px-2.5 py-1.5 rounded-lg text-left font-medium border transition cursor-pointer bg-white text-slate-700 border-slate-200 hover:border-orange-300';
            });
          });
        });

        // Sliders
        document.getElementById('slider-sigma').addEventListener('input', (e) => {
          state.sigma = parseFloat(e.target.value);
          document.getElementById('val-sigma').textContent = state.sigma.toFixed(2);
        });
        document.getElementById('slider-threshold').addEventListener('input', (e) => {
          state.threshold = parseFloat(e.target.value);
          document.getElementById('val-threshold').textContent = state.threshold.toFixed(2);
        });
        document.getElementById('slider-morph').addEventListener('input', (e) => {
          state.morph = parseFloat(e.target.value);
          state.morphPlaying = false;
          document.getElementById('btn-morph-play').textContent = 'Play Morph';
          document.getElementById('val-morph').textContent = Math.round(state.morph * 100) + '%';
        });
        document.getElementById('btn-morph-play').addEventListener('click', (e) => {
          state.morphPlaying = !state.morphPlaying;
          e.target.textContent = state.morphPlaying ? 'Pause Morph' : 'Play Morph';
        });

        document.getElementById('slider-coupling').addEventListener('input', (e) => {
          state.coupling = parseFloat(e.target.value);
          document.getElementById('val-coupling').textContent = state.coupling.toFixed(2);
        });
        document.getElementById('slider-blend').addEventListener('input', (e) => {
          state.dualityBlend = parseFloat(e.target.value);
          document.getElementById('val-blend').textContent = state.dualityBlend.toFixed(2) + 'π';
        });

        document.getElementById('btn-escape-play').addEventListener('click', (e) => {
          if (state.escapeTime >= MAX_T0) state.escapeTime = 0;
          state.escapePlaying = !state.escapePlaying;
          e.target.textContent = state.escapePlaying ? 'Pause Escape' : 'Play Escape';
        });
        document.getElementById('btn-escape-reset').addEventListener('click', () => {
          state.escapeTime = 0.0;
          state.escapePlaying = false;
          document.getElementById('btn-escape-play').textContent = 'Play Escape';
        });
        document.getElementById('slider-escape-rate').addEventListener('input', (e) => {
          state.escapeRate = parseFloat(e.target.value);
          document.getElementById('val-escape-rate').textContent = state.escapeRate.toFixed(1) + '×';
        });
        document.getElementById('slider-horizon').addEventListener('input', (e) => {
          state.horizonScale = parseFloat(e.target.value);
          document.getElementById('val-horizon').textContent = state.horizonScale.toFixed(2);
        });

        // Toggles
        document.getElementById('toggle-auto-rotate').addEventListener('change', (e) => {
          state.autoRotate = e.target.checked;
        });
        document.getElementById('toggle-primary').addEventListener('change', (e) => {
          state.showPrimary = e.target.checked;
        });
        document.getElementById('toggle-attractor').addEventListener('change', (e) => {
          state.showAttractor = e.target.checked;
        });
        document.getElementById('toggle-bridges').addEventListener('change', (e) => {
          state.showBridges = e.target.checked;
        });
        document.getElementById('btn-reset-view').addEventListener('click', () => {
          if (camera && controls) {
            camera.position.set(10.5, 6.8, 13.5);
            controls.target.set(0, 0, 0);
            controls.update();
          }
        });
      }

      // ============================================================
      // 8. BOOTSTRAP ON WINDOW LOAD
      // ============================================================
      window.addEventListener('load', function () {
        try {
          initScene();
          bindUI();
          updateSimulation();
          animate();
        } catch (err) {
          console.error('Initialization failed:', err);
          const fallback = document.getElementById('webgl-fallback');
          const msg = document.getElementById('webgl-fallback-msg');
          if (msg) msg.textContent = String(err.message || err);
          if (fallback) fallback.classList.remove('hidden');
        }
      });
    })();
