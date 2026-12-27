/* Pure, bounded numerical and exact-integer helpers for the shared-flight lab. */
(function(root) {
  'use strict';
  const MAX_N = 10000000000n, MAX_STEPS = 512, T_END = 48;
  const Z = typeof module !== 'undefined' && module.exports ? require('./zeta-branching-math.js') : root.ZetaBranching;
  const memo = new Map();
  function rad(n) {
    if (typeof n !== 'bigint' || n < 1n) throw new RangeError('positive integer required');
    let r = 1n;
    for (let d = 2n; d*d <= n; d = d === 2n ? 3n : d+2n) {
      if (n%d === 0n) { r *= d; while(n%d === 0n) n /= d; }
    }
    return r*n;
  }
  function oddData(n) {
    if (typeof n !== 'bigint' || n < 1n || n%2n === 0n || n > MAX_N) throw new RangeError('bounded positive odd integer required');
    if (memo.has(n)) return memo.get(n);
    const c = 3n*n+1n;
    let m=c, v=0;
    while (m%2n===0n) { m/=2n; v++; }
    const rn=rad(3n*n), rm=rad(m), R=2n*rn*rm;
    const rhs=rn, lhs=(1n << BigInt(v-1))*(m/rm);
    const result={n,c,m,v,rn,rm,R,lhs,rhs,high:lhs>rhs,q:Math.log(Number(c))/Math.log(Number(R))};
    if (memo.size < 100000) memo.set(n,result);
    return result;
  }
  function orbit(start) {
    if (!Number.isInteger(start) || start<2 || start>100000) throw new RangeError('seed 2–100000');
    let n=BigInt(start), entries=[], reason='step limit';
    for (let step=0;step<=MAX_STEPS;step++) {
      if(n>MAX_N) { reason='state limit'; break; }
      entries.push({step,n,odd:n!==1n&&n%2n===1n?oddData(n):null});
      if(n===1n){reason='reached 1';break;}
      n=n%2n===0n?n/2n:3n*n+1n;
    }
    return {entries,reason};
  }
  function zeta(sigma,t) {
    const [re,im]=Z.zetaDirect(sigma,t);
    return {re,im};
  }
  function coefficients(sigma,t,alpha) {
    const z=zeta(sigma,t), h=0.0002;
    // Re ζ'(s) = ∂t Im ζ(s); fourth-order central difference.
    const d=(zeta(sigma,t-2*h).im-8*zeta(sigma,t-h).im+8*zeta(sigma,t+h).im-zeta(sigma,t+2*h).im)/(12*h);
    const a=d-alpha,b=z.im;
    return {a,b,d,fold:d+3*Math.pow(Math.abs(b)/2,2/3),D:4*a*a*a+27*b*b,re:z.re};
  }
  function signRoots(fn,end=T_END,segments=960) {
    const out=[];let l=0,u=fn(l);
    if (Math.abs(u)<1e-12) out.push(0);
    for(let i=1;i<=segments;i++){
      const r=end*i/segments,v=fn(r);
      if(u*v<0){
        let a=l,b=r,fa=u;
        for(let k=0;k<43;k++){const m=(a+b)/2,f=fn(m);if(f===0){a=b=m;break;}if(fa*f<0)b=m;else{a=m;fa=f;}}
        out.push((a+b)/2);
      }else if(Math.abs(v)<1e-12)out.push(r);
      l=r;u=v;
    }
    return out.filter((t,i)=>!i||t-out[i-1]>1e-7);
  }
  function foldAtlas(sigma,alpha,segments=960) {
    const cusps=signRoots(t=>zeta(sigma,t).im,T_END,segments).map(t=>{
      const c=coefficients(sigma,t,0);
      return {t,alpha:c.d,transversality:-c.d,b:c.b,endpoint:t===0||t===T_END};
    });
    const folds=signRoots(t=>coefficients(sigma,t,alpha).fold-alpha,T_END,segments).map(t=>({t,...coefficients(sigma,t,alpha)}));
    return {cusps,folds};
  }
  function spike(q,threshold){return threshold===1?q.high:q.q>threshold;}
  // Rotate the spike indicator on odd-step slots, keeping the geometry and spacing fixed.
  function alignment(entries,folds,threshold=1) {
    const odd=entries.filter(x=>x.odd), ts=folds.map(x=>x.t);
    if(!ts.length||!odd.length)return null;
    const distances=odd.map(x=>Math.min(...ts.map(t=>Math.abs(t-T_END*x.step/Math.max(1,entries.length-1)))));
    const flags=odd.map(x=>spike(x.odd,threshold)), count=flags.filter(Boolean).length;
    if(!count||count===odd.length)return null;
    const means=flags.map((_,k)=>flags.reduce((s,f,i)=>s+(f?distances[(i+k)%flags.length]:0),0)/count);
    const observed=means[0], rank=means.filter(x=>x<=observed+1e-10).length;
    return {count,slots:odd.length,observed,mean:means.reduce((a,b)=>a+b,0)/means.length,rank,fraction:rank/means.length,means};
  }
  const api={MAX_N,MAX_STEPS,T_END,rad,oddData,orbit,zeta,coefficients,signRoots,foldAtlas,spike,alignment};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SharedFlight=api;
})(typeof self!=='undefined'?self:this);
