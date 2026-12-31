/* Node 18+. Run against the pinned source, supplied as the only argument.
   Refuse to execute if the local bytes differ from the inspected revision. */
'use strict';
const fs = require('node:fs'), assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const src=fs.readFileSync(process.argv[2],'utf8');
const sha=createHash('sha256').update(src).digest('hex');
assert.equal(sha,'59bdb28ed7424c29bbb9367063131d761e0f537da0a8922e3be5f2e29a277a18');
const math=src.slice(src.indexOf('/*MATH-BEGIN*/'),src.indexOf('/*MATH-END*/'));
const M = new Function(math+';return {computeRawOrbit,embedPointOnHypersphere,equatorRing,TREASURES,fitShapes,ensembleCloud}')();
const cfg = M.TREASURES.find(t=>t.id==='top13').set;
const set=Array.from({length:cfg.N-1},(_,i)=>M.computeRawOrbit(i+2,cfg.rule,64,-1));
const P={...cfg,projMode:cfg.proj,muX:set.flat().reduce((a,t)=>a+t.log2x,0)/(65*set.length)};
const ring=M.equatorRing(set,cfg.tau,cfg.rule);
assert.deepEqual([ring.j,ring.total,Math.round(ring.share*ring.total)],[5,30651,13032]);
const all = {eligible:0, freeze:0, rim:0, rimFreeze:0, transitions:[0,0,0,0,0]};
const score=q=>q>18?2:q>3?1:q<1/18?-2:q<1/3?-1:0;
const jAt=(tr,t)=>tr.slice(t,t+13).reduce((a,o)=>a+o.x%2,0);
let n=0, wrong=0, maxFactor=1, roundFail=0, rawFail=0, floorFail=0;
const cases=new Map(), sample=[];
for(const tr of set){
  const h=tr.slice(0,-13).map((p,t)=>{
    const v=M.embedPointOnHypersphere(p,tr[t+13],P);
    assert.ok(Math.abs(v.shellRadius-Math.hypot(v.px,v.py,v.pz))<1e-12);
    const height=v.py/v.shellRadius, j=jAt(tr,t);
    const read=Math.floor((13-Math.atanh(height)/P.sigma)/Math.log2(6));
    if(read!==j)floorFail++;
    return {height,j,Y:v.py};
  });
  for(let t=0;t+16<tr.length;t++){
    const s=h[t], e=h[t+3], x=tr[t].x, y=tr[t+13].x, c=tr[t+3].x, d=tr[t+16].x;
    const D=s.j-e.j, Q=c*y/(x*d);
    const read=(a,b)=>Math.pow(2,(Math.atanh(b)-Math.atanh(a))/P.sigma);
    const q=read(s.height,e.height);
    maxFactor=Math.max(q/Q,Q/q,maxFactor);
    assert.equal(score(Q),D);
    if(score(q)!==D || !Number.isFinite(q)) wrong++;
    const rounded=[s.height,e.height].map(v=>v.toFixed(6));
    const roundedQ=read(+rounded[0],+rounded[1]);
    if(!Number.isFinite(roundedQ)||roundedQ===0||score(roundedQ)!==D)roundFail++;
    const rawQ=read(s.Y,e.Y);
    if(!Number.isFinite(rawQ)||rawQ===0||score(rawQ)!==D)rawFail++;
    if((tr[0].seed===943&&t===4)||(tr[0].seed===255&&t===12)){
      sample.push({seed:tr[0].seed,t,x,y,c,d,D,rounded,Q,q});
    }
    n++;
    if(y<=4||d<=4)continue;
    const f=+(Math.abs(D)===1);
    all.eligible++;all.freeze+=f;
    if(s.j===5){all.rim++;all.rimFreeze+=f;all.transitions[e.j-3]++}
  }
}
assert.equal(wrong,0);
assert.equal(n,50127);
assert.equal(sample.length,2);
assert.deepEqual(sample[0].rounded,sample[1].rounded);
assert.notEqual(Math.abs(sample[0].D),Math.abs(sample[1].D));
assert.deepEqual(all,{eligible:27865,freeze:12564,rim:12205,rimFreeze:5128,transitions:[111,2242,6951,2886,15]});
const fit=M.fitShapes(M.ensembleCloud(set,13,P,4,1000),{delta:cfg.delta},120)[0];
assert.equal(fit.id,'top');assert.equal(fit.params[0].toFixed(3),'0.061');
console.log(JSON.stringify({sha,cfg,ring,ideal:Math.tanh(cfg.sigma*ring.bound),
  model:{winner:fit.id,gap:fit.gap,rim:fit.params[0]}, all, totalUnfiltered:n,
  misclassifiedD:wrong, maxRatioErrorFactor:maxFactor,
  sixDecimalInvalidOrWrong:roundFail, unscaledInvalidOrWrong:rawFail,
  naiveBinary64FloorMissesOutOf53196:floorFail, collision:sample},null,2));
