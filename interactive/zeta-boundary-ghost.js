/* Finite lifted inverse limbs. The exact definitions and asymptotic are in
   atlas/zeta-branch-pairing.md; numerical traces are not interval bounds. */
(function(root){
  'use strict';
  const M=typeof module!=='undefined'&&module.exports?require('./zeta-branching-math.js'):root.ZetaBranching;
  const abs=z=>Math.hypot(z[0],z[1]);
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
  const inv=z=>{const d=z[0]*z[0]+z[1]*z[1];return[z[0]/d,-z[1]/d]};
  function point(r,k,b,alpha){
    if(!(r>0&&r<1&&Number.isInteger(k)&&k!==0&&alpha>0))return null;
    const w=[Math.log((1-r)/r),2*Math.PI*k],target=inv(w);
    let u=target;
    // Near the simple pole, h(v)=1/zeta(1+v) has derivative 1.
    for(let i=0;i<18;i++){
      const v=inv(M.zetaDirect(1+u[0],u[1],u[0],u[1]));
      u=sub(u,sub(v,target));
    }
    const error=abs(sub(M.zetaDirect(1+u[0],u[1],u[0],u[1]),w));
    if(!Number.isFinite(error)||error>1e-8)return null;
    const d=[1-b+u[0],u[1]],theta=Math.atan2(d[1],d[0])/alpha,
      rad=abs(d)**(1/alpha),z=[rad*Math.cos(theta),rad*Math.sin(theta)];
    return {z,theta,rad,error,y:r+r*r+r*r*r,s:[1+u[0],u[1]]};
  }
  function limbs(b,alpha,indices=[2,4,8,16]){
    return indices.flatMap(k=>[k,-k].map(j=>{
      const points=[];
      for(let i=0;i<=80;i++){const r=.015+.97*i/80;points.push(point(r,j,b,alpha));}
      return{k:j,points};
    }));
  }
  const api={point,limbs};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.ZetaBoundaryGhost=api;
}(typeof self!=='undefined'?self:this));
