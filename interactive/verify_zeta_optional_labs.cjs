const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const read = name => fs.readFileSync(path.join(__dirname,name),'utf8');
const parent = read('zeta-branching.html');
assert.match(parent, /<\/section>\s*<details class="zb-branch-panel" id="zb-complementary-panel" open>/);
assert.ok(parent.indexOf('id="zb-complementary-panel"') < parent.indexOf('id="zb-branch-panel"'));
assert.ok(!parent.includes('src="zeta-complementary-escape.html"'));
assert.match(parent,/frame-src 'self'/);
const panel={open:true,addEventListener(k,f){this.toggle=f}};
const host={firstElementChild:null,append(x){this.firstElementChild=x},replaceChildren(){this.firstElementChild=null}};
let frames=0;
const mockFrame=()=>({style:{},attrs:{},setAttribute(k,v){this.attrs[k]=v}});
vm.runInNewContext(read('zeta-optional-labs.js'), {document:{
  getElementById(id){return id==='zb-complementary-panel'?panel:host},
  createElement(tag){assert.equal(tag,'iframe');frames++;return mockFrame()}
}});
assert.equal(frames,1); // default visible
assert.equal(host.firstElementChild.src,'zeta-complementary-escape.html');
assert.equal(host.firstElementChild.attrs.sandbox,'allow-scripts');
panel.toggle();assert.equal(frames,1);
panel.open=false;panel.toggle();assert.equal(host.firstElementChild,null);
panel.open=true;panel.toggle();assert.equal(frames,2);
const child=read('zeta-complementary-escape.html'),js=read('zeta-complementary-escape.js');
assert.match(child,/Exploratory geometry · not an attracting-cycle or infinite-escape proof/);
assert.match(child,/Fit distance/);assert.match(child,/Pause Escape/);assert.match(child,/t₀ ≤ 256/);
assert.doesNotMatch(child,/cdn.tailwindcss|fonts.googleapis/);
assert.match(child,/three\.js\/r128\/three\.min\.js/);
assert.match(child,/three@0\.128\.0/);
new vm.Script(js);
const Z=require('./zeta-branching-math.js');
for(const s of [.1,.5,.9]) for(const t of [0,14.134725,48,256,338]){
  const z=Z.zetaDirect(s,t),w=Z.zetaDirect(s,-t);
  assert.ok(z.every(Number.isFinite));
  assert.ok(Math.abs(z[0]-w[0])<1e-10&&Math.abs(z[1]+w[1])<1e-10);
}
// Execute actual app code under a lightweight Three API double. Not GPU/browser verification.
const noop=()=>{};
class Node {
  constructor(){this.events={};this.style={};this.textContent='';this.value='';this.clientWidth=800;this.clientHeight=600;this.attrs={};this.classList={hidden:true,remove:()=>{this.classList.hidden=false},add:()=>{this.classList.hidden=true},toggle:()=>this.classList.hidden=!this.classList.hidden};}
  addEventListener(k,f){this.events[k]=f}
  setAttribute(k,v){this.attrs[k]=v}
  appendChild(){}
}
const nodes={};for(const [,id] of child.matchAll(/\bid="([^"]+)"/g))nodes[id]=new Node();
let queue=[],now=0,modeBtns=['phase','zero-lift','branch-fold'].map(mode=>Object.assign(new Node(),{dataset:{mode}}));
const doc={getElementById:id=>nodes[id],querySelectorAll:()=>modeBtns,addEventListener:noop};
function win(three){const c={document:doc,THREE:three,ZetaBranching:Z,innerWidth:900,devicePixelRatio:1,console,performance:{now:()=>now},requestAnimationFrame:f=>queue.push(f),events:{},addEventListener(k,f){this.events[k]=f}};c.window=c;return c}
const fail=win(undefined);vm.runInNewContext(js,fail);assert.equal(nodes['webgl-fallback'].classList.hidden,false);
nodes['webgl-fallback'].classList.hidden=true;
const vec=()=>({set:noop});const geometries=[];
class Geometry{constructor(){this.attributes={};geometries.push(this)}setAttribute(k,v){this.attributes[k]=v}setDrawRange(s,n){this.drawRange=[s,n]}}
class Attr{constructor(array){this.array=array}}
class Obj{constructor(geometry){this.geometry=geometry;this.position=vec();this.scale=vec();this.rotation={};this.visible=true;}add(){}computeLineDistances(){}updateProjectionMatrix(){}}
class Color{constructor(){this.r=.1;this.g=.2;this.b=.3}copy(){return this}lerp(){return this}}
class Renderer{constructor(){this.domElement={}}setPixelRatio(){}setSize(){}render(){}}
class Controls{constructor(){this.target=vec()}update(){}}
class Clock{getDelta(){return .05}}
const three={Scene:Obj,Fog:Obj,PerspectiveCamera:Obj,WebGLRenderer:Renderer,OrbitControls:Controls,GridHelper:Obj,BufferGeometry:Geometry,BufferAttribute:Attr,Float32BufferAttribute:Attr,LineSegments:Obj,LineBasicMaterial:Obj,Line:Obj,LineDashedMaterial:Obj,Points:Obj,PointsMaterial:Obj,Group:Obj,Clock,Color};
const c=win(three);vm.runInNewContext(js,c);c.events.load();assert.equal(nodes['webgl-fallback'].classList.hidden,true);assert.ok(Number(nodes['stat-gaps'].textContent)>0);
const tick=()=>{now+=70;const q=queue;queue=[];q.forEach(f=>f())};
const input=(id,value)=>nodes[id].events.input({target:{value}});
input('slider-sigma','0.61'); // simulated bubbled event marks dirty when playback begins
nodes['btn-morph-play'].events.click({target:nodes['btn-morph-play']});tick();
assert.equal(nodes['hud-sigma'].textContent,'0.61');assert.notEqual(nodes['stat-angle'].textContent,'90°');
for(let i=0;i<5;i++)tick();assert.ok(Number(nodes['stat-t'].textContent)>0); // autoplay
nodes['btn-escape-play'].events.click({target:nodes['btn-escape-play']});
tick();const paused=nodes['stat-t'].textContent;tick();assert.equal(nodes['stat-t'].textContent,paused);
nodes['btn-escape-play'].events.click({target:nodes['btn-escape-play']});tick();assert.ok(Number(nodes['stat-t'].textContent)>Number(paused));
nodes['btn-escape-reset'].events.click();tick();assert.equal(nodes['stat-t'].textContent,'0.00');
for(const g of geometries)for(const a of Object.values(g.attributes))assert.ok(Array.from(a.array).every(Number.isFinite));
assert.ok(geometries.filter(g=>g.drawRange).length>=4);
console.log('PASS: optional lazy mount/unmount, isolation, CDN failure, finite zeta samples, simulated 3D buffers and playback.');
