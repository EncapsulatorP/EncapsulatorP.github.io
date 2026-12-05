/* Two-dimensional incompressible Navier–Stokes on a periodic rectangle (the flat torus).
 * Vorticity form:  w_t + J(psi, w) = nu Lap(w),  Lap(psi) = w,  (u, v) = (-psi_y, psi_x).
 * Poisson solve and viscous decay are exact in Fourier space; the transport term is the
 * Arakawa Jacobian with second-order Adams–Bashforth time stepping. A k^4 term scaled to
 * the grid (rate about umax/dx at the shortest wave) removes cell-scale ringing. No DOM.
 */
(function (root) {
  'use strict';

  function FFT(n) {
    this.n = n; this.cos = new Float64Array(n / 2); this.sin = new Float64Array(n / 2); this.rev = new Uint32Array(n);
    for (let i = 0; i < n / 2; i++) { this.cos[i] = Math.cos(2 * Math.PI * i / n); this.sin[i] = Math.sin(2 * Math.PI * i / n); }
    let bits = 0; while ((1 << bits) < n) bits++;
    for (let i = 0; i < n; i++) { let r = 0; for (let b = 0; b < bits; b++) if (i & (1 << b)) r |= 1 << (bits - 1 - b); this.rev[i] = r; }
  }
  FFT.prototype.run = function (re, im, inverse) {
    const n = this.n, rev = this.rev, cos = this.cos, sin = this.sin;
    for (let i = 0; i < n; i++) { const j = rev[i]; if (j > i) { let t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; } }
    for (let size = 2; size <= n; size <<= 1) {
      const half = size >> 1, step = n / size;
      for (let start = 0; start < n; start += size) {
        for (let k = 0, t = 0; k < half; k++, t += step) {
          const wr = cos[t], wi = inverse ? sin[t] : -sin[t], a = start + k, b = a + half;
          const xr = re[b] * wr - im[b] * wi, xi = re[b] * wi + im[b] * wr;
          re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
        }
      }
    }
  };

  function Fluid(nx, ny, lx, ly) {
    this.nx = nx; this.ny = ny; this.lx = lx; this.ly = ly; this.dx = lx / nx; this.dy = ly / ny;
    const n = nx * ny;
    this.w = new Float64Array(n); this.psi = new Float64Array(n); this.u = new Float64Array(n); this.v = new Float64Array(n);
    this.jac = new Float64Array(n); this.jacPrev = new Float64Array(n); this.hasPrev = false;
    this.re = new Float64Array(n); this.im = new Float64Array(n); this.pre = new Float64Array(n); this.pim = new Float64Array(n);
    this.fx = new FFT(nx); this.fy = new FFT(ny);
    this.cr = new Float64Array(ny); this.ci = new Float64Array(ny);
    this.k2 = new Float64Array(n); this.filter = new Float64Array(n);
    const kxMax = Math.PI / this.dx, kyMax = Math.PI / this.dy;
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
      const kx = 2 * Math.PI * (i <= nx / 2 ? i : i - nx) / lx, ky = 2 * Math.PI * (j <= ny / 2 ? j : j - ny) / ly;
      this.k2[j * nx + i] = kx * kx + ky * ky;
      const q = Math.max(Math.abs(kx) / kxMax, Math.abs(ky) / kyMax);
      this.filter[j * nx + i] = Math.exp(-36 * Math.pow(q, 12));
    }
    this.time = 0; this.umax = 0;
  }
  Fluid.prototype.fft2 = function (re, im, inverse) {
    const nx = this.nx, ny = this.ny, cr = this.cr, ci = this.ci;
    for (let j = 0; j < ny; j++) this.fx.run(re.subarray(j * nx, j * nx + nx), im.subarray(j * nx, j * nx + nx), inverse);
    for (let i = 0; i < nx; i++) {
      for (let j = 0; j < ny; j++) { cr[j] = re[j * nx + i]; ci[j] = im[j * nx + i]; }
      this.fy.run(cr, ci, inverse);
      for (let j = 0; j < ny; j++) { re[j * nx + i] = cr[j]; im[j * nx + i] = ci[j]; }
    }
    if (inverse) { const s = 1 / (nx * ny); for (let k = 0; k < re.length; k++) { re[k] *= s; im[k] *= s; } }
  };
  Fluid.prototype.clear = function () { this.w.fill(0); this.psi.fill(0); this.u.fill(0); this.v.fill(0); this.hasPrev = false; this.time = 0; this.umax = 0; };

  /* Stream function and velocity for the current vorticity; optional exact viscous decay over dt. */
  Fluid.prototype.solve = function (nu, dt, nu4) {
    nu4 = nu4 || 0;
    const { nx, ny, re, im, pre, pim, k2, filter, w, psi, u, v } = this, n = nx * ny;
    re.set(w); im.fill(0); this.fft2(re, im, false);
    for (let k = 0; k < n; k++) {
      const g = k2[k] === 0 ? 0 : filter[k] * (dt ? Math.exp(-(nu + nu4 * k2[k]) * k2[k] * dt) : 1);
      re[k] *= g; im[k] *= g;
      const inv = k2[k] === 0 ? 0 : -1 / k2[k];
      pre[k] = re[k] * inv; pim[k] = im[k] * inv;
    }
    this.fft2(re, im, true); this.fft2(pre, pim, true);
    w.set(re); psi.set(pre);
    const hx = 0.5 / this.dx, hy = 0.5 / this.dy; let umax = 0;
    for (let j = 0; j < ny; j++) {
      const jp = ((j + 1) % ny) * nx, jm = ((j + ny - 1) % ny) * nx, j0 = j * nx;
      for (let i = 0; i < nx; i++) {
        const ip = (i + 1) % nx, im1 = (i + nx - 1) % nx;
        const uu = -(psi[jp + i] - psi[jm + i]) * hy, vv = (psi[j0 + ip] - psi[j0 + im1]) * hx;
        u[j0 + i] = uu; v[j0 + i] = vv;
        const s = Math.abs(uu) + Math.abs(vv); if (s > umax) umax = s;
      }
    }
    this.umax = umax;
  };

  Fluid.prototype.step = function (dtMax, nu, hyper) {
    const { nx, ny, w, psi, jac, jacPrev } = this;
    const dt = Math.min(dtMax, this.umax > 0 ? 0.45 * Math.min(this.dx, this.dy) / this.umax : dtMax);
    const h = Math.min(this.dx, this.dy);
    this.solve(nu, dt, (hyper || 0) * this.umax * h * h * h);
    const c = 1 / (12 * this.dx * this.dy);
    for (let j = 0; j < ny; j++) {
      const N = ((j + 1) % ny) * nx, S = ((j + ny - 1) % ny) * nx, C = j * nx;
      for (let i = 0; i < nx; i++) {
        const E = (i + 1) % nx, W = (i + nx - 1) % nx;
        const pE = psi[C + E], pW = psi[C + W], pN = psi[N + i], pS = psi[S + i], pNE = psi[N + E], pNW = psi[N + W], pSE = psi[S + E], pSW = psi[S + W];
        const wE = w[C + E], wW = w[C + W], wN = w[N + i], wS = w[S + i], wNE = w[N + E], wNW = w[N + W], wSE = w[S + E], wSW = w[S + W];
        jac[C + i] = c * ((pE - pW) * (wN - wS) - (pN - pS) * (wE - wW)
          + pE * (wNE - wSE) - pW * (wNW - wSW) - pN * (wNE - wNW) + pS * (wSE - wSW)
          + wN * (pNE - pNW) - wS * (pSE - pSW) - wE * (pNE - pSE) + wW * (pNW - pSW));
      }
    }
    const a = this.hasPrev ? 1.5 : 1, b = this.hasPrev ? 0.5 : 0;
    for (let k = 0; k < w.length; k++) w[k] -= dt * (a * jac[k] - b * jacPrev[k]);
    this.jacPrev.set(jac); this.hasPrev = true; this.time += dt;
    return dt;
  };

  /* Mean kinetic energy, mean enstrophy and the sup norm of grad(w): the roughness readout. */
  Fluid.prototype.diagnostics = function () {
    const { nx, ny, w, u, v } = this; let e = 0, z = 0, g = 0, wmax = 0;
    const hx = 0.5 / this.dx, hy = 0.5 / this.dy;
    for (let j = 0; j < ny; j++) {
      const N = ((j + 1) % ny) * nx, S = ((j + ny - 1) % ny) * nx, C = j * nx;
      for (let i = 0; i < nx; i++) {
        const k = C + i; e += u[k] * u[k] + v[k] * v[k]; z += w[k] * w[k];
        const gx = (w[C + (i + 1) % nx] - w[C + (i + nx - 1) % nx]) * hx, gy = (w[N + i] - w[S + i]) * hy;
        const gg = gx * gx + gy * gy; if (gg > g) g = gg; const aw = Math.abs(w[k]); if (aw > wmax) wmax = aw;
      }
    }
    const n = nx * ny; return { energy: 0.5 * e / n, enstrophy: 0.5 * z / n, maxGrad: Math.sqrt(g), wmax };
  };

  /* Bilinear sample of a field at continuous grid coordinates (periodic). */
  Fluid.prototype.sample = function (field, gx, gy) {
    const nx = this.nx, ny = this.ny;
    gx = ((gx % nx) + nx) % nx; gy = ((gy % ny) + ny) % ny;
    const i = Math.floor(gx), j = Math.floor(gy), fx = gx - i, fy = gy - j, i1 = (i + 1) % nx, j1 = (j + 1) % ny;
    return (field[j * nx + i] * (1 - fx) + field[j * nx + i1] * fx) * (1 - fy) + (field[j1 * nx + i] * (1 - fx) + field[j1 * nx + i1] * fx) * fy;
  };

  const api = { Fluid, FFT };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.LogisticFluid = api;
}(typeof self !== 'undefined' ? self : this));
