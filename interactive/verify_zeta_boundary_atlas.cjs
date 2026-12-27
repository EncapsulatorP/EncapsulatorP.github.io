const fs=require('fs'),vm=require('vm'),assert=require('assert/strict');
const path=require('path');
const read=f=>fs.readFileSync(path.join(__dirname,f),'utf8');
const html=read('zeta-boundary-atlas.html');
const ids=Array.from(html.matchAll(/\bid="([^"]+)"/g),x=>x[1]), nodes={};
class E{
 constructor(tag='x'){this.tag=tag;this.children=[];this.attrs={};this.style={};this.listeners={};this.clientWidth=720;this.clientHeight=330;this.textContent='';}
 append(...n){this.children.push(...n);for(const q of n)if(q&&typeof q==='object')q.parent=this}
 setAttribute(k,v){this.attrs[k]=String(v)}
 replaceChildren(...n){this.children=[];this.append(...n)}
 addEventListener(name,fn){this.listeners[name]=fn}
 querySelector(s){return nodes[s.slice(1)]}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}
 getContext(){return {fillRect(){},fillStyle:''}}
 toDataURL(){return 'data:image/png;base64,test'}
 getBoundingClientRect(){return {width:this.clientWidth,height:this.clientHeight,left:0,top:0}}
}
for(const id of ids)nodes[id]=new E();
const doc={getElementById:id=>nodes[id],createElement:t=>new E(t),createElementNS:(_,t)=>new E(t),createTextNode:t=>({textContent:t})};
const ctx={document:doc,console,setTimeout,clearTimeout,ResizeObserver:class{observe(){}},getComputedStyle:()=>({color:'rgb(53,115,160)'})};ctx.self=ctx;ctx.window=ctx;
vm.createContext(ctx);
for(const file of ['zeta-branching-math.js','zeta-branching-analysis.js','zeta-boundary-ghost.js','zeta-boundary-attractors.js','zeta-boundary-atlas-data.js','zeta-boundary-atlas.js'])vm.runInContext(read(file),ctx);
assert.match(nodes['zbb-root-count'].textContent,/3 bracketed/);
assert.match(nodes['zbb-orbit-status'].textContent,/sampled period 1/);
const data=ctx.ZetaBoundaryAtlasData;
assert.equal(data.maps.reduce((n,m)=>n+m.cells.length,0),38560);
for(const m of data.maps)assert.equal(m.cells.length,m.w*m.h);
const ghost=ctx.ZetaBoundaryGhost;
for(const a of [.25,.35,.5,1,2])for(const b of [.3,1,1.06,2.5]){
  const curves=ghost.limbs(b,a);
  assert.equal(curves.length,8);
  for(const c of curves)for(const p of c.points){
    assert(p&&p.error<1e-8);
    const radius=p.rad**a,ang=a*p.theta;
    assert(Math.hypot(radius*Math.cos(ang)-(p.s[0]-b),radius*Math.sin(ang)-p.s[1])<1e-8);
  }
  for(const k of [2,4,8,16]){
    const p=ghost.point(.5,k,b,a),q=ghost.point(.5,-k,b,a);
    assert(Math.hypot(p.z[0]-q.z[0],p.z[1]+q.z[1])<1e-8);
  }
}
for(const a of [.25,.5,1,2]){
  const k=64,p=ghost.point(.5,k,1,a);
  assert(Math.abs(p.rad/(2*Math.PI*k)**(-1/a)-1)<.01);
}
assert.match(nodes['zbb-gap-detail'].textContent,/Δb ≈/);
nodes['zbb-pole-gap'].listeners.click();
assert.match(nodes['zbb-gap-detail'].textContent,/ΔC = 3/);
nodes['zbb-ghost-mode'].listeners.click();
assert.match(nodes['zbb-gap-detail'].textContent,/648 sampled preimages/);
nodes['zbb-fold-gap'].listeners.click();
nodes['zbb-attractor-search'].listeners.click();
assert.match(nodes['zbb-attractor-result'].textContent,/225 seeds/);
assert.match(nodes['zbb-attractor-result'].textContent,/0 distinct nonreal candidate cycles/);
nodes['zbb-bistable'].listeners.click();
setTimeout(()=>{
 assert.equal(nodes['zbb-cusp'].attrs['aria-pressed'],'true');
 assert.match(nodes['zbb-root-count'].textContent,/3 bracketed/);
 nodes['zbb-linear'].listeners.click();
 assert.equal(nodes['zbb-linear'].attrs['aria-pressed'],'true');
 nodes['zbb-b'].listeners.input({target:{value:'1.13'}});
 setTimeout(()=>{assert.match(nodes['zbb-orbit-status'].textContent,/1.130/);console.log('PASS: initialized, cusp preset, three roots, scale toggle, slider state and redraw');},200)
},200);
