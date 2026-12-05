/* The swallow duels: twin-prime swallows duelling on a surface morphing from a torus to a Klein bottle.
 * Arena design and engine: Neon (Gemini). Concept: Zolton. Site colours, camera-button and sieve fixes, pause when hidden: Claude.
 * Primes, twin pairs and the Goldbach meeting test are exact integer arithmetic; the duel score is a game rule. No network calls.
 */
    (function () {
      "use strict";
      if (window.top === window) {
        const wordmark = document.createElement("script");
        wordmark.src = new URL("../../assets/pq-wordmark.js?v=violet-unify-1", document.currentScript.src); wordmark.setAttribute("data-pq-standalone", ""); document.head.append(wordmark);
      }
      let rafId = 0;
      const isActive = () => !document.hidden;

      /* =======================================================================
         1. DYNAMIC ON-DEMAND PRIME & TWIN-PRIME SIEVE (UNBOUNDED)
         ======================================================================= */
      let sieveLimit = 0;
      let isPrimeArr = new Uint8Array(0);
      const discoveredTwins = []; // Array of { p, p2 }
      let nextTwinSpawnIdx = 0;

      function ensureSieveUpTo(target) {
        if (target <= sieveLimit) return;
        const newLimit = Math.max(target + 200, sieveLimit * 2, 512);
        const arr = new Uint8Array(newLimit + 1);
        arr.fill(1);
        arr[0] = 0;
        arr[1] = 0;
        for (let i = 2; i * i <= newLimit; i++) {
          if (arr[i]) {
            for (let j = i * i; j <= newLimit; j += i) {
              arr[j] = 0;
            }
          }
        }
        // Resume at the first odd p whose partner p + 2 lay beyond the previous limit, so no twin is skipped.
        const startP = sieveLimit < 5 ? 3 : (sieveLimit % 2 === 0 ? sieveLimit - 1 : sieveLimit);
        for (let p = startP; p <= newLimit - 2; p += 2) {
          if (arr[p] && arr[p + 2]) {
            discoveredTwins.push({ p, p2: p + 2 });
          }
        }
        isPrimeArr = arr;
        sieveLimit = newLimit;
      }

      /* =======================================================================
         2. APPLICATION STATE & CONSTANTS
         ======================================================================= */
      const R_MAJOR = 2.35;
      const R_MINOR = 0.88;
      const MAX_ACTIVE_TWINS = 28;
      const TRAIL_LEN = 18;

      const state = {
        running: true,
        twoN: 24,
        epochAccum: 0,
        epochSpeed: 3.0,        // Epochs (2N += 2) per second
        lambda: 0.40,           // Torus (0) -> Klein Bottle (1)
        autoMorph: true,
        morphDir: 1,
        collisionDelta: 0.42,
        suddenDeath: false,     // false = 3-Strike Integrity, true = Sudden-Death Duel
        showTags: true,
        showWireframe: true,
        chaseCam: false,

        totalHits: 0,
        bestFreeFlight: 0,
        bestFreeFlightPair: "—",

        simTime: 0,

        // 3D Orbit Camera
        az: 0.56,
        el: 0.44,
        dist: 7.9,
        targetAz: 0.56,
        targetEl: 0.44,
        targetDist: 7.9,

        camPos: [4.2, 3.2, 5.6],
        camLook: [0, 0, 0],
        camUp: [0, 1, 0]
      };

      const activeTwins = [];     // Live twin-prime swallow pairs in arena
      const fallenArchive = [];   // All-time fallen twin records
      const tumblingFallen = [];  // Recently fallen pairs flying off ballistically
      const sparks = [];          // 3D Crimson-Coral impact burst particles
      const impactChords = [];    // Temporary 3D involution chords
      const collisionLogs = [];   // Recent tagged collision events

      /* =======================================================================
         3. DOM REFERENCES
         ======================================================================= */
      const viewportStage = document.getElementById("viewportStage");
      const canvas3D = document.getElementById("canvas3D");
      const ctx3D = canvas3D.getContext("2d");

      const hud2N = document.getElementById("hud2N");
      const hudActive = document.getElementById("hudActive");
      const hudApex = document.getElementById("hudApex");
      const hudLam = document.getElementById("hudLam");
      const hudHits = document.getElementById("hudHits");
      const hudFallen = document.getElementById("hudFallen");

      const kpi2N = document.getElementById("kpi2N");
      const kpiActive = document.getElementById("kpiActive");
      const kpiHits = document.getElementById("kpiHits");
      const kpiFree = document.getElementById("kpiFree");

      const leaderboardList = document.getElementById("leaderboardList");
      const collisionLogEl = document.getElementById("collisionLog");

      const btnPlayPause = document.getElementById("btnPlayPause");
      const btnAutoMorph = document.getElementById("btnAutoMorph");
      const btnCombatMode = document.getElementById("btnCombatMode");
      const btnResetArena = document.getElementById("btnResetArena");
      const btnChaseCam = document.getElementById("btnChaseCam");
      const btnResetCam = document.getElementById("btnResetCam");

      const chkTags = document.getElementById("chkTags");
      const chkWireframe = document.getElementById("chkWireframe");

      const sliderSpeed = document.getElementById("sliderSpeed");
      const sliderLam = document.getElementById("sliderLam");
      const sliderDelta = document.getElementById("sliderDelta");

      const valSpeed = document.getElementById("valSpeed");
      const valLam = document.getElementById("valLam");
      const valDelta = document.getElementById("valDelta");

      /* =======================================================================
         4. MATH & TORUS (T²) → FIGURE-8 KLEIN BOTTLE (K²) MANIFOLD
         ======================================================================= */
      function clamp(v, lo, hi) { return v < lo ? lo : v > hi ? hi : v; }
      function lerp(a, b, t) { return a + (b - a) * t; }

      function evalManifoldPos(u, v, lam) {
        const cu = Math.cos(u), su = Math.sin(u);
        const cv = Math.cos(v), sv = Math.sin(v);

        // Torus T^2
        const rT = R_MAJOR + R_MINOR * cv;
        const xT = rT * cu;
        const yT = rT * su;
        const zT = R_MINOR * sv;

        // Figure-8 Klein Bottle K^2
        const cu2 = Math.cos(u * 0.5), su2 = Math.sin(u * 0.5);
        const s2v = Math.sin(2 * v);
        const rK = R_MAJOR + R_MINOR * (cu2 * sv - su2 * s2v * 0.5);
        const xK = rK * cu;
        const yK = rK * su;
        const zK = R_MINOR * (su2 * sv + cu2 * s2v * 0.5);

        const x = (1 - lam) * xT + lam * xK;
        const y = (1 - lam) * yT + lam * yK;
        const z = (1 - lam) * zT + lam * zK;
        return [x, z, y]; // Y-up display space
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

      /* =======================================================================
         5. ARENA SPAWNING, EPOCH ADVANCEMENT & MID-FLIGHT COLLISIONS
         ======================================================================= */
      function spawnTwinPair(p, p2) {
        // Deterministic irrational/prime-coupled angular velocity
        const phi = 1.61803398875;
        const omegaU = 0.42 + ((p * phi) % 1) * 0.52;
        const dir = (p % 4 === 1) ? 1 : -1;
        const initU = ((p * 2.399963) % (Math.PI * 2));

        activeTwins.push({
          p,
          p2,
          label: `(${p},${p2})`,
          u: initU,
          v: 0,
          omegaU: omegaU * dir,
          phase: (p % 19) * 0.37,
          epochs: 0,
          freeFlightStreak: 0,
          hitsTaken: 0,
          hp: state.suddenDeath ? 1 : 3,
          wins: 0,
          cooldown: 0,
          pos: [0, 0, 0],
          tangent: [1, 0, 0],
          normal: [0, 1, 0],
          trail: []
        });
      }

      function computeInertia(p, twoN) {
        return (((p * 17 + twoN) % 97) / 97) + 0.12 * Math.log(p);
      }

      function getStatusTag(tw, isApex) {
        if (isApex) return { text: "APEX ENDURER", cls: "tag-apex" };
        if (tw.hitsTaken === 0 && tw.epochs >= 10) return { text: "FREE-FLIGHT ENDURER", cls: "tag-free" };
        if (tw.wins >= 1) return { text: `DUELIST (${tw.wins}W)`, cls: "tag-duelist" };
        return { text: "IN FLIGHT", cls: "tag-active" };
      }

      function spawnSparks(pos, count) {
        for (let i = 0; i < count; i++) {
          const theta = Math.random() * Math.PI * 2;
          const phi = Math.acos(2 * Math.random() - 1);
          const spd = 1.0 + Math.random() * 2.2;
          sparks.push({
            x: pos[0], y: pos[1], z: pos[2],
            vx: Math.sin(phi) * Math.cos(theta) * spd,
            vy: Math.cos(phi) * spd,
            vz: Math.sin(phi) * Math.sin(theta) * spd,
            life: 0.75 + Math.random() * 0.45,
            maxLife: 1.2
          });
        }
      }

      function checkGoldbachSyzygy(a, b, twoN) {
        return (
          a.p + b.p === twoN ||
          a.p2 + b.p === twoN ||
          a.p + b.p2 === twoN ||
          a.p2 + b.p2 === twoN
        );
      }

      function resolveCollision(a, b, collisionClass) {
        state.totalHits++;
        a.cooldown = 1.4;
        b.cooldown = 1.4;

        const mid = [
          (a.pos[0] + b.pos[0]) * 0.5,
          (a.pos[1] + b.pos[1]) * 0.5,
          (a.pos[2] + b.pos[2]) * 0.5
        ];
        spawnSparks(mid, 14);
        impactChords.push({
          a: a.pos.slice(),
          b: b.pos.slice(),
          cls: collisionClass,
          life: 1.15,
          maxLife: 1.15
        });

        // Deterministic duel resolution
        const iA = computeInertia(a.p, state.twoN);
        const iB = computeInertia(b.p, state.twoN);
        const victor = iA >= iB ? a : b;
        const loser = iA >= iB ? b : a;

        victor.wins++;
        loser.hitsTaken++;
        loser.freeFlightStreak = 0;
        loser.hp -= state.suddenDeath ? loser.hp : 1;

        let outcomeText = `${victor.label} beats ${loser.label} (${loser.hp} HP left)`;
        if (loser.hp <= 0) {
          outcomeText = `${victor.label} ELIMINATES ${loser.label} after ${loser.epochs} ep`;
          // Detach loser into tumbling ballistic escape
          tumblingFallen.push({
            label: loser.label,
            pos: loser.pos.slice(),
            vel: [
              loser.normal[0] * 1.8 + (Math.random() - 0.5) * 0.8,
              loser.normal[1] * 1.8 + 0.9,
              loser.normal[2] * 1.8 + (Math.random() - 0.5) * 0.8
            ],
            life: 2.2,
            maxLife: 2.2
          });

          fallenArchive.push({
            p: loser.p,
            p2: loser.p2,
            label: loser.label,
            epochs: loser.epochs,
            hitsTaken: loser.hitsTaken,
            wins: loser.wins,
            fallenAt: state.twoN
          });
          // Keep top 40 fallen legends by enduring epochs
          fallenArchive.sort((x, y) => y.epochs - x.epochs);
          if (fallenArchive.length > 40) fallenArchive.length = 40;

          const idx = activeTwins.indexOf(loser);
          if (idx >= 0) activeTwins.splice(idx, 1);
        }

        collisionLogs.unshift({
          twoN: state.twoN,
          pairA: a.label,
          pairB: b.label,
          cls: collisionClass,
          outcome: outcomeText
        });
        if (collisionLogs.length > 36) collisionLogs.pop();
      }

      function advanceEpoch() {
        state.twoN += 2;
        ensureSieveUpTo(state.twoN + 32);

        // Increment surviving epochs for all active twins
        for (let i = 0; i < activeTwins.length; i++) {
          const tw = activeTwins[i];
          tw.epochs++;
          if (tw.hitsTaken === 0) {
            tw.freeFlightStreak++;
            if (tw.freeFlightStreak > state.bestFreeFlight) {
              state.bestFreeFlight = tw.freeFlightStreak;
              state.bestFreeFlightPair = tw.label;
            }
          }
        }

        // Spawn newly unlocked twin primes up to arena cap
        while (
          nextTwinSpawnIdx < discoveredTwins.length &&
          discoveredTwins[nextTwinSpawnIdx].p2 <= state.twoN &&
          activeTwins.length < MAX_ACTIVE_TWINS
        ) {
          const tp = discoveredTwins[nextTwinSpawnIdx++];
          spawnTwinPair(tp.p, tp.p2);
        }

        // Check exact Goldbach Syzygy strikes on epoch tick
        for (let i = 0; i < activeTwins.length; i++) {
          for (let j = i + 1; j < activeTwins.length; j++) {
            const a = activeTwins[i];
            const b = activeTwins[j];
            if (!a || !b || a.cooldown > 0 || b.cooldown > 0) continue;
            if (checkGoldbachSyzygy(a, b, state.twoN)) {
              resolveCollision(a, b, "Goldbach Syzygy");
              break;
            }
          }
        }

        renderDiagnosticsUI();
      }

      function updateArena(dt) {
        if (state.running) {
          state.epochAccum += dt * state.epochSpeed;
          while (state.epochAccum >= 1) {
            state.epochAccum -= 1;
            advanceEpoch();
          }
        }

        // Update active twin positions along T² -> K²
        const N = state.twoN * 0.5;
        for (let i = 0; i < activeTwins.length; i++) {
          const tw = activeTwins[i];
          if (tw.cooldown > 0) tw.cooldown = Math.max(0, tw.cooldown - dt);

          if (state.running) {
            tw.u = (tw.u + dt * tw.omegaU + Math.PI * 4) % (Math.PI * 4);
          }

          // Poloidal coordinate mapped from normalized position relative to 2N
          const normPos = clamp((tw.p - N) / N, -0.95, 0.95);
          const vTarget = normPos * Math.PI * 0.88 + Math.sin(state.simTime * 0.6 + tw.phase) * 0.16;
          tw.v = lerp(tw.v, vTarget, 1 - Math.exp(-dt * 3.0));

          const frame = evalManifoldFrame(tw.u, tw.v, state.lambda);
          const lift = 0.12;
          tw.pos = [
            frame.pos[0] + frame.normal[0] * lift,
            frame.pos[1] + frame.normal[1] * lift,
            frame.pos[2] + frame.normal[2] * lift
          ];
          tw.tangent = frame.tangent;
          tw.normal = frame.normal;

          if (state.running) {
            tw.trail.unshift({ pos: tw.pos.slice(), up: tw.normal[1] >= 0 });
            if (tw.trail.length > TRAIL_LEN) tw.trail.pop();
          }
        }

        // Mid-flight 3D Euclidean spatial collision detection
        if (state.running) {
          const d2Thresh = state.collisionDelta * state.collisionDelta;
          for (let i = 0; i < activeTwins.length; i++) {
            for (let j = i + 1; j < activeTwins.length; j++) {
              const a = activeTwins[i];
              const b = activeTwins[j];
              if (!a || !b || a.cooldown > 0 || b.cooldown > 0) continue;
              const dx = a.pos[0] - b.pos[0];
              const dy = a.pos[1] - b.pos[1];
              const dz = a.pos[2] - b.pos[2];
              if (dx * dx + dy * dy + dz * dz < d2Thresh) {
                const isSyzygy = checkGoldbachSyzygy(a, b, state.twoN);
                const nearThroat = state.lambda > 0.35 && Math.abs(Math.sin((a.v + b.v) * 0.5)) < 0.36;
                const cls = isSyzygy
                  ? "Goldbach Syzygy"
                  : nearThroat
                  ? "Klein-Throat Kiss"
                  : "Orbital Cross-Strike";
                resolveCollision(a, b, cls);
                renderDiagnosticsUI();
                break;
              }
            }
          }
        }

        // Update tumbling fallen pairs
        for (let i = tumblingFallen.length - 1; i >= 0; i--) {
          const tf = tumblingFallen[i];
          tf.life -= dt;
          tf.pos[0] += tf.vel[0] * dt;
          tf.pos[1] += tf.vel[1] * dt;
          tf.pos[2] += tf.vel[2] * dt;
          tf.vel[1] -= 1.8 * dt; // subtle gravity arc
          if (tf.life <= 0) tumblingFallen.splice(i, 1);
        }

        // Update impact sparks
        for (let i = sparks.length - 1; i >= 0; i--) {
          const sp = sparks[i];
          sp.life -= dt;
          sp.x += sp.vx * dt;
          sp.y += sp.vy * dt;
          sp.z += sp.vz * dt;
          if (sp.life <= 0) sparks.splice(i, 1);
        }

        // Update temporary involution chords
        for (let i = impactChords.length - 1; i >= 0; i--) {
          impactChords[i].life -= dt;
          if (impactChords[i].life <= 0) impactChords.splice(i, 1);
        }
      }

      function getApexEndurer() {
        if (activeTwins.length === 0) return null;
        let best = activeTwins[0];
        for (let i = 1; i < activeTwins.length; i++) {
          if (activeTwins[i].epochs > best.epochs) best = activeTwins[i];
        }
        return best;
      }

      /* =======================================================================
         6. 3D PERSPECTIVE CAMERA ENGINE (ORBIT + CHASE-CAM APEX ENDURER)
         ======================================================================= */
      let vw = 800, vh = 480;
      let cam = null;

      function updateCamera(dt) {
        let desiredPos, desiredLook, desiredUp;
        const apex = getApexEndurer();

        if (state.chaseCam && apex) {
          const dir = apex.omegaU >= 0 ? 1 : -1;
          const fwd = [apex.tangent[0] * dir, apex.tangent[1] * dir, apex.tangent[2] * dir];
          desiredPos = [
            apex.pos[0] - fwd[0] * 1.85 + apex.normal[0] * 0.72,
            apex.pos[1] - fwd[1] * 1.85 + apex.normal[1] * 0.72,
            apex.pos[2] - fwd[2] * 1.85 + apex.normal[2] * 0.72
          ];
          desiredLook = [
            apex.pos[0] + fwd[0] * 0.9,
            apex.pos[1] + fwd[1] * 0.9,
            apex.pos[2] + fwd[2] * 0.9
          ];
          desiredUp = [0, 1, 0];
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

        const k = 1 - Math.exp(-dt * (state.chaseCam ? 5.2 : 14.0));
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

        const fov = Math.min(vw, vh) * (state.chaseCam ? 0.78 : 0.94);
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
         7. TWO-SIDED SHADING & FACETED 3D ORIGAMI SWALLOW RENDERER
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
          // Cobalt Blue (#284cad)
          const r = Math.round(22 + shade * 40);
          const g = Math.round(46 + shade * 54);
          const bl = Math.round(120 + shade * 82);
          fill = `rgba(${r},${g},${bl},${alpha.toFixed(3)})`;
          stroke = strokeCol || `rgba(40, 76, 173, ${(alpha * 0.78).toFixed(3)})`;
        } else {
          // Warm Amber (#6c46c4)
          const r = Math.round(74 + shade * 56);
          const g = Math.round(44 + shade * 42);
          const bl = Math.round(140 + shade * 70);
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

      function addOrigamiSwallow(triList, pos, tangent, normal, size, phase, strokeOverride, lw) {
        const F = tangent;
        const U = normal;
        let R = [
          F[1] * U[2] - F[2] * U[1],
          F[2] * U[0] - F[0] * U[2],
          F[0] * U[1] - F[1] * U[0]
        ];
        const rLen = Math.hypot(R[0], R[1], R[2]) || 1;
        R = [R[0] / rLen, R[1] / rLen, R[2] / rLen];

        const phi = Math.sin(state.simTime * 5.2 + phase) * 0.52;

        function pt(lx, ly, lz) {
          return [
            pos[0] + (R[0] * lx + U[0] * ly + F[0] * lz) * size,
            pos[1] + (R[1] * lx + U[1] * ly + F[1] * lz) * size,
            pos[2] + (R[2] * lx + U[2] * ly + F[2] * lz) * size
          ];
        }

        const wingSpan = 1.24 * Math.cos(phi);
        const wingLift = 0.80 * Math.sin(phi);
        const midSpan = 0.60 * Math.cos(phi * 0.55);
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

        for (let i = 0; i < facets.length; i++) {
          const tr = buildShadedTri(facets[i][0], facets[i][1], facets[i][2], 0.96, strokeOverride, lw);
          if (tr) triList.push(tr);
        }
      }

      /* =======================================================================
         8. 3D SCENE RENDERER
         ======================================================================= */
      function resize3D() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        vw = viewportStage.clientWidth || 800;
        vh = viewportStage.clientHeight || 480;
        canvas3D.width = Math.floor(vw * dpr);
        canvas3D.height = Math.floor(vh * dpr);
        ctx3D.setTransform(dpr, 0, 0, dpr, 0, 0);
      }

      function render3D() {
        ctx3D.clearRect(0, 0, vw, vh);

        const triList = [];
        const apex = getApexEndurer();

        // 1. Wireframe Manifold (Slate-Blue #4e586a)
        if (state.showWireframe) {
          const uSteps = 40;
          const vSteps = 14;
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

          ctx3D.strokeStyle = "rgba(78, 88, 106, 0.22)";
          ctx3D.lineWidth = 0.8;
          for (let iu = 0; iu < uSteps; iu++) {
            ctx3D.beginPath();
            let started = false;
            for (let iv = 0; iv <= vSteps; iv++) {
              const p = project(grid[iu][iv]);
              if (!p) continue;
              if (!started) { ctx3D.moveTo(p.sx, p.sy); started = true; }
              else ctx3D.lineTo(p.sx, p.sy);
            }
            ctx3D.stroke();
          }
          for (let iv = 0; iv < vSteps; iv += 2) {
            ctx3D.beginPath();
            let started = false;
            for (let iu = 0; iu <= uSteps; iu++) {
              const p = project(grid[iu][iv]);
              if (!p) continue;
              if (!started) { ctx3D.moveTo(p.sx, p.sy); started = true; }
              else ctx3D.lineTo(p.sx, p.sy);
            }
            ctx3D.stroke();
          }
        }

        // 2. Active Twin-Prime Origami Swallows (coupled pair per twin)
        for (let i = 0; i < activeTwins.length; i++) {
          const tw = activeTwins[i];
          const isApex = tw === apex;
          const dir = tw.omegaU >= 0 ? 1 : -1;
          const fwd = [tw.tangent[0] * dir, tw.tangent[1] * dir, tw.tangent[2] * dir];
          const sz = isApex ? 0.25 : 0.18;
          const strokeCol = isApex ? "#e0457f" : (tw.cooldown > 0 ? "#e0457f" : null);
          const lw = isApex ? 1.3 : 0.7;

          // Primary swallow p
          addOrigamiSwallow(triList, tw.pos, fwd, tw.normal, sz, tw.phase, strokeCol, lw);

          // Coupled twin partner p+2 flying tightly in wingman formation
          const offsetPos = [
            tw.pos[0] - fwd[0] * 0.22 + tw.normal[0] * 0.08,
            tw.pos[1] - fwd[1] * 0.22 + tw.normal[1] * 0.08,
            tw.pos[2] - fwd[2] * 0.22 + tw.normal[2] * 0.08
          ];
          addOrigamiSwallow(triList, offsetPos, fwd, tw.normal, sz * 0.82, tw.phase + 0.5, strokeCol, lw);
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

        // 3. Flight Ribbon Trails
        for (let i = 0; i < activeTwins.length; i++) {
          const tw = activeTwins[i];
          if (tw.trail.length < 2) continue;
          const isApex = tw === apex;
          ctx3D.lineWidth = isApex ? 2.0 : 1.1;
          for (let k = 0; k < tw.trail.length - 1; k++) {
            const p0 = project(tw.trail[k].pos);
            const p1 = project(tw.trail[k + 1].pos);
            if (!p0 || !p1) continue;
            const a = (1 - k / tw.trail.length) * (isApex ? 0.85 : 0.42);
            ctx3D.strokeStyle = tw.trail[k].up
              ? `rgba(40, 76, 173, ${a.toFixed(3)})`
              : `rgba(108, 70, 196, ${a.toFixed(3)})`;
            ctx3D.beginPath();
            ctx3D.moveTo(p0.sx, p0.sy);
            ctx3D.lineTo(p1.sx, p1.sy);
            ctx3D.stroke();
          }
        }

        // 4. Temporary Crimson-Coral Impact Chords
        for (let i = 0; i < impactChords.length; i++) {
          const ch = impactChords[i];
          const pA = project(ch.a);
          const pB = project(ch.b);
          if (!pA || !pB) continue;
          const alpha = clamp(ch.life / ch.maxLife, 0, 1);
          ctx3D.strokeStyle = `rgba(224, 69, 127, ${alpha.toFixed(3)})`;
          ctx3D.lineWidth = ch.cls === "Goldbach Syzygy" ? 2.8 : 1.8;
          ctx3D.beginPath();
          ctx3D.moveTo(pA.sx, pA.sy);
          ctx3D.lineTo(pB.sx, pB.sy);
          ctx3D.stroke();
        }

        // 5. 3D Crimson-Coral Impact Sparks
        for (let i = 0; i < sparks.length; i++) {
          const sp = sparks[i];
          const p = project([sp.x, sp.y, sp.z]);
          if (!p) continue;
          const a = clamp(sp.life / sp.maxLife, 0, 1);
          ctx3D.fillStyle = `rgba(224, 69, 127, ${a.toFixed(3)})`;
          ctx3D.beginPath();
          ctx3D.arc(p.sx, p.sy, clamp(p.scale * 0.025, 1.5, 4.0), 0, Math.PI * 2);
          ctx3D.fill();
        }

        // 6. Tumbling Fallen Pairs (Ballistic Escape)
        for (let i = 0; i < tumblingFallen.length; i++) {
          const tf = tumblingFallen[i];
          const p = project(tf.pos);
          if (!p) continue;
          const a = clamp(tf.life / tf.maxLife, 0, 1);
          ctx3D.fillStyle = `rgba(78, 88, 106, ${a.toFixed(2)})`;
          ctx3D.font = "700 10px ui-monospace, monospace";
          ctx3D.textAlign = "center";
          ctx3D.fillText(`✕ ${tf.label}`, p.sx, p.sy);
        }

        // 7. 3D Floating Tags & Apex Endurer Crown Badge
        if (state.showTags) {
          ctx3D.font = "700 10px ui-monospace, monospace";
          ctx3D.textAlign = "center";
          for (let i = 0; i < activeTwins.length; i++) {
            const tw = activeTwins[i];
            const isApex = tw === apex;
            const isFree = tw.hitsTaken === 0 && tw.epochs >= 10;
            if (!isApex && !isFree && i % 2 !== 0) continue;

            const p = project([tw.pos[0], tw.pos[1] + 0.34, tw.pos[2]]);
            if (!p) continue;

            if (isApex) {
              // Apex Endurer Crown Badge
              const txt = `♛ APEX ${tw.label} · ${tw.epochs}ep`;
              const w = ctx3D.measureText(txt).width + 12;
              ctx3D.fillStyle = "rgba(40, 76, 173, 0.92)";
              ctx3D.fillRect(p.sx - w * 0.5, p.sy - 13, w, 17);
              ctx3D.fillStyle = "#ffffff";
              ctx3D.fillText(txt, p.sx, p.sy - 1);
            } else if (isFree) {
              ctx3D.fillStyle = "rgba(91, 63, 166, 0.92)";
              ctx3D.fillText(`${tw.label} ★${tw.epochs}ep`, p.sx, p.sy);
            } else {
              ctx3D.fillStyle = "rgba(24, 36, 58, 0.72)";
              ctx3D.fillText(tw.label, p.sx, p.sy);
            }
          }
        }
      }

      /* =======================================================================
         9. SYNCHRONIZED 2D DIAGNOSTICS & HUD UPDATES
         ======================================================================= */
      function updateHUD() {
        const apex = getApexEndurer();
        hud2N.textContent = String(state.twoN);
        hudActive.textContent = `${activeTwins.length} / ${MAX_ACTIVE_TWINS}`;
        hudApex.textContent = apex ? `${apex.label} (${apex.epochs} ep)` : "—";
        hudLam.textContent = state.lambda.toFixed(2);
        hudHits.textContent = String(state.totalHits);
        hudFallen.textContent = String(fallenArchive.length);

        kpi2N.textContent = String(state.twoN);
        kpiActive.textContent = String(activeTwins.length);
        kpiHits.textContent = String(state.totalHits);
        kpiFree.textContent = `${state.bestFreeFlight} ep`;

        valSpeed.textContent = `${state.epochSpeed.toFixed(1)} ep/s`;
        valLam.textContent = state.lambda.toFixed(2);
        valDelta.textContent = state.collisionDelta.toFixed(2);
      }

      function renderDiagnosticsUI() {
        const apex = getApexEndurer();

        // Combine top Active Survivors + top Fallen Legends
        const combined = [];
        for (let i = 0; i < activeTwins.length; i++) {
          const tw = activeTwins[i];
          combined.push({
            label: tw.label,
            epochs: tw.epochs,
            hits: tw.hitsTaken,
            wins: tw.wins,
            active: true,
            isApex: tw === apex,
            tag: getStatusTag(tw, tw === apex)
          });
        }
        for (let i = 0; i < Math.min(fallenArchive.length, 6); i++) {
          const f = fallenArchive[i];
          combined.push({
            label: f.label,
            epochs: f.epochs,
            hits: f.hitsTaken,
            wins: f.wins,
            active: false,
            isApex: false,
            tag: { text: `FALLEN @${f.fallenAt}`, cls: "tag-fallen" }
          });
        }

        combined.sort((a, b) => b.epochs - a.epochs);
        const top = combined.slice(0, 12);
        const maxEp = Math.max(1, top.length > 0 ? top[0].epochs : 1);

        let lbHtml = "";
        for (let i = 0; i < top.length; i++) {
          const item = top[i];
          const pct = Math.max(4, Math.round((item.epochs / maxEp) * 100));
          const barColor = !item.active
            ? "#4e586a"
            : item.isApex
            ? "#284cad"
            : item.hits === 0 && item.epochs >= 10
            ? "#6c46c4"
            : "#3d63c9";
          const rowCls = item.isApex ? "lb-row apex" : (!item.active ? "lb-row fallen" : "lb-row");

          lbHtml += `
            <div class="${rowCls}">
              <div class="lb-pair">${item.label}</div>
              <div class="lb-bar-wrap">
                <div class="lb-bar-track">
                  <div class="lb-bar-fill" style="width:${pct}%; background:${barColor};"></div>
                </div>
                <div class="lb-stats">
                  <span>${item.epochs} epochs</span>
                  <span>${item.wins}W · ${item.hits}H</span>
                </div>
              </div>
              <div style="text-align:right;">
                <span class="tag-badge ${item.tag.cls}">${item.tag.text}</span>
              </div>
            </div>
          `;
        }
        leaderboardList.innerHTML = lbHtml || `<div style="font-size:0.78rem; color:var(--muted); padding:8px;">Advancing epochs...</div>`;

        // Render Collision Log
        let logHtml = "";
        for (let i = 0; i < Math.min(collisionLogs.length, 16); i++) {
          const ev = collisionLogs[i];
          const cls = ev.cls === "Goldbach Syzygy" ? "log-entry syzygy" : (ev.cls === "Klein-Throat Kiss" ? "log-entry throat" : "log-entry");
          logHtml += `
            <div class="${cls}">
              <div class="log-top">
                <span>2N=${ev.twoN} · ${ev.pairA} × ${ev.pairB}</span>
                <span>${ev.cls}</span>
              </div>
              <div class="log-meta">${ev.outcome}</div>
            </div>
          `;
        }
        collisionLogEl.innerHTML = logHtml || `<div style="font-size:0.78rem; color:var(--muted); padding:8px;">Awaiting first mid-flight collision...</div>`;
      }

      /* =======================================================================
         10. MAIN ANIMATION LOOP
         ======================================================================= */
      let lastTs = 0;

      function animate(ts) {
        const dt = Math.min((ts - lastTs) / 1000 || 0.016, 0.05);
        lastTs = ts;
        state.simTime += dt;

        if (state.autoMorph) {
          state.lambda += dt * 0.14 * state.morphDir;
          if (state.lambda >= 1) { state.lambda = 1; state.morphDir = -1; }
          else if (state.lambda <= 0) { state.lambda = 0; state.morphDir = 1; }
          sliderLam.value = state.lambda.toFixed(3);
        }

        updateArena(dt);
        updateCamera(dt);
        updateHUD();
        render3D();

        rafId = isActive() ? requestAnimationFrame(animate) : 0;
      }

      /* =======================================================================
         11. RESET & INTERACTION HANDLERS
         ======================================================================= */
      function resetArena() {
        state.twoN = 24;
        state.epochAccum = 0;
        state.totalHits = 0;
        state.bestFreeFlight = 0;
        state.bestFreeFlightPair = "—";

        activeTwins.length = 0;
        fallenArchive.length = 0;
        tumblingFallen.length = 0;
        sparks.length = 0;
        impactChords.length = 0;
        collisionLogs.length = 0;
        nextTwinSpawnIdx = 0;

        ensureSieveUpTo(512);
        // Seed initial twin pairs <= 24: (3,5), (5,7), (11,13), (17,19)
        while (nextTwinSpawnIdx < discoveredTwins.length && discoveredTwins[nextTwinSpawnIdx].p2 <= state.twoN) {
          const tp = discoveredTwins[nextTwinSpawnIdx++];
          spawnTwinPair(tp.p, tp.p2);
        }
        renderDiagnosticsUI();
      }

      // 3D Orbit & Pinch-to-Zoom
      let dragging = false, lastX = 0, lastY = 0, pinchDist = 0;

      viewportStage.addEventListener("pointerdown", (e) => {
        if (e.target.closest("button")) return;   // camera buttons keep their clicks
        if (state.chaseCam) return;
        dragging = true;
        lastX = e.clientX; lastY = e.clientY;
        viewportStage.setPointerCapture(e.pointerId);
      });
      viewportStage.addEventListener("pointermove", (e) => {
        if (!dragging || state.chaseCam) return;
        state.targetAz -= (e.clientX - lastX) * 0.0075;
        state.targetEl = clamp(state.targetEl + (e.clientY - lastY) * 0.0075, -1.35, 1.35);
        lastX = e.clientX; lastY = e.clientY;
      });
      viewportStage.addEventListener("pointerup", () => { dragging = false; });
      viewportStage.addEventListener("pointercancel", () => { dragging = false; });

      viewportStage.addEventListener("wheel", (e) => {
        if (state.chaseCam) return;
        e.preventDefault();
        state.targetDist = clamp(state.targetDist + e.deltaY * 0.005, 3.8, 16.0);
      }, { passive: false });

      viewportStage.addEventListener("touchstart", (e) => {
        if (e.touches.length === 2 && !state.chaseCam) {
          dragging = false;
          pinchDist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
        }
      }, { passive: true });

      viewportStage.addEventListener("touchmove", (e) => {
        if (e.touches.length === 2 && !state.chaseCam) {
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

      // Controls
      btnPlayPause.addEventListener("click", () => {
        state.running = !state.running;
        btnPlayPause.textContent = state.running ? "❚❚ Pause Arena" : "▶ Resume Arena";
      });

      btnAutoMorph.addEventListener("click", () => {
        state.autoMorph = !state.autoMorph;
        btnAutoMorph.classList.toggle("active-amber", state.autoMorph);
        btnAutoMorph.textContent = state.autoMorph ? "Auto-Morph T² ↔ K²: ON" : "Auto-Morph T² ↔ K²: OFF";
      });

      btnCombatMode.addEventListener("click", () => {
        state.suddenDeath = !state.suddenDeath;
        btnCombatMode.classList.toggle("active-cobalt", !state.suddenDeath);
        btnCombatMode.classList.toggle("active-amber", state.suddenDeath);
        btnCombatMode.textContent = state.suddenDeath ? "Mode: Sudden-Death Duel" : "Mode: 3-Strike Integrity";
      });

      btnResetArena.addEventListener("click", resetArena);

      btnChaseCam.addEventListener("click", () => {
        state.chaseCam = !state.chaseCam;
        btnChaseCam.classList.toggle("active", state.chaseCam);
        btnChaseCam.textContent = state.chaseCam ? "◎ Exit Chase-Cam" : "◎ Chase-Cam (Apex Endurer)";
      });

      btnResetCam.addEventListener("click", () => {
        state.chaseCam = false;
        btnChaseCam.classList.remove("active");
        btnChaseCam.textContent = "◎ Chase-Cam (Apex Endurer)";
        state.targetAz = 0.56;
        state.targetEl = 0.44;
        state.targetDist = 7.9;
      });

      sliderSpeed.addEventListener("input", () => { state.epochSpeed = parseFloat(sliderSpeed.value); });
      sliderLam.addEventListener("input", () => {
        state.autoMorph = false;
        btnAutoMorph.classList.remove("active-amber");
        btnAutoMorph.textContent = "Auto-Morph T² ↔ K²: OFF";
        state.lambda = parseFloat(sliderLam.value);
      });
      sliderDelta.addEventListener("input", () => { state.collisionDelta = parseFloat(sliderDelta.value); });

      chkTags.addEventListener("change", () => { state.showTags = chkTags.checked; });
      chkWireframe.addEventListener("change", () => { state.showWireframe = chkWireframe.checked; });

      window.addEventListener("resize", resize3D);

      /* =======================================================================
         12. INITIALIZATION
         ======================================================================= */
      const wake = () => { if (isActive() && !rafId) { rafId = requestAnimationFrame(animate); } };
      window.addEventListener("load", () => { resize3D(); resetArena(); wake(); });
      document.addEventListener("visibilitychange", wake);
      window.addEventListener("pageshow", wake);
    })();
