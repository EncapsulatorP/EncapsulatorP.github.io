const vm=require('vm'),fs=require('fs'),assert=require('assert/strict');const html=fs.readFileSync(require('path').join(__dirname,'zeta-natural-folding.html'),'utf8'),nodes={};
const noop=()=>{},canvas=new Proxy({},{get:(o,k)=>k in o?o[k]:noop,set:(o,k,v)=>(o[k]=v,true)});
class E{constructor(){this.attrs={};this.children=[];this.events={};this.style={};this.textContent='';this.value='';this.width=0;this.height=0;}setAttribute(k,v){this.attrs[k]=String(v)}append(x){this.children.push(x)}remove(){}querySelector(q){return nodes[q.slice(1)]}addEventListener(k,f){this.events[k]=f}getBoundingClientRect(){return {width:480,height:350,left:0,top:0}}getContext(){return canvas}}
for(const m of html.matchAll(/\bid="([^"]+)"/g))nodes[m[1]]=new E();let queue=[],next=1;
const tick=()=>{let q=queue;queue=[];for(const r of q)r.f(100);};
const ctx={document:{getElementById:s=>nodes[s],createElement:()=>new E()},ResizeObserver:class{observe(){}},getComputedStyle:()=>({color:'#64748b'}),requestAnimationFrame:f=>{queue.push({id:next,f});return next++},cancelAnimationFrame:id=>{queue=queue.filter(x=>x.id!==id);},performance:{now:()=>0},console,devicePixelRatio:1,matchMedia:()=>({matches:false,addEventListener(){}})};ctx.window=ctx;ctx.self=ctx;vm.createContext(ctx);
for(const m of html.matchAll(/<script src="([^"]+)" defer><\/script>/g))vm.runInContext(fs.readFileSync(require('path').join(__dirname,m[1].split('?')[0]),'utf8'),ctx);tick();
assert.match(nodes['zi-hud'].textContent,/Real fixed-point surface/);nodes['zi-critical'].events.click();tick();assert.match(nodes['zi-gate-verdict'].textContent,/Near a numerical fold/);console.log(nodes['zi-gate-mu'].textContent,nodes['zi-gate-vars'].textContent);nodes['zi-forbid'].events.click();tick();assert.match(nodes['zi-gate-verdict'].textContent,/Excluded globally/);nodes['zi-pole'].events.click();tick();assert.match(nodes['zi-status'].textContent,/2 selected preimage/);
nodes['zi-alpha'].events.input({target:{value:'.5'}});tick();assert.match(nodes['zi-status'].textContent,/lifted sheet/);
nodes['zi-fold'].events.click();tick();assert.match(nodes['zi-status'].textContent,/2 selected fixed-point roots/);
nodes['zi-cusp'].events.click();tick();assert.match(nodes['zi-status'].textContent,/3 selected fixed-point roots/);
nodes['zi-morph'].events.input({target:{value:'40'}});tick();assert.match(nodes['zi-status'].textContent,/partial morph is illustrative/);
nodes['zi-phase'].events.click();tick();assert.match(nodes['zi-hud'].textContent,/threshold gaps/);
console.log(nodes['zi-hud'].textContent,nodes['zi-status'].textContent);
nodes['zi-sigma'].events.input({target:{value:'0.6'}});tick();assert.match(nodes['zi-status'].textContent,/ζ\(0.60/);
nodes['zi-scene'].events.pointerdown({pointerId:1,clientX:100,clientY:100});nodes['zi-scene'].events.pointermove({pointerId:1,clientX:130,clientY:120});tick();
nodes['zi-camera']?.events?.click?.();nodes['zi-in'].events.click();tick();
nodes['zi-play'].events.click();tick();assert.equal(nodes['zi-play'].textContent,'Pause');nodes['zi-play'].events.click();assert.equal(nodes['zi-play'].textContent,'Play scan');
console.log('PASS: pole/other sheet, fold, cusp, phase, morph, orbit, zoom, playback/pause.');
