const assert=require('node:assert/strict'),G=require('./recaman-ghost-math.js');
const d=G.compute(250000);assert.deepEqual([...d.actual.slice(0,12)],[0,1,3,6,2,7,13,20,12,21,11,22]);
assert.deepEqual([...d.reasons.slice(1,10)],[1,1,1,0,1,2,2,0,2]);
assert.equal(d.wall[d.N],74896);assert.equal(d.collision[d.N],50114);assert.equal(d.breaks.length,125010);
for(const n of d.breaks)assert.equal(d.actual[n]-d.ghost[n],2*n);
for(const n of [1,6,101,250000]){const p=d.actual[n-1];for(const a of [0,Math.PI/2,Math.PI]){const [x,y]=G.lift(p,n,a);assert.ok(Math.abs(Math.hypot(x-p,y)-n)<1e-8)}assert.ok(Math.abs(G.lift(p,n,Math.PI/2)[0]-p)<1e-8);}
console.log('PASS: first terms, break classification, 250000-step counts, every rejected endpoint separation, constant-radius lift');
