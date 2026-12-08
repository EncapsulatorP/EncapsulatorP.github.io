(function () {
'use strict';
/* Exponential Riemann hypersphere: Recamán–Collatz delay atlas.
   Collatz orbits (Shortcut or Standard) drive a Recamán walk whose step is the current Collatz value;
   the delay vector (log2 x_t, log2 x_{t+tau}, u_t, u_{t+tau}) is lifted to C^2 by
   w = exp(sigma (log2 x - mu) + i 2 pi omega u), compactified to S^4, and shown through three
   projections, with the visit bit v_t splitting the display sphere into two shells.
   The functions between MATH-BEGIN and MATH-END are the supplied page's own (sources/
   riemann-hypersphere-original.html.txt) plus the exact checks; verify_riemann_hypersphere.cjs runs them.
   Section 4b extracts the shapes (cone ladder, parity rings, base band, isochrones) by pushing level
   sets and time slices through the same embedding. The needle-field statistics follow Neon's Kakeya
   analysis (sources/neon-kakeya-needles-analysis.md.txt). The reference-shape library, the closest-shape
   search and the treasures follow; the Noperthedron comes from Steininger and Yurkevich, arXiv:2508.18475,
   and Gemini's gap map (sources/gemini-hopf-noperthedron-gap-map-original.html.txt).
   Derivations and checks: riemann-hypersphere-deductions.html. Local sources only; pauses when hidden. */

// ============================================================================
// 1. MATH CORE  (functions between the MATH markers are the original ones)
// ============================================================================
/*MATH-BEGIN*/
const erdosWitnessCache = new Map();

function getErdosStrausWitness(n, maxDepth = 48) {
  if (n < 2) return null;
  if (erdosWitnessCache.has(n)) return erdosWitnessCache.get(n);

  const k = 4;
  for (let m = 1; m <= maxDepth; m++) {
    const mod = k * m - 1;
    const a = n * m;
    const sq = m * m;
    const divs = [];
    for (let d = 1; d <= m; d++) {
      if (sq % d === 0) {
        divs.push(d);
        if (d * d !== sq) divs.push(sq / d);
      }
    }
    for (const baseD of divs) {
      for (const mult of [1, n]) {
        const d = baseD * mult;
        if ((a + d) % mod === 0) {
          const q = (a * a) / d;
          if (Number.isInteger(q) && (a + q) % mod === 0) {
            const b = (a + d) / mod;
            const c = (a + q) / mod;
            const res = { m, a, b, c };
            erdosWitnessCache.set(n, res);
            return res;
          }
        }
      }
    }
  }
  erdosWitnessCache.set(n, null);
  return null;
}

// Exact check of 4/n = 1/a + 1/b + 1/c, i.e. 4abc = n(ab + ac + bc), in BigInt.
function verifyWitness(n, w) {
  if (!w) return false;
  const A = BigInt(w.a), B = BigInt(w.b), C = BigInt(w.c);
  return A > 0n && B > 0n && C > 0n && 4n * A * B * C === BigInt(n) * (A * B + A * C + B * C);
}

// snapshotUntil: keep a copy of the visited set for steps t <= snapshotUntil
// (original kept t <= 28 for every seed; only the twin inspector reads them).
function computeRawOrbit(seed, rule, maxSteps = 56, snapshotUntil = 28) {
  const steps = [];
  let x = seed;
  let r = 0;
  let B = 0;
  const visited = new Set([0]);
  const witness = getErdosStrausWitness(seed);

  for (let t = 0; t <= maxSteps; t++) {
    const u = t === 0 ? 0 : r / B;
    const candidate = r - x;
    const vBit = (candidate >= 0 && visited.has(candidate)) ? 1 : 0;
    const nextR = (candidate >= 0 && vBit === 0) ? candidate : (r + x);
    const dir = nextR > r ? 1 : -1;

    let nextX;
    if (rule === 'shortcut') {
      nextX = (x % 2 === 0) ? Math.floor(x / 2) : Math.floor((3 * x + 1) / 2);
    } else {
      nextX = (x % 2 === 0) ? Math.floor(x / 2) : (3 * x + 1);
    }

    steps.push({
      seed, t, x,
      log2x: Math.log2(Math.max(x, 1)),
      r, B, u, candidate, vBit, nextR, dir,
      visitedSnapshot: t <= snapshotUntil ? new Set(visited) : null,
      witness
    });

    visited.add(nextR);
    B += x;
    r = nextR;
    x = nextX;
  }
  return steps;
}

function embedPointOnHypersphere(step, futureStep, params) {
  const { sigma, omega, muX, psi, delta, projMode } = params;

  const logX1 = step.log2x;
  const logX2 = futureStep.log2x;
  const u1 = step.u;
  const u2 = futureStep.u;

  // Complex Exponential Cylinder Lift (R^4 -> C^2)
  const mag1 = Math.exp(sigma * (logX1 - muX));
  const theta1 = 2 * Math.PI * omega * u1;
  const reW1 = mag1 * Math.cos(theta1);
  const imW1 = mag1 * Math.sin(theta1);

  const mag2 = Math.exp(sigma * (logX2 - muX));
  const theta2 = 2 * Math.PI * omega * u2;
  const reW2 = mag2 * Math.cos(theta2);
  const imW2 = mag2 * Math.sin(theta2);

  const normSq1 = reW1 * reW1 + imW1 * imW1;
  const normSq2 = reW2 * reW2 + imW2 * imW2;
  const normSqTotal = normSq1 + normSq2;

  // Exact Inverse Stereographic Coordinates on S^4 \subset R^5
  const denom4 = 1 + normSqTotal;
  const X1 = (2 * reW1) / denom4;
  const X2 = (2 * imW1) / denom4;
  const X3 = (2 * reW2) / denom4;
  const X4 = (2 * imW2) / denom4;
  const X5 = (normSqTotal - 1) / denom4; // X5 = -1 at South Pole (0), +1 at North Pole (\infty)

  // Z_2 Visit-Memory Radial Shell Lift: R(v_t) = 1 + delta * (2 * v_t - 1)
  const shellRadius = 1 + delta * (2 * step.vBit - 1);

  let px = 0, py = 0, pz = 0, fiberPhase = 0;

  if (projMode === 's4') {
    // 4D Hyper-Rotation by angle psi in (X3, X4) and (X4, X5) planes
    const cPsi = Math.cos(psi);
    const sPsi = Math.sin(psi);

    const rX3 = X3 * cPsi - X4 * sPsi;
    const tX4 = X3 * sPsi + X4 * cPsi;

    const rX4 = tX4 * cPsi - X5 * sPsi;
    const rX5 = tX4 * sPsi + X5 * cPsi;

    // 4D -> 3D projection from hyper-pole X4 = +1.65
    const w4Denom = Math.max(0.45, 1.65 - rX4);
    const s4Scale = 1.42 / w4Denom;
    let vx = X1 * s4Scale;
    let vy = rX5 * s4Scale; // Vertical North-South axis aligned with X5
    let vz = rX3 * s4Scale;

    // Normalize onto S^2 surface and apply Z_2 shell radius R(v_t)
    const vLen = Math.hypot(vx, vy, vz) || 1;
    px = (vx / vLen) * shellRadius;
    py = (vy / vLen) * shellRadius;
    pz = (vz / vLen) * shellRadius;
    fiberPhase = Math.atan2(imW2, reW2);
  } else if (projMode === 'hopf') {
    // Hopf Fibration S^3 -> S^2: normalize (w1, w2) onto unit S^3, then
    // h1 = 2 Re(z1 \bar{z2}), h2 = 2 Im(z1 \bar{z2}), h3 = |z1|^2 - |z2|^2
    const s3Norm = Math.sqrt(normSqTotal) || 1;
    const z1r = reW1 / s3Norm, z1i = imW1 / s3Norm;
    const z2r = reW2 / s3Norm, z2i = imW2 / s3Norm;

    const h1 = 2 * (z1r * z2r + z1i * z2i);
    const h2 = 2 * (z1i * z2r - z1r * z2i);
    const h3 = (z1r * z1r + z1i * z1i) - (z2r * z2r + z2i * z2i);

    const cP = Math.cos(psi), sP = Math.sin(psi);
    const rotH1 = h1 * cP - h2 * sP;
    const rotH2 = h1 * sP + h2 * cP;

    px = rotH1 * shellRadius;
    py = h3 * shellRadius;
    pz = rotH2 * shellRadius;
    fiberPhase = Math.atan2(z2i, z2r);
  } else {
    // Exponential Riemann Sphere (S^2): stereographic compactification of w1(t)
    const denom2 = 1 + normSq1;
    const sx = (2 * reW1) / denom2;
    const sy = (normSq1 - 1) / denom2; // South Pole -1 (x_t=1), North Pole +1 (x_t -> \infty)
    const sz = (2 * imW1) / denom2;

    const cP = Math.cos(psi), sP = Math.sin(psi);
    const rx = sx * cP - sz * sP;
    const rz = sx * sP + sz * cP;

    px = rx * shellRadius;
    py = sy * shellRadius;
    pz = rz * shellRadius;
    fiberPhase = theta1;
  }

  return { px, py, pz, reW1, imW1, reW2, imW2, normSqTotal, X1, X2, X3, X4, X5, shellRadius, fiberPhase };
}

// First state (x, r, B) that both orbits pass through and leave in opposite
// Recamán directions. The two visits may happen at different steps (tA != tB).
function findTwinMerge(orbitA, orbitB) {
  const seen = new Map();
  for (const s of orbitA) {
    const key = s.x + '|' + s.r + '|' + s.B;
    if (!seen.has(key)) seen.set(key, s.t);
  }
  const shared = [];
  for (const s of orbitB) {
    const key = s.x + '|' + s.r + '|' + s.B;
    if (seen.has(key)) shared.push({ tA: seen.get(key), tB: s.t, split: orbitA[seen.get(key)].dir !== s.dir });
  }
  shared.sort((p, q) => p.tA - q.tA);
  const split = shared.find(c => c.split) || null;
  return { shared, split };
}

// Ensemble statistics over all samples (x_t, r_t, B_t, dir_t):
//  mergeCount = number of states (x,r,B) left in both directions,
//  hBase      = H(dir | x,r,B)   in bits,
//  hFiber     = H(dir | x,r,B,v) in bits (zero: v_t settles the direction).
function ensembleStats(orbits) {
  const base = new Map(), fib = new Map();
  let total = 0;
  for (const traj of orbits) {
    for (const s of traj) {
      const k = s.x + '|' + s.r + '|' + s.B;
      let e = base.get(k); if (!e) { e = [0, 0]; base.set(k, e); }
      e[s.dir > 0 ? 0 : 1]++;
      const k2 = k + '|' + s.vBit;
      let f = fib.get(k2); if (!f) { f = [0, 0]; fib.set(k2, f); }
      f[s.dir > 0 ? 0 : 1]++;
      total++;
    }
  }
  const H = map => {
    let h = 0;
    for (const [u, d] of map.values()) {
      if (u && d) { const n = u + d; h -= u * Math.log2(u / n) + d * Math.log2(d / n); }
    }
    return total ? h / total : 0;
  };
  let mergeCount = 0;
  for (const [u, d] of base.values()) if (u && d) mergeCount++;
  return { mergeCount, hBase: H(base), hFiber: H(fib), total };
}
// Needle field (Neon's Kakeya reading). Every step of every orbit is a needle: the unit direction
// d = (p_{t+1} - p_t)/|p_{t+1} - p_t| of its chord in the current view. Directions that agree to
// 5 decimals count once. The statistics are the nearest-neighbour gaps among the directions on S^2
// and on RP^2 (d and -d identified), the gap sqrt(pi/M) of M uniformly scattered directions, and
// the share of a 20 x 50 equal-area grid of the direction sphere that holds no needle.
function needleDirections(orbits, tau, params) {
  const seen = new Set(), dirs = [];
  let segments = 0, chord = 0;
  for (const traj of orbits) {
    const L = traj.length - tau;
    let prev = null;
    for (let t = 0; t < L; t++) {
      const e = embedPointOnHypersphere(traj[t], traj[t + tau], params);
      if (prev) {
        const dx = e.px - prev.px, dy = e.py - prev.py, dz = e.pz - prev.pz, len = Math.hypot(dx, dy, dz);
        if (len > 1e-9) {
          segments++; chord += len;
          const x = dx / len, y = dy / len, z = dz / len;
          const k = x.toFixed(5) + ',' + y.toFixed(5) + ',' + z.toFixed(5);
          if (!seen.has(k)) { seen.add(k); dirs.push(x, y, z); }
        }
      }
      prev = e;
    }
  }
  const M = dirs.length / 3, both = new Float64Array(M * 6);
  for (let i = 0; i < M * 3; i++) { both[i] = dirs[i]; both[M * 3 + i] = -dirs[i]; }
  return { segments, chord, M, both };
}
// Nested cubic grids for exact nearest neighbours: a hit closer than ring x cell cannot be beaten by
// anything outside the searched block, so most needles settle on the finest grid.
const needleKey = (i, j, k) => (i + 1024) * 4194304 + (j + 1024) * 2048 + (k + 1024);
function needleGrid(pts, count) {
  return [0.008, 0.04, 0.2].map(c => {
    const grid = new Map();
    for (let n = 0; n < count; n++) {
      const kk = needleKey(Math.floor(pts[n * 3] / c), Math.floor(pts[n * 3 + 1] / c), Math.floor(pts[n * 3 + 2] / c));
      const cell = grid.get(kk); if (cell) cell.push(n); else grid.set(kk, [n]);
    }
    return { c, grid };
  });
}
function needleGaps(levels, pts, from, to, out) {
  for (let n = from; n < to; n++) {
    const x = pts[n * 3], y = pts[n * 3 + 1], z = pts[n * 3 + 2];
    let best = Infinity, done = false;
    for (let l = 0; l < levels.length && !done; l++) {
      const { c, grid } = levels[l], last = l === levels.length - 1;
      const ci = Math.floor(x / c), cj = Math.floor(y / c), ck = Math.floor(z / c);
      for (let ring = 1; ring <= (last ? 12 : 2) && !done; ring++) {
        for (let i = ci - ring; i <= ci + ring; i++) for (let j = cj - ring; j <= cj + ring; j++) for (let k = ck - ring; k <= ck + ring; k++) {
          if (ring > 1 && Math.max(Math.abs(i - ci), Math.abs(j - cj), Math.abs(k - ck)) < ring) continue; // inner block already searched
          const cell = grid.get(needleKey(i, j, k)); if (!cell) continue;
          for (const m of cell) {
            const d = Math.hypot(pts[m * 3] - x, pts[m * 3 + 1] - y, pts[m * 3 + 2] - z);
            if (d > 1e-7 && d < best) best = d;
          }
        }
        if (best <= ring * c) done = true;
      }
    }
    out[n] = 2 * Math.asin(Math.min(1, best / 2));
  }
}
function needleSummary(field, gS2, gRP2) {
  const { M, both, segments, chord } = field, bins = new Uint16Array(1000);
  for (let n = 0; n < M; n++) {
    const zb = Math.min(19, Math.max(0, Math.floor((both[n * 3 + 1] + 1) * 10)));
    const pb = Math.min(49, Math.max(0, Math.floor((Math.atan2(both[n * 3 + 2], both[n * 3]) + Math.PI) / (2 * Math.PI) * 50)));
    bins[zb * 50 + pb]++;
  }
  const mean = a => { let t = 0; for (const v of a) t += v; return a.length ? t / a.length : 0; };
  let empty = 0, maxGap = 0; for (const b of bins) if (!b) empty++; for (const g of gS2) if (g > maxGap) maxGap = g;
  const deg = 180 / Math.PI, iso = Math.sqrt(Math.PI / M);
  return { segments, unique: M, meanChord: segments ? chord / segments : 0, meanS2: mean(gS2) * deg, meanRP2: mean(gRP2) * deg, maxS2: maxGap * deg,
    isoS2: iso * deg, isoRP2: Math.sqrt(Math.PI / (2 * M)) * deg, ratio: mean(gS2) / iso, emptyFraction: empty / 1000, bins };
}
function needleField(orbits, tau, params) {
  const field = needleDirections(orbits, tau, params), M = field.M;
  const gS2 = new Float64Array(M), gRP2 = new Float64Array(M);
  needleGaps(needleGrid(field.both, M), field.both, 0, M, gS2);
  needleGaps(needleGrid(field.both, M * 2), field.both, 0, M, gRP2);
  return needleSummary(field, gS2, gRP2);
}
// Angle between two needles, in degrees.
function needleAngle(a0, a1, b0, b1) {
  const u = [a1.px - a0.px, a1.py - a0.py, a1.pz - a0.pz], v = [b1.px - b0.px, b1.py - b0.py, b1.pz - b0.pz];
  const c = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (Math.hypot(u[0], u[1], u[2]) * Math.hypot(v[0], v[1], v[2]));
  return Math.acos(Math.max(-1, Math.min(1, c))) * 180 / Math.PI;
}
// Reference shapes and the closest-shape search.
// The Noperthedron of Steininger and Yurkevich (arXiv:2508.18475): the convex hull of the 90 points
// (-1)^l R_z(2 pi k/15) C_i, i = 1..3, k = 0..14, l = 0, 1. Its axis is drawn along the polar (y) axis.
const NOP_SEEDS = [
  [152024884 / 259375205, 0, 210152163 / 259375205],
  [0.6632738028, 0.6106948881, 0.3980949609],
  [0.8193990033, 0.5298215096, 0.1230614493]
];
let nopCache = null;
function noperthedron() {
  if (nopCache) return nopCache;
  const verts = [];
  for (const c of NOP_SEEDS) for (let l = 0; l < 2; l++) for (let k = 0; k < 15; k++) {
    const a = 2 * Math.PI * k / 15, s = l ? -1 : 1, ca = Math.cos(a), sa = Math.sin(a);
    verts.push([s * (ca * c[0] - sa * c[1]), s * c[2], s * (sa * c[0] + ca * c[1])]);
  }
  // Faces by direct search: a plane through three vertices is a face plane when no vertex lies beyond it.
  const n = verts.length, eps = 1e-9, planes = new Map();
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) for (let k = j + 1; k < n; k++) {
    const A = verts[i], B = verts[j], C = verts[k];
    const ux = B[0] - A[0], uy = B[1] - A[1], uz = B[2] - A[2], vx = C[0] - A[0], vy = C[1] - A[1], vz = C[2] - A[2];
    let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const len = Math.hypot(nx, ny, nz); if (len < 1e-12) continue;
    nx /= len; ny /= len; nz /= len;
    let d = nx * A[0] + ny * A[1] + nz * A[2];
    if (d < 0) { nx = -nx; ny = -ny; nz = -nz; d = -d; }          // the origin is inside, so outward normals have d > 0
    let face = true; const on = [];
    for (let m = 0; m < n && face; m++) {
      const s = nx * verts[m][0] + ny * verts[m][1] + nz * verts[m][2] - d;
      if (s > eps) face = false; else if (s > -eps) on.push(m);
    }
    if (!face) continue;
    const key = nx.toFixed(7) + ',' + ny.toFixed(7) + ',' + nz.toFixed(7);
    if (!planes.has(key)) planes.set(key, { normal: [nx, ny, nz], on });
  }
  const faces = [], tris = [], edgeSet = new Set(), edges = [];
  for (const { normal, on } of planes.values()) {
    const c = [0, 0, 0]; for (const m of on) for (let q = 0; q < 3; q++) c[q] += verts[m][q] / on.length;
    const e1 = [verts[on[0]][0] - c[0], verts[on[0]][1] - c[1], verts[on[0]][2] - c[2]];
    const e2 = [normal[1] * e1[2] - normal[2] * e1[1], normal[2] * e1[0] - normal[0] * e1[2], normal[0] * e1[1] - normal[1] * e1[0]];
    const ang = m => { const p = verts[m]; const w = [p[0] - c[0], p[1] - c[1], p[2] - c[2]]; return Math.atan2(w[0] * e2[0] + w[1] * e2[1] + w[2] * e2[2], w[0] * e1[0] + w[1] * e1[1] + w[2] * e1[2]); };
    const poly = on.slice().sort((p, q) => ang(p) - ang(q));
    faces.push(poly);
    for (let q = 0; q < poly.length; q++) {
      const a = poly[q], b = poly[(q + 1) % poly.length], key = a < b ? a + '_' + b : b + '_' + a;
      if (!edgeSet.has(key)) { edgeSet.add(key); edges.push([a, b]); }
      if (q >= 1 && q + 1 < poly.length) tris.push([poly[0], poly[q], poly[q + 1]]);
    }
  }
  nopCache = { verts, faces, tris, edges };
  return nopCache;
}

// A surface of revolution about the polar axis from its profile polyline [[r, y], ...].
function revolve(profile, nProf, nAz, closedProfile) {
  const cum = [0];
  for (let i = 1; i < profile.length; i++) cum.push(cum[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
  const total = cum[cum.length - 1] || 1, pts = [], wire = [];
  const at = s => { let i = 1; while (i < cum.length - 1 && cum[i] < s) i++; const u = (s - cum[i - 1]) / Math.max(1e-12, cum[i] - cum[i - 1]); return [profile[i - 1][0] + u * (profile[i][0] - profile[i - 1][0]), profile[i - 1][1] + u * (profile[i][1] - profile[i - 1][1])]; };
  for (let i = 0; i < nProf; i++) {
    const [r, y] = at(total * (i + 0.5) / nProf);
    for (let j = 0; j < nAz; j++) { const a = 2 * Math.PI * (j + (i % 2) * 0.5) / nAz; pts.push(r * Math.cos(a), y, r * Math.sin(a)); }
  }
  const ringAt = (r, y) => { for (let j = 0; j < 48; j++) { const a = 2 * Math.PI * j / 48, b = 2 * Math.PI * (j + 1) / 48; wire.push([[r * Math.cos(a), y, r * Math.sin(a)], [r * Math.cos(b), y, r * Math.sin(b)]]); } };
  const rings = closedProfile ? 8 : profile.length;
  for (let i = 0; i < rings; i++) { const [r, y] = closedProfile ? at(total * i / rings) : profile[i]; if (r > 1e-6) ringAt(r, y); }
  for (let j = 0; j < 12; j++) {
    const a = 2 * Math.PI * j / 12, steps = closedProfile ? 32 : profile.length - 1;
    for (let i = 0; i < steps; i++) {
      const p = closedProfile ? at(total * i / steps) : profile[i], q = closedProfile ? at(total * (i + 1) / steps) : profile[i + 1];
      wire.push([[p[0] * Math.cos(a), p[1], p[0] * Math.sin(a)], [q[0] * Math.cos(a), q[1], q[0] * Math.sin(a)]]);
    }
  }
  return { pts: new Float32Array(pts), wire };
}
const arc = (R, n) => { const out = []; for (let i = 0; i <= n; i++) { const t = -Math.PI / 2 + Math.PI * i / n; out.push([R * Math.cos(t), R * Math.sin(t)]); } return out; };
function joinShapes(a, b) { const pts = new Float32Array(a.pts.length + b.pts.length); pts.set(a.pts); pts.set(b.pts, a.pts.length); return { pts, wire: a.wire.concat(b.wire) }; }

// The library. Each shape has a starting point, bounds and a builder returning sample points and a wireframe.
// Lengths are in radii of the display sphere; angles in radians.
const SHAPE_LIBRARY = [
  { id: 'shells', name: 'ℤ₂ double shell', note: 'the two spheres every point lies on', names: [], x0: [], lo: [], hi: [],
    build: (p, ctx) => joinShapes(revolve(arc(1 - ctx.delta, 24), 14, 22), revolve(arc(1 + ctx.delta, 24), 14, 22)) },
  { id: 'sphere', name: 'Single sphere', note: 'one sphere of fitted radius', names: ['radius'], x0: [1], lo: [0.3], hi: [1.4],
    build: p => revolve(arc(p[0], 24), 20, 32) },
  { id: 'top', name: 'Spinning top (bicone)', note: 'two cones sharing a rim: the totem', names: ['rim height', 'rim radius', 'upper tip', 'lower tip'], x0: [0, 0.8, 0.8, -0.8], lo: [-0.9, 0.2, -0.2, -1.4], hi: [0.9, 1.3, 1.4, 0.2],
    build: p => revolve([[0, p[2]], [p[1], p[0]], [0, p[3]]], 22, 28) },
  { id: 'pile', name: 'Pile of cones', note: 'cones stacked on rings at heights tanh(a(k − m))', names: ['spacing a', 'offset m', 'radius'], x0: [0.5, 0, 1], lo: [0.15, -3, 0.5], hi: [1.6, 3, 1.4],
    build: p => { const prof = []; for (let k = -5; k <= 5; k++) { const t = p[0] * (k - p[1]); prof.push([p[2] / Math.cosh(t), p[2] * Math.tanh(t)]); } return revolve(prof, 22, 28); } },
  { id: 'drum', name: 'Drum (cylinder band)', note: 'a band between two parallel rings', names: ['radius', 'lower rim', 'upper rim'], x0: [0.85, -0.3, 0.3], lo: [0.2, -1.2, -1.2], hi: [1.3, 1.2, 1.2],
    build: p => revolve([[p[0], Math.min(p[1], p[2])], [p[0], Math.max(p[1], p[2])]], 16, 40) },
  { id: 'torus', name: 'Torus', note: 'a ring of circles about the polar axis', names: ['ring radius', 'tube radius', 'height'], x0: [0.6, 0.3, 0], lo: [0.2, 0.05, -1], hi: [1.2, 0.7, 1],
    build: p => { const prof = []; for (let i = 0; i <= 32; i++) { const t = 2 * Math.PI * i / 32; prof.push([Math.max(0, p[0] + p[1] * Math.cos(t)), p[2] + p[1] * Math.sin(t)]); } return revolve(prof, 20, 32, true); } },
  { id: 'mobius', name: 'Möbius band', note: 'a strip around the axis with one half-twist', names: ['ring radius', 'height', 'half-width', 'phase'], x0: [0.8, 0, 0.3, 0], lo: [0.2, -1, 0.05, -Math.PI], hi: [1.3, 1, 0.8, Math.PI],
    build: p => {
      const pts = [], wire = [], at = (th, s) => { const c = Math.cos(th), sn = Math.sin(th), h = (th - p[3]) / 2, w = s * p[2]; return [(p[0] + w * Math.cos(h)) * c, p[1] + w * Math.sin(h), (p[0] + w * Math.cos(h)) * sn]; };
      for (let i = 0; i < 72; i++) for (let j = 0; j < 9; j++) pts.push(...at(p[3] + 2 * Math.PI * i / 72, -1 + j / 4));
      for (let i = 0; i < 72; i++) { const a = p[3] + 2 * Math.PI * i / 72, b = p[3] + 2 * Math.PI * (i + 1) / 72; for (const s of [-1, 0, 1]) wire.push([at(a, s), at(b, s)]); if (i % 3 === 0) wire.push([at(a, -1), at(a, 1)]); }
      return { pts: new Float32Array(pts), wire };
    } },
  { id: 'burgers', name: 'Burgers vortex funnel', note: 'stream surface r²·|z| = c of the inward-spiral, axially stretched vortex', names: ['inflow plane height', 'stream constant c', 'outer radius', 'reach along the axis'], x0: [0, 0.08, 1, 1], lo: [-0.9, 0.004, 0.4, 0.3], hi: [0.9, 0.6, 1.4, 1.5],
    build: p => {
      const half = sgn => { const prof = [], rMin = Math.sqrt(p[1] / p[3]), rMax = Math.max(p[2], rMin * 1.05); for (let i = 0; i <= 18; i++) { const r = rMax * Math.pow(rMin / rMax, i / 18); prof.push([r, p[0] + sgn * p[1] / (r * r)]); } return revolve(prof, 12, 26); };
      return joinShapes(half(1), half(-1));
    } },
  { id: 'noperthedron', name: 'Noperthedron', note: 'Steininger–Yurkevich, 90 vertices, 152 faces', names: ['scale', 'turn about the axis'], x0: [1, 0], lo: [0.4, -Math.PI / 15], hi: [1.4, Math.PI / 15],
    build: p => {
      const N = noperthedron(), c = Math.cos(p[1]), s = Math.sin(p[1]), V = N.verts.map(v => [p[0] * (v[0] * c - v[2] * s), p[0] * v[1], p[0] * (v[0] * s + v[2] * c)]), pts = [];
      for (const [a, b, d] of N.tris) for (const w of [[1 / 3, 1 / 3, 1 / 3], [2 / 3, 1 / 6, 1 / 6], [1 / 6, 2 / 3, 1 / 6], [1 / 6, 1 / 6, 2 / 3]]) for (let q = 0; q < 3; q++) pts.push(w[0] * V[a][q] + w[1] * V[b][q] + w[2] * V[d][q]);
      return { pts: new Float32Array(pts), wire: N.edges.map(([a, b]) => [V[a], V[b]]) };
    } }
];

// The point cloud of a view: every drawn orbit point and the midpoint of every chord, thinned evenly to maxPts.
function ensembleCloud(orbits, tau, params, stride, maxPts) {
  const all = [];
  for (let idx = 0; idx < orbits.length; idx += stride) {
    const traj = orbits[idx], L = traj.length - tau;
    let prev = null;
    for (let t = 0; t < L; t++) {
      const e = embedPointOnHypersphere(traj[t], traj[t + tau], params);
      all.push(e.px, e.py, e.pz);
      if (prev) all.push((e.px + prev.px) / 2, (e.py + prev.py) / 2, (e.pz + prev.pz) / 2);
      prev = e;
    }
  }
  const n = all.length / 3, keep = Math.min(n, maxPts), out = new Float32Array(keep * 3);
  for (let i = 0; i < keep; i++) { const j = Math.floor(i * n / keep); out[i * 3] = all[j * 3]; out[i * 3 + 1] = all[j * 3 + 1]; out[i * 3 + 2] = all[j * 3 + 2]; }
  return out;
}
// Two-way mean gap (Chamfer distance): the mean distance from a cloud point to its nearest shape point,
// plus the mean distance from a shape point to its nearest cloud point.
function chamferGap(A, B) {
  const nA = A.length / 3, nB = B.length / 3, minA = new Float32Array(nA).fill(Infinity), minB = new Float32Array(nB).fill(Infinity);
  for (let i = 0; i < nA; i++) {
    const x = A[i * 3], y = A[i * 3 + 1], z = A[i * 3 + 2]; let best = Infinity;
    for (let j = 0; j < nB; j++) { const dx = B[j * 3] - x, dy = B[j * 3 + 1] - y, dz = B[j * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d < best) best = d; if (d < minB[j]) minB[j] = d; }
    minA[i] = best;
  }
  let a = 0, b = 0; for (let i = 0; i < nA; i++) a += Math.sqrt(minA[i]); for (let j = 0; j < nB; j++) b += Math.sqrt(minB[j]);
  return { toShape: a / nA, toCloud: b / nB, gap: a / nA + b / nB };
}
// Nelder–Mead downhill simplex, one evaluation per step so a caller can draw every improvement.
function* nelderMead(f, x0, lo, hi, maxEval) {
  const n = x0.length, clamp = x => x.map((v, i) => Math.min(hi[i], Math.max(lo[i], v)));
  let evals = 0; const F = x => { evals++; return f(x); };
  if (!n) { yield { x: [], fx: F([]), evals }; return; }
  let S = [clamp(x0)]; for (let i = 0; i < n; i++) { const v = x0.slice(); v[i] += 0.18 * (hi[i] - lo[i]) * (v[i] + 0.18 * (hi[i] - lo[i]) > hi[i] ? -1 : 1); S.push(clamp(v)); }
  let fs = []; for (const s of S) { fs.push(F(s)); yield { x: S[fs.indexOf(Math.min(...fs))], fx: Math.min(...fs), evals }; }
  while (evals < maxEval) {
    const order = fs.map((v, i) => i).sort((p, q) => fs[p] - fs[q]); S = order.map(i => S[i]); fs = order.map(i => fs[i]);
    if (fs[n] - fs[0] < 1e-5) break;
    const c = new Array(n).fill(0); for (let i = 0; i < n; i++) for (let q = 0; q < n; q++) c[q] += S[i][q] / n;
    const along = t => clamp(c.map((v, q) => v + t * (S[n][q] - v)));
    const xr = along(-1), fr = F(xr);
    if (fr < fs[0]) { const xe = along(-2), fe = F(xe); if (fe < fr) { S[n] = xe; fs[n] = fe; } else { S[n] = xr; fs[n] = fr; } }
    else if (fr < fs[n - 1]) { S[n] = xr; fs[n] = fr; }
    else {
      const xc = along(fr < fs[n] ? -0.5 : 0.5), fc = F(xc);
      if (fc < Math.min(fr, fs[n])) { S[n] = xc; fs[n] = fc; }
      else for (let i = 1; i <= n; i++) { S[i] = clamp(S[i].map((v, q) => S[0][q] + 0.5 * (v - S[0][q]))); fs[i] = F(S[i]); }
    }
    const b = fs.indexOf(Math.min(...fs)); yield { x: S[b], fx: fs[b], evals };
  }
}
// Starting values taken from the cloud, so each search begins near the data.
function shapeStart(shape, cloud) {
  const n = cloud.length / 3; let yMin = Infinity, yMax = -Infinity, rSum = 0, ySum = 0, rMax = 0, yAtMax = 0, RSum = 0;
  for (let i = 0; i < n; i++) { const y = cloud[i * 3 + 1], r = Math.hypot(cloud[i * 3], cloud[i * 3 + 2]); yMin = Math.min(yMin, y); yMax = Math.max(yMax, y); rSum += r; ySum += y; RSum += Math.hypot(r, y); if (r > rMax) { rMax = r; yAtMax = y; } }
  const x = shape.x0.slice();
  if (shape.id === 'sphere') x[0] = RSum / n;
  if (shape.id === 'top') { x[0] = yAtMax; x[1] = rMax; x[2] = yMax; x[3] = yMin; }
  if (shape.id === 'drum') { x[0] = rSum / n; x[1] = yMin; x[2] = yMax; }
  if (shape.id === 'torus') { x[0] = rSum / n; x[2] = ySum / n; }
  if (shape.id === 'mobius') { x[0] = rSum / n; x[1] = ySum / n; x[2] = Math.max(0.1, (yMax - yMin) / 2); }
  if (shape.id === 'burgers') { x[0] = yAtMax; x[2] = rMax; x[3] = Math.max(0.3, Math.max(yMax - yAtMax, yAtMax - yMin)); }
  if (shape.id === 'noperthedron' || shape.id === 'pile') x[shape.id === 'pile' ? 2 : 0] = RSum / n;
  return x.map((v, i) => Math.min(shape.hi[i], Math.max(shape.lo[i], v)));
}
// Fit every shape of the library to a cloud and rank them by their two-way mean gap.
function fitShapes(cloud, ctx, maxEval) {
  const out = [];
  for (const shape of SHAPE_LIBRARY) {
    let last = null;
    for (const step of nelderMead(p => chamferGap(cloud, shape.build(p, ctx).pts).gap, shapeStart(shape, cloud), shape.lo, shape.hi, maxEval)) last = step;
    out.push({ id: shape.id, name: shape.name, params: last.x, gap: last.fx, evals: last.evals });
  }
  return out.sort((a, b) => a.gap - b.gap);
}
// The parity ring nearest the equator at lag tau, and the share of windows that belong to it among the
// windows that have not yet reached the terminal cycle (x_{t+tau} > 4). The ring of j odd steps has
// log-ratio bound tau - j log2(3) (Shortcut) or (tau - j) - j log2(3) (Standard); the bound is smallest in
// size when halvings/triplings is close to log2(3), so the best lags come from its continued fraction:
// 3/2, 8/5, 19/12 give lags 3, 8, 19 under Shortcut and 5, 13, 31 under Standard.
function equatorRing(orbits, tau, rule) {
  const L3 = Math.log2(3), jMax = rule === 'shortcut' ? tau : Math.ceil(tau / 2);
  let j = 0, bound = Infinity;
  for (let k = 0; k <= jMax; k++) { const d = rule === 'shortcut' ? tau - k * L3 : (tau - k) - k * L3; if (Math.abs(d) < Math.abs(bound)) { bound = d; j = k; } }
  let total = 0, inClass = 0;
  for (const traj of orbits) for (let t = 0; t + tau < traj.length; t++) {
    if (traj[t + tau].x <= 4) continue;
    let odd = 0; for (let i = t; i < t + tau; i++) if (traj[i].x % 2) odd++;
    total++; if (odd === j) inClass++;
  }
  return { j, bound, share: total ? inClass / total : 0, total };
}
// Treasures: named configurations worth opening first. Each one is only a set of control values.
const TREASURES = [
  { id: 'merge', name: 'Twin merge · 237 ⋈ 325', note: 'Two seeds in one state (2, 10, 1656), leaving on different shells.',
    set: { proj: 's4', rule: 'shortcut', psi: 0.55, sigma: 0.42, omega: 2, delta: 0.11, tau: 1, N: 512, color: 'visit', t: 23, ribbon: true, ladder: true, base: true, iso: true, cam: [-0.52, 0.34] } },
  { id: 'top', name: 'Spinning top', note: 'Hopf view, Standard rule, lag 5: the bands close into two cones on a shared rim.',
    set: { proj: 'hopf', rule: 'standard', psi: 4.58, sigma: 1.02, omega: 2, delta: 0.24, tau: 5, N: 1024, color: 'visit', t: 24, ribbon: false, ladder: true, base: true, iso: false, cam: [-0.5, 0.22] } },
  { id: 'top13', name: 'Spinning top · lag 13', note: 'The next rim: 3⁵ ≈ 2⁸ puts the ring of five triplings and eight halvings almost on the equator.',
    set: { proj: 'hopf', rule: 'standard', psi: 4.58, sigma: 1.02, omega: 2, delta: 0.24, tau: 13, N: 1024, color: 'visit', t: 24, ribbon: false, ladder: true, base: true, iso: false, cam: [-0.5, 0.22] } },
  { id: 'pile', name: 'Pile of cones', note: 'Riemann sphere view: the x = 2ᵏ rings and the cones between them, tips closing on both poles.',
    set: { proj: 's2', rule: 'shortcut', psi: 0.55, sigma: 0.42, omega: 2, delta: 0.11, tau: 1, N: 512, color: 'altitude', t: 23, ribbon: false, ladder: true, base: true, iso: false, cam: [-0.52, 0.18] } },
  { id: 'drum', name: 'Parity drum', note: 'Hopf view, Shortcut rule: every window lies on or just below one of two parity rings.',
    set: { proj: 'hopf', rule: 'shortcut', psi: 0.55, sigma: 0.42, omega: 2, delta: 0.11, tau: 1, N: 512, color: 'visit', t: 23, ribbon: false, ladder: true, base: true, iso: false, cam: [-0.52, 0.34] } },
  { id: 'borealis', name: 'Borealis ribbons', note: 'The twin orbits as Möbius ribbons across wide shells, with the isochrone curtains of steps 0..7.',
    set: { proj: 's4', rule: 'shortcut', psi: 2.2, sigma: 0.42, omega: 3, delta: 0.28, tau: 2, N: 512, color: 'twin', t: 23, ribbon: true, ladder: false, base: false, iso: true, cam: [-0.2, 0.5] } },
  { id: 'nopert', name: 'Noperthedron ring lock', note: 'Hopf view with σ = artanh(0.403921) = 0.4283: parity ring 0 sits at the latitude of a Noperthedron vertex ring.',
    set: { proj: 'hopf', rule: 'shortcut', psi: 0.55, sigma: 0.42833, omega: 2, delta: 0, tau: 1, N: 512, color: 'visit', t: 23, ribbon: false, ladder: true, base: false, iso: false, cam: [-0.52, 0.3], show: 'noperthedron' } },
  { id: 'fan', name: 'Seed-meridian fan', note: 'Riemann sphere view: all seeds start on one meridian and split by parity, step by step.',
    set: { proj: 's2', rule: 'shortcut', psi: 0.55, sigma: 0.6, omega: 1, delta: 0.11, tau: 1, N: 1024, color: 'altitude', t: 3, ribbon: false, ladder: false, base: false, iso: true, cam: [0.4, 0.3] } }
];
/*MATH-END*/

// ============================================================================
// 2. STATE
// ============================================================================
const TWIN_A = 237, TWIN_B = 325;
const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const embedded = window.parent !== window;
if (embedded) document.documentElement.classList.add('ix-embedded');

const state = {
  projMode: 's4', rule: 'shortcut',
  psi: 0.55, sigma: 0.42, omega: 2.0, delta: 0.11, tau: 1,
  ensembleN: 512, colorMode: 'visit',
  twinStep: 23, twinMax: 26, twinDraw: 28, align: true,
  theme: 'paper', ribbon: true, swarm: true,
  shapes: { ladder: true, base: true, iso: true },
  autoSpin: !reduceMotion, playing: false, tHead: 23, hold: 0,
  yaw: -0.52, pitch: 0.34, zoom: 1.0, vYaw: 0, vPitch: 0, isDragging: false,
  rawOrbits: [], orbitA: [], orbitB: [], merge: { shared: [], split: null },
  muX: 4.5, maxLogX: 12, stats: null,
  geoDirty: true, needsRender: true, lastFrameTime: 0
};

const THEMES = {
  paper: {
    bg: '#ffffff', ink: '#18243a',
    v0: [40, 76, 173], v1: [224, 69, 127], a: [47, 143, 216], b: [238, 154, 18], m: [108, 70, 196],
    none: [148, 163, 184], mute: [148, 163, 184],
    lad: [74, 48, 140], base: [226, 92, 40], iso: [24, 36, 58], fit: [176, 104, 0],
    ramp: [[40, 76, 173], [108, 70, 196], [224, 69, 127], [238, 154, 18]],
    aFront: 0.30, aBack: 0.10, grid: 'rgba(100,116,139,0.22)', gridEq: 'rgba(40,76,173,0.30)',
    glass: ['rgba(255,255,255,0.90)', 'rgba(243,244,255,0.72)', 'rgba(224,231,255,0.58)'], rim: 'rgba(108,70,196,0.20)'
  }
};
const rgba = (c, a) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
const hex = c => '#' + c.map(v => v.toString(16).padStart(2, '0')).join('');

const $ = id => document.getElementById(id);
const canvas = $('hypersphereCanvas');
const ctx = canvas.getContext('2d');
const viewport = $('viewport');
const lab = $('rh-lab');
const tooltip = $('hoverTooltip');

function embedParams() {
  return { sigma: state.sigma, omega: state.omega, muX: state.muX, psi: state.psi, delta: state.delta, projMode: state.projMode };
}
const lagB = () => (state.align && state.merge.split) ? state.merge.split.tA - state.merge.split.tB : 0;
const idxB = t => Math.max(0, Math.min(state.orbitB.length - 1, t - lagB()));

// ============================================================================
// 3. DATA
// ============================================================================
function rebuildEnsembleData() {
  const maxSteps = state.rule === 'shortcut' ? 46 : 64;
  const orbits = [];
  let sumLogX = 0, countLogX = 0, maxLogX = 8;

  for (let n = 2; n <= state.ensembleN; n++) {
    const traj = computeRawOrbit(n, state.rule, maxSteps, -1);
    orbits.push(traj);
    for (let t = 0; t < traj.length; t++) {
      const s = traj[t];
      sumLogX += s.log2x;
      countLogX++;
      if (s.log2x > maxLogX) maxLogX = s.log2x;
    }
  }

  state.rawOrbits = orbits;
  state.muX = countLogX > 0 ? sumLogX / countLogX : 4.5;
  state.maxLogX = maxLogX;
  state.stats = ensembleStats(orbits);

  // Twin orbits carry visited-set snapshots for the whole window.
  state.orbitA = computeRawOrbit(TWIN_A, state.rule, maxSteps, Infinity);
  state.orbitB = computeRawOrbit(TWIN_B, state.rule, maxSteps, Infinity);
  state.merge = findTwinMerge(state.orbitA, state.orbitB);

  // Twin window: original 28 nodes / scrubber 0..26 under Shortcut; longer when
  // seed 237 needs more steps to land on 1 (Standard rule).
  const land = state.orbitA.findIndex(s => s.x === 1);
  const want = Math.max(28, (land < 0 ? 0 : land) + 4);
  state.twinDraw = Math.min(want, state.orbitA.length - 6);
  state.twinMax = state.twinDraw - 2;
  if (state.twinStep > state.twinMax) state.twinStep = state.twinMax;
  state.tHead = state.twinStep;
  $('sliderTwinStep').max = state.twinMax;
  $('sliderTwinStep').value = state.twinStep;
  $('twinMaxVal').textContent = state.twinMax;

  $('mergeCountVal').textContent = state.stats.mergeCount;
  $('baseEntropyBadge').textContent = `H = ${state.stats.hBase.toFixed(4)} bits`;
  $('fiberEntropyBadge').textContent = `H = ${state.stats.hFiber.toFixed(3)} bits`;
  state.geoDirty = true;
  updateTwinInspectorUI();
}

// ============================================================================
// 4. GEOMETRY CACHE (3D points depend on parameters, not on the camera)
// ============================================================================
const geo = { count: 0, pos: null, col: null, start: [], len: [], orbit: [], segs: 0, sx: null, sy: null, sz: null, pal: [], twins: [] };
const RAMP_BINS = 16, SUB = 8;

function buildPalette() {
  const T = THEMES[state.theme];
  if (state.colorMode === 'visit') return [T.v0, T.v1];
  if (state.colorMode === 'erdos') return [T.none, T.a, T.v0, T.b];
  if (state.colorMode === 'altitude') {
    const out = [];
    for (let i = 0; i < RAMP_BINS; i++) {
      const f = (i / (RAMP_BINS - 1)) * (T.ramp.length - 1);
      const k = Math.min(T.ramp.length - 2, Math.floor(f)), u = f - k;
      out.push(T.ramp[k].map((v, j) => Math.round(v + u * (T.ramp[k + 1][j] - v))));
    }
    return out;
  }
  return [T.mute];
}
function colorIndex(step) {
  if (state.colorMode === 'visit') return step.vBit;
  if (state.colorMode === 'altitude') {
    const f = Math.max(0, Math.min(1, step.log2x / Math.max(1, state.maxLogX)));
    return Math.min(RAMP_BINS - 1, Math.floor(f * RAMP_BINS));
  }
  if (state.colorMode === 'erdos') {
    const w = step.witness;
    return !w ? 0 : w.m === 1 ? 1 : w.m <= 3 ? 2 : 3;
  }
  return 0;
}

function buildTwin(orbit, colorKey) {
  const P = embedParams();
  const n = Math.max(0, Math.min(orbit.length - state.tau, state.twinDraw));
  const dir = new Float32Array(n * 3), sign = new Int8Array(n), embeds = [];
  for (let t = 0; t < n; t++) {
    const e = embedPointOnHypersphere(orbit[t], orbit[t + state.tau], P);
    const R = e.shellRadius || 1;
    dir[t * 3] = e.px / R; dir[t * 3 + 1] = e.py / R; dir[t * 3 + 2] = e.pz / R;
    sign[t] = orbit[t].vBit ? 1 : -1;
    embeds.push(e);
  }
  // Ribbon: centre line on the unit sphere, edge A = the orbit itself (shell 1 ± δ),
  // edge B = the opposite shell. Where v_t flips, the cross-section turns by π about
  // the track, carrying edge A across the gap: one half-twist per flip.
  const m = n > 1 ? (n - 1) * SUB + 1 : 0;
  const A = new Float32Array(m * 3), B = new Float32Array(m * 3);
  let flips = 0;
  const d = state.delta;
  for (let t = 0; t < n - 1; t++) {
    const ax = dir[t * 3], ay = dir[t * 3 + 1], az = dir[t * 3 + 2];
    const bx = dir[t * 3 + 3], by = dir[t * 3 + 4], bz = dir[t * 3 + 5];
    const flip = sign[t] !== sign[t + 1];
    if (flip) flips++;
    const last = t === n - 2 ? SUB : SUB - 1;
    for (let k = 0; k <= last; k++) {
      const u = k / SUB;
      let cx = ax + (bx - ax) * u, cy = ay + (by - ay) * u, cz = az + (bz - az) * u;
      const cl = Math.hypot(cx, cy, cz) || 1; cx /= cl; cy /= cl; cz /= cl;
      let rad = sign[t], lat = 0;
      if (flip) {
        const phi = Math.PI * (u * u * (3 - 2 * u));
        rad = sign[t] * Math.cos(phi); lat = Math.sin(phi);
      }
      // lateral unit vector n = c × tangent
      let tx = bx - ax, ty = by - ay, tz = bz - az;
      let nx = cy * tz - cz * ty, ny = cz * tx - cx * tz, nz = cx * ty - cy * tx;
      let nl = Math.hypot(nx, ny, nz);
      if (nl < 1e-9) { nx = cy * 0 - cz * 1; ny = cz * 0 - cx * 0; nz = cx * 1 - cy * 0; nl = Math.hypot(nx, ny, nz) || 1; }
      nx /= nl; ny /= nl; nz /= nl;
      const i = (t * SUB + k) * 3;
      A[i] = cx * (1 + d * rad) + nx * d * lat; A[i + 1] = cy * (1 + d * rad) + ny * d * lat; A[i + 2] = cz * (1 + d * rad) + nz * d * lat;
      B[i] = cx * (1 - d * rad) - nx * d * lat; B[i + 1] = cy * (1 - d * rad) - ny * d * lat; B[i + 2] = cz * (1 - d * rad) - nz * d * lat;
    }
  }
  return { orbit, colorKey, n, m, A, B, embeds, flips, sA: new Float32Array(m * 3), sB: new Float32Array(m * 3) };
}

function buildGeometry() {
  const P = embedParams();
  const stride = state.ensembleN <= 512 ? 2 : state.ensembleN <= 1024 ? 4 : 8;
  geo.start = []; geo.len = []; geo.orbit = [];
  let total = 0, segs = 0;
  for (let idx = 0; idx < state.rawOrbits.length; idx += stride) {
    const traj = state.rawOrbits[idx];
    if (traj[0].seed === TWIN_A || traj[0].seed === TWIN_B) continue; // drawn separately
    const L = traj.length - state.tau;
    if (L < 2) continue;
    geo.start.push(total); geo.len.push(L); geo.orbit.push(idx);
    total += L; segs += L - 1;
  }
  geo.count = total; geo.segs = segs;
  geo.pos = new Float32Array(total * 3);
  geo.col = new Uint8Array(total);
  geo.sx = new Float32Array(total); geo.sy = new Float32Array(total); geo.sz = new Float32Array(total);
  for (let o = 0; o < geo.orbit.length; o++) {
    const traj = state.rawOrbits[geo.orbit[o]], base = geo.start[o];
    for (let t = 0; t < geo.len[o]; t++) {
      const e = embedPointOnHypersphere(traj[t], traj[t + state.tau], P);
      const i = (base + t) * 3;
      geo.pos[i] = e.px; geo.pos[i + 1] = e.py; geo.pos[i + 2] = e.pz;
      geo.col[base + t] = colorIndex(traj[t]);
    }
  }
  geo.pal = buildPalette();
  geo.twins = [buildTwin(state.orbitA, 'a'), buildTwin(state.orbitB, 'b')];
  buildShapes();
  scheduleNeedles();
  if (fitPending) { const show = fitPending; fitPending = false; startShapeFit(show); }
  else if (fitRows || fitJob) clearFit('<p>The settings changed. Run the search again for this configuration.</p>');
  $('twistInfo').innerHTML =
    `Möbius ribbon half-twists (visit-bit flips, t = 0..${geo.twins[0].n - 1}): ` +
    `<b style="color:var(--a)">237 × ${geo.twins[0].flips}</b> · <b style="color:var(--b)">325 × ${geo.twins[1].flips}</b>`;
}

// ============================================================================
// 4b. SHAPE EXTRACTION
// Every shape is a level set or a time slice of the same map: states (log2 x, u, v)
// are pushed through embedPointOnHypersphere, never positioned by hand.
//  - Cone ladder (S², S⁴): rings x = 2^k and the straight rulings between them.
//    Halving x multiplies w by e^{-σ}, a Möbius dilation of the sphere fixing 0 and ∞,
//    so every cone is the image of its neighbour; dashed levels continue that
//    dilation past the range any orbit visits (x < 1 and x > max).
//  - Parity rings (Hopf): the Hopf height is tanh(σ(log2 x_t − log2 x_{t+τ})), so a
//    window with j odd steps sits on or just below the ring of height
//    tanh(σ(τ − j·log2 3)) (Shortcut) or tanh(σ((τ − j) − j·log2 3)) (Standard).
//  - Base band: the level sets of the terminal cycle's own states.
//  - Isochrones: all seeds 2..N at the same step s, joined in seed order inside each
//    branch (same parity and Recamán-direction history, same visit bit), s = 0..7.
// ============================================================================
const LOG2_3 = Math.log2(3), ISO_STEPS = 7;
let shapeObjs = [], shapeFills = [], shapeLabels = [];
const synth = (l, u, v) => ({ log2x: l, u, vBit: v || 0 });
const sup = k => String(k).replace(/[-0-9]/g, c => (c === '-' ? '⁻' : '⁰¹²³⁴⁵⁶⁷⁸⁹'[+c]));
function atRadius(e, R) { const k = R / (e.shellRadius || 1); return [e.px * k, e.py * k, e.pz * k]; }
function makeObj(list, style) {
  const m = list.length, segs = new Float32Array(m * 6);
  for (let i = 0; i < m; i++) { segs.set(list[i][0], i * 6); segs.set(list[i][1], i * 6 + 3); }
  return Object.assign({ segs, m, sx: new Float32Array(m * 2), sy: new Float32Array(m * 2), sz: new Float32Array(m * 2) }, style);
}
const loop = pts => pts.map((p, i) => [p, pts[(i + 1) % pts.length]]);

function buildShapes() {
  shapeObjs = []; shapeFills = []; shapeLabels = [];
  const P = embedParams(), T = THEMES[state.theme], tau = state.tau, mode = state.projMode;
  const M = 72, G = 24;
  const turn = i => (i / M) / state.omega;              // u whose phase is 2π·i/M
  const E = embedPointOnHypersphere, info = [];
  const ruleName = state.rule === 'shortcut' ? 'Shortcut' : 'Standard';

  // ---- cone ladder / parity rings ----
  if (state.shapes.ladder) {
    if (mode === 'hopf') {
      const jMax = state.rule === 'shortcut' ? tau : Math.ceil(tau / 2), hs = [];
      for (let j = 0; j <= jMax; j++) {
        const d = state.rule === 'shortcut' ? tau - j * LOG2_3 : (tau - j) - j * LOG2_3;
        const pts = [];
        for (let i = 0; i < M; i++) pts.push(atRadius(E(synth(10, turn(i)), synth(10 - d, 0), P), 1));
        shapeObjs.push(makeObj(loop(pts), { color: T.lad, alpha: 0.85, width: 1.4 }));
        shapeLabels.push({ ring: pts, text: `j=${j}`, color: T.lad });
        hs.push(Math.tanh(state.sigma * d).toFixed(2));
      }
      info.push(`<p><span class="k" style="color:${hex(T.lad)}">Parity rings.</span> Hopf height = tanh(σ·(log₂x<sub>t</sub> − log₂x<sub>t+τ</sub>)). ` +
        `A window with <b>j</b> odd steps lies on or just below ring j; all-even windows lie exactly on j=0. ` +
        `Heights (${ruleName}, τ=${tau}): <b class="mono">${hs.join(', ')}</b>.</p>`);
      const eq = equatorRing(state.rawOrbits, tau, state.rule);
      info.push(`<p><span class="k" style="color:${hex(T.lad)}">Rim.</span> The ring nearest the equator is <b>j=${eq.j}</b> at height <b class="mono">${Math.tanh(state.sigma * eq.bound).toFixed(3)}</b>; ` +
        `<b class="mono">${(100 * eq.share).toFixed(1)}%</b> of the windows still above the terminal cycle belong to it. Rims come closest to the equator at lags 3, 8, 19 (Shortcut) and 5, 13 (Standard), where a power of 3 is close to a power of 2.</p>`);
    } else {
      const K = Math.floor(state.maxLogX), kLo = -5, kHi = K + 5, rings = {}, tips = [];
      for (let k = kLo; k <= kHi; k++) {
        rings[k] = [];
        for (let i = 0; i < M; i++) rings[k].push(atRadius(E(synth(k, turn(i)), synth(k - tau, turn(i)), P), 1));
      }
      for (let k = kLo; k <= kHi; k++) {
        const real = k >= 0 && k <= K, list = loop(rings[k]);
        if (k < kHi) {
          for (let g = 0; g < G; g++) { const i = g * M / G; list.push([rings[k][i], rings[k + 1][i]]); }
          if (mode === 's2') {
            // Rings are latitude circles about the polar axis, so the ruled surface between
            // two neighbours is a cone frustum; extend it to its tip on the axis.
            const a = rings[k][0], b = rings[k + 1][0];
            const ra = Math.hypot(a[0], a[2]), rb = Math.hypot(b[0], b[2]);
            const [L, S, rL, rS, small] = ra >= rb ? [a, b, ra, rb, rings[k + 1]] : [b, a, rb, ra, rings[k]];
            if (rL - rS > 1e-4) {
              const tip = L[1] + (S[1] - L[1]) * rL / (rL - rS);
              if (Math.abs(tip) <= 1.5) {
                for (let g = 0; g < G; g++) list.push([small[g * M / G], [0, tip, 0]]);
                tips.push(tip);
              }
            }
          }
        }
        shapeObjs.push(makeObj(list, { color: T.lad, alpha: real ? 0.62 : 0.30, width: real ? 1.1 : 0.8, dash: !real }));
        if (real && mode === 's2') shapeLabels.push({ ring: rings[k], text: k === 0 ? 'x=1' : `2${sup(k)}`, color: T.lad });
      }
      if (mode === 's2') {
        info.push(`<p><span class="k" style="color:${hex(T.lad)}">Cone ladder.</span> Ring x = 2<sup>k</sup> sits at height tanh(σ(k − μ)), k = 0..${K} (dashed beyond). ` +
          `Halving x is the Möbius dilation w ↦ e<sup>−σ</sup>w, so each cone is the image of the next. ` +
          `<b>${tips.length}</b> cone tips in view; their gap to the pole shrinks towards a factor e<sup>−2σ</sup> = <b class="mono">${Math.exp(-2 * state.sigma).toFixed(3)}</b> per level.</p>`);
      } else {
        info.push(`<p><span class="k" style="color:${hex(T.lad)}">Cone ladder.</span> The x = 2<sup>k</sup> levels along the pure-halving chain ` +
          `(x<sub>t+τ</sub> = x<sub>t</sub>/2<sup>τ</sup>, equal phases), k = 0..${K} (dashed beyond), pushed through the S⁴ map with rulings between neighbours. ` +
          `The simultaneous dilation (w₁, w₂) ↦ e<sup>−σ</sup>(w₁, w₂) carries each level to the next.</p>`);
      }
    }
  }

  // ---- base band: level sets of the terminal cycle ----
  if (state.shapes.base) {
    const A = state.orbitA, pairs = new Map(), xs = new Set();
    for (let t = A.length - tau - 12; t < A.length - tau; t++) {
      pairs.set(A[t].x + '→' + A[t + tau].x, [A[t].log2x, A[t + tau].log2x]);
      xs.add(A[t].x);
    }
    const cyc = [...xs].sort((a, b) => a - b);
    if (mode === 's2') {
      const ringAt = (x, v) => { const pts = []; for (let i = 0; i < M; i++) { const e = E(synth(Math.log2(x), turn(i), v), synth(0, 0), P); pts.push([e.px, e.py, e.pz]); } return pts; };
      for (const v of [0, 1]) {
        const rs = cyc.map(x => ringAt(x, v));
        rs.forEach((r, i) => {
          shapeObjs.push(makeObj(loop(r), { color: T.base, alpha: 0.95, width: 1.7 }));
          if (v === 1) shapeLabels.push({ ring: r, text: `x=${cyc[i]}`, color: T.base });
        });
        const lo = rs[0], hi = rs[rs.length - 1], quads = new Float32Array(M * 12);
        for (let i = 0; i < M; i++) { const n = (i + 1) % M; quads.set(lo[i], i * 12); quads.set(lo[n], i * 12 + 3); quads.set(hi[n], i * 12 + 6); quads.set(hi[i], i * 12 + 9); }
        shapeFills.push({ quads, m: M, color: T.base, alpha: 0.13 });
      }
      info.push(`<p><span class="k" style="color:${hex(T.base)}">Base band.</span> Every orbit ends in the cycle {${cyc.join(', ')}}: the zone between heights ` +
        `<b class="mono">${Math.tanh(state.sigma * (Math.log2(cyc[0]) - state.muX)).toFixed(3)}</b> and <b class="mono">${Math.tanh(state.sigma * (Math.log2(cyc[cyc.length - 1]) - state.muX)).toFixed(3)}</b>, drawn on both shells.</p>`);
    } else if (mode === 'hopf') {
      const hs = [];
      for (const [name, [l1, l2]] of pairs) {
        const pts = [];
        for (let i = 0; i < M; i++) pts.push(atRadius(E(synth(l1, turn(i)), synth(l2, 0), P), 1));
        shapeObjs.push(makeObj(loop(pts), { color: T.base, alpha: 0.95, width: 1.7 }));
        shapeLabels.push({ ring: pts, text: name, color: T.base, low: true });
        hs.push(`${name}: ${Math.tanh(state.sigma * (l1 - l2)).toFixed(2)}`);
      }
      info.push(`<p><span class="k" style="color:${hex(T.base)}">Base band.</span> The terminal cycle {${cyc.join(', ')}} occupies the Hopf latitudes <b class="mono">${hs.join(' · ')}</b>.</p>`);
    } else {
      const W = 12;
      for (const [, [l1, l2]] of pairs) {
        const list = [];
        for (let a = 0; a < W; a++) {
          const c1 = [], c2 = [];
          for (let i = 0; i < M; i++) {
            c1.push(atRadius(E(synth(l1, (a / W) / state.omega), synth(l2, turn(i)), P), 1));
            c2.push(atRadius(E(synth(l1, turn(i)), synth(l2, (a / W) / state.omega), P), 1));
          }
          list.push(...loop(c1), ...loop(c2));
        }
        shapeObjs.push(makeObj(list, { color: T.base, alpha: 0.42, width: 0.9 }));
      }
      info.push(`<p><span class="k" style="color:${hex(T.base)}">Base band.</span> In ℂ² the terminal cycle {${cyc.join(', ')}} lives on <b>${pairs.size}</b> tori ` +
        `|w₁| = const, |w₂| = const (one per pair ${[...pairs.keys()].join(', ')}); each is drawn as its two families of phase circles.</p>`);
    }
  }

  // ---- isochrones ----
  if (state.shapes.iso) {
    // A point at step s depends on steps s..s+τ in the delay views, so a branch there
    // is fixed by the history through step s+τ−1; on S² only steps before s matter.
    const ext = mode === 's2' ? 0 : tau, counts = [];
    const tokens = state.rawOrbits.map(traj => traj.slice(0, ISO_STEPS + ext + 1).map(st => (st.x % 2) + (st.dir > 0 ? 'u' : 'd')));
    for (let s = 0; s <= ISO_STEPS; s++) {
      const groups = new Map();
      state.rawOrbits.forEach((traj, i) => {
        if (s + tau >= traj.length) return;
        const gk = tokens[i].slice(0, s + ext).join('') + '|' + traj[s].vBit;
        let g = groups.get(gk); if (!g) { g = []; groups.set(gk, g); }
        const e = E(traj[s], traj[s + tau], P);
        g.push([e.px, e.py, e.pz]);
      });
      const list = [];
      for (const g of groups.values()) for (let i = 0; i + 1 < g.length; i++) list.push([g[i], g[i + 1]]);
      counts.push(groups.size);
      shapeObjs.push(makeObj(list, { color: T.iso, alpha: 0.62 - 0.06 * s, width: 0.9, step: s }));
    }
    info.push(`<p><span class="k" style="color:${hex(T.iso)}">Isochrones.</span> All seeds 2..${state.ensembleN} at one step, joined in seed order inside each branch ` +
      (mode === 's2'
        ? `(same parity and Recamán-direction history, same visit bit). Step 0 is a single arc at u = 0; `
        : `(same parity and Recamán-direction history through step s+τ−1, same visit bit); `) +
      `branch counts for steps 0..${ISO_STEPS}: <b class="mono">${counts.join(' · ')}</b>. The step equal to t is drawn bold.</p>`);
  }
  $('shapeInfo').innerHTML = info.join('') || '<p>All shape overlays are off.</p>';
}

function drawShapes() {
  for (const f of shapeFills) {
    for (let i = 0; i < f.m; i++) {
      const q = f.quads, o = i * 12;
      const a = project(q[o], q[o + 1], q[o + 2]), b = project(q[o + 3], q[o + 4], q[o + 5]);
      const c = project(q[o + 6], q[o + 7], q[o + 8]), d = project(q[o + 9], q[o + 10], q[o + 11]);
      ctx.fillStyle = rgba(f.color, f.alpha * ((a.z + c.z) * 0.5 < 0.15 ? 1 : 0.35));
      ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.lineTo(c.sx, c.sy); ctx.lineTo(d.sx, d.sy); ctx.closePath(); ctx.fill();
    }
  }
  for (const o of shapeObjs.concat(fitObjs)) {
    projectArray(o.segs, o.m * 2, o.sx, o.sy, o.sz);
    const bold = o.step !== undefined && o.step === state.twinStep;
    ctx.lineWidth = bold ? 2 : o.width;
    ctx.setLineDash(o.dash ? [3, 3] : []);
    for (const front of [false, true]) {
      ctx.strokeStyle = rgba(o.color, (bold ? 1 : o.alpha) * (front ? 1 : 0.3));
      let n = 0;
      ctx.beginPath();
      for (let i = 0; i < o.m; i++) {
        const a = i * 2;
        if (((o.sz[a] + o.sz[a + 1]) * 0.5 < 0.15) !== front) continue;
        ctx.moveTo(o.sx[a], o.sy[a]); ctx.lineTo(o.sx[a + 1], o.sy[a + 1]);
        if (++n === 48) { ctx.stroke(); ctx.beginPath(); n = 0; }
      }
      if (n) ctx.stroke();
    }
  }
  ctx.setLineDash([]);
  // Ring labels sit at each ring's nearest point to the viewer (or lowest on screen)
  ctx.font = '600 9px ui-monospace, monospace';
  for (const l of shapeLabels) {
    let best = null;
    for (let i = 0; i < l.ring.length; i += 2) {
      const p = project(l.ring[i][0], l.ring[i][1], l.ring[i][2]);
      if (!best || (l.low ? (p.z < 0.15 && p.sx < best.sx) : p.z < best.z)) best = p;
    }
    if (best && best.z < 0.15) { ctx.fillStyle = hex(l.color); ctx.fillText(l.text, best.sx + 4, best.sy - 3); }
  }
}

// ============================================================================
// 5. RENDERER
// ============================================================================
let cam = { cY: 1, sY: 0, cP: 1, sP: 0, R: 100, cx: 0, cy: 0 };
const FOV = 3.6;
function setCamera(width, height) {
  cam = {
    cY: Math.cos(state.yaw), sY: Math.sin(state.yaw), cP: Math.cos(state.pitch), sP: Math.sin(state.pitch),
    R: Math.min(width, height) * 0.315 * state.zoom, cx: width * 0.5, cy: height * 0.47
  };
}
// Same camera model as the supplied page: yaw about Y, pitch about X, perspective fov/(fov+z).
function project(x, y, z) {
  const x1 = x * cam.cY - z * cam.sY, z1 = x * cam.sY + z * cam.cY;
  const y2 = y * cam.cP - z1 * cam.sP, z2 = y * cam.sP + z1 * cam.cP;
  const p = FOV / (FOV + z2);
  return { sx: cam.cx + x1 * cam.R * p, sy: cam.cy - y2 * cam.R * p, z: z2 };
}
function projectArray(src, n, ox, oy, oz) {
  const { cY, sY, cP, sP, R, cx, cy } = cam;
  for (let i = 0; i < n; i++) {
    const x = src[i * 3], y = src[i * 3 + 1], z = src[i * 3 + 2];
    const x1 = x * cY - z * sY, z1 = x * sY + z * cY;
    const y2 = y * cP - z1 * sP, z2 = y * sP + z1 * cP;
    const p = FOV / (FOV + z2);
    ox[i] = cx + x1 * R * p; oy[i] = cy - y2 * R * p; oz[i] = z2;
  }
}

function resizeCanvas() {
  const rect = viewport.getBoundingClientRect();
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.max(1, Math.floor(rect.width * dpr));
  canvas.height = Math.max(1, Math.floor(rect.height * dpr));
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  state.needsRender = true;
}

// One stroke per run of equal colour inside an orbit; plain alpha blending, so
// overlapping bands build up density.
function drawBands(front) {
  const T = THEMES[state.theme];
  const mute = state.colorMode === 'twin' ? 0.5 : 1;
  const alpha = (front ? T.aFront : T.aBack) * mute;
  const styles = geo.pal.map(c => rgba(c, alpha));
  ctx.lineWidth = front ? 1.25 : 0.75;
  const { sx, sy, sz, col } = geo;
  for (let o = 0; o < geo.start.length; o++) {
    const end = geo.start[o] + geo.len[o] - 1;
    let i = geo.start[o];
    while (i < end) {
      if ((sz[i] < 0.15) !== front) { i++; continue; } // same front test as the original
      const k = col[i];
      ctx.strokeStyle = styles[k];
      ctx.beginPath();
      ctx.moveTo(sx[i], sy[i]);
      while (i < end && col[i] === k && (sz[i] < 0.15) === front) { ctx.lineTo(sx[i + 1], sy[i + 1]); i++; }
      ctx.stroke();
    }
  }
}

function drawGlassAndGraticule() {
  const T = THEMES[state.theme];
  const c = project(0, 0, 0), baseR = cam.R, outer = baseR * (1 + state.delta);

  const grad = ctx.createRadialGradient(c.sx - baseR * 0.28, c.sy - baseR * 0.28, baseR * 0.08, c.sx, c.sy, outer);
  grad.addColorStop(0, T.glass[0]); grad.addColorStop(0.65, T.glass[1]); grad.addColorStop(1, T.glass[2]);
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(c.sx, c.sy, outer, 0, Math.PI * 2); ctx.fill();

  // Inner (v_t = 0) and outer (v_t = 1) Z_2 shell silhouettes
  if (state.delta > 0.005) {
    ctx.save(); ctx.setLineDash([4, 4]); ctx.lineWidth = 1.1;
    ctx.strokeStyle = rgba(T.v0, 0.30);
    ctx.beginPath(); ctx.arc(c.sx, c.sy, baseR * (1 - state.delta), 0, Math.PI * 2); ctx.stroke();
    ctx.strokeStyle = rgba(T.v1, 0.30);
    ctx.beginPath(); ctx.arc(c.sx, c.sy, outer, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  } else {
    ctx.strokeStyle = T.rim; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(c.sx, c.sy, baseR, 0, Math.PI * 2); ctx.stroke();
  }

  // Latitude circles and meridians of the display sphere
  const segs = 64;
  for (const yLat of [-0.75, -0.4, 0, 0.4, 0.75]) {
    const ringR = Math.sqrt(Math.max(0, 1 - yLat * yLat));
    ctx.strokeStyle = yLat === 0 ? T.gridEq : T.grid;
    ctx.lineWidth = yLat === 0 ? 1.2 : 0.85;
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const a = (i / segs) * Math.PI * 2;
      const p = project(ringR * Math.cos(a), yLat, ringR * Math.sin(a));
      if (i === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy);
    }
    ctx.stroke();
  }
  ctx.strokeStyle = T.grid; ctx.lineWidth = 0.85;
  for (let m = 0; m < 6; m++) {
    const phi = (m / 6) * Math.PI;
    ctx.beginPath();
    for (let i = 0; i <= segs; i++) {
      const th = (i / segs) * Math.PI * 2;
      const p = project(Math.cos(th) * Math.cos(phi), Math.sin(th), Math.cos(th) * Math.sin(phi));
      if (i === 0) ctx.moveTo(p.sx, p.sy); else ctx.lineTo(p.sx, p.sy);
    }
    ctx.stroke();
  }

  // Polar axis with North Pole (∞) / South Pole (0) markers
  const north = project(0, 1 + state.delta + 0.08, 0), south = project(0, -(1 + state.delta + 0.08), 0);
  ctx.save(); ctx.setLineDash([3, 3]); ctx.strokeStyle = T.grid; ctx.lineWidth = 1;
  ctx.beginPath(); ctx.moveTo(south.sx, south.sy); ctx.lineTo(north.sx, north.sy); ctx.stroke(); ctx.restore();
  ctx.font = '700 10px ui-monospace, monospace';
  ctx.fillStyle = hex(T.v1); ctx.beginPath(); ctx.arc(north.sx, north.sy, 3.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = T.ink; ctx.fillText('North Pole (∞)', north.sx + 7, north.sy + 3);
  ctx.fillStyle = hex(T.a); ctx.beginPath(); ctx.arc(south.sx, south.sy, 3.8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = T.ink; ctx.fillText('South Pole (0)', south.sx + 7, south.sy + 3);
}

// Every drawn seed's position at the orbit clock tHead (linear along its band).
function drawSwarm() {
  const T = THEMES[state.theme];
  const tf = Math.max(0, state.tHead), t0 = Math.floor(tf), u = tf - t0;
  const { sx, sy, sz, col } = geo;
  for (let k = 0; k < geo.pal.length; k++) {
    ctx.fillStyle = rgba(state.colorMode === 'twin' ? T.m : geo.pal[k], 0.85);
    ctx.beginPath();
    for (let o = 0; o < geo.start.length; o++) {
      if (t0 >= geo.len[o] - 1) continue;
      const i = geo.start[o] + t0;
      if (col[i] !== k) continue;
      const z = sz[i] + (sz[i + 1] - sz[i]) * u;
      if (z >= 0.15) continue;
      const x = sx[i] + (sx[i + 1] - sx[i]) * u, y = sy[i] + (sy[i + 1] - sy[i]) * u;
      ctx.moveTo(x + 1.7, y); ctx.arc(x, y, 1.7, 0, Math.PI * 2);
    }
    ctx.fill();
  }
}

function drawTwin(tw, selected) {
  const T = THEMES[state.theme], C = T[tw.colorKey];
  if (tw.n < 2) return [];
  projectArray(tw.A, tw.m, tw.sA, tw.sA.subarray(tw.m), tw.sA.subarray(tw.m * 2));
  projectArray(tw.B, tw.m, tw.sB, tw.sB.subarray(tw.m), tw.sB.subarray(tw.m * 2));
  const ax = tw.sA, ay = tw.sA.subarray(tw.m), az = tw.sA.subarray(tw.m * 2);
  const bx = tw.sB, by = tw.sB.subarray(tw.m), bz = tw.sB.subarray(tw.m * 2);
  const fade = z => (z < 0.15 ? 1 : 0.32);

  if (state.ribbon && state.delta > 0.005) {
    for (let i = 0; i < tw.m - 1; i++) {
      const f = fade((az[i] + bz[i]) * 0.5);
      ctx.fillStyle = rgba(C, 0.12 * f);
      ctx.beginPath();
      ctx.moveTo(ax[i], ay[i]); ctx.lineTo(ax[i + 1], ay[i + 1]);
      ctx.lineTo(bx[i + 1], by[i + 1]); ctx.lineTo(bx[i], by[i]);
      ctx.closePath(); ctx.fill();
    }
    ctx.lineWidth = 0.9;
    for (let i = 0; i < tw.m - 1; i++) {
      ctx.strokeStyle = rgba(C, 0.45 * fade(bz[i]));
      ctx.beginPath(); ctx.moveTo(bx[i], by[i]); ctx.lineTo(bx[i + 1], by[i + 1]); ctx.stroke();
    }
  }

  // Track: edge A of the ribbon, or straight chords between nodes when the ribbon is off.
  ctx.save();
  ctx.lineWidth = 2.6; ctx.lineCap = 'round';
  ctx.shadowColor = rgba(C, 0.45); ctx.shadowBlur = 5;
  const step = (state.ribbon && state.delta > 0.005) ? 1 : SUB;
  for (let i = 0; i + step < tw.m; i += step) {
    ctx.strokeStyle = rgba(C, fade(az[i]));
    ctx.beginPath(); ctx.moveTo(ax[i], ay[i]); ctx.lineTo(ax[i + step], ay[i + step]); ctx.stroke();
  }
  ctx.restore();

  const nodes = [];
  for (let t = 0; t < tw.n; t++) {
    const i = t * SUB, sel = t === selected;
    nodes.push({ sx: ax[i], sy: ay[i], step: tw.orbit[t], embed: tw.embeds[t] });
    ctx.fillStyle = sel ? '#ffffff' : rgba(C, fade(az[i]));
    ctx.strokeStyle = hex(C); ctx.lineWidth = 2.8;
    ctx.beginPath(); ctx.arc(ax[i], ay[i], sel ? 5.6 : 2.7, 0, Math.PI * 2); ctx.fill();
    if (sel) ctx.stroke();
  }
  return nodes;
}

let hoverNodes = [];
function renderFrame() {
  const width = viewport.clientWidth, height = viewport.clientHeight;
  if (!width || !height) return;
  const T = THEMES[state.theme];
  setCamera(width, height);

  ctx.fillStyle = T.bg; ctx.fillRect(0, 0, width, height);

  projectArray(geo.pos, geo.count, geo.sx, geo.sy, geo.sz);

  drawBands(false);                         // far hemisphere, behind the glass
  drawGlassAndGraticule();
  drawBands(true);                          // near hemisphere
  drawShapes();                             // extracted level sets and isochrones
  if (state.swarm) drawSwarm();

  const tA = state.twinStep, tB = idxB(tA);
  const nodesA = drawTwin(geo.twins[0], tA);
  const nodesB = drawTwin(geo.twins[1], tB);

  // Bridge between the two twin states being compared
  const a = nodesA[Math.min(tA, nodesA.length - 1)], b = nodesB[Math.min(tB, nodesB.length - 1)];
  if (a && b) {
    ctx.save(); ctx.setLineDash([4, 3]); ctx.strokeStyle = hex(T.m); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(a.sx, a.sy); ctx.lineTo(b.sx, b.sy); ctx.stroke(); ctx.restore();
    ctx.font = '700 10px ui-monospace, monospace';
    [[a, `237 (v=${a.step.vBit})`, T.a, -6], [b, `325 (v=${b.step.vBit})`, T.b, 14]].forEach(([pt, label, col, dy]) => {
      ctx.fillStyle = rgba(T.m, 0.18);
      ctx.beginPath(); ctx.arc(pt.sx, pt.sy, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = hex(col); ctx.fillText(label, pt.sx + 9, pt.sy + dy);
    });
  }

  // Hover targets: twin nodes first, then a thinned set of near-side ensemble nodes
  hoverNodes = nodesA.concat(nodesB);
  for (let o = 0; o < geo.start.length; o += 2) {
    const base = geo.start[o], traj = state.rawOrbits[geo.orbit[o]];
    for (let t = 0; t < geo.len[o] - 1; t += 2) {
      if (geo.sz[base + t] < 0.15) hoverNodes.push({ sx: geo.sx[base + t], sy: geo.sy[base + t], step: traj[t], traj });
    }
  }
  $('hudPoints').textContent = (geo.segs + geo.twins[0].n + geo.twins[1].n).toLocaleString();
}

// ============================================================================
// 6. SIDEBAR
// ============================================================================
function updateLegend() {
  const T = THEMES[state.theme];
  const it = (c, label) => `<span class="it"><span class="dot" style="background:${hex(c)}"></span><span>${label}</span></span>`;
  let html = '';
  if (state.colorMode === 'visit') {
    html = it(T.v0, 'v<sub>t</sub>=0 Inner Shell (New)') + it(T.v1, 'v<sub>t</sub>=1 Outer Shell (Visited)');
  } else if (state.colorMode === 'altitude') {
    html = `<span class="it"><span>log₂x<sub>t</sub> = 0</span><span class="ramp" style="background:linear-gradient(90deg,${T.ramp.map(hex).join(',')})"></span><span>${state.maxLogX.toFixed(1)}</span></span>`;
  } else if (state.colorMode === 'erdos') {
    html = it(T.a, 'gate m = 1') + it(T.v0, 'm ≤ 3') + it(T.b, 'm > 3') + it(T.none, 'no hit, m ≤ 48');
  } else {
    html = it(T.mute, 'Ensemble (muted)');
  }
  const hopf = state.projMode === 'hopf';
  $('btnLadder').textContent = hopf ? 'Parity rings' : 'Cones';
  let sh = '';
  if (state.shapes.ladder) sh += it(T.lad, hopf ? 'Parity rings' : 'x = 2<sup>k</sup> cone ladder');
  if (state.shapes.base) sh += it(T.base, 'Terminal-cycle base band');
  if (state.shapes.iso) sh += it(T.iso, 'Isochrones (steps 0..7)');
  $('legendContent').innerHTML = html + it(T.a, 'Seed 237') + it(T.b, 'Seed 325') + sh;
}

function updateTwinInspectorUI() {
  const t = state.twinStep, j = idxB(t), lag = lagB();
  $('twinStepVal').textContent = t;
  const sA = state.orbitA[t] || state.orbitA[0], sB = state.orbitB[j] || state.orbitB[0];
  const fA = state.orbitA[Math.min(t + state.tau, state.orbitA.length - 1)];
  const eA = embedPointOnHypersphere(sA, fA, embedParams());
  $('hdA').textContent = `@ t=${t}`; $('hdB').textContent = `@ t=${j}`;
  $('btnAlign').classList.toggle('on', state.align);
  $('btnAlign').textContent = state.merge.split ? (state.align ? `325 at t − ${state.merge.split.tA - state.merge.split.tB}` : 'Same clock') : 'Same clock';

  const isMerge = sA.x === sB.x && sA.r === sB.r && sA.B === sB.B && sA.dir !== sB.dir;
  const banner = $('mergeBanner'), sp = state.merge.split;
  const shell = s => s.vBit ? `<b class="o mono">v=1 → r=${s.nextR}</b> (Outer Shell)` : `<b class="i mono">v=0 → r=${s.nextR}</b> (Inner Shell)`;
  banner.classList.toggle('hit', isMerge);
  if (isMerge) {
    banner.innerHTML = `<b class="m">EXACT MERGE:</b> seed 237 at <span class="mono">t=${t}</span> and seed 325 at <span class="mono">t=${j}</span> both hit ` +
      `<b class="mono">x=${sA.x}, r=${sA.r}, B=${sA.B}</b> &amp; test <b class="mono">c=${sA.candidate}</b>. ` +
      `Seed 237 has ${shell(sA)}; Seed 325 has ${shell(sB)}.`;
  } else if (sp) {
    const m = state.orbitA[sp.tA];
    banner.innerHTML = `Step <b class="mono">t=${t}</b>. Under the ${state.rule === 'shortcut' ? 'Shortcut' : 'Standard'} rule, seed 237 at <span class="mono">t=${sp.tA}</span> and seed 325 at <span class="mono">t=${sp.tB}</span> ` +
      `reach the identical <span class="mono">(x, r, B) = (${m.x}, ${m.r}, ${m.B})</span>, then split shells` +
      (state.align ? '.' : ' — switch Align on to compare them there.');
  } else {
    banner.innerHTML = `Step <b class="mono">t=${t}</b>. Seeds 237 and 325 share no <span class="mono">(x, r, B)</span> state with opposite directions in this window under the ${state.rule === 'shortcut' ? 'Shortcut' : 'Standard'} rule.`;
  }

  const rows = [
    { k: 'Collatz x_t', a: sA.x, b: sB.x, eq: sA.x === sB.x },
    { k: 'Recamán r_t', a: sA.r, b: sB.r, eq: sA.r === sB.r },
    { k: 'Budget B_t', a: sA.B, b: sB.B, eq: sA.B === sB.B },
    { k: 'Norm u_t', a: sA.u.toFixed(4), b: sB.u.toFixed(4), eq: Math.abs(sA.u - sB.u) < 1e-6 },
    { k: 'Visit Bit v_t', a: `${sA.vBit} (${sA.vBit ? 'Outer' : 'Inner'})`, b: `${sB.vBit} (${sB.vBit ? 'Outer' : 'Inner'})`, diff: sA.vBit !== sB.vBit },
    { k: 'Next r_{t+1}', a: `${sA.nextR} (${sA.dir > 0 ? '+x' : '−x'})`, b: `${sB.nextR} (${sB.dir > 0 ? '+x' : '−x'})`, diff: sA.dir !== sB.dir }
  ];
  $('twinTableBody').innerHTML = rows.map(r =>
    `<tr class="${r.diff ? 'df' : (r.eq ? 'eq' : '')}"><td>${r.k}</td><td>${r.a}</td><td>${r.b}</td></tr>`).join('');

  // Visited-set strips: 19 cells, window placed so seed 237's candidate is in view
  const start = Math.max(0, sA.candidate - 9);
  $('stripRange').textContent = `${start}..${start + 18}`;
  $('twinCandVal').textContent = sA.candidate === sB.candidate ? `cand c = ${sA.candidate}` : `c₂₃₇ = ${sA.candidate} · c₃₂₅ = ${sB.candidate}`;
  renderBitstrip('strip237', sA.visitedSnapshot, sA.candidate, 'var(--a)', start);
  renderBitstrip('strip325', sB.visitedSnapshot, sB.candidate, 'var(--b)', start);

  const norm = eA.X1 ** 2 + eA.X2 ** 2 + eA.X3 ** 2 + eA.X4 ** 2 + eA.X5 ** 2;
  $('normCheckVal').textContent = norm.toFixed(3);
  $('s4ReadoutBox').innerHTML =
    `<div style="display:flex;justify-content:space-between;color:var(--mut)"><span>Seed 237 @ t=${t}:</span><span>||w||² = <b style="color:var(--ink)">${eA.normSqTotal.toFixed(3)}</b></span></div>` +
    `<div class="x">X = (${[eA.X1, eA.X2, eA.X3, eA.X4, eA.X5].map(v => v.toFixed(2)).join(', ')})</div>`;
}

function renderBitstrip(elId, visitedSet, cand, color, start) {
  let html = '';
  for (let i = start; i <= start + 18; i++) {
    const has = visitedSet ? visitedSet.has(i) : false;
    const cls = 'cell' + (has ? ' has' : '') + (i === cand ? ' cand' : '');
    html += `<div class="${cls}"${has ? ` style="background:${color}"` : ''}>${i}</div>`;
  }
  $(elId).innerHTML = html;
}

function showTooltip(node, mx, my, rect) {
  const s = node.step;
  const orbit = node.traj || (s.seed === TWIN_A ? state.orbitA : state.orbitB);
  const em = node.embed || embedPointOnHypersphere(s, orbit[Math.min(s.t + state.tau, orbit.length - 1)], embedParams());
  const w = s.witness;
  const wStr = w
    ? `4/${s.seed} = 1/${w.a} + 1/${w.b} + 1/${w.c} (m=${w.m})${verifyWitness(s.seed, w) ? ' ✓' : ' ✗ fails exact check'}`
    : `4/${s.seed}: no a = n·m gate hit for m ≤ 48`;
  const c = (re, im) => `${re.toFixed(2)}${im >= 0 ? '+' : ''}${im.toFixed(2)}i`;
  tooltip.style.display = 'block';
  tooltip.style.left = `${Math.min(rect.width - 300, Math.max(12, mx + 14))}px`;
  tooltip.style.top = `${Math.max(12, my - 20)}px`;
  tooltip.innerHTML =
    `<div class="hd"><b>Seed n=${s.seed} • step t=${s.t}</b>` +
    `<span class="tag mono" style="background:${s.vBit ? 'rgba(255,79,163,.25)' : 'rgba(56,189,248,.25)'};color:${s.vBit ? '#f9a8d4' : '#7dd3fc'}">v_t=${s.vBit} (${s.vBit ? 'Outer' : 'Inner'})</span></div>` +
    `<div class="ln mono"><div>x_t=${s.x}, r_t=${s.r}, B_t=${s.B}, u_t=${s.u.toFixed(4)}</div>` +
    `<div style="color:#bae6fd">w₁=${c(em.reW1, em.imW1)}, w₂=${c(em.reW2, em.imW2)}</div>` +
    `<div style="color:#cbd5e1">S⁴=(${[em.X1, em.X2, em.X3, em.X4, em.X5].map(v => v.toFixed(2)).join(', ')})</div>` +
    `<div class="es">${wStr}</div></div>`;
}
function hoverAt(clientX, clientY, radius) {
  const rect = canvas.getBoundingClientRect();
  const mx = clientX - rect.left, my = clientY - rect.top;
  let nearest = null, best = radius;
  for (const node of hoverNodes) {
    const d = Math.hypot(node.sx - mx, node.sy - my);
    if (d < best) { best = d; nearest = node; }
  }
  if (nearest) showTooltip(nearest, mx, my, rect); else tooltip.style.display = 'none';
}

// ============================================================================
// 6b. NEEDLE FIELD CARD (Neon's Kakeya reading), measured in slices so the sphere keeps turning
// ============================================================================
let needleJob = null, needleTimer = 0;
function scheduleNeedles() {
  needleJob = null; clearTimeout(needleTimer);
  $('needleStatus').textContent = 'measuring…';
  needleTimer = setTimeout(() => {
    const field = needleDirections(state.rawOrbits, state.tau, embedParams());
    needleJob = { field, phase: 0, i: 0, gS2: new Float64Array(field.M), gRP2: new Float64Array(field.M), grid: needleGrid(field.both, field.M) };
    wake();
  }, 450);
}
function stepNeedles() {
  const job = needleJob; if (!job) return;
  const t0 = performance.now(), M = job.field.M;
  while (performance.now() - t0 < 7) {
    const to = Math.min(M, job.i + 400);
    needleGaps(job.grid, job.field.both, job.i, to, job.phase === 0 ? job.gS2 : job.gRP2);
    job.i = to;
    if (job.i >= M) {
      if (job.phase === 0) { job.phase = 1; job.i = 0; job.grid = needleGrid(job.field.both, M * 2); }
      else { needleJob = null; showNeedles(needleSummary(job.field, job.gS2, job.gRP2)); return; }
    }
  }
  $('needleStatus').textContent = 'measuring… ' + Math.round(50 * (job.phase + job.i / Math.max(1, M))) + '%';
}
function showNeedles(r) {
  const T = THEMES[state.theme], cv = $('needleMap'), g = cv.getContext('2d');
  const cw = cv.width / 50, ch = cv.height / 20;
  let top = 1; for (const b of r.bins) if (b > top) top = b;
  g.clearRect(0, 0, cv.width, cv.height);
  for (let zb = 0; zb < 20; zb++) for (let pb = 0; pb < 50; pb++) {
    const n = r.bins[zb * 50 + pb];
    g.fillStyle = n ? rgba(T.v0, 0.18 + 0.82 * Math.log(1 + n) / Math.log(1 + top)) : rgba(T.v1, 0.55);
    g.fillRect(pb * cw + 0.5, (19 - zb) * ch + 0.5, cw - 1, ch - 1);
  }
  $('needleStatus').textContent = `${r.unique.toLocaleString()} needles`;
  let twins = '';
  const sp = state.merge.split, tw = geo.twins;
  if (sp && sp.tA >= 1 && sp.tB >= 1 && tw.length === 2 && sp.tA + 1 < tw[0].n && sp.tB + 1 < tw[1].n) {
    const a = tw[0].embeds, b = tw[1].embeds;
    twins = `<p><span class="k" style="color:${hex(T.m)}">At the twin merge.</span> The two incoming needles meet at <b class="mono">${needleAngle(a[sp.tA - 1], a[sp.tA], b[sp.tB - 1], b[sp.tB]).toFixed(2)}°</b>; ` +
      `the two outgoing needles differ by <b class="mono">${needleAngle(a[sp.tA], a[sp.tA + 1], b[sp.tB], b[sp.tB + 1]).toFixed(2)}°</b>.</p>`;
  }
  $('needleInfo').innerHTML =
    `<p><b class="mono">${r.unique.toLocaleString()}</b> distinct directions from <b class="mono">${r.segments.toLocaleString()}</b> steps (seeds 2..${state.ensembleN}). ` +
    `Mean gap to the nearest needle: <b class="mono">${r.meanS2.toFixed(3)}°</b>, against <b class="mono">${r.isoS2.toFixed(3)}°</b> for the same number scattered uniformly: ratio <b class="mono">${r.ratio.toFixed(3)}</b>. ` +
    `With d and −d identified (ℝℙ²): <b class="mono">${r.meanRP2.toFixed(3)}°</b> against <b class="mono">${r.isoRP2.toFixed(3)}°</b>.</p>` +
    `<p>Empty cells of the direction sphere: <b class="mono">${(r.emptyFraction * 100).toFixed(1)}%</b> of 1,000 equal-area cells (pink in the map). Widest gap: <b class="mono">${r.maxS2.toFixed(2)}°</b>.</p>` + twins;
}

// ============================================================================
// 6c. TREASURES AND THE CLOSEST-KNOWN-SHAPE SEARCH
// ============================================================================
let fitJob = null, fitRows = null, fitObjs = [], fitShown = null, fitPending = false;
const FIT_COLORS = [[148, 163, 184], [100, 116, 139], [224, 69, 127], [108, 70, 196], [40, 76, 173], [47, 143, 216], [226, 92, 40], [24, 36, 58], [176, 104, 0]];
const fitCtx = () => ({ delta: state.delta });

function syncControls() {
  const set = (id, v) => { $(id).value = v; };
  set('sliderPsi', state.psi); set('sliderSigma', state.sigma); set('sliderOmega', state.omega); set('sliderDelta', state.delta); set('sliderTau', state.tau);
  set('selectN', state.ensembleN); set('selectColorMode', state.colorMode);
  $('valPsi').textContent = state.psi.toFixed(2); $('valPsiDeg').textContent = Math.round(state.psi * 180 / Math.PI); $('hudPsi').textContent = state.psi.toFixed(2);
  $('valSigma').textContent = String(+state.sigma.toFixed(4)); $('valOmega').textContent = state.omega.toFixed(1);
  $('valDelta').textContent = state.delta.toFixed(2); $('hudDelta').textContent = state.delta.toFixed(2); $('valTau').textContent = state.tau;
  document.querySelectorAll('.pill').forEach(b => b.classList.toggle('on', b.dataset.proj === state.projMode));
  document.querySelectorAll('.rule-btn').forEach(b => b.classList.toggle('on', b.dataset.rule === state.rule));
  document.querySelectorAll('[data-shape]').forEach(b => b.classList.toggle('on', state.shapes[b.dataset.shape]));
  $('btnRibbon').classList.toggle('on', state.ribbon);
}
function applyTreasure(id) {
  const tr = TREASURES.find(t => t.id === id); if (!tr) return;
  const c = tr.set; setPlaying(false);
  Object.assign(state, { projMode: c.proj, rule: c.rule, psi: c.psi, sigma: c.sigma, omega: c.omega, delta: c.delta, tau: c.tau, ensembleN: c.N, colorMode: c.color, ribbon: c.ribbon,
    yaw: c.cam[0], pitch: c.cam[1], zoom: 1, vYaw: 0, vPitch: 0, align: true });
  state.shapes = { ladder: c.ladder, base: c.base, iso: c.iso };
  syncControls();
  rebuildEnsembleData();
  setTwinStep(Math.min(c.t, state.twinMax));
  updateLegend();
  $('treasureNote').textContent = tr.note;
  fitPending = c.show || true;
}

function fitWire(shape, params) {
  const T = THEMES[state.theme];
  fitObjs = [makeObj(shape.build(params, fitCtx()).wire, { color: T.fit, alpha: 0.9, width: 1.3 })];
  state.needsRender = true;
}
function clearFit(message) {
  fitJob = null; fitRows = null; fitObjs = []; fitShown = null;
  $('fitList').innerHTML = ''; $('fitInfo').innerHTML = message || '';
  const cv = $('fitTrace'); cv.getContext('2d').clearRect(0, 0, cv.width, cv.height);
  $('btnFit').textContent = 'Find closest shape';
}
function startShapeFit(showId) {
  const stride = state.ensembleN <= 512 ? 2 : state.ensembleN <= 1024 ? 4 : 8;
  const cloud = ensembleCloud(state.rawOrbits, state.tau, embedParams(), stride, 1000);
  fitRows = SHAPE_LIBRARY.map((sh, i) => ({ i, id: sh.id, name: sh.name, note: sh.note, gap: null, params: null, trace: [] }));
  fitJob = { cloud, i: 0, gen: null, showId: typeof showId === 'string' ? showId : null };
  fitShown = null; $('btnFit').textContent = 'Searching…'; $('fitInfo').innerHTML = '';
  wake();
}
function stepShapeFit() {
  const job = fitJob; if (!job) return;
  const t0 = performance.now(); let row = fitRows[job.i];
  while (performance.now() - t0 < 9) {
    const shape = SHAPE_LIBRARY[job.i]; row = fitRows[job.i];
    if (!job.gen) job.gen = nelderMead(p => chamferGap(job.cloud, shape.build(p, fitCtx()).pts).gap, shapeStart(shape, job.cloud), shape.lo, shape.hi, 120);
    const r = job.gen.next();
    if (r.done) {
      job.i++; job.gen = null;
      if (job.i >= SHAPE_LIBRARY.length) { finishShapeFit(); return; }
    } else { row.gap = r.value.fx; row.params = r.value.x; row.trace.push(r.value.fx); }
  }
  if (row.params) fitWire(SHAPE_LIBRARY[row.i], row.params);
  drawFitPanel(row.id);
}
function finishShapeFit() {
  const showId = fitJob.showId; fitJob = null;
  const ranked = fitRows.slice().sort((a, b) => a.gap - b.gap);
  $('btnFit').textContent = 'Search again';
  showFit(showId || ranked[0].id);
}
function showFit(id) {
  const row = fitRows.find(r => r.id === id); if (!row || !row.params) return;
  fitShown = id;
  const shape = SHAPE_LIBRARY[row.i], ranked = fitRows.slice().sort((a, b) => a.gap - b.gap), best = ranked[0];
  fitWire(shape, row.params);
  drawFitPanel(id);
  const pars = shape.names.map((n, k) => `${n} <b class="mono">${row.params[k].toFixed(3)}</b>`).join(' · ');
  $('fitInfo').innerHTML =
    `<p>Closest of the ${SHAPE_LIBRARY.length} reference shapes: <b>${best.name}</b>, two-way mean gap <b class="mono">${best.gap.toFixed(3)}</b> sphere radii; next is ${ranked[1].name} at <b class="mono">${ranked[1].gap.toFixed(3)}</b>.</p>` +
    `<p>Drawn in gold: <b>${row.name}</b> (${row.note})${pars ? '. Fitted: ' + pars : ''}.</p>`;
}
function drawFitPanel(activeId) {
  const done = fitRows.filter(r => r.gap !== null), top = Math.max(0.001, ...done.map(r => r.gap));
  const ranked = fitRows.slice().sort((a, b) => (a.gap === null) - (b.gap === null) || a.gap - b.gap);
  $('fitList').innerHTML = ranked.map((r, k) => {
    const c = FIT_COLORS[r.i], w = r.gap === null ? 0 : Math.round(100 * r.gap / top);
    return `<button type="button" class="fit-row${r.id === activeId ? ' on' : ''}" data-fit="${r.id}"${r.gap === null ? ' disabled' : ''}>` +
      `<span class="fit-name"><i style="background:${hex(c)}"></i>${r.gap === null ? '' : (k + 1) + '. '}${r.name}</span>` +
      `<span class="fit-bar"><span style="width:${w}%;background:${hex(c)}"></span></span><span class="mono fit-gap">${r.gap === null ? '…' : r.gap.toFixed(3)}</span></button>`;
  }).join('');
  // Search trace: best gap so far against evaluations, one line per shape
  const cv = $('fitTrace'), g = cv.getContext('2d'), W = cv.width, H = cv.height;
  g.clearRect(0, 0, W, H);
  let lo = Infinity, hi = 0; for (const r of fitRows) for (const v of r.trace) { if (v < lo) lo = v; if (v > hi) hi = v; }
  if (!(hi > lo)) return;
  for (const r of fitRows) {
    if (r.trace.length < 2) continue;
    g.strokeStyle = hex(FIT_COLORS[r.i]); g.lineWidth = r.id === activeId ? 3.2 : 1.4; g.globalAlpha = r.id === activeId ? 1 : 0.7;
    g.beginPath(); let best = Infinity;
    r.trace.forEach((v, k) => { best = Math.min(best, v); const x = 6 + (W - 12) * k / 120, y = H - 8 - (H - 16) * (best - lo) / (hi - lo); if (k) g.lineTo(x, y); else g.moveTo(x, y); });
    g.stroke();
  }
  g.globalAlpha = 1;
}

// ============================================================================
// 7. LOOP & EVENTS
// ============================================================================
function setTwinStep(t, fromPlay) {
  state.twinStep = Math.max(0, Math.min(state.twinMax, t));
  if (!fromPlay) state.tHead = state.twinStep;
  $('sliderTwinStep').value = state.twinStep;
  updateTwinInspectorUI();
  state.needsRender = true;
}
function setPlaying(on) {
  state.playing = on; state.hold = 0;
  if (on && state.tHead >= state.twinMax) { state.tHead = 0; setTwinStep(0, true); }
  $('btnPlay').classList.toggle('on', on);
  $('btnPlay').textContent = on ? '❚❚ Pause' : '▶ Play';
}

// The loop runs only while the exhibit is on screen (and, inside the hub, while the hub says so).
let remoteActive = !embedded, inView = true, raf = 0;
const active = () => remoteActive && inView && !document.hidden;
function wake() { if (active() && !raf) { state.lastFrameTime = 0; raf = requestAnimationFrame(frame); } }
function frame(ts) {
  raf = 0;
  if (!active()) return;
  if (!state.lastFrameTime) state.lastFrameTime = ts;
  const elapsed = (ts - state.lastFrameTime) / 1000;
  const dt = Math.min(0.05, elapsed), clockDt = Math.min(0.25, elapsed);
  state.lastFrameTime = ts;

  if (state.autoSpin && !state.isDragging) { state.yaw += dt * 0.24; state.needsRender = true; }
  if (!state.isDragging && (Math.abs(state.vYaw) > 1e-4 || Math.abs(state.vPitch) > 1e-4)) {
    state.yaw += state.vYaw; state.pitch = Math.max(-1.42, Math.min(1.42, state.pitch + state.vPitch));
    state.vYaw *= 0.92; state.vPitch *= 0.92; state.needsRender = true;
  }
  if (state.playing) {
    if (state.tHead >= state.twinMax) {
      state.hold += clockDt;
      if (state.hold > 1.2) { state.hold = 0; state.tHead = 0; setTwinStep(0, true); }
    } else {
      state.tHead = Math.min(state.twinMax, state.tHead + clockDt * 3);
      const st = Math.floor(state.tHead);
      if (st !== state.twinStep) setTwinStep(st, true);
    }
    state.needsRender = true;
  }
  if (state.geoDirty) { buildGeometry(); state.geoDirty = false; state.needsRender = true; }
  if (state.needsRender) { renderFrame(); state.needsRender = false; }
  stepNeedles();
  stepShapeFit();
  raf = requestAnimationFrame(frame);
}

const geomChanged = () => { state.geoDirty = true; updateTwinInspectorUI(); };
const leaveTreasure = () => { $('selectTreasure').value = ''; $('treasureNote').textContent = ''; };

document.querySelectorAll('.pill').forEach(btn => btn.addEventListener('click', () => {
  document.querySelectorAll('.pill').forEach(b => b.classList.toggle('on', b === btn));
  state.projMode = btn.dataset.proj; geomChanged(); updateLegend();
}));
function setRule(rule) {
  state.rule = rule;
  document.querySelectorAll('.rule-btn').forEach(b => b.classList.toggle('on', b.dataset.rule === rule));
  rebuildEnsembleData();
}
document.querySelectorAll('.rule-btn').forEach(btn => btn.addEventListener('click', () => setRule(btn.dataset.rule)));

$('sliderPsi').addEventListener('input', e => {
  state.psi = parseFloat(e.target.value);
  $('valPsi').textContent = state.psi.toFixed(2);
  $('valPsiDeg').textContent = Math.round((state.psi * 180) / Math.PI);
  $('hudPsi').textContent = state.psi.toFixed(2);
  geomChanged();
});
$('sliderSigma').addEventListener('input', e => { state.sigma = parseFloat(e.target.value); $('valSigma').textContent = String(+state.sigma.toFixed(4)); geomChanged(); });
$('sliderOmega').addEventListener('input', e => { state.omega = parseFloat(e.target.value); $('valOmega').textContent = state.omega.toFixed(1); geomChanged(); });
$('sliderDelta').addEventListener('input', e => {
  state.delta = parseFloat(e.target.value);
  $('valDelta').textContent = state.delta.toFixed(2); $('hudDelta').textContent = state.delta.toFixed(2);
  geomChanged();
});
$('sliderTau').addEventListener('input', e => { state.tau = parseInt(e.target.value, 10); $('valTau').textContent = state.tau; geomChanged(); });
$('selectN').addEventListener('change', e => { state.ensembleN = parseInt(e.target.value, 10); rebuildEnsembleData(); });
$('selectColorMode').addEventListener('change', e => { state.colorMode = e.target.value; state.geoDirty = true; updateLegend(); });

$('sliderTwinStep').addEventListener('input', e => { setPlaying(false); setTwinStep(parseInt(e.target.value, 10)); });
$('btnTwinPrev').addEventListener('click', () => { setPlaying(false); setTwinStep(state.twinStep - 1); });
$('btnTwinNext').addEventListener('click', () => { setPlaying(false); setTwinStep(state.twinStep + 1); });
$('btnAlign').addEventListener('click', () => { state.align = !state.align; updateTwinInspectorUI(); state.needsRender = true; });
$('btnJumpMerge').addEventListener('click', () => {
  setPlaying(false);
  if (!state.merge.split) setRule('shortcut');
  state.align = true;
  if (state.merge.split) setTwinStep(state.merge.split.tA);
});

$('btnPlay').addEventListener('click', () => setPlaying(!state.playing));
$('btnAutoSpin').addEventListener('click', e => { state.autoSpin = !state.autoSpin; e.target.classList.toggle('on', state.autoSpin); });
$('btnRibbon').addEventListener('click', e => { state.ribbon = !state.ribbon; e.target.classList.toggle('on', state.ribbon); state.needsRender = true; });
$('btnSwarm').addEventListener('click', e => { state.swarm = !state.swarm; e.target.classList.toggle('on', state.swarm); state.needsRender = true; });
document.querySelectorAll('[data-shape]').forEach(btn => btn.addEventListener('click', () => {
  const k = btn.dataset.shape;
  state.shapes[k] = !state.shapes[k];
  btn.classList.toggle('on', state.shapes[k]);
  state.geoDirty = true; updateLegend();
}));
const controlsCard = document.querySelector('.rh-rail .card');
controlsCard.addEventListener('input', leaveTreasure); controlsCard.addEventListener('change', leaveTreasure);
document.querySelectorAll('.pill, .rule-btn').forEach(b => b.addEventListener('click', leaveTreasure));
const treasureSelect = $('selectTreasure');
TREASURES.forEach(t => { const o = document.createElement('option'); o.value = t.id; o.textContent = t.name; treasureSelect.append(o); });
treasureSelect.addEventListener('change', () => { if (treasureSelect.value) applyTreasure(treasureSelect.value); });
$('btnFit').addEventListener('click', () => startShapeFit());
$('fitList').addEventListener('click', e => { const b = e.target.closest('[data-fit]'); if (b && !fitJob) showFit(b.dataset.fit); });
$('btnResetCamera').addEventListener('click', () => {
  state.yaw = -0.52; state.pitch = 0.34; state.zoom = 1.0; state.vYaw = state.vPitch = 0; state.needsRender = true;
});

// Pointer: drag to orbit (with inertia), pinch / wheel to zoom, hover or tap for telemetry
const pointers = new Map();
let pinchDist = 0, dragMoved = 0;
const pinchSpan = () => { const p = [...pointers.values()]; return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y); };
canvas.addEventListener('pointerdown', e => {
  canvas.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
  if (pointers.size === 1) { state.isDragging = true; dragMoved = 0; state.vYaw = state.vPitch = 0; canvas.classList.add('dragging'); }
  if (pointers.size === 2) pinchDist = pinchSpan();
});
canvas.addEventListener('pointermove', e => {
  const p = pointers.get(e.pointerId);
  if (!p) { if (e.pointerType === 'mouse') hoverAt(e.clientX, e.clientY, 11); return; }
  const dx = e.clientX - p.x, dy = e.clientY - p.y;
  p.x = e.clientX; p.y = e.clientY;
  if (pointers.size === 1) {
    state.vYaw = dx * 0.008; state.vPitch = dy * 0.008; dragMoved += Math.abs(dx) + Math.abs(dy);
    state.yaw += state.vYaw; state.pitch = Math.max(-1.42, Math.min(1.42, state.pitch + state.vPitch));
    tooltip.style.display = 'none';
  } else if (pointers.size === 2) {
    const d = pinchSpan();
    if (pinchDist > 0) state.zoom = Math.max(0.5, Math.min(2.8, state.zoom * d / pinchDist));
    pinchDist = d; dragMoved += 10;
  }
  state.needsRender = true;
});
const endPointer = e => {
  if (!pointers.has(e.pointerId)) return;
  pointers.delete(e.pointerId);
  if (pointers.size === 0) {
    state.isDragging = false; canvas.classList.remove('dragging');
    if (dragMoved < 6) { state.vYaw = state.vPitch = 0; if (e.pointerType !== 'mouse') hoverAt(e.clientX, e.clientY, 20); }
  }
};
canvas.addEventListener('pointerup', endPointer);
canvas.addEventListener('pointercancel', endPointer);
canvas.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !pointers.size) tooltip.style.display = 'none'; });
canvas.addEventListener('wheel', e => {
  e.preventDefault();
  state.zoom = Math.max(0.5, Math.min(2.8, state.zoom * (e.deltaY < 0 ? 1.08 : 0.92)));
  state.needsRender = true;
}, { passive: false });

window.addEventListener('keydown', e => {
  const tag = (e.target.tagName || '').toLowerCase();
  if (tag === 'input' || tag === 'select' || tag === 'textarea') return;
  if (e.key === 'ArrowLeft') { setPlaying(false); setTwinStep(state.twinStep - 1); e.preventDefault(); }
  else if (e.key === 'ArrowRight') { setPlaying(false); setTwinStep(state.twinStep + 1); e.preventDefault(); }
  else if (e.key === ' ' && tag !== 'button') { setPlaying(!state.playing); e.preventDefault(); }
});
new ResizeObserver(resizeCanvas).observe(viewport);
document.addEventListener('visibilitychange', wake);
if ('IntersectionObserver' in window) new IntersectionObserver(e => { inView = e[0].isIntersecting; wake(); }, { rootMargin: '120px 0px' }).observe(lab);
window.addEventListener('message', event => {
  if (event.source !== window.parent || event.origin !== location.origin || !event.data) return;
  if (event.data.type === 'atlas-interactive-visibility') { remoteActive = event.data.active === true; wake(); }
  if (event.data.type === 'atlas-interactive-viewport' && Number.isFinite(event.data.height)) document.documentElement.style.setProperty('--ix-fit', Math.round(event.data.height) + 'px');
});
if (embedded) {
  const announce = () => window.parent.postMessage({ type: 'atlas-interactive-size', height: Math.ceil(document.body.getBoundingClientRect().height) + 2 }, location.origin);
  new ResizeObserver(announce).observe(document.body); window.addEventListener('load', announce);
  window.parent.postMessage({ type: 'atlas-interactive-ready' }, location.origin);
}
window.addEventListener('pageshow', () => { if (!embedded) { remoteActive = true; wake(); } else window.parent.postMessage({ type: 'atlas-interactive-ready' }, location.origin); });

// Boot
$('btnAutoSpin').classList.toggle('on', state.autoSpin);
rebuildEnsembleData();
updateLegend();
resizeCanvas();
wake();
}());
