/* Equation-derived branches and finite pole-preimage diagnostics. No network. */
(function (root) {
  'use strict';
  const M = typeof module !== 'undefined' && module.exports ? require('./zeta-branching-math.js') : root.ZetaBranching;
  const LO = -1.2, HI = 2.5, TAU = 2 * Math.PI;
  const sum = (r, n) => { let v = 0; for (let j = 0; j < n; j++) v = r * (1 + v); return v; };
  const top = p => sum(p.lam, p.N), rightCap = p => sum(p.lam / (1 + Math.E), p.N);
  // Keep log x even when x underflows. The pole itself is deliberately excluded.
  function G(s, p) {
    if (!Number.isFinite(s) || s === 1) return { x: NaN, log: NaN };
    const w = s > 54 ? 1 : M.zeta(s, 0)[0];
    const logR = Math.log(p.lam) - Math.max(w, 0) - Math.log1p(Math.exp(-Math.abs(w)));
    const r = Math.exp(logR);
    let q = 1; for (let j = 1; j < p.N; j++) q = 1 + r * q;
    const log = logR + Math.log(q);
    return { x: Math.exp(log), log };
  }
  const power = (g, a) => Math.exp(a * g.log);
  const C = (s, p) => s + power(G(s, p), p.alpha);
  const B = (s, p) => s - power(G(s, p), p.alpha);
  function multiplier(s, p) {
    const h = Math.min(1e-5 * Math.max(1, Math.abs(s)), Math.abs(s - 1) / 8);
    const a = G(s - h, p), b = G(s + h, p), g = G(s, p);
    return p.alpha * power(g, p.alpha) * (b.log - a.log) / (2 * h);
  }
  function bisect(f, lo, hi) {
    let fl = f(lo), fh = f(hi);
    if (!Number.isFinite(fl) || !Number.isFinite(fh) || fl * fh > 0) return NaN;
    if (fl === 0) return lo; if (fh === 0) return hi;
    for (let i = 0; i < 64; i++) {
      const m = (lo + hi) / 2, fm = f(m);
      if (!Number.isFinite(fm)) return NaN;
      if (fm === 0 || m === lo || m === hi) return m;
      if ((fm > 0) === (fl > 0)) { lo = m; fl = fm; } else { hi = m; fh = fm; }
    }
    return (lo + hi) / 2;
  }
  function pair(s, p) {
    if (!(s < 1)) return null;
    const level = C(s, p);
    if (!(level > 1 + 1e-12)) return null;
    // Strictly increasing C on s>1, with right limit 1. Unique partner.
    const t = bisect(u => C(u, p) - level, 1 + Number.EPSILON, level);
    if (!Number.isFinite(t) || !(t > 1)) return null;
    return { s, t, b: s - power(G(t, p), p.alpha), left: G(s, p), right: G(t, p),
      level, mu: multiplier(s, p) * multiplier(t, p) };
  }
  function grid(lo, hi, n) {
    const xs = [];
    for (let i = 0; i <= n; i++) xs.push(lo + (hi - lo) * i / n);
    return xs;
  }
  function sGrid(p, limit = 360) {
    const max = Math.max(2, HI + top(p) ** p.alpha), near = Math.min(max, 5);
    const left = grid(LO, .99, limit);
    const right = grid(1.01, near, limit);
    // Resolve exponentially small branches; the pole is never evaluated.
    for (let i = 0; i <= 90; i++) {
      const d = Math.exp(Math.log(1e-10) + i / 90 * Math.log(1e8));
      left.push(1 - d); right.push(1 + d);
    }
    if (max > near) for (let i = 1; i <= 120; i++) right.push(near * (max / near) ** (i / 120));
    return [left.sort((a,b)=>a-b), right.sort((a,b)=>a-b)];
  }
  function fixedCurves(p, count) {
    return sGrid(p, count).map(ss => ss.map(s => ({s, b:B(s,p), ...G(s,p), mu:multiplier(s,p)})));
  }
  function pairCurves(p, count = 220) {
    return sGrid(p, count)[0].map(s=>pair(s,p));
  }
  function fixedAt(b, p) {
    const roots=[];
    for (const ss of sGrid(p, 900)) for(let i=1;i<ss.length;i++){
      const a=ss[i-1], c=ss[i], fa=B(a,p)-b, fc=B(c,p)-b;
      if (fa*fc>0) continue;
      const s=bisect(u=>B(u,p)-b,a,c);
      if (Number.isFinite(s) && !roots.some(v=>Math.abs(v.s-s)<1e-11)) roots.push({s,...G(s,p),mu:multiplier(s,p)});
    }
    return roots;
  }
  // Lifted pole reflection, not an analytic symmetry of zeta.
  function mirrorSequence(seed, b, p, n) {
    let s=b+seed**p.alpha, rows=[];
    for(let i=0;i<n && Number.isFinite(s) && s!==1;i++){
      const m=2-s, g=G(s,p);
      rows.push({s,m,x:g.x,log:g.log,side:s<1?'L':'R'});
      s=b+power(g,p.alpha);
    }
    return rows;
  }
  function recovery(b,p,delta) {
    const s=1-delta, d=s-b, theta=d<0?Math.PI/p.alpha:0;
    return {s, x:G(s,p).x, radius:Math.abs(d)**(1/p.alpha), theta};
  }
  // Complex inverse branches on a local sheet around the positive pole preimage.
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1]], sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
  const mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]];
  const abs=a=>Math.hypot(...a), scale=(a,b)=>[a[0]*b,a[1]*b];
  const div=(a,b)=>scale(mul(a,[b[0],-b[1]]),1/(abs(b)**2));
  function poly(r,n) { let y=[0,0], d=[0,0]; for(let i=0;i<n;i++){d=add(add([1,0],y),mul(r,d));y=mul(r,add([1,0],y));} return [y,d]; }
  function inverseBranch(y,k,p,pole,r0) {
    let r=[r0,0];
    for(let j=0;j<14;j++){const [v,d]=poly(r,p.N);r=sub(r,div(sub(v,y),d));}
    if(abs(sub(poly(r,p.N)[0],y))>1e-9)return null;
    const v=sub(div([p.lam,0],r),[1,0]), w=[Math.log(abs(v)),Math.atan2(v[1],v[0])+TAU*k];
    const target=div([1,0],w);
    let u=target;
    for(let j=0;j<14;j++){const z=M.zetaDirect(1+u[0],u[1],u[0],u[1]);u=sub(u,sub(div([1,0],z),target));}
    const d=[1-p.b+u[0],u[1]], rad=abs(d)**(1/p.alpha), angle=Math.atan2(d[1],d[0])/p.alpha;
    const x=[rad*Math.cos(angle),rad*Math.sin(angle)];
    const f=M.kernel(x[0],x[1],{...p,a:0,cut:0});
    const error=abs(sub(f,y));
    if(!Number.isFinite(error)||error>1e-6||!Number.isFinite(abs(x)))return null;
    return {x,error};
  }
  function cantors(p,depth) {
    if(!(p.b>=0 && p.b<.95))return null;
    const pole=(1-p.b)**(1/p.alpha);
    if(!(pole>0 && pole<top(p)))return null;
    const radius=Math.min(pole/4,(top(p)-pole)/4,.05);
    const r0=bisect(r=>sum(r,p.N)-pole,0,p.lam);
    if(!Number.isFinite(r0))return null;
    let k=Math.max(8,Math.ceil(4/(TAU*(1-p.b))));
    const center=[pole,0];
    // Sample boundary containment, disjointness and forward errors. This is NOT
    // an interval-certified contraction proof; the analytic existence is in the note.
    let maps;
    for(let attempt=0;attempt<8;attempt++,k*=2){
      if(k>200000)return null;
      const variants=[k,-k].map(q=>{
        const cen=inverseBranch(center,q,p,pole,r0);
        if(!cen)return null;
        let spread=0, err=cen.error;
        for(let j=0;j<12;j++){
          const th=TAU*j/12, y=add(center,[radius*Math.cos(th),radius*Math.sin(th)]);
          const z=inverseBranch(y,q,p,pole,r0);
          if(!z)return null;
          spread=Math.max(spread, abs(sub(z.x,cen.x)));err=Math.max(err,z.error);
          if(abs(sub(z.x,center))>radius*.9)return null;
        }
        return {cen:cen.x,spread,err};
      });
      if(variants.every(Boolean)&&abs(sub(variants[0].cen,variants[1].cen))>2*(variants[0].spread+variants[1].spread)){maps=variants;break;}
    }
    if(!maps)return null;
    let points=[center], levels=[], maxError=Math.max(...maps.map(m=>m.err));
    for(let i=0;i<Math.min(8,depth);i++){
      const next=[];
      for(const y of points)for(const q of [k,-k]){
        const z=inverseBranch(y,q,p,pole,r0);
        if(!z||abs(sub(z.x,center))>=radius)return null;
        next.push(z.x); maxError=Math.max(maxError,z.error);
      }
      levels.push(next);points=next;
    }
    return {pole,radius,k,levels,maxError};
  }
  const api={G,C,B,pair,fixedCurves,pairCurves,fixedAt,multiplier,mirrorSequence,recovery,top,rightCap,sum,cantors};
  if(typeof module!=='undefined'&&module.exports) module.exports=api;else root.ZetaBranchingAnalysis=api;
}(typeof self!=='undefined'?self:this));
