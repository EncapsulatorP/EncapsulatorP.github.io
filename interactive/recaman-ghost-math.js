/* Standard Recamán recurrence and its rejected-counterfactual observable. */
(function(root){
  'use strict';
  function compute(N){
    if(!Number.isInteger(N)||N<1||N>250000) throw new RangeError('N must be 1…250000');
    const actual=new Float64Array(N+1),ghost=new Float64Array(N+1);
    const reasons=new Uint8Array(N+1),wall=new Uint32Array(N+1),collision=new Uint32Array(N+1),breaks=[];
    const seen=new Set([0]);
    for(let n=1;n<=N;n++){
      const prev=actual[n-1],g=prev-n;
      ghost[n]=g;
      const reason=g<=0?1:seen.has(g)?2:0;
      reasons[n]=reason;
      actual[n]=reason?prev+n:g;
      wall[n]=wall[n-1]+(reason===1);
      collision[n]=collision[n-1]+(reason===2);
      if(reason)breaks.push(n);
      seen.add(actual[n]);
    }
    return {N,actual,ghost,reasons,wall,collision,breaks};
  }
  function lift(prev,n,theta){
    return [prev+n*Math.cos(theta),n*Math.sin(theta)];
  }
  const api={compute,lift};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.RecamanGhost=api;
})(typeof globalThis==='object'?globalThis:this);
