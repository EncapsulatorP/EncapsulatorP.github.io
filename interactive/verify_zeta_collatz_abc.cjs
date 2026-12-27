'use strict';
const assert=require('node:assert/strict');
const M=require('./zeta-collatz-abc-math.js');
const near=(x,y,e)=>assert.ok(Math.abs(x-y)<=e,`${x} != ${y} ± ${e}`);
const reference=[
 [.1,48,-.5251982520435692615,.8306086096833145652],
 [.5,48,-.006058168095158761,-.00536975820007769],
 [.9,48,.3381175519094387719,-.2748244871290541197],
 [.5,70,.2756553026742760187,.9424580888253197137]
]; // mpmath 50-decimal independent reference
for(const [s,t,re,im] of reference){const z=M.zeta(s,t);near(z.re,re,2e-11);near(z.im,im,2e-11)}
const atlas=M.foldAtlas(.5,0);
assert.equal(atlas.cusps.filter(c=>!c.endpoint).length,18);
assert.equal(atlas.folds.length,19);
for(const c of atlas.cusps){near(c.b,0,1e-10);assert.ok(Math.abs(c.transversality)>1e-4)}
for(const f of atlas.folds){near(f.fold,0,1e-9);near(f.D,0,1e-7);assert.ok(Math.abs(f.b)>1e-5)} // ordinary folds not cusps
near(atlas.cusps[1].t,3.4362182260869616,1e-9);
near(atlas.cusps[1].alpha,.17126316147741382,2e-8);
const zero=atlas.cusps[3];near(zero.t,14.1347251417346938,1e-9);near(zero.alpha,.7832965118670309,2e-8);
const nonzero=M.zeta(.5,atlas.cusps[1].t);assert.ok(Math.hypot(nonzero.re,nonzero.im)>.55);
const seen=new Map();let occurrences=0,high=0;
for(let n=2;n<=10000;n++){
 const o=M.orbit(n);assert.equal(o.reason,'reached 1');
 for(const e of o.entries){if(!e.odd)continue;const d=e.odd;occurrences++;high+=Number(d.high);seen.set(d.n,d)}
}
assert.equal(occurrences,282022);assert.equal(high,55);assert.equal(seen.size,7924);
const exceptional=[...seen.values()].filter(d=>d.high).sort((a,b)=>b.q-a.q);
assert.equal(exceptional.length,9);assert.equal(exceptional[0].n,9375n);near(exceptional[0].q,1.1306491510134913,1e-13);
for(const d of seen.values()){
 assert.equal(d.c,(1n<<BigInt(d.v))*d.m);
 assert.equal(d.R, M.rad(3n*d.n)*M.rad(d.c)); // independent product factorization
 assert.equal(d.high,d.c>d.R);
 assert.equal(d.high,d.lhs>d.rhs);
}
const o=M.orbit(27);assert.equal(o.entries.length-1,111);assert.equal(o.entries.filter(e=>e.odd&&e.odd.high).length,0);assert.equal(M.alignment(o.entries,atlas.folds),null);
const a=M.alignment(M.orbit(405).entries,atlas.folds);assert.equal(a.slots,7);assert.equal(a.rank,2);near(a.observed,.2678436267133492,1e-9);near(a.mean,.7734612623116764,1e-9);
assert.throws(()=>M.orbit(1));assert.throws(()=>M.oddData(10000000001n));
console.log('PASS: high precision zeta reference, cubic folds/cusp distinction, 9,999 seeds, 7,924 distinct odd states, exact quality criterion and finite rotation control.');
// Real application under a canvas/DOM double; not a real browser rendering test.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const html=fs.readFileSync(path.join(__dirname,'zeta-collatz-abc-lab.html'),'utf8');
const js=fs.readFileSync(path.join(__dirname,'zeta-collatz-abc-lab.js'),'utf8');
const no=()=>{};
const ctx=new Proxy({}, {get(t,k){return t[k]??((...args)=>{for(const a of args)if(typeof a==='number')assert.ok(Number.isFinite(a),k)})}});
class El {
 constructor(){this.events={};this.children=[];this.textContent='';this.value='';this.checked=true;this.dataset={}}
 append(x){this.children.push(x)}
 replaceChildren(){this.children=[]}
 addEventListener(k,f){this.events[k]=f}
 getBoundingClientRect(){return {width:640,height:365,left:0,top:0}}
 getContext(){return ctx}
 setPointerCapture(){}
 click(){this.onclick()}
}
const nodes=Object.fromEntries([...html.matchAll(/\bid="([^"]+)"/g)].map(([,id])=>[id,new El()]));
const buttons=[27,405,2133,9375].map(n=>Object.assign(new El(),{dataset:{seed:String(n)}}));
let todo=[],interval=null;
const box={SharedFlight:M,document:{getElementById:id=>nodes[id],querySelectorAll:()=>buttons,createElement:()=>new El(),addEventListener:no},
 window:{devicePixelRatio:1,addEventListener:no},requestAnimationFrame:f=>{todo.push(f);return todo.length-1},
 cancelAnimationFrame:i=>{todo[i]=null},setInterval:f=>{interval=f;return 1},clearInterval:()=>{interval=null}};
vm.runInNewContext(js,box);
assert.match(nodes.alignment.textContent,/19 numerical fold crossings/);
assert.match(nodes.alignment.textContent,/rotation rank 2\/7/);
buttons[0].click();assert.match(nodes.spikeRows.children[0].children[0].textContent,/No odd transition/);
buttons[3].click();assert.match(nodes.flightRead.textContent,/n = 9375/);assert.match(nodes.flightRead.textContent,/is true/);
nodes.play.click();interval();interval();assert.match(nodes.stepV.textContent,/^2\//);nodes.play.click();assert.equal(interval,null);
nodes.reset.click();assert.match(nodes.stepV.textContent,/^0\//);
nodes.cuspRows.children[3].children[0].children[0].click();assert.match(nodes.alphaV.textContent,/0\.783/);
nodes.sigma.oninput({target:{value:'.7'}});nodes.quality.oninput({target:{value:'.9'}});todo.filter(Boolean).forEach(f=>f());assert.equal(nodes.sigmaV.textContent,'0.70');assert.equal(nodes.qualityV.textContent,'0.90');
nodes.flight.onpointerdown({clientX:10,clientY:10,pointerId:1});nodes.flight.onpointermove({clientX:40,clientY:15});nodes.flight.events.pointerup();
nodes.flight.events.keydown({key:'ArrowRight',preventDefault:no});
console.log('PASS: mock-canvas finite geometry, seed controls, playback, cusp selection, coalesced controls and keyboard rotation.');
