/* Goldbach involutions: twin-prime origami swallows on a surface morphing from a torus to a Klein bottle.
 * Design and engine: Neon (Gemini). Gluing correction, partner swallows, options and pattern checks: Claude. Concept: Zolton.
 * Exact integer arithmetic; no network calls.
 */
    (function () {
      "use strict";
      const embedded = window.parent !== window;
      if (embedded) document.documentElement.classList.add("ix-embedded");
      if (!embedded && window.top === window) {
        const wordmark = document.createElement("script");
        wordmark.src = new URL("../assets/pq-wordmark.js?v=violet-unify-1", document.currentScript.src); wordmark.setAttribute("data-pq-standalone", ""); document.head.append(wordmark);
      }
      let remoteActive = !embedded, rafId = 0;
      const isActive = () => remoteActive && !document.hidden;

      /* =======================================================================
         1. EXACT NUMBER THEORY ENGINE (SIEVE OF ERATOSTHENES UP TO 500)
         ======================================================================= */
      const MAX_PRIME = 5200;   // the lab shows 2N ≤ 420; the pattern scan reaches 5000
      const isPrime = new Uint8Array(MAX_PRIME + 1);
      const primes = [];

      function buildSieve() {
        isPrime.fill(1);
        isPrime[0] = 0;
        isPrime[1] = 0;
        for (let i = 2; i * i <= MAX_PRIME; i++) {
          if (isPrime[i]) {
            for (let j = i * i; j <= MAX_PRIME; j += i) {
              isPrime[j] = 0;
            }
          }
        }
        for (let i = 2; i <= MAX_PRIME; i++) {
          if (isPrime[i]) primes.push(i);
        }
      }

      // Precompute Goldbach Comet & Twin-Resonance Spectrum for all even 2N in [24, 420]
      const cometData = []; // { twoN, G, Gtwin }
      let maxG = 1;

      function analyzeEvenInteger(twoN) {
        const N = twoN / 2;
        const goldbachPairs = []; // { p, q, type: 'double-twin' | 'single-twin' | 'standard' }
        const twinPairs = [];     // { p, p2, isDoubleTwin, hasGoldbach }

        // All twin prime pairs (p, p+2) below 2N. The last admissible pair ends at 2N - 1,
        // whose mirror is 1 (neither prime nor composite), so it can never be a double twin.
        for (let p = 3; p + 2 < twoN; p += 2) {
          if (isPrime[p] && isPrime[p + 2]) {
            const q1 = twoN - p;
            const q2 = twoN - (p + 2);
            const isDoubleTwin = q2 >= 3 && isPrime[q1] && isPrime[q2];
            const hasGoldbach = isPrime[q1] || isPrime[q2];
            twinPairs.push({ p, p2: p + 2, isDoubleTwin, hasGoldbach });
          }
        }

        let gTwinCount = 0;
        for (let p = 2; p <= N; p++) {
          const q = twoN - p;
          if (isPrime[p] && isPrime[q]) {
            const pIsTwin = (p >= 5 && isPrime[p - 2]) || isPrime[p + 2];
            const qIsTwin = (q >= 5 && isPrime[q - 2]) || isPrime[q + 2];
            // Check exact Double-Twin resonance: (p, p+2) and (q-2, q) both twin pairs
            const doubleForward = isPrime[p + 2] && q >= 5 && isPrime[q - 2];
            const doubleBackward = p >= 5 && isPrime[p - 2] && isPrime[q + 2];

            let type = "standard";
            if (doubleForward || doubleBackward) {
              type = "double-twin";
              gTwinCount++;
            } else if (pIsTwin || qIsTwin) {
              type = "single-twin";
            }
            goldbachPairs.push({ p, q, type });
          }
        }

        return {
          twoN,
          N,
          G: goldbachPairs.length,
          Gtwin: gTwinCount,
          goldbachPairs,
          twinPairs
        };
      }

      function buildCometSpectrum() {
        cometData.length = 0;
        maxG = 1;
        for (let twoN = 24; twoN <= 420; twoN += 2) {
          const res = analyzeEvenInteger(twoN);
          cometData.push({ twoN, G: res.G, Gtwin: res.Gtwin });
          if (res.G > maxG) maxG = res.G;
        }
      }

      /* =======================================================================
         2. APPLICATION STATE & DOM REFERENCES
         ======================================================================= */
      const R_MAJOR = 2.35;
      const R_MINOR = 0.90;

      const state = {
        lambda: 0.35,          // Morph: 0 = Torus T^2, 1 = Figure-8 Klein Bottle K^2
        twoN: 210,             // Target even integer [24, 420]
        flightSpeed: 0.55,
        dihedralAmp: 0.75,

        autoMorph: false,
        morphDir: 1,
        sweep2N: false,
        sweepAccum: 0,
        swallowCam: false,

        showChords: true,
        showRibbons: true,
        showNormals: true,
        showWireframe: true,
        showLone: false,
        showGhosts: true,

        simTime: 0,

        // 3D Orbit Camera
        az: 0.58,
        el: 0.42,
        dist: 7.8,
        targetAz: 0.58,
        targetEl: 0.42,
        targetDist: 7.8,

        camPos: [4.2, 3.2, 5.6],
        camLook: [0, 0, 0],
        camUp: [0, 1, 0]
      };

      let activeData = null;
      let twinSwarms = []; // Active coupled twin-prime swallow pairs
      let loneSwarm = [];  // Primes below 2N outside every twin pair (optional layer)

      // DOM elements
      const viewportStage = document.getElementById("viewportStage");
      const canvas3D = document.getElementById("canvas3D");
      const ctx3D = canvas3D.getContext("2d");

      const cometBox = document.getElementById("cometBox");
      const canvasComet = document.getElementById("canvasComet");
      const ctxComet = canvasComet.getContext("2d");

      const canvasArcs = document.getElementById("canvasArcs");
      const ctxArcs = canvasArcs.getContext("2d");

      const hud2N = document.getElementById("hud2N");
      const hudG = document.getElementById("hudG");
      const hudTwins = document.getElementById("hudTwins");
      const hudGtwin = document.getElementById("hudGtwin");
      const hudLam = document.getElementById("hudLam");
      const hudParity = document.getElementById("hudParity");

      const sliderLam = document.getElementById("sliderLam");
      const slider2N = document.getElementById("slider2N");
      const sliderSpeed = document.getElementById("sliderSpeed");
      const sliderDihedral = document.getElementById("sliderDihedral");

      const valLam = document.getElementById("valLam");
      const val2N = document.getElementById("val2N");
      const valSpeed = document.getElementById("valSpeed");
      const valDihedral = document.getElementById("valDihedral");

      const btnAutoMorph = document.getElementById("btnAutoMorph");
      const btnSweep2N = document.getElementById("btnSweep2N");
      const btnSwallowCam = document.getElementById("btnSwallowCam");
      const btnResetCam = document.getElementById("btnResetCam");
      const preset2NBtns = Array.from(document.querySelectorAll(".preset-2n"));

      const chkChords = document.getElementById("chkChords");
      const chkRibbons = document.getElementById("chkRibbons");
      const chkNormals = document.getElementById("chkNormals");
      const chkWireframe = document.getElementById("chkWireframe");
      const chkLone = document.getElementById("chkLone");
      const chkGhosts = document.getElementById("chkGhosts");
      const btnCentreTwins = document.getElementById("btnCentreTwins");
      const capState = document.getElementById("capState");
      const readPairs = document.getElementById("readPairs");
      const readMid = document.getElementById("readMid");
      const checkList = document.getElementById("checkList");
      const scanOut = document.getElementById("scanOut");
      const btnScan = document.getElementById("btnScan");

      /* =======================================================================
         3. EXACT TORUS (λ=0) → FIGURE-8 KLEIN BOTTLE (λ=1) HOMOTOPY
         ======================================================================= */
      function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
      function lerp(a, b, t) { return a + (b - a) * t; }

      function evalManifoldPos(u, v, lam) {
        const cu = Math.cos(u), su = Math.sin(u);
        const cv = Math.cos(v), sv = Math.sin(v);

        // Torus T^2 (λ = 0)
        const rT = R_MAJOR + R_MINOR * cv;
        const xT = rT * cu;
        const yT = rT * su;
        const zT = R_MINOR * sv;

        // Figure-8 Klein Bottle K^2 (λ = 1)
        const cu2 = Math.cos(u * 0.5), su2 = Math.sin(u * 0.5);
        const s2v = Math.sin(2 * v);
        const rK = R_MAJOR + R_MINOR * (cu2 * sv - su2 * s2v * 0.5);
        const xK = rK * cu;
        const yK = rK * su;
        const zK = R_MINOR * (su2 * sv + cu2 * s2v * 0.5);

        // Smooth homotopy P_λ(u, v), mapped to Y-up canvas space [x, z, y]
        const x = (1 - lam) * xT + lam * xK;
        const y = (1 - lam) * yT + lam * yK;
        const z = (1 - lam) * zT + lam * zK;
        return [x, z, y];
      }

      function evalManifoldFrame(u, v, lam) {
        const eps = 1e-3;
        const p = evalManifoldPos(u, v, lam);
        const puP = evalManifoldPos(u + eps, v, lam);
        const puM = evalManifoldPos(u - eps, v, lam);
        const pvP = evalManifoldPos(u, v + eps, lam);
        const pvM = evalManifoldPos(u, v - eps, lam);

        const dU = [(puP[0] - puM[0]) / (2 * eps), (puP[1] - puM[1]) / (2 * eps), (puP[2] - puM[2]) / (2 * eps)];
        const dV = [(pvP[0] - pvM[0]) / (2 * eps), (pvP[1] - pvM[1]) / (2 * eps), (pvP[2] - pvM[2]) / (2 * eps)];

        const uLen = Math.hypot(dU[0], dU[1], dU[2]) || 1;
        const tangent = [dU[0] / uLen, dU[1] / uLen, dU[2] / uLen];

        let nx = dU[1] * dV[2] - dU[2] * dV[1];
        let ny = dU[2] * dV[0] - dU[0] * dV[2];
        let nz = dU[0] * dV[1] - dU[1] * dV[0];
        const nLen = Math.hypot(nx, ny, nz) || 1;
        const normal = [nx / nLen, ny / nLen, nz / nLen];

        return { pos: p, tangent, normal };
      }

      // Signed midpoint coordinate δ(p) = (p - N) / N -> poloidal angle v(p) = 0.88π * δ(p)
      function primeToPoloidalV(p, N) {
        const delta = (p - N) / N;
        return Math.PI * 0.88 * delta;
      }

      /* =======================================================================
         4. TWIN-PRIME SWALLOW SWARM GENERATION
         ======================================================================= */
      function rebuildSwarmFor2N(twoN) {
        activeData = analyzeEvenInteger(twoN);
        twinSwarms = [];

        // Select up to 16 twin-prime pairs (prioritizing Double-Twin resonances for clarity)
        const sortedTwins = activeData.twinPairs.slice().sort((a, b) => {
          if (a.isDoubleTwin !== b.isDoubleTwin) return a.isDoubleTwin ? -1 : 1;
          return a.p - b.p;
        });

        const maxPairs = Math.min(sortedTwins.length, 16);
        for (let i = 0; i < maxPairs; i++) {
          const tp = sortedTwins[i];
          twinSwarms.push({
            id: i,
            p: tp.p,
            p2: tp.p2,
            v1: primeToPoloidalV(tp.p, activeData.N),
            v2: primeToPoloidalV(tp.p2, activeData.N),
            u: (i / Math.max(maxPairs, 1)) * Math.PI * 2,
            speedMul: 0.92 + (i % 4) * 0.05,
            phase: i * 0.72,
            isDoubleTwin: tp.isDoubleTwin,
            hasGoldbach: tp.hasGoldbach,
            g1: !!isPrime[twoN - tp.p],     // 2N − p is prime: p has a Goldbach partner
            g2: !!isPrime[twoN - tp.p2]     // 2N − (p + 2) is prime
          });
        }

        // Lone primes: p ≤ N in no twin pair, up to 20, those with a Goldbach partner first
        loneSwarm = [];
        const lone = [];
        for (let p = 3; p <= activeData.N; p++) {
          if (isPrime[p] && !isPrime[p + 2] && !(p >= 5 && isPrime[p - 2])) lone.push({ p, g: !!isPrime[twoN - p] });
        }
        lone.sort((a, b) => (a.g === b.g ? a.p - b.p : (a.g ? -1 : 1)));
        const maxLone = Math.min(lone.length, 20);
        for (let i = 0; i < maxLone; i++) {
          loneSwarm.push({ p: lone[i].p, g: lone[i].g, v: primeToPoloidalV(lone[i].p, activeData.N),
            u: ((i + 0.5) / maxLone) * Math.PI * 2, speedMul: 0.86 + (i % 3) * 0.04, phase: i * 0.9 });
        }
      }

      /* =======================================================================
         5. 3D PERSPECTIVE CAMERA ENGINE (ORBIT + SWALLOW-CAM)
         ======================================================================= */
      let vw = 800, vh = 480;
      let cam = null;

      function updateCamera(dt) {
        let desiredPos, desiredLook, desiredUp;

        if (state.swallowCam && twinSwarms.length > 0) {
          const lead = twinSwarms[0];
          const vMid = (lead.v1 + lead.v2) * 0.5;
          const frame = evalManifoldFrame(lead.u, vMid, state.lambda);
          const ahead = evalManifoldFrame(lead.u + 0.35, vMid, state.lambda);

          desiredPos = [
            frame.pos[0] - frame.tangent[0] * 1.75 + frame.normal[0] * 0.68,
            frame.pos[1] - frame.tangent[1] * 1.75 + frame.normal[1] * 0.68,
            frame.pos[2] - frame.tangent[2] * 1.75 + frame.normal[2] * 0.68
          ];
          desiredLook = [
            ahead.pos[0] + ahead.normal[0] * 0.14,
            ahead.pos[1] + ahead.normal[1] * 0.14,
            ahead.pos[2] + ahead.normal[2] * 0.14
          ];
          desiredUp = frame.normal;
        } else {
          state.az = lerp(state.az, state.targetAz, 0.14);
          state.el = lerp(state.el, state.targetEl, 0.14);
          state.dist = lerp(state.dist, state.targetDist, 0.14);

          const ca = Math.cos(state.az), sa = Math.sin(state.az);
          const ce = Math.cos(state.el), se = Math.sin(state.el);
          desiredPos = [state.dist * ce * sa, state.dist * se, state.dist * ce * ca];
          desiredLook = [0, 0, 0];
          desiredUp = [0, 1, 0];
        }

        const k = 1 - Math.exp(-dt * (state.swallowCam ? 5.5 : 14.0));
        for (let i = 0; i < 3; i++) {
          state.camPos[i] = lerp(state.camPos[i], desiredPos[i], k);
          state.camLook[i] = lerp(state.camLook[i], desiredLook[i], k);
          state.camUp[i] = lerp(state.camUp[i], desiredUp[i], k);
        }

        let fx = state.camLook[0] - state.camPos[0];
        let fy = state.camLook[1] - state.camPos[1];
        let fz = state.camLook[2] - state.camPos[2];
        const fl = Math.hypot(fx, fy, fz) || 1;
        fx /= fl; fy /= fl; fz /= fl;

        let rx = fy * state.camUp[2] - fz * state.camUp[1];
        let ry = fz * state.camUp[0] - fx * state.camUp[2];
        let rz = fx * state.camUp[1] - fy * state.camUp[0];
        const rl = Math.hypot(rx, ry, rz) || 1;
        rx /= rl; ry /= rl; rz /= rl;

        const ux = ry * fz - rz * fy;
        const uy = rz * fx - rx * fz;
        const uz = rx * fy - ry * fx;

        const fov = Math.min(vw, vh) * (state.swallowCam ? 0.78 : 0.94);
        cam = {
          cx: state.camPos[0], cy: state.camPos[1], cz: state.camPos[2],
          fx, fy, fz, rx, ry, rz, ux, uy, uz, fov
        };
      }

      function project(p) {
        const dx = p[0] - cam.cx;
        const dy = p[1] - cam.cy;
        const dz = p[2] - cam.cz;
        const z = dx * cam.fx + dy * cam.fy + dz * cam.fz;
        if (z <= 0.18) return null;
        const x = dx * cam.rx + dy * cam.ry + dz * cam.rz;
        const y = dx * cam.ux + dy * cam.uy + dz * cam.uz;
        const s = cam.fov / z;
        return { sx: vw * 0.5 + x * s, sy: vh * 0.5 - y * s, depth: z, scale: s };
      }

      /* =======================================================================
         6. TWO-SIDED SHADING & FACETED 3D ORIGAMI SWALLOW BUILDER
         ======================================================================= */
      const LIGHT = [0.42, 0.82, 0.39];

      function buildShadedTri(a, b, c, alpha, strokeCol, lineWidth) {
        const pa = project(a), pb = project(b), pc = project(c);
        if (!pa || !pb || !pc) return null;

        const ab = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
        const ac = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
        let nx = ab[1] * ac[2] - ab[2] * ac[1];
        let ny = ab[2] * ac[0] - ab[0] * ac[2];
        let nz = ab[0] * ac[1] - ab[1] * ac[0];
        const nl = Math.hypot(nx, ny, nz) || 1;
        nx /= nl; ny /= nl; nz /= nl;

        const mx = (a[0] + b[0] + c[0]) / 3;
        const my = (a[1] + b[1] + c[1]) / 3;
        const mz = (a[2] + b[2] + c[2]) / 3;
        const vx = cam.cx - mx, vy = cam.cy - my, vz = cam.cz - mz;
        const isDorsal = (nx * vx + ny * vy + nz * vz) >= 0;

        const diff = Math.abs(nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);
        const shade = clamp(0.45 + diff * 0.55, 0.38, 1.0);

        let fill, stroke;
        if (isDorsal) {
          // Site blue (+N Dorsal)
          const r = Math.round(24 + shade * 40);
          const g = Math.round(52 + shade * 70);
          const bl = Math.round(140 + shade * 80);
          fill = `rgba(${r},${g},${bl},${alpha.toFixed(3)})`;
          stroke = strokeCol || `rgba(40, 76, 173, ${(alpha * 0.78).toFixed(3)})`;
        } else {
          // Violet (-N Ventral)
          const r = Math.round(84 + shade * 70);
          const g = Math.round(52 + shade * 60);
          const bl = Math.round(150 + shade * 78);
          fill = `rgba(${r},${g},${bl},${alpha.toFixed(3)})`;
          stroke = strokeCol || `rgba(91, 63, 166, ${(alpha * 0.78).toFixed(3)})`;
        }

        return {
          pa, pb, pc,
          depth: (pa.depth + pb.depth + pc.depth) / 3,
          fill,
          stroke,
          lineWidth: lineWidth || 0.7
        };
      }

      function addOrigamiBird(triList, normalList, frame, size, phase, isLead, isDoubleTwin, alpha) {
        const F = frame.tangent;
        const U = frame.normal;

        let R = [
          F[1] * U[2] - F[2] * U[1],
          F[2] * U[0] - F[0] * U[2],
          F[0] * U[1] - F[1] * U[0]
        ];
        const rLen = Math.hypot(R[0], R[1], R[2]) || 1;
        R = [R[0] / rLen, R[1] / rLen, R[2] / rLen];

        const lift = 0.13;
        const ox = frame.pos[0] + U[0] * lift;
        const oy = frame.pos[1] + U[1] * lift;
        const oz = frame.pos[2] + U[2] * lift;

        const phi = Math.sin(state.simTime * 4.8 + phase) * 0.62 * state.dihedralAmp;

        function pt(lx, ly, lz) {
          return [
            ox + (R[0] * lx + U[0] * ly + F[0] * lz) * size,
            oy + (R[1] * lx + U[1] * ly + F[1] * lz) * size,
            oz + (R[2] * lx + U[2] * ly + F[2] * lz) * size
          ];
        }

        const wingSpan = 1.25 * Math.cos(phi);
        const wingLift = 0.82 * Math.sin(phi);
        const midSpan = 0.62 * Math.cos(phi * 0.55);
        const midLift = 0.34 * Math.sin(phi * 0.55);

        const nose = pt(0, 0.04, 1.15);
        const spine = pt(0, 0.14, 0.08);
        const keel = pt(0, -0.13, 0.12);
        const creaseL = pt(-midSpan, midLift, 0.04);
        const creaseR = pt(midSpan, midLift, 0.04);
        const tipL = pt(-wingSpan, wingLift, -0.26);
        const tipR = pt(wingSpan, wingLift, -0.26);
        const tailMid = pt(0, 0.0, -0.54);
        const tailL = pt(-0.35, 0.03, -1.16);
        const tailR = pt(0.35, 0.03, -1.16);

        const facets = [
          [nose, spine, creaseL], [nose, creaseR, spine],
          [nose, creaseL, tipL], [nose, tipR, creaseR],
          [spine, tailMid, creaseL], [spine, creaseR, tailMid],
          [nose, keel, creaseL], [nose, creaseR, keel],
          [spine, tailMid, tailL], [spine, tailR, tailMid]
        ];

        const strokeCol = isDoubleTwin ? "#e0457f" : (isLead ? "#6c46c4" : null);
        const lw = isLead ? 1.3 : (isDoubleTwin ? 1.0 : 0.68);
        for (let i = 0; i < facets.length; i++) {
          const tr = buildShadedTri(facets[i][0], facets[i][1], facets[i][2], alpha || 0.96, strokeCol, lw);
          if (tr) triList.push(tr);
        }

        if (state.showNormals && !alpha && (isLead || isDoubleTwin)) {
          const len = isLead ? 0.62 : 0.38;
          normalList.push({
            origin: [ox, oy, oz],
            plus: [ox + U[0] * len, oy + U[1] * len, oz + U[2] * len],
            minus: [ox - U[0] * len * 0.6, oy - U[1] * len * 0.6, oz - U[2] * len * 0.6],
            isLead
          });
        }

        return [ox, oy, oz];
      }

      /* =======================================================================
         7. 3D SCENE RENDERER
         ======================================================================= */
      function resize3D() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        vw = viewportStage.clientWidth || 800;
        vh = viewportStage.clientHeight || 480;
        canvas3D.width = Math.floor(vw * dpr);
        canvas3D.height = Math.floor(vh * dpr);
        ctx3D.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      function drawArrow(p0, p1, color, width, head) {
        if (!p0 || !p1) return;
        const dx = p1.sx - p0.sx, dy = p1.sy - p0.sy;
        if (Math.hypot(dx, dy) < 3) return;
        const ang = Math.atan2(dy, dx);
        ctx3D.strokeStyle = color;
        ctx3D.fillStyle = color;
        ctx3D.lineWidth = width;
        ctx3D.beginPath();
        ctx3D.moveTo(p0.sx, p0.sy);
        ctx3D.lineTo(p1.sx, p1.sy);
        ctx3D.stroke();

        ctx3D.beginPath();
        ctx3D.moveTo(p1.sx, p1.sy);
        ctx3D.lineTo(p1.sx - head * Math.cos(ang - 0.42), p1.sy - head * Math.sin(ang - 0.42));
        ctx3D.lineTo(p1.sx - head * Math.cos(ang + 0.42), p1.sy - head * Math.sin(ang + 0.42));
        ctx3D.closePath();
        ctx3D.fill();
      }

      function render3D() {
        ctx3D.clearRect(0, 0, vw, vh);

        const triList = [];
        const normalList = [];
        const ghostList = [];
        const loneChords = [];

        // 1. Wireframe / Translucent Manifold Mesh (T^2 -> K^2)
        if (state.showWireframe) {
          const uSteps = 44;
          const vSteps = 16;
          const grid = [];
          for (let iu = 0; iu <= uSteps; iu++) {
            const u = (iu / uSteps) * Math.PI * 2;
            const row = [];
            for (let iv = 0; iv <= vSteps; iv++) {
              const v = -Math.PI + (iv / vSteps) * Math.PI * 2;
              row.push(evalManifoldPos(u, v, state.lambda));
            }
            grid.push(row);
          }

          const wireStroke = "rgba(40, 57, 111, 0.14)";
          for (let iu = 0; iu < uSteps; iu++) {
            for (let iv = 0; iv < vSteps; iv++) {
              const p00 = grid[iu][iv], p10 = grid[iu + 1][iv];
              const p11 = grid[iu + 1][iv + 1], p01 = grid[iu][iv + 1];
              const t1 = buildShadedTri(p00, p10, p11, 0.18, wireStroke, 0.5);
              const t2 = buildShadedTri(p00, p11, p01, 0.18, wireStroke, 0.5);
              if (t1) triList.push(t1);
              if (t2) triList.push(t2);
            }
          }
        }

        // 2. Coupled Twin-Prime Origami Swallow Pairs
        const pairPositions = [];
        for (let i = 0; i < twinSwarms.length; i++) {
          const tw = twinSwarms[i];
          const isLead = i === 0;
          const sz = isLead ? 0.25 : (tw.isDoubleTwin ? 0.21 : 0.17);

          const f1 = evalManifoldFrame(tw.u, tw.v1, state.lambda);
          const f2 = evalManifoldFrame(tw.u + 0.08, tw.v2, state.lambda);

          const pos1 = addOrigamiBird(triList, normalList, f1, sz, tw.phase, isLead, tw.isDoubleTwin);
          const pos2 = addOrigamiBird(triList, normalList, f2, sz, tw.phase + 0.4, false, tw.isDoubleTwin);

          // Goldbach partners under the deck involution τ(u, v) = (u + 2π, −v).
          // Since v(2N − p) = −v(p), the partner prime sits exactly at the mirrored angle, one lap ahead.
          let mir1 = null, mir2 = null;
          if (tw.g1) {
            const fm = evalManifoldFrame(tw.u + Math.PI * 2, -tw.v1, state.lambda);
            mir1 = addOrigamiBird(triList, normalList, fm, sz * 0.9, tw.phase + 1.1, false, tw.isDoubleTwin);
          }
          if (tw.g2) {
            const fm = evalManifoldFrame(tw.u + 0.08 + Math.PI * 2, -tw.v2, state.lambda);
            mir2 = addOrigamiBird(triList, normalList, fm, sz * 0.9, tw.phase + 1.5, false, tw.isDoubleTwin);
          }

          // Composite mirrors: where the partner would fly if 2N − p were prime
          if (state.showGhosts) {
            if (!tw.g1) ghostList.push(evalManifoldPos(tw.u + Math.PI * 2, -tw.v1, state.lambda));
            if (!tw.g2) ghostList.push(evalManifoldPos(tw.u + 0.08 + Math.PI * 2, -tw.v2, state.lambda));
          }

          pairPositions.push({ tw, pos1, pos2, mir1, mir2, f1 });
        }

        // Lone primes (optional): smaller swallows; paired ones get a partner and a chord, the rest fly faded
        if (state.showLone) {
          for (let i = 0; i < loneSwarm.length; i++) {
            const ln = loneSwarm[i];
            const fa = evalManifoldFrame(ln.u, ln.v, state.lambda);
            const a = addOrigamiBird(triList, normalList, fa, 0.13, ln.phase, false, false, ln.g ? 0.9 : 0.42);
            if (ln.g) {
              const fb = evalManifoldFrame(ln.u + Math.PI * 2, -ln.v, state.lambda);
              const b = addOrigamiBird(triList, normalList, fb, 0.12, ln.phase + 1.1, false, false, 0.9);
              if (state.showChords) loneChords.push([a, b]);
            } else if (state.showGhosts) {
              ghostList.push(evalManifoldPos(ln.u + Math.PI * 2, -ln.v, state.lambda));
            }
          }
        }

        // Depth-sort all triangles back-to-front
        triList.sort((a, b) => b.depth - a.depth);
        for (let i = 0; i < triList.length; i++) {
          const tr = triList[i];
          ctx3D.fillStyle = tr.fill;
          ctx3D.beginPath();
          ctx3D.moveTo(tr.pa.sx, tr.pa.sy);
          ctx3D.lineTo(tr.pb.sx, tr.pb.sy);
          ctx3D.lineTo(tr.pc.sx, tr.pc.sy);
          ctx3D.closePath();
          ctx3D.fill();
          if (tr.stroke) {
            ctx3D.strokeStyle = tr.stroke;
            ctx3D.lineWidth = tr.lineWidth;
            ctx3D.stroke();
          }
        }

        // 3. Klein seam: the two edges u = 0 and u = 2π of the drawn sheet. They coincide on T² (λ = 0),
        //    separate in between, and meet again with v flipped on K² (λ = 1).
        if (state.showWireframe && state.lambda > 0.02) {
          const seamAlpha = (0.35 + 0.4 * state.lambda).toFixed(2);
          for (let edge = 0; edge < 2; edge++) {
            ctx3D.strokeStyle = `rgba(224, 69, 127, ${seamAlpha})`;
            ctx3D.lineWidth = 2.0;
            ctx3D.beginPath();
            let started = false;
            for (let iv = 0; iv <= 40; iv++) {
              const v = -Math.PI + (iv / 40) * Math.PI * 2;
              const p = project(evalManifoldPos(edge * Math.PI * 2, v, state.lambda));
              if (!p) { started = false; continue; }
              if (!started) { ctx3D.moveTo(p.sx, p.sy); started = true; }
              else ctx3D.lineTo(p.sx, p.sy);
            }
            ctx3D.stroke();
          }
          // second lap u ∈ [2π, 4π): light lines only, visible while the two laps differ
          if (state.lambda < 0.98) {
            ctx3D.strokeStyle = "rgba(40, 57, 111, 0.13)";
            ctx3D.lineWidth = 0.7;
            for (let iu = 0; iu < 22; iu++) {
              const u = Math.PI * 2 + (iu / 22) * Math.PI * 2;
              ctx3D.beginPath();
              let started = false;
              for (let iv = 0; iv <= 24; iv++) {
                const p = project(evalManifoldPos(u, -Math.PI + (iv / 24) * Math.PI * 2, state.lambda));
                if (!p) { started = false; continue; }
                if (!started) { ctx3D.moveTo(p.sx, p.sy); started = true; }
                else ctx3D.lineTo(p.sx, p.sy);
              }
              ctx3D.stroke();
            }
          }
        }

        // 4. Twin Coupling Ribbons & Curved 3D Goldbach Involution Chords
        const pulse = 0.65 + 0.35 * Math.sin(state.simTime * 4.2);

        for (let i = 0; i < pairPositions.length; i++) {
          const item = pairPositions[i];

          // Twin Coupling Ribbon linking (p, p+2)
          if (state.showRibbons) {
            const p1 = project(item.pos1);
            const p2 = project(item.pos2);
            if (p1 && p2) {
              ctx3D.strokeStyle = item.tw.isDoubleTwin
                ? `rgba(224, 69, 127, ${(0.85 * pulse).toFixed(2)})`
                : "rgba(108, 70, 196, 0.78)";
              ctx3D.lineWidth = item.tw.isDoubleTwin ? 2.6 : 1.8;
              ctx3D.beginPath();
              ctx3D.moveTo(p1.sx, p1.sy);
              ctx3D.lineTo(p2.sx, p2.sy);
              ctx3D.stroke();
            }
          }

          // Involution chords: each swallow to its Goldbach partner. The chord's length is the distance
          // still to close; it reaches the thickness of the surface on K².
          if (state.showChords) {
            const ends = [[item.pos1, item.mir1], [item.pos2, item.mir2]];
            for (let e = 0; e < 2; e++) {
              const a = ends[e][0], b = ends[e][1];
              if (!b) continue;
              const dist = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
              const mid = [(a[0] + b[0]) * 0.5, (a[1] + b[1]) * 0.5 + dist * 0.2, (a[2] + b[2]) * 0.5];
              const pA = project(a), pB = project(b), pM = project(mid);
              if (!pA || !pB || !pM) continue;
              ctx3D.strokeStyle = item.tw.isDoubleTwin
                ? `rgba(224, 69, 127, ${(0.78 * pulse).toFixed(3)})`
                : "rgba(61, 99, 201, 0.5)";
              ctx3D.lineWidth = item.tw.isDoubleTwin ? 2.1 : 1.2;
              ctx3D.beginPath();
              ctx3D.moveTo(pA.sx, pA.sy);
              ctx3D.quadraticCurveTo(pM.sx, pM.sy, pB.sx, pB.sy);
              ctx3D.stroke();
            }
          }
        }

        // 4b. Lone-prime chords and composite-mirror markers
        for (let i = 0; i < loneChords.length; i++) {
          const pA = project(loneChords[i][0]), pB = project(loneChords[i][1]);
          if (!pA || !pB) continue;
          ctx3D.strokeStyle = "rgba(61, 99, 201, 0.38)";
          ctx3D.lineWidth = 1;
          ctx3D.beginPath(); ctx3D.moveTo(pA.sx, pA.sy); ctx3D.lineTo(pB.sx, pB.sy); ctx3D.stroke();
        }
        for (let i = 0; i < ghostList.length; i++) {
          const pg = project(ghostList[i]);
          if (!pg) continue;
          ctx3D.fillStyle = "rgba(195, 201, 220, 0.95)";
          ctx3D.strokeStyle = "rgba(78, 88, 106, 0.55)";
          ctx3D.lineWidth = 0.8;
          ctx3D.beginPath(); ctx3D.arc(pg.sx, pg.sy, 2.6, 0, Math.PI * 2); ctx3D.fill(); ctx3D.stroke();
        }

        // 5. Normal Vectors (±N)
        if (state.showNormals) {
          for (let i = 0; i < normalList.length; i++) {
            const n = normalList[i];
            const p0 = project(n.origin);
            const pPlus = project(n.plus);
            const pMinus = project(n.minus);
            if (!p0 || !pPlus) continue;
            if (n.isLead) {
              drawArrow(p0, pPlus, "#284cad", 2.2, 7.5);
              if (pMinus) drawArrow(p0, pMinus, "#6c46c4", 1.7, 5.5);
              ctx3D.font = "700 11px ui-monospace, monospace";
              ctx3D.fillStyle = "#284cad";
              ctx3D.fillText("+N", pPlus.sx + 5, pPlus.sy - 3);
              if (pMinus) {
                ctx3D.fillStyle = "#5b3fa6";
                ctx3D.fillText("−N", pMinus.sx + 5, pMinus.sy + 9);
              }
            } else {
              drawArrow(p0, pPlus, "rgba(40, 76, 173, 0.65)", 1.25, 4.5);
            }
          }
        }
      }

      /* =======================================================================
         8. SYNCHRONIZED 2D DIAGNOSTICS (COMET + INVOLUTION ARC DIAGRAM)
         ======================================================================= */
      function renderCometPlot() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = canvasComet.clientWidth, h = canvasComet.clientHeight;
        if (w <= 0 || h <= 0) return;

        if (canvasComet.width !== Math.floor(w * dpr) || canvasComet.height !== Math.floor(h * dpr)) {
          canvasComet.width = Math.floor(w * dpr);
          canvasComet.height = Math.floor(h * dpr);
          ctxComet.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        ctxComet.fillStyle = "#ffffff";
        ctxComet.fillRect(0, 0, w, h);

        const padL = 36, padR = 14, padT = 14, padB = 26;
        const pw = w - padL - padR, ph = h - padT - padB;

        // Horizontal grid
        ctxComet.strokeStyle = "#d5d9e6";
        ctxComet.lineWidth = 1;
        for (let i = 0; i <= 4; i++) {
          const y = padT + (ph * i) / 4;
          ctxComet.beginPath();
          ctxComet.moveTo(padL, y);
          ctxComet.lineTo(w - padR, y);
          ctxComet.stroke();
        }

        // Plot G(2N) (blue dots) and G_twin(2N) (pink peaks)
        for (let i = 0; i < cometData.length; i++) {
          const d = cometData[i];
          const px = padL + ((d.twoN - 24) / (420 - 24)) * pw;
          const pyG = padT + (1 - d.G / maxG) * ph;

          ctxComet.fillStyle = "rgba(40, 76, 173, 0.68)";
          ctxComet.beginPath();
          ctxComet.arc(px, pyG, 2.0, 0, Math.PI * 2);
          ctxComet.fill();

          if (d.Gtwin > 0) {
            const pyT = padT + (1 - d.Gtwin / maxG) * ph;
            ctxComet.strokeStyle = "rgba(224, 69, 127, 0.45)";
            ctxComet.lineWidth = 1.2;
            ctxComet.beginPath();
            ctxComet.moveTo(px, padT + ph);
            ctxComet.lineTo(px, pyT);
            ctxComet.stroke();

            ctxComet.fillStyle = "#e0457f";
            ctxComet.beginPath();
            ctxComet.arc(px, pyT, 2.2, 0, Math.PI * 2);
            ctxComet.fill();
          }
        }

        // Where the twin-prime-pair pattern breaks inside the lab's range
        ctxComet.fillStyle = "#6c46c4";
        ctxComet.font = "700 10px ui-monospace, monospace";
        ctxComet.textAlign = "center";
        [94, 96, 98, 400, 402, 404].forEach((b) => { ctxComet.fillText("×", padL + ((b - 24) / (420 - 24)) * pw, padT + ph + 12); });

        // Active 2N vertical cursor
        const cx = padL + ((state.twoN - 24) / (420 - 24)) * pw;
        ctxComet.strokeStyle = "#e0457f";
        ctxComet.lineWidth = 1.8;
        ctxComet.beginPath();
        ctxComet.moveTo(cx, padT);
        ctxComet.lineTo(cx, padT + ph);
        ctxComet.stroke();

        // Highlight active points on cursor
        const curG = padT + (1 - activeData.G / maxG) * ph;
        ctxComet.fillStyle = "#284cad";
        ctxComet.strokeStyle = "#ffffff";
        ctxComet.lineWidth = 1.5;
        ctxComet.beginPath();
        ctxComet.arc(cx, curG, 4.5, 0, Math.PI * 2);
        ctxComet.fill();
        ctxComet.stroke();

        // Axis labels
        ctxComet.fillStyle = "#4e586a";
        ctxComet.font = "10px ui-monospace, monospace";
        ctxComet.textAlign = "right";
        ctxComet.fillText(String(maxG), padL - 6, padT + 4);
        ctxComet.fillText(String(Math.round(maxG * 0.5)), padL - 6, padT + ph * 0.5 + 3);
        ctxComet.fillText("0", padL - 6, padT + ph + 3);

        ctxComet.textAlign = "center";
        ctxComet.fillText("24", padL, h - 8);
        ctxComet.fillText("120", padL + ((120 - 24) / 396) * pw, h - 8);
        ctxComet.fillText("210", padL + ((210 - 24) / 396) * pw, h - 8);
        ctxComet.fillText("300", padL + ((300 - 24) / 396) * pw, h - 8);
        ctxComet.fillText("420", padL + pw, h - 8);
      }

      function renderArcDiagram() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const w = canvasArcs.clientWidth, h = canvasArcs.clientHeight;
        if (w <= 0 || h <= 0) return;

        if (canvasArcs.width !== Math.floor(w * dpr) || canvasArcs.height !== Math.floor(h * dpr)) {
          canvasArcs.width = Math.floor(w * dpr);
          canvasArcs.height = Math.floor(h * dpr);
          ctxArcs.setTransform(dpr, 0, 0, dpr, 0, 0);
        }

        ctxArcs.fillStyle = "#ffffff";
        ctxArcs.fillRect(0, 0, w, h);

        const padL = 22, padR = 22, baseY = h - 34;
        const lineW = w - padL - padR;
        const twoN = activeData.twoN;
        const N = activeData.N;
        const maxArcH = baseY - 18;

        function mapX(val) {
          return padL + ((val - 2) / (twoN - 4)) * lineW;
        }

        // Fixed midpoint N vertical reference
        const midX = mapX(N);
        ctxArcs.save();
        ctxArcs.setLineDash([4, 3]);
        ctxArcs.strokeStyle = "rgba(78, 88, 106, 0.45)";
        ctxArcs.lineWidth = 1;
        ctxArcs.beginPath();
        ctxArcs.moveTo(midX, 14);
        ctxArcs.lineTo(midX, baseY + 6);
        ctxArcs.stroke();
        ctxArcs.restore();

        // Draw semicircular Goldbach involution arcs p <-> 2N - p
        const pairs = activeData.goldbachPairs;
        for (let i = 0; i < pairs.length; i++) {
          const gp = pairs[i];
          const x1 = mapX(gp.p);
          const x2 = mapX(gp.q);
          const rad = Math.max(2, (x2 - x1) * 0.5);
          const rx = rad;
          const ry = Math.min(rad, maxArcH);

          if (gp.type === "double-twin") {
            ctxArcs.strokeStyle = "rgba(224, 69, 127, 0.88)";
            ctxArcs.lineWidth = 2.0;
          } else if (gp.type === "single-twin") {
            ctxArcs.strokeStyle = "rgba(108, 70, 196, 0.58)";
            ctxArcs.lineWidth = 1.25;
          } else {
            ctxArcs.strokeStyle = "rgba(40, 76, 173, 0.25)";
            ctxArcs.lineWidth = 0.95;
          }

          ctxArcs.beginPath();
          ctxArcs.ellipse(midX, baseY, rx, ry, 0, Math.PI, 0, false);
          ctxArcs.stroke();
        }

        // Number line axis
        ctxArcs.strokeStyle = "#c3c9dc";
        ctxArcs.lineWidth = 1.4;
        ctxArcs.beginPath();
        ctxArcs.moveTo(padL, baseY);
        ctxArcs.lineTo(w - padR, baseY);
        ctxArcs.stroke();

        // Mark all primes on [2, 2N-2]
        ctxArcs.fillStyle = "#284cad";
        for (let p = 2; p <= twoN - 2; p++) {
          if (isPrime[p]) {
            const px = mapX(p);
            ctxArcs.fillRect(px - 0.8, baseY - 3, 1.6, 6);
          }
        }

        // Bracket twin prime pairs (p, p+2) below the line
        for (let i = 0; i < activeData.twinPairs.length; i++) {
          const tp = activeData.twinPairs[i];
          const x1 = mapX(tp.p);
          const x2 = mapX(tp.p2);
          ctxArcs.strokeStyle = tp.isDoubleTwin ? "#e0457f" : "#6c46c4";
          ctxArcs.lineWidth = tp.isDoubleTwin ? 2.0 : 1.3;
          ctxArcs.beginPath();
          ctxArcs.moveTo(x1, baseY + 4);
          ctxArcs.lineTo(x1, baseY + 9);
          ctxArcs.lineTo(x2, baseY + 9);
          ctxArcs.lineTo(x2, baseY + 4);
          ctxArcs.stroke();
        }

        // Labels
        ctxArcs.fillStyle = "#4e586a";
        ctxArcs.font = "10px ui-monospace, monospace";
        ctxArcs.textAlign = "left";
        ctxArcs.fillText("2", padL, h - 8);
        ctxArcs.textAlign = "center";
        ctxArcs.fillStyle = "#18243a";
        ctxArcs.fillText(`N = ${N}`, midX, h - 8);
        ctxArcs.fillStyle = "#4e586a";
        ctxArcs.textAlign = "right";
        ctxArcs.fillText(String(twoN - 2), w - padR, h - 8);
      }

      /* =======================================================================
         9. HUD & TELEMETRY SYNC
         ======================================================================= */
      function updateTelemetry() {
        hud2N.textContent = `${activeData.twoN} (N=${activeData.N})`;
        hudG.textContent = String(activeData.G);
        hudTwins.textContent = String(activeData.twinPairs.length);
        hudGtwin.textContent = String(activeData.Gtwin);
        hudLam.textContent = state.lambda.toFixed(2);

        if (twinSwarms.length > 0) {
          const lead = twinSwarms[0];
          // Lap of u is always counted. The normal returns inverted after one lap only on the Klein bottle;
          // on the torus it returns unchanged, and in between the two laps are different sheets.
          const lap2 = (lead.u % (Math.PI * 4)) >= Math.PI * 2;
          const isDorsal = !(lap2 && state.lambda > 0.98);
          hudParity.textContent = !lap2 ? "+N · lap 1 (Blue)"
            : state.lambda > 0.98 ? "−N · lap 2, inverted on K² (Violet)"
            : state.lambda < 0.02 ? "+N · lap 2, unchanged on T²" : "lap 2 · second sheet";
          hudParity.className = "hud-v " + (isDorsal ? "cobalt" : "amber");
        }

        const cap = state.lambda < 0.02 ? "Torus: each swallow and its Goldbach partner are two mirror birds, joined by a chord."
          : state.lambda > 0.98 ? "Klein bottle: every chord has closed. Each Goldbach pair meets at one point, belly to belly."
          : "The chords shorten as the torus folds through itself.";
        if (capState.textContent !== cap) capState.textContent = cap;

        valLam.textContent = state.lambda.toFixed(2);
        val2N.textContent = String(state.twoN);
        valSpeed.textContent = state.flightSpeed.toFixed(2);
        valDihedral.textContent = `${Math.round(state.dihedralAmp * 100)}%`;
      }

      /* ---------------------------------------------------------------------
         PATTERN CHECKS. Five patterns, each tested exactly:
           P1  2N has a Goldbach pair.
           P2  2N has a pair whose two primes both have a twin.
           P3  2N has a double-twin: (p, p+2) and (q−2, q) twins with p + q = 2N.
           P4  a prime dividing 2N never has a partner (p | 2N ⇒ p | 2N − p).
           P5  a twin pair keeps both partners exactly when it belongs to a double-twin; otherwise it may split.
         --------------------------------------------------------------------- */
      const hasTwin = (p) => isPrime[p] && (isPrime[p + 2] || (p >= 5 && isPrime[p - 2]));
      function countsFor(twoN) {
        let G = 0, both = 0, dbl = 0;
        for (let p = 2; p <= twoN / 2; p++) {
          const q = twoN - p;
          if (!isPrime[p] || !isPrime[q]) continue;
          G++;
          if (hasTwin(p) && hasTwin(q)) both++;
          if ((isPrime[p + 2] && q >= 5 && isPrime[q - 2]) || (p >= 5 && isPrime[p - 2] && isPrime[q + 2])) dbl++;
        }
        return { G, both, dbl };
      }
      const row = (kind, html) => `<div class="check-row"><span class="badge ${kind}">${kind === "holds" ? "holds" : kind === "breaks" ? "breaks" : "rule"}</span><span>${html}</span></div>`;
      function updateChecks() {
        const twoN = activeData.twoN, c = countsFor(twoN), out = [];
        out.push(row(c.G ? "holds" : "breaks", `<strong>Goldbach pair.</strong> ${twoN} has ${c.G} pair${c.G === 1 ? "" : "s"}.`));
        out.push(row(c.both ? "holds" : "breaks", `<strong>Pair of twin primes.</strong> ${c.both} of the ${c.G} pairs use two primes that each have a twin.` +
          (c.both ? "" : ` None here: ${twoN} is one of the rare even numbers no two twin primes add up to.`)));
        let why = "";
        if (!c.dbl) why = twoN % 6 ? ` It breaks here for a reason: 6 does not divide ${twoN}, so only the twins 3 , 5 could serve, and ${twoN - 5} , ${twoN - 3} are not twins.`
          : ` 6 divides ${twoN}, so nothing forbids one; none exists. A rare gap.`;
        else if (twoN % 6) why = ` 6 does not divide ${twoN}, so every one here uses the twins 3 , 5 with ${twoN - 5} , ${twoN - 3}` + (c.dbl === 2 ? ` (counted twice: 3 + ${twoN - 3} and 5 + ${twoN - 5}).` : `.`);
        out.push(row(c.dbl ? "holds" : "breaks", `<strong>Double-twin.</strong> ${c.dbl} double-twin pair${c.dbl === 1 ? "" : "s"}.${why}`));
        const forced = []; for (let p = 2; p < twoN; p++) if (isPrime[p] && twoN % p === 0 && twoN !== 2 * p) forced.push(p);
        let free = 0; for (let p = 3; p < twoN; p++) if (isPrime[p] && twoN % p !== 0 && !isPrime[twoN - p]) free++;
        const selfPair = isPrime[twoN / 2] ? ` The exception is the midpoint: ${twoN / 2} is prime and pairs with itself, ${twoN / 2} + ${twoN / 2}.` : "";
        out.push(row("rule", `<strong>Forced lone birds.</strong> The primes dividing ${twoN}, apart from the midpoint, are <span class="num">${forced.join(", ")}</span>; none can have a partner, because p divides ${twoN} − p, which is larger than p.${selfPair} ` +
          `${free} other prime${free === 1 ? " has" : "s have"} a composite mirror with no such reason.`));
        const broken = activeData.twinPairs.filter((tp) => isPrime[twoN - tp.p] !== isPrime[twoN - tp.p2]);
        out.push(row("rule", `<strong>Split twins.</strong> A twin pair keeps both partners exactly when it belongs to a double-twin. Here ` + (broken.length
          ? `${broken.length} of ${activeData.twinPairs.length} twin pairs split, one bird partnered and its twin lone: <span class="num">${broken.slice(0, 8).map((tp) => "(" + tp.p + ", " + tp.p2 + ")").join(" ")}${broken.length > 8 ? " …" : ""}</span>.`
          : `none of the ${activeData.twinPairs.length} twin pairs split.`)));
        const N = activeData.N;
        if (isPrime[N - 1] && isPrime[N + 1]) out.push(row("rule", `<strong>Midpoint between twins.</strong> ${N - 1} + ${N + 1} = ${twoN}: the twins around N are a pair, always.`));
        checkList.innerHTML = out.join("");
      }
      function runScan() {
        const noPair = [], noBoth = [], noDbl6 = []; let ruleOk = 0, ruleBad = 0, forcedBad = 0, coupled = 0;
        for (let twoN = 4; twoN <= 5000; twoN += 2) {
          const c = countsFor(twoN);
          if (!c.G) noPair.push(twoN);
          if (!c.both) noBoth.push(twoN);
          if (twoN % 6 === 0) { if (!c.dbl) noDbl6.push(twoN); }
          else { const predicted = !!(isPrime[twoN - 5] && isPrime[twoN - 3]); if (predicted === (c.dbl > 0) && c.dbl <= 2) ruleOk++; else ruleBad++; }
          for (let p = 3; p < twoN; p++) if (isPrime[p] && twoN % p === 0 && twoN !== 2 * p && isPrime[twoN - p]) forcedBad++;
          let ok = true;
          for (let p = 3; p <= twoN - 5 && ok; p += 2) if (isPrime[p] && isPrime[p + 2] && isPrime[twoN - p] !== isPrime[twoN - p - 2]) ok = false;
          if (ok) coupled++;
        }
        const list = (arr) => arr.map((n) => (n >= 24 && n <= 420) ? `<button class="jump" type="button" data-jump="${n}">${n}</button>` : `<span class="num">${n}</span>`).join(" ");
        scanOut.innerHTML =
          row(noPair.length ? "breaks" : "holds", `<strong>Goldbach pair.</strong> ` + (noPair.length ? `Breaks at ${list(noPair)}.` : `No break: all 2,499 even numbers from 4 to 5000 have a pair. In general this is Goldbach's conjecture, still open.`)) +
          row("breaks", `<strong>Pair of twin primes.</strong> Breaks at ${noBoth.length} numbers, 4 and then eleven triples: ${list(noBoth)}. The last is 4208. This is the published list (OEIS A007534, without its entry 2); Dubner's conjecture is that there are no more.`) +
          row("rule", `<strong>Double-twin, 6 not dividing 2N.</strong> Exact rule: one exists exactly when 2N − 5 and 2N − 3 are twins, paired with the twins 3 , 5. The rule matched ${ruleOk} of ${ruleOk + ruleBad} cases.`) +
          row("breaks", `<strong>Double-twin, 6 dividing 2N.</strong> Breaks at ${noDbl6.length} of 833 multiples of 6: ${list(noDbl6)}. Each is the middle of a triple above.`) +
          row(forcedBad ? "breaks" : "holds", `<strong>Forced lone birds.</strong> ${forcedBad} exceptions: a prime dividing 2N has no partner, except N itself when N is prime (N + N). This one is a theorem.`) +
          row("rule", `<strong>Split twins.</strong> At ${2499 - coupled} of 2,499 even numbers at least one twin pair splits: one bird finds a partner and its twin does not. A pair stays whole exactly when it belongs to a double-twin.`);
      }

      function updateReadouts() {
        updateChecks();
        const gp = activeData.goldbachPairs, Nmid = activeData.N;
        readPairs.textContent = gp.slice(0, 6).map((x) => x.p + " + " + x.q).join(" · ") + (gp.length > 6 ? " · … (" + gp.length + " in all)" : "");
        readMid.textContent = "N = " + Nmid + ": " + (isPrime[Nmid] ? "prime, " + Nmid + " + " + Nmid + " is its own mirror"
          : (isPrime[Nmid - 1] && isPrime[Nmid + 1]) ? "between the twins " + (Nmid - 1) + " , " + (Nmid + 1) + ", which are a pair of " + activeData.twoN : "composite");
      }

      function setTarget2N(val) {
        const evenVal = clamp(Math.round(val / 2) * 2, 24, 420);
        if (evenVal === state.twoN && activeData) return;
        state.twoN = evenVal;
        slider2N.value = String(evenVal);
        rebuildSwarmFor2N(evenVal);
        renderCometPlot();
        renderArcDiagram();
        updateReadouts();
        preset2NBtns.forEach((b) => {
          b.classList.toggle("active-amber", parseInt(b.getAttribute("data-n"), 10) === evenVal);
        });
      }

      /* =======================================================================
         10. MAIN ANIMATION LOOP
         ======================================================================= */
      let lastTs = 0;

      function animate(ts) {
        rafId = 0;
        if (!isActive()) { lastTs = 0; return; }
        const dt = Math.min((ts - lastTs) / 1000 || 0.016, 0.05);
        lastTs = ts;
        state.simTime += dt;

        if (state.autoMorph) {
          state.lambda += dt * 0.18 * state.morphDir;
          if (state.lambda >= 1) { state.lambda = 1; state.morphDir = -1; }
          else if (state.lambda <= 0) { state.lambda = 0; state.morphDir = 1; }
          sliderLam.value = state.lambda.toFixed(3);
        }

        if (state.sweep2N) {
          state.sweepAccum += dt * 16;
          if (state.sweepAccum >= 2) {
            const step = Math.floor(state.sweepAccum / 2) * 2;
            state.sweepAccum -= step;
            let next2N = state.twoN + step;
            if (next2N > 420) next2N = 24;
            setTarget2N(next2N);
          }
        }

        for (let i = 0; i < twinSwarms.length; i++) {
          const tw = twinSwarms[i];
          tw.u = (tw.u + dt * state.flightSpeed * tw.speedMul) % (Math.PI * 4);
        }
        for (let i = 0; i < loneSwarm.length; i++) {
          loneSwarm[i].u = (loneSwarm[i].u + dt * state.flightSpeed * loneSwarm[i].speedMul) % (Math.PI * 4);
        }

        updateCamera(dt);
        updateTelemetry();
        render3D();

        rafId = requestAnimationFrame(animate);
      }
      function wake() { if (isActive() && !rafId) { lastTs = 0; rafId = requestAnimationFrame(animate); } }

      /* =======================================================================
         11. INTERACTION HANDLERS
         ======================================================================= */
      let dragging3D = false, lastX = 0, lastY = 0, pinchDist = 0;

      viewportStage.addEventListener("pointerdown", (e) => {
        if (e.target && e.target.closest && e.target.closest("button")) return;   // camera buttons keep their own clicks
        if (state.swallowCam) return;
        dragging3D = true;
        lastX = e.clientX; lastY = e.clientY;
        viewportStage.setPointerCapture(e.pointerId);
      });
      viewportStage.addEventListener("pointermove", (e) => {
        if (!dragging3D || state.swallowCam) return;
        state.targetAz -= (e.clientX - lastX) * 0.0075;
        state.targetEl = clamp(state.targetEl + (e.clientY - lastY) * 0.0075, -1.35, 1.35);
        lastX = e.clientX; lastY = e.clientY;
      });
      viewportStage.addEventListener("pointerup", () => { dragging3D = false; });
      viewportStage.addEventListener("pointercancel", () => { dragging3D = false; });

      viewportStage.addEventListener("wheel", (e) => {
        if (state.swallowCam) return;
        e.preventDefault();
        state.targetDist = clamp(state.targetDist + e.deltaY * 0.005, 3.8, 16.0);
      }, { passive: false });

      viewportStage.addEventListener("touchstart", (e) => {
        if (e.touches.length === 2 && !state.swallowCam) {
          dragging3D = false;
          pinchDist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
        }
      }, { passive: true });

      viewportStage.addEventListener("touchmove", (e) => {
        if (e.touches.length === 2 && !state.swallowCam) {
          const d = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
          if (pinchDist > 0) {
            state.targetDist = clamp(state.targetDist - (d - pinchDist) * 0.018, 3.8, 16.0);
          }
          pinchDist = d;
        }
      }, { passive: true });

      // Scrubbable Goldbach Comet Spectrum
      let scrubbingComet = false;
      function scrubCometAt(clientX) {
        const rect = cometBox.getBoundingClientRect();
        const padL = 36, padR = 14;
        const t = clamp((clientX - rect.left - padL) / (rect.width - padL - padR), 0, 1);
        setTarget2N(24 + t * (420 - 24));
      }

      cometBox.addEventListener("pointerdown", (e) => {
        scrubbingComet = true;
        cometBox.setPointerCapture(e.pointerId);
        scrubCometAt(e.clientX);
      });
      cometBox.addEventListener("pointermove", (e) => { if (scrubbingComet) scrubCometAt(e.clientX); });
      cometBox.addEventListener("pointerup", () => { scrubbingComet = false; });
      cometBox.addEventListener("pointercancel", () => { scrubbingComet = false; });

      // Sliders & Controls
      sliderLam.addEventListener("input", () => { state.lambda = parseFloat(sliderLam.value); });
      slider2N.addEventListener("input", () => setTarget2N(parseInt(slider2N.value, 10)));
      sliderSpeed.addEventListener("input", () => { state.flightSpeed = parseFloat(sliderSpeed.value); });
      sliderDihedral.addEventListener("input", () => { state.dihedralAmp = parseFloat(sliderDihedral.value); });

      btnAutoMorph.addEventListener("click", () => {
        state.autoMorph = !state.autoMorph;
        btnAutoMorph.textContent = state.autoMorph ? "❚❚ Pause Morph" : "▶ Auto-Morph T² ↔ K²";
      });

      btnSweep2N.addEventListener("click", () => {
        state.sweep2N = !state.sweep2N;
        btnSweep2N.textContent = state.sweep2N ? "❚❚ Pause 2N Sweep" : "▶ Sweep 2N";
      });

      btnSwallowCam.addEventListener("click", () => {
        state.swallowCam = !state.swallowCam;
        btnSwallowCam.classList.toggle("active", state.swallowCam);
        btnSwallowCam.textContent = state.swallowCam ? "◎ Exit Swallow-Cam" : "◎ Swallow-Cam (Lead Twin)";
      });

      btnResetCam.addEventListener("click", () => {
        state.swallowCam = false;
        btnSwallowCam.classList.remove("active");
        btnSwallowCam.textContent = "◎ Swallow-Cam (Lead Twin)";
        state.targetAz = 0.58;
        state.targetEl = 0.42;
        state.targetDist = 7.8;
      });

      preset2NBtns.forEach((b) => {
        b.addEventListener("click", () => setTarget2N(parseInt(b.getAttribute("data-n"), 10)));
      });

      chkChords.addEventListener("change", () => { state.showChords = chkChords.checked; });
      chkRibbons.addEventListener("change", () => { state.showRibbons = chkRibbons.checked; });
      chkNormals.addEventListener("change", () => { state.showNormals = chkNormals.checked; });
      chkWireframe.addEventListener("change", () => { state.showWireframe = chkWireframe.checked; });
      btnScan.addEventListener("click", () => { btnScan.textContent = "Scanning…"; setTimeout(() => { runScan(); btnScan.textContent = "Scan again (4 to 5000)"; }, 30); });
      scanOut.addEventListener("click", (e) => { const n = e.target && e.target.getAttribute && e.target.getAttribute("data-jump"); if (n) { setTarget2N(parseInt(n, 10)); viewportStage.scrollIntoView({ behavior: "smooth", block: "center" }); } });
      chkLone.addEventListener("change", () => { state.showLone = chkLone.checked; });
      chkGhosts.addEventListener("change", () => { state.showGhosts = chkGhosts.checked; });
      // Next even 2N whose midpoint N sits between twin primes (wraps at 420)
      btnCentreTwins.addEventListener("click", () => {
        for (let step = 1; step <= 200; step++) {
          let n = state.twoN / 2 + step; if (n > 210) n = 12 + (n - 211);
          if (isPrime[n - 1] && isPrime[n + 1]) { setTarget2N(2 * n); return; }
        }
      });

      window.addEventListener("resize", () => {
        resize3D();
        renderCometPlot();
        renderArcDiagram();
      });

      /* =======================================================================
         12. INITIALIZATION
         ======================================================================= */
      window.__gi = { state, analyzeEvenInteger, evalManifoldPos, setTarget2N, get swarm() { return twinSwarms; } };
      window.onload = function () {
        buildSieve();
        buildCometSpectrum();
        resize3D();
        rebuildSwarmFor2N(state.twoN);
        updateReadouts();
        renderCometPlot();
        renderArcDiagram();
        wake();
      };
      document.addEventListener("visibilitychange", wake);
      window.addEventListener("message", (event) => {
        if (event.source !== window.parent || event.origin !== location.origin || !event.data) return;
        if (event.data.type === "atlas-interactive-visibility") { remoteActive = event.data.active === true; wake(); }
      });
      if (embedded) {
        const announce = () => window.parent.postMessage({ type: "atlas-interactive-size", height: Math.ceil(document.body.getBoundingClientRect().height) + 2 }, location.origin);
        new ResizeObserver(announce).observe(document.body); window.addEventListener("load", announce);
        window.parent.postMessage({ type: "atlas-interactive-ready" }, location.origin);
      }
      window.addEventListener("pageshow", () => { if (!embedded) { remoteActive = true; wake(); } else window.parent.postMessage({ type: "atlas-interactive-ready" }, location.origin); });
      window.addEventListener("pagehide", () => { remoteActive = false; });
    })();
  
