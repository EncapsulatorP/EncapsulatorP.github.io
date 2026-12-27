'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname,'zeta-logistic-branch-lab.html'),'utf8');
const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
const no = () => {};
const context = new Proxy({}, {get: (t,k) => t[k] ?? no});
const nodes = Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)]
  .map(([,id])=>[id,{id,checked:['mesh','population','zoom'].includes(id),events:{},textContent:'',innerHTML:'',
    getBoundingClientRect:()=>({width:640,height:350,left:0,top:0}),
    getContext:()=>context,addEventListener(k,f){this.events[k]=f},setPointerCapture:no}]));
let queue=[];
const sandbox={document:{getElementById:id=>nodes[id]},window:{devicePixelRatio:1,addEventListener:no},
  requestAnimationFrame:f=>queue.push(f),console};
vm.createContext(sandbox);
vm.runInContext(script,sandbox);
const evaluate=s=>vm.runInContext(s,sandbox);
const tick=()=>{const q=queue;queue=[];q.forEach(f=>f())};
const near=(a,b,e)=>assert.ok(Math.abs(a-b)<e,`${a} != ${b} within ${e}`);
tick();
for(const a of [.25,.5,1,2]){
  const c=evaluate(`localCusp(${a})`);
  assert.ok(c.k>0 && c.b>1 && c.third>0);
  near(c.h2,0,1e-10);
  near(evaluate(`1-${c.k}*hjet(${c.s},${a})[1]`),0,1e-10);
  for(const p of [.1,.4,.8,.98]){
    const s=evaluate(`uncompact(transportedY(${p},${a},true))`);
    near(evaluate(`pReal(${s},${a})`),p,1e-10);
  }
}
const cusp=evaluate('localCusp(.5)');
near(cusp.s,1.19245919681535,1e-10);
near(cusp.k,.987630491598429,1e-10);
near(cusp.b,1.10978496205988,1e-10);
for(const rho of [3.01,3.2,3.8,4]){
  const [x,y]=evaluate(`pairP(${rho})`);
  near(rho*x*(1-x),y,1e-13);near(rho*y*(1-y),x,1e-13);
}
nodes.cycle.onclick();tick();
assert.match(nodes.coupledReadout.innerHTML,/Numerical two-cycle/);
assert.match(nodes.coupledReadout.innerHTML,/1\.66503727/);
assert.match(nodes.coupledReadout.innerHTML,/3\.59455931/);
nodes.atCusp.onclick();tick();
near(evaluate('state.k'),cusp.k,1e-12);
nodes.alpha.events.input({target:{value:'1'}});
tick();
assert.equal(nodes.alphaOut.textContent,'1.00');
nodes.doubling.onclick();tick();
assert.equal(nodes.rhoOut.textContent,'3.000');
nodes.surface.events.pointerdown({clientX:0,clientY:0,pointerId:1});
nodes.surface.events.pointermove({clientX:10,clientY:10});
nodes.surface.events.pointerup();
assert.notEqual(evaluate('state.yaw'),-.70);
console.log('PASS: numerical local cusp, inverse transport, logistic pairing and mock-canvas controls (not a browser or interval proof)');
