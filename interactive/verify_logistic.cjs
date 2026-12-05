/* Checks for Logistic swallows: Collatz dictionary, r = 4 angle doubling, fluid solver.
 * Run: node interactive/verify_logistic.cjs */
const M=require('./logistic-math.js'), {Fluid}=require('./logistic-fluid.js');
const assert=require('assert');
function show(r){const a=M.attractor(r);if(!a.period){const bits=M.foldWord(Array.from(M.orbit(r,600,16)));return r+' aperiodic bits '+bits.join('')+' n≡'+M.terras(bits)+' mod 2^16';}
 const c=M.collatzCycle(M.foldWord(a.points));return r+' p='+a.period+' word '+c.bits.join('')+' cycle '+c.cycle.map(M.fraction).join(' → ')+' closes '+c.closes+' drift '+c.drift.toFixed(3);}
for(const r of [2.9,3.2,3.3,3.5,3.83,3.832,3.84,3.845,3.96,4]) console.log(show(r));
// dictionary checks
let c=M.collatzCycle([1,1,0]);assert.deepStrictEqual(c.cycle.map(M.fraction),['-5','-7','-10']);
c=M.collatzCycle([1,0]);assert.deepStrictEqual(c.cycle.map(M.fraction),['1','2']);
c=M.collatzCycle([1,1,1,1,0,1,1,1,0,0,0]);assert.strictEqual(M.fraction(c.cycle[0]),'-17');
for(let t=0;t<200;t++){const k=1+Math.floor(Math.random()*14),bits=Array.from({length:k},()=>Math.random()<.5?1:0);const cc=M.collatzCycle(bits);assert(cc.closes);
  let n=M.terras(bits),a=n;for(let j=0;j<k;j++){assert.strictEqual(Number(a%2n),bits[j]);a=a%2n?(3n*a+1n)/2n:a/2n;}}
// r=4 conjugacy: phi -> 2 phi with x=(1-cos phi)/2
for(let t=0;t<50;t++){const phi=Math.random()*Math.PI,x=(1-Math.cos(phi))/2;assert(Math.abs(M.f(4,x)-(1-Math.cos(2*phi))/2)<1e-12);}
// fluid: Taylor-Green decay, J=0
const F=new Fluid(256,128,4*Math.PI,2*Math.PI);const nu=0.05;
for(let j=0;j<128;j++)for(let i=0;i<256;i++)F.w[j*256+i]=Math.cos(i*F.dx)*Math.cos(j*F.dy);
F.solve(0,0);let t0=Date.now();for(let s=0;s<100;s++)F.step(0.01,nu);const ms=(Date.now()-t0)/100;
const want=Math.exp(-2*nu*F.time);console.log('TG amp',F.w[0].toFixed(5),'want',want.toFixed(5),'ms/step',ms.toFixed(2));assert(Math.abs(F.w[0]-want)<2e-3);
// shear layers: energy must not grow, stays finite
F.clear();for(let j=0;j<128;j++)for(let i=0;i<256;i++){const y=j*F.dy,x=i*F.dx;F.w[j*256+i]=30*(Math.exp(-((y-1.5)**2)/0.004)-Math.exp(-((y-4.6)**2)/0.004))+0.5*Math.sin(3*x/2)*Math.sin(y);}
F.solve(0,0);const e0=F.diagnostics();for(let s=0;s<600;s++)F.step(0.02,1e-5);const e1=F.diagnostics();console.log('shear',e0,e1,'t',F.time.toFixed(2));assert(e1.energy<=e0.energy*1.01&&isFinite(e1.wmax));
console.log('ALL OK');
