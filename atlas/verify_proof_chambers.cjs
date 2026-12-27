/* node atlas/verify_proof_chambers.cjs
 * Arithmetic identities, controlled DOM events and actual GIF rendering.
 */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createCanvas}=require('@napi-rs/canvas');
const math=require('../interactive/chamber-math.js');
const film=require('../interactive/chamber-film.js');
const {makeDom}=require('./tests/reader-dom.cjs');
const read=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8');
const calc=(room,params={})=>math.evaluate(room,{...math.defaults[room],...params});
const ar=p=>calc('arakelov',p);
function near(a,b,tol=1e-11) {
  assert.ok(Number.isFinite(a)&&Math.abs(a-b)<tol*Math.max(1,Math.abs(b)),a+' differs from '+b);
}

function arithmetic() {
  const A=ar();
  assert.equal(A.weight,50);assert.equal(A.R.volume,'1/6');assert.equal(A.pair,500);
  near(A.degree,-38.62340222651044);
  near(A.integral,-5.13488771849172);
  near(A.height,-18.083851352543565);
  near(math.green(A,1,1),-25*Math.log(16*Math.PI**2));
  near(math.green(A,3,4)-math.green(A,1,1),-25*Math.log(12));
  assert.equal(math.localStar(A,1,1),null);
  const local=math.localStar(A,3,4);
  near(local.curvature,500/(8*Math.PI**2*144));
  near(local.first,math.green(A,3,4)*10/(36*Math.PI));
  near(local.second*16,local.first*9);
  assert.equal(ar({m:2}).valid,false); assert.equal(ar({D:29}).valid,false);
  assert.equal(ar({m:1}).height,null);assert.equal(ar({m:1,b:0}).compact,true);
  assert.equal(math.green(ar({m:1}),2,2),null);
  const zero=ar({m:6,a:3,b:-3});
  assert.equal(zero.divisor.length,0);near(zero.star,0);near(zero.height,0);
  assert.equal(ar({m:5,a:0}).divisor[0].mult,2);
  assert.equal(ar({D:17,m:1,a:0}).weight,0.5);
  for (const [D,Z,count] of [[5,1/30,40],[13,1/6,28],[17,1/3,23]]) {
    const rows=math.cycles(D,2);
    assert.equal(rows.filter(x=>x.kind==='compact').length,count);
    for (const row of rows) {
      const m=row.m;
      const x=ar({D,m,a:-3,b:2}), y=ar({D,m,a:-3,b:2,k:4});
      const permitted=Array.from({length:D},(_,i)=>i*i%D).includes(m%D);
      assert.equal(x.valid,permitted);
      if (!permitted) { assert.equal(x.star,undefined);continue; }
      near(x.F.Z,Z); near(x.F.d,x.F.z+x.F.ell);
      near(x.starResidual,0,1e-8);near(y.degree,4*x.degree);
      near(y.cube,8*x.cube);near(y.star,2*x.star);
      near(x.spectrum[x.R.m-1],x.star);
      if (row.kind==='compact') {
        near(row.degree,row.height+4*row.integral);
        near(x.residual,0,1e-8);near(y.height,4*x.height);near(y.integral,x.integral);
        // Independent square-free inert formula, BBK (6.8).
        if(row.primes.length===row.oddInert.length) {
          const correction=row.primes.reduce((acc,p)=>acc+(p+1)/(p-1)*Math.log(p),0);
          near(row.height,-16*row.vol*(x.F.z+0.5-correction/4));
        }
      } else assert.equal(x.height,null);
    }
  }
  console.log('PASS 360 field/index cases, compact heights, star pairing, zero and signed lifts, support and obstruction guards');
}
function proofs() {
  const prime=n=>n>1&&!Array.from({length:n-2},(_,i)=>i+2).some(i=>n%i===0);
  for(let m=3;m<=500;m++) {
    const v=calc('twins',{m});
    assert.equal(v.omega===2,prime(m-1)&&prime(m+1));
  }
  const trap=calc('twins',{m:34});
  assert.equal(trap.mu,1);assert.equal(trap.omega,4);assert.equal(trap.product,1155);
  assert.equal(calc('twins',{m:2}).valid,false);
  near(math.cap,2.902812082306793);near(math.criticalWidth,.9890730645894016);
  for(let ratio=1;ratio<=120;ratio++) {
    const x=calc('towers',{ratio,n:160});
    near(Math.exp(x.p*x.L*Math.exp(-x.L*x.fixed)),x.fixed);
    if(ratio===100)near(x.slope,1);
    else assert.equal(x.slope<1,ratio<100);
    assert.ok(x.path.every((row,i)=>row.width>=0&&(!i||row.width<=x.path[i-1].width+1e-13)));
  }
  for(let t=1;t<=600;t++) {
    const x=calc('towers',{mode:'phase',t});
    assert.ok(x.v<=x.ceiling.v);near(x.base**(-x.v),x.u);near(x.base**x.u,x.v);
    near(x.defect,0);assert.equal(x.ceiling.v===x.v,t===100);
  }
  assert.equal(calc('towers',{mode:'phase',t:0}).valid,false);
  for(let n=1;n<=128;n++){
    const x=calc('catalan',{n}), G=.915965594177219;
    assert.ok(x.total<G && x.total+x.error>G);
  }
  assert.equal(calc('catalan',{w:-100}).s,.5);
  assert.equal(calc('catalan',{w:-50}).absolute,false);
  assert.equal(calc('catalan',{w:100}).valid,false);
  assert.ok(Number.isFinite(calc('catalan',{w:99,n:128}).log10Error));
  for(const patch of [{D:7},{m:121},{k:-2},{a:.1},{b:NaN}])assert.throws(()=>ar(patch));
  console.log('PASS all 498 twin centres, 120 cap ratios, 600 phase points, 128 Catalan bounds, malformed input checks');
}
function hub() {
  const name='proof-chambers', html=read('interactive/index.html');
  const order=['pirates-grand-prix','carry-drift',name,'thirty-six-officers','trade-routes','banquet-after-conquest','riemann-hypersphere','riemann-optative','zeta-branching','logistic','rg-lattice-hopf'];
  const fallback=html.split('<noscript>')[1].split('<details>')[0];
  assert.deepEqual([...fallback.matchAll(/href="([a-z-]+)\.html"/g)].map(m=>m[1]),order);
  for(const route of ['/interactive/?topic='+name,'/index.html#interactive?topic='+name]) {
    const {doc,root,win}=makeDom();
    const location=new URL(route,'https://example.invalid/');
    const mount=doc.createElement('section');mount.setAttribute('data-interactive-space','');root.append(mount);
    if(route.startsWith('/index'))root.className='page';
    const create=doc.createElement;
    doc.createElement=tag=>{
      const el=create(tag);
      el.classList.toggle=(k,on)=>on?el.classList.add(k):el.classList.remove(k);
      el.scrollIntoView=el.focus=()=>{};
      el.getBoundingClientRect=()=>({top:75,height:60});
      el.offsetHeight=48;
      return el;
    };
    mount.getClientRects=()=>[1];
    delete win.IntersectionObserver;
    win.innerHeight=900;win.scrollTo=()=>{};
    doc.currentScript={src:new URL('/assets/interactive-space.js',location).href};
    vm.runInNewContext(read('assets/interactive-space.js'),{
      document:doc,window:win,location,URL,URLSearchParams,setTimeout(){},matchMedia:win.matchMedia,
      history:{replaceState:(_,title,url)=>{location.href=url.href;}},
      getComputedStyle:()=>({position:'static'}),MutationObserver:class{observe(){}}
    });
    const picker=mount.querySelector('select'), chips=mount.querySelectorAll('.is-chip');
    assert.deepEqual(picker.children.slice(0,-1).map(o=>o.value),order);
    assert.equal(picker.children.at(-1).label,'Legacy interactives');
    assert.equal(picker.children.at(-1).children.length,11);
    assert.ok(!picker.children.at(-1).children.some(o=>o.value===name));
    assert.equal(chips.length,order.length);
    assert.equal(chips[order.indexOf(name)].getAttribute('aria-selected'),'true');
    assert.equal(mount.querySelector('.is-count').textContent,'3 / 11');
    const frame=mount.querySelector('iframe');
    assert.equal(new URL(frame.src).pathname,'/interactive/proof-chambers.html');
    assert.match(frame.getAttribute('sandbox'),/allow-downloads/);
    assert.match(read('interactive/proof-chambers.html'),/<main class="ix-exhibit">/);
    frame.contentDocument={location:new URL(frame.src),querySelector:sel=>sel.includes('main.ix-exhibit'),querySelectorAll:()=>[],body:frame};
    frame.handlers.load[0]();
    assert.equal(frame.style.display,'');
    const [prev,next]=mount.querySelectorAll('.is-step');
    prev.click();assert.equal(picker.value,'carry-drift');
    assert.doesNotMatch(mount.querySelector('iframe').getAttribute('sandbox'),/allow-downloads/);
    next.click();assert.equal(picker.value,name);assert.match(location.href,/topic=proof-chambers/);
    next.click();assert.equal(picker.value,'thirty-six-officers');
    chips[0].handlers.keydown[0]({key:'End',preventDefault(){}});
    assert.equal(picker.value,'rg-lattice-hopf');
    next.click();assert.equal(picker.value,'pirates-grand-prix');
    const race=mount.querySelector('iframe');
    assert.equal(new URL(race.src).pathname,'/interactive/pirates-grand-prix.html');
    assert.match(race.getAttribute('sandbox'),/allow-downloads/);
    assert.match(read('interactive/pirates-grand-prix.html'),/<main class="ix-exhibit">/);
    assert.match(location.href,/topic=pirates-grand-prix/);
    prev.click();assert.equal(picker.value,'rg-lattice-hopf');
  }
  console.log('PASS hub, home and fallback order, newest-first tabs, two deep links, legacy separation, frame loading and downloads');
}
function controls(embedded=false) {
  const html=read('interactive/proof-chambers.html'),d=makeDom({reduced:true});
  const {doc,win,root}=d;
  const make=doc.createElement;
  doc.createElement=tag=>{
    const el=make(tag);
    el.removeAttribute=key=>{delete el.attrs[key];};
    if(tag==='canvas')el.getContext=()=>createCanvas(600,340).getContext('2d');
    return el;
  };
  const get=id=>doc.getElementById(id);
  for(const [,tag,id] of html.matchAll(/<([a-z0-9]+)[^<>]*\bid="([^"]+)"/g)) {
    assert.ok(!get(id));const el=doc.createElement(tag);el.id=id;root.append(el);
  }
  for(const id of Object.keys(math.defaults)) {
    const a=doc.createElement('a');a.setAttribute('href','#'+id);get('rooms').append(a);
    assert.ok(html.includes('href="#'+id+'"'));
  }
  const url=new URL('https://example.invalid/interactive/proof-chambers.html');
  const messages=[];
  let report,visibility;
  if(embedded) {
    win.parent={postMessage:(message,origin)=>{assert.equal(origin,url.origin);messages.push(message);}};
    const listen=win.addEventListener;
    win.addEventListener=(key,fn)=>{if(key==='message')visibility=fn;else listen(key,fn);};
    doc.body.getBoundingClientRect=()=>({height:1000});
  } else win.parent=win;
  const sandbox=vm.createContext({ResizeObserver:class{constructor(fn){report=fn;}observe(){}},document:doc,window:win,URL,URLSearchParams,location:url,IntersectionObserver:win.IntersectionObserver,
    requestAnimationFrame:win.requestAnimationFrame,cancelAnimationFrame:win.cancelAnimationFrame,
    history:{replaceState:(_,title,fragment)=>{url.hash=fragment;}}});
  for(const [_,src] of html.matchAll(/<script defer[^>]*? src="([^"?]+)(?:\?[^"]*)?"/g)) {
    if(src.includes('pq-wordmark'))continue;
    const code=read(path.join('interactive',src));vm.runInContext(code,sandbox,{filename:src});
  }
  function route(hash){url.hash=hash;d.fire('hashchange');}
  function preset(str) {
    const el=get('examples').children.find(e=>e.textContent.includes(str));assert.ok(el,str);el.click();
  }
  function input(id,val,evt='input'){
    const el=get('input-'+id);el.value=String(val);el.handlers[evt][0]();
  }
  function clean() { assert.doesNotMatch(d.visibleText(root),/\bNaN\b|undefined|Infinity|next[\s-]+steps?|press hardest/i); }
  assert.equal(get('heat').children.length,40);
  assert.equal(d.pending(),0);
  input('a',-1);assert.match(url.hash,/a=-1/);assert.match(get('verdict').textContent,/− T̂/);
  get('modes').children[3].click();const snapshot=url.hash;
  get('play').click();d.advance(1000);assert.equal(get('play').textContent,'Pause');
  if(embedded) {
    assert.ok(doc.documentElement.classList.contains('ix-embedded'));
    d.fire('load');report();
    assert.equal(messages[0].type,'atlas-interactive-ready');
    assert.equal(messages.at(-1).type,'atlas-interactive-size');
    assert.equal(messages.at(-1).height,1002);
    const data={type:'atlas-interactive-visibility',active:false};
    visibility({data,source:win.parent,origin:url.origin});
    assert.equal(get('play').textContent,'Play');
  } else get('play').click();
  assert.equal(d.pending(),0);
  preset('Cusp');assert.equal(get('modes').children.length,2);assert.match(get('metrics').textContent,/Withheld/);
  preset('Excluded');assert.equal(get('plate').hidden,true);assert.equal(get('metrics').textContent,'');
  get('heat').children[1].click();assert.equal(get('plate').hidden,false);
  input('D',13,'change');assert.equal(get('heat').children.length,28);
  input('D',17,'change');assert.equal(get('heat').children.length,23);
  input('D',29,'change');assert.equal(get('atlas-map').hidden,true);clean();
  get('reset').click();route(snapshot);assert.equal(url.hash,snapshot);
  assert.equal(get('modes').children[3].getAttribute('aria-pressed'),'true');
  route('#twins?m=34');assert.match(get('verdict').textContent,/Möbius/);
  preset('Boundary');assert.equal(get('plate').hidden,true);preset('Twin');clean();
  route('#towers');preset('Repeller');assert.match(get('verdict').textContent,/fail/);
  input('mode','phase','change');preset('Peak');assert.match(get('verdict').textContent,/ceiling/);
  preset('Boundary');assert.equal(get('metrics').textContent,'');clean();
  route('#catalan');preset('s = 1');assert.match(get('trace').textContent,/diverge/);
  preset('Pole');assert.equal(get('plate').hidden,true);preset('Centre');clean();
  route('#arakelov?D=7&m=2');assert.match(get('notice').textContent,/Unrecognised/);
  assert.match(url.hash,/D=5/);clean();
  console.log('PASS controlled DOM, URL replay, invalid states, sliders, boundary recovery and motion control');
}
async function clips() {
  const canvas=createCanvas(600,340);
  for(const x of [ar(),calc('twins'),calc('towers'),calc('towers',{mode:'phase'}),calc('catalan')]) {
    for(const mode of film.modes(x)) {
      const bytes=Buffer.from(await film.encode(canvas,x,mode));
      assert.equal(bytes.subarray(0,6).toString(),'GIF89a');assert.equal(bytes.at(-1),59);
      assert.equal(bytes.readUInt16LE(6),600);assert.equal(bytes.readUInt16LE(8),340);
      const frames=bytes.toString('latin1').split('\x21\xf9\x04\x04\x0a\x00\x00\x00\x2c').length-1;
      assert.equal(frames,60);
      if(process.env.CHAMBER_TEST_OUTPUT)fs.writeFileSync(path.join(process.env.CHAMBER_TEST_OUTPUT,mode+'.gif'),bytes);
    }
  }
  console.log('PASS eight GIFs, 60 frames per clip, 600 × 340, six seconds');
}
(async()=>{arithmetic();proofs();hub();controls();controls(true);await clips();})().catch(e=>{console.error(e);process.exitCode=1;});
