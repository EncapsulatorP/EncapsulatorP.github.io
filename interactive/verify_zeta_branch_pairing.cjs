'use strict';
const assert=require('node:assert/strict');
const A=require('./zeta-branching-analysis.js'), M=require('./zeta-branching-math.js');
const close=(a,b,t=1e-9)=>assert.ok(Math.abs(a-b)<t,`${a} ≠ ${b}`);
const base={a:0,b:.3,cut:0,alpha:.5,N:3,lam:1};
for(const alpha of [.25,.35,.5,1,2]){
  const p={...base,alpha};
  for(const s of [.2,.55,.8,.999,1.001,1.3,1.6,2.5]){
    const g=A.G(s,p), actual=M.kernel(s,0,{...p,alpha:1,b:0})[0];
    close(g.x,actual,1e-9);
    const b=A.B(s,p);
    if(g.x>0 && Math.abs(s-1)>.005)close(A.G(b+g.x**alpha,p).x,g.x,1e-8);
  }
  for(const s of [.2,.55,.8,.95]){
    const q=A.pair(s,p);if(!q)continue;
    assert.ok(q.s<1&&q.t>1);
    close(A.C(q.s,p),A.C(q.t,p),1e-9);
    close(q.b+q.left.x**alpha,q.t);close(q.b+q.right.x**alpha,q.s);
  }
  const q=A.cantors(p,5);assert.ok(q);
  assert.deepEqual(q.levels.map(x=>x.length),[2,4,8,16,32]);
  assert.ok(q.maxError<1e-6);
  for(const level of q.levels)for(const w of level)assert.ok(Math.hypot(w[0]-q.pole,w[1])<q.radius);
  assert.equal(A.cantors({...p,b:1.06},5),null);
  const rec=A.recovery(1.06,p,.01);close(rec.radius**alpha,.07);close(rec.theta*alpha,Math.PI);
  const rows=A.mirrorSequence(.7137,.3,p,6);
  for(let i=1;i<rows.length;i++){close(rows[i].s,.3+A.G(rows[i-1].s,p).x**alpha);close(rows[i].m,2-(.3+A.G(2-rows[i-1].m,p).x**alpha));}
}
for(const [alpha,b,expected] of [[.25,1.02,[1.0901099194983371e-22,6.9118785073597513e-5,.09454910441763108]],[.35,1.06,[7.534146856882388e-8,.0032488419979579963,.04186408905672223]]]){
 const p={...base,alpha,b}, roots=A.fixedAt(b,p);
 assert.equal(roots.length,3);
 for(let i=0;i<3;i++){
   close(roots[i].x/expected[i],1,1e-8);
   assert.equal(Math.abs(roots[i].mu)<1,i!==1);
 }
}
const p={...base};
assert.ok(A.rightCap(p)<A.sum(p.lam/2,p.N));
for(const b of [1.001,1.06,2.5])for(const x of [0,.001,.1,1,3])assert.ok(A.G(b+x**p.alpha,p).x<A.rightCap(p));
assert.ok(A.G(1,p).x!==A.G(1,p).x);
console.log('ALL OK: pairing, hidden roots, pole gap, mirror conjugacy and sampled inverse tree');
