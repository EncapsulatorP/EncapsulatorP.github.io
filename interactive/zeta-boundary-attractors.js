/* Finite principal-sheet multistart diagnostic, not a proof of absence. */
(function(root){
  'use strict';
  const M=typeof module!=='undefined'&&module.exports?require('./zeta-branching-math.js'):root.ZetaBranching;
  const dist=(u,v)=>Math.hypot(u[0]-v[0],u[1]-v[1]);
  const U=[1,2,3].reduce((s,j)=>s+(1/(1+Math.E))**j,0);
  function search(b,alpha){
    const p={a:0,b,alpha,N:3,lam:1,cut:0}, candidates=[];
    let resolvedReal=0,unresolved=0,resolvedNonreal=0;
    for(let i=0;i<15;i++)for(let j=0;j<15;j++){
      const seed=[-2.8+5.6*i/14,-2.8+5.6*j/14];
      const pts=M.orbit(seed[0],seed[1],200,p);
      const cl=M.classify(pts,p,1e-10);
      if(pts.length<201||!['fixed','cycle'].includes(cl.kind)||!(cl.multiplier<.98)){unresolved++;continue}
      const cycle=pts.slice(-cl.period).map(v=>v.slice(0,2));
      if(!cycle.some(v=>Math.abs(v[1])>1e-6)){resolvedReal++;continue}
      // Avoid interpreting near-cut or saturated points as smooth attractors.
      let error=0,mult=1,valid=true;
      for(let k=0;k<cycle.length;k++){
        const z=cycle[k],r=Math.hypot(...z),h=1e-6*Math.max(1,r);
        const w=M.branchPow(z[0],z[1],0,alpha,0);
        if(r<10*h||(z[0]<0&&Math.abs(z[1])<10*h)||Math.hypot(w[0]+b-1,w[1])<10*h){valid=false;break}
        const f=M.kernel(z[0],z[1],p),xp=M.kernel(z[0]+h,z[1],p),xm=M.kernel(z[0]-h,z[1],p),
          yp=M.kernel(z[0],z[1]+h,p),ym=M.kernel(z[0],z[1]-h,p);
        const dx=[(xp[0]-xm[0])/(2*h),(xp[1]-xm[1])/(2*h)],dy=[(yp[1]-ym[1])/(2*h),-(yp[0]-ym[0])/(2*h)];
        error=Math.max(error,dist(f,cycle[(k+1)%cycle.length]));
        if(!Number.isFinite(error)||!dx.every(Number.isFinite)||!dy.every(Number.isFinite)||dist(dx,dy)>1e-4*Math.max(1,Math.hypot(...dx))){valid=false;break}
        mult*=Math.hypot(...dx);
      }
      if(!valid||error>1e-8||!(mult<.98)){unresolved++;continue}
      resolvedNonreal++;
      if(candidates.some(c=>c.cycle.length===cycle.length&&c.cycle.some(v=>dist(v,cycle[0])<1e-7)))continue;
      // Distance to the specific real target band (not a general morphology score).
      const top=b>=1?3:.875;
      const gapDistance=Math.min(...cycle.map(z=>Math.hypot(z[0]-Math.max(U,Math.min(top,z[0])),z[1])));
      candidates.push({seed,cycle,period:cl.period,mult,error,gapDistance});
    }
    return {seeds:225,resolvedReal,resolvedNonreal,unresolved,candidates:candidates.sort((a,b)=>a.gapDistance-b.gapDistance)};
  }
  const api={search,U};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ZetaBoundaryAttractors=api;
}(typeof self!=='undefined'?self:this));
