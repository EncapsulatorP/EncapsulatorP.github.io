const assert=require('node:assert/strict'),L=require('./zeta-perpendicular-lift.js'),M=require('./zeta-branching-math.js');
for(const a of [.25,.35,.5,.99,1,1.5,2]){
 const d=L.make('pole',a);
 for(const c of d.curves)for(const q of c.pts){
  assert(Math.abs(q.im)<1e-12);
  assert(Math.hypot(q.b+Math.hypot(q.u,q.v)**a*Math.cos(a*c.angle)-1,Math.hypot(q.u,q.v)**a*Math.sin(a*c.angle))<1e-12);
  if(a===2&&c.kind==='after')assert(Math.abs(q.u)<1e-12);
 }
 assert.equal(d.curves.some(c=>c.kind==='after'&&!c.principal),a<1);
}
let worst=0;
for(const a of [.25,.3,.35,.4,.415,.418]){
 const d=L.make('fold',a);assert.equal(d.curves.length,4);
 for(const c of d.curves){
  assert.equal(c.pts.length,81);
  assert(c.kind==='before'?c.pts.at(-1).b<d.b0:c.pts.at(-1).b>d.b0);
  for(const q of c.pts){
   assert(Math.abs(q.im)<1e-11);
   const x=L.G(q.state),p={a:0,b:q.b,alpha:a,N:3,lam:1,cut:0},f=M.kernel(...x,p),err=Math.hypot(x[0]-f[0],x[1]-f[1]);
   worst=Math.max(worst,err);assert(err<1e-9);
  }
 }
}
console.log('PASS: exact pole preimages and numerical complex fixed-point continuation, max |F(x)-x| =',worst);
