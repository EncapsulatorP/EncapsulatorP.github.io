/* Twin primes on a torus: six ways to seat the twin primes on a donut. Exact integer arithmetic; no network calls. */
(function(){
'use strict';
const lab=document.getElementById('tw-lab');if(!lab)return;
const embedded=window.parent!==window;
if(embedded)document.documentElement.classList.add('ix-embedded');
if(!embedded&&window.top===window){const wordmark=document.createElement('script');wordmark.src=new URL('../assets/pq-wordmark.js?v=violet-unify-1',document.currentScript.src);wordmark.setAttribute('data-pq-standalone','');document.head.append(wordmark);}
const TAU=2*Math.PI,LIMIT=200000;
// sieve and twin pairs (p, p+2), p > 5 so that every pair is 6k -+ 1
const comp=new Uint8Array(LIMIT+3);for(let i=2;i*i<=LIMIT+2;i++)if(!comp[i])for(let j=i*i;j<=LIMIT+2;j+=i)comp[j]=1;
const isP=n=>n>1&&!comp[n],twins=[];for(let p=11;p<=LIMIT;p+=2)if(isP(p)&&isP(p+2))twins.push(p);
// period of sin^2(pi/p) under x -> 4x(1-x): least m with 2^m = +-1 (mod p)
function period(p){let v=2%p,m=1;while(v!==1&&v!==p-1){v=v*2%p;m++;}return m;}
function cycle(p){const out=[];let v=1;const m=period(p);for(let j=0;j<m;j++){out.push(v);v=v*2%p;}return out;}
window.__twins={twins,period,isP};

const cv=document.getElementById('cv'),g=cv.getContext('2d'),r0=0.42;let R=1;
let W=1,H=1,dpr=1,yaw=0.6,tilt=1.05,spin=!matchMedia('(prefers-reduced-motion: reduce)').matches,mode=0,val=[0,0,0,0];
function P(A,B,rr){const c=R+rr*Math.cos(B);let x=c*Math.cos(A),y=c*Math.sin(A),z=rr*Math.sin(B);
  const cy=Math.cos(yaw),sy=Math.sin(yaw);let X=x*cy-y*sy,Y=x*sy+y*cy;const ct=Math.cos(tilt),st=Math.sin(tilt);const Y2=Y*ct-z*st,Z2=Y*st+z*ct;
  const s=Math.min(W,H)*0.33*SC,k=3.4/(3.4+Y2);return [W/2+OX+X*s*k,H/2+OY-Z2*s*k,Y2,k*SC];}
let OX=0,OY=0,SC=1;
function wire(){g.lineWidth=1;for(let i=0;i<24;i++){g.beginPath();for(let j=0;j<=40;j++){const q=P(i/24*TAU,j/40*TAU,r0);j?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]);}g.strokeStyle='#28396f14';g.stroke();}
  for(let i=0;i<8;i++){g.beginPath();for(let j=0;j<=96;j++){const q=P(j/96*TAU,i/8*TAU,r0);j?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]);}g.strokeStyle='#28396f1f';g.stroke();}}
function ring(q,rad,col){g.lineWidth=2;g.strokeStyle=col;g.beginPath();g.arc(q[0],q[1],rad*q[3],0,TAU);g.stroke();}
function dot(q,rad,col,a){g.globalAlpha=a*(q[2]>0?0.45:1);g.fillStyle=col;g.beginPath();g.arc(q[0],q[1],rad*q[3],0,TAU);g.fill();g.globalAlpha=1;}
const BLUE='#284cad',PINK='#e0457f',GREY='#c3c9dc';

const CONFIGS=[
 {name:'Doubling knots',sub:'exact',title:'1 · Doubling knots',tag:'Exact',
  what:'At r = 4 the logistic map is angle doubling: x = sin²(πθ), θ → 2θ. Start at θ = 1/p and the orbit is the cycle 1, 2, 4, 8, … mod p. Each twin draws its own closed string around the ring; the pair interlaces.',
  exact:'Exact: the logistic orbit of sin²(π/p) has period m, the least m with 2ᵐ ≡ ±1 (mod p). Around the ring = position 2ʲ/p; around the tube = step j/m.',
  sl:{name:'Twin pair',min:0,max:0,step:1,init:8},
  setup(s){s.max=Math.min(twins.length-1,120);},
  label:v=>twins[v]+' , '+(twins[v]+2),
  draw(v){const p=twins[v];[[p,BLUE,r0*0.8],[p+2,PINK,r0]].forEach(([q,col,rr])=>{const c=cycle(q),m=c.length,pts=c.map((x,j)=>P(TAU*x/q,TAU*j/m,rr));
    g.lineWidth=m>400?0.5:1.1;g.strokeStyle=col;g.globalAlpha=m>400?0.35:0.6;g.beginPath();pts.forEach((t,j)=>j?g.lineTo(t[0],t[1]):g.moveTo(t[0],t[1]));g.closePath();g.stroke();g.globalAlpha=1;
    pts.forEach(t=>dot(t,m>400?1.6:2.8,col,1));});},
  read(v){const p=twins[v],a=period(p),b=period(p+2);return [['Period of p',a+' = (p−1)/'+((p-1)/a)],['Period of p + 2',b+' = (p+1)/'+((p+1)/b)],['Full length?',((p-1)/2===a?'p yes':'p no')+' · '+((p+1)/2===b?'p+2 yes':'p+2 no')],['Pair',(v+1)+' of '+(Math.min(twins.length-1,120)+1)]];}},
 {name:'Wheel lanes',sub:'exact',title:'2 · Wheel lanes mod 210',tag:'Exact',
  what:'The ring has 30 stations (n mod 30), the tube 7 (n mod 7): one seat for every residue mod 210. Twins can only ever sit in 15 of the 210 seats. Disc size is how many twins up to N landed there.',
  exact:'Exact: for p > 7, p mod 210 lies in 15 classes, (3−2)(5−2)(7−2). That the 15 seats fill evenly is the Hardy–Littlewood expectation; the counts shown are computed.',
  sl:{name:'Count twins up to N',min:1000,max:LIMIT,step:1000,init:60000},setup(){},label:v=>v.toLocaleString('en'),
  cells(v){const c=new Int32Array(210);let n=0;for(const p of twins){if(p>v)break;c[p%210]++;n++;}return [c,n];},
  draw(v){const [c]=this.cells(v);let mx=1;for(let i=0;i<210;i++)mx=Math.max(mx,c[i]);
    for(let n=0;n<210;n++){const A=TAU*(n%30)/30,B=TAU*(n%7)/7;if(c[n])continue;if(c[(n+208)%210])continue;dot(P(A,B,r0),1.7,GREY,0.9);}
    for(let n=0;n<210;n++){if(c[n]){dot(P(TAU*(n%30)/30,TAU*(n%7)/7,r0),3+7*Math.sqrt(c[n]/mx),BLUE,0.9);const u=(n+2)%210;dot(P(TAU*(u%30)/30,TAU*(u%7)/7,r0),3+7*Math.sqrt(c[n]/mx),PINK,0.75);}}},
  read(v){const [c,n]=this.cells(v);let used=0,mn=1e9,mx=0;for(let i=0;i<210;i++)if(c[i]){used++;mn=Math.min(mn,c[i]);mx=Math.max(mx,c[i]);}return [['Twin pairs ≤ N',n.toLocaleString('en')],['Seats used',used+' of 210'],['Fewest in a seat',mn],['Most in a seat',mx]];}},
 {name:'Octave ring',sub:'exact + thinning',title:'3 · Octave ring',tag:'Exact seats · computed thinning',
  what:'One lap of the ring doubles n (angle = log₂ n), so doubling a number is exactly one full lap. The tube is n mod 30. Each lap sits a little further out. Twins ride three lanes and thin as they go.',
  exact:'Exact: p mod 30 is 11, 17 or 29. The thinning follows the Hardy–Littlewood estimate 2C₂·N/ln²N with C₂ ≈ 0.6601618, a conjecture; the count beside it is computed.',
  sl:{name:'Twins up to N',min:1000,max:LIMIT,step:1000,init:40000},setup(){},label:v=>v.toLocaleString('en'),
  draw(v){const L=Math.log2(v);for(const p of twins){if(p>v)break;const l=Math.log2(p),rr=r0*(0.3+0.7*l/L);dot(P(TAU*(l%1),TAU*(p%30)/30,rr),1.9,BLUE,0.85);dot(P(TAU*(Math.log2(p+2)%1),TAU*((p+2)%30)/30,rr),1.9,PINK,0.7);}},
  read(v){let n=0;const lane={11:0,17:0,29:0};for(const p of twins){if(p>v)break;n++;lane[p%30]++;}let hl=0;for(let t=2;t<v;t+=1)hl+=1/(Math.log(t)*Math.log(t));hl*=2*0.6601618158;return [['Twin pairs ≤ N',n.toLocaleString('en')],['Hardy–Littlewood',Math.round(hl).toLocaleString('en')],['Lanes 11 · 17 · 29',lane[11]+' · '+lane[17]+' · '+lane[29]],['Laps drawn',Math.log2(v).toFixed(1)]];}},
 {name:'Delay ring',sub:'illustration',title:'4 · Logistic delay ring',tag:'Illustration',
  what:'The logistic orbit itself, wrapped: ring angle xₙ, tube angle xₙ₊₁, so every step lies on one curve around the donut. The steps whose number n is a lower twin are lit.',
  exact:'An illustration: the step number being a twin prime has no known link to where the orbit is. The lit points are expected to spread along the curve like all the others, and here they do.',
  sl:{name:'Steps',min:2000,max:60000,step:1000,init:20000},setup(){this.x=new Float64Array(60002);let x=0.2137;for(let n=0;n<60002;n++){this.x[n]=x;x=4*x*(1-x);}},label:v=>v.toLocaleString('en'),
  draw(v){const x=this.x;for(let n=1;n<=v;n+=3)dot(P(TAU*x[n],TAU*x[n+1],r0),0.9,GREY,0.7);for(const p of twins){if(p>v)break;dot(P(TAU*x[p],TAU*x[p+1],r0),2.4,BLUE,0.95);dot(P(TAU*x[p+2],TAU*x[p+3],r0),2.4,PINK,0.8);}},
  read(v){const x=this.x;let n=0,lo=0,all=0;for(const p of twins){if(p>v)break;n++;if(x[p]<0.5)lo++;}for(let k=1;k<=v;k++)if(x[k]<0.5)all++;return [['Twin steps lit',n.toLocaleString('en')],['Start x₀','0.2137'],['Twins with x < ½',(100*lo/n).toFixed(1)+'%'],['All steps with x < ½',(100*all/v).toFixed(1)+'%']];}}
 ,{name:'Bracelet split',sub:'exact seats · chosen rule',title:'5 · Bracelet that splits',tag:'Exact seats · chosen rule',
  what:'Twins are threaded on one at a time, like beads. The seat on the ring is p mod 210. The first time a bead lands on a taken seat the donut divides in two, and the beads sort by the next binary digit of ⌊p/210⌋. The next overlap divides each half again: four donuts. After that, beads sharing a seat stack around the tube.',
  exact:'Exact: twins use 15 seats mod 210, 30 mod 420, 60 mod 840, so each split doubles the room. The splitting rule is our choice, built to mirror period doubling, where the logistic attractor is addressed by the same binary digits (the 2-adic adding machine). The split points 227 and 431 are computed, and they follow from the rule.',
  sl:{name:'Beads threaded',min:1,max:400,step:1,init:60},
  setup(){ // find the two splits: first collision mod 210, then mod 420
    this.split=[];let s=0,seen=new Map();
    for(let i=0;i<twins.length&&s<2;i++){const p=twins[i],M=210<<s,c=p%M;if(seen.has(c)){this.split.push({i,p,hit:seen.get(c)});s++;seen=new Map();for(let j=0;j<=i;j++)seen.set(twins[j]%(210<<s),twins[j]);}else seen.set(c,p);}
    this.a=[0,0];},
  label:v=>v+' · up to p = '+twins[v-1],
  stage(v){return (v>this.split[0].i?1:0)+(v>this.split[1].i?1:0);},
  draw(v,dt){const st=this.stage(v),tg=[st>=1?1:0,st>=2?1:0];let moving=false;
    for(let k=0;k<2;k++){const d=tg[k]-this.a[k];if(Math.abs(d)>0.002){this.a[k]+=d*Math.min(1,(dt||0.016)*4);moving=true;}else this.a[k]=tg[k];}
    const e=x=>x*x*(3-2*x),a1=e(this.a[0]),a2=e(this.a[1]),wide=W>H*1.15,dx=Math.min(W,H)*(wide?0.42:0.25),dy=Math.min(W,H)*(wide?0.25:0.3);
    const pos=d=>[(d&1?1:-1)*dx*a1,(d&2?1:-1)*dy*a2],scale=1-0.36*a1-0.14*a2,beads=[[],[],[],[]],count=new Map();
    for(let i=0;i<v;i++){const p=twins[i],k=Math.floor(p/210),d=k&3;beads[d].push([p,k,i]);}
    const drawn=st===0?[0]:st===1?[0,1]:[0,1,2,3];
    for(let d=0;d<4;d++){[OX,OY]=pos(d);SC=scale;if(drawn.includes(d)||moving)wire();
      const pts=beads[d].map(([p,k])=>{const turn=Math.floor(k/4)*2.39996;return [P(TAU*(p%210)/210,turn,r0),P(TAU*((p+2)%210)/210,turn+0.35,r0),p];});
      g.lineWidth=1;g.strokeStyle='#6c46c4';g.globalAlpha=0.3*Math.min(1,26/Math.max(1,pts.length));g.beginPath();pts.forEach((t,j)=>j?g.lineTo(t[0][0],t[0][1]):g.moveTo(t[0][0],t[0][1]));g.stroke();g.globalAlpha=1;
      pts.forEach(t=>{dot(t[1],2.6,PINK,0.8);dot(t[0],3.2,BLUE,0.95);});
      for(const sp of this.split)if(v>sp.i){for(const t of pts)if(t[2]===sp.p||t[2]===sp.hit)ring(t[0],7,'#ee9a12');}
      const last=pts.length&&pts[pts.length-1];if(last&&last[2]===twins[v-1])ring(last[0],5.5,'#18213a');}
    OX=0;OY=0;SC=1;return moving;},
  read(v){const st=this.stage(v),M=210<<st,used=new Set();for(let i=0;i<v;i++)used.add(twins[i]%M);const s=this.split;
    return [['Donuts',String(1<<st)],['Seats in use',used.size+' of '+(15<<st)+' (mod '+M+')'],['First split',v>s[0].i?'at '+s[0].p+', meets '+s[0].hit:'coming at '+s[0].p],['Second split',v>s[1].i?'at '+s[1].p+', meets '+s[1].hit:'coming at '+s[1].p]];}}
 ,{name:'Nested traceback',sub:'exact',title:'6 · Nested donuts, traced back',tag:'Exact',
  what:'The split run in reverse. Each donut sits in the hole of the next: mod 840 outside, then 420, 210, 30, and mod 6 at the heart. Every seat is tied to the seat it came from one donut in. Pick a twin and the amber line traces it back, ring by ring, to the centre.',
  exact:'Exact: reducing p mod 840 → 420 → 210 → 30 → 6 merges the 60 seats into 30, 15, 3 and finally 1. Every twin above 5 ends on the same seat, 5 mod 6, because p = 6k − 1. The violet lines are the whole tree of those merges.',
  sl:{name:'Twin to trace',min:1,max:400,step:1,init:22},
  setup(){this.M=[840,420,210,30,6];this.RK=[1.6,1.15,0.8,0.52,0.3];this.rk=[0.16,0.12,0.09,0.07,0.05];this.pulse=1;
    this.seats=this.M.map(M=>{const m=new Map();for(let i=0;i<400;i++){const c=twins[i]%M;m.set(c,(m.get(c)||0)+1);}return m;});},
  label:v=>'p = '+twins[v-1]+' , '+(twins[v-1]+2),
  at(k,c,off){R=this.RK[k];const q=P(TAU*c/this.M[k],1.5708+(off||0),this.rk[k]);R=1;return q;},
  draw(v,dt){SC=0.78;const M=this.M,p=twins[v-1];
    for(let k=0;k<5;k++){R=this.RK[k];g.lineWidth=1;for(let i=0;i<4;i++){g.beginPath();for(let j=0;j<=120;j++){const q=P(j/120*TAU,i/4*TAU,this.rk[k]);j?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]);}g.strokeStyle='#28396f24';g.stroke();}}R=1;
    // the merge tree: every used seat joined to its seat one donut in
    g.lineWidth=0.8;g.strokeStyle='#6c46c4';g.globalAlpha=0.3;g.beginPath();
    for(let k=0;k<4;k++)for(const c of this.seats[k].keys()){const a=this.at(k,c),b=this.at(k+1,c%M[k+1]);g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);}g.stroke();g.globalAlpha=1;
    for(let k=0;k<5;k++)for(const [c,n] of this.seats[k]){dot(this.at(k,(c+2)%M[k],0.9),1.6+0.5*Math.log2(1+n),PINK,0.75);dot(this.at(k,c),1.9+0.6*Math.log2(1+n),BLUE,0.95);}
    // traceback of the chosen twin, drawn inward as far as the pulse has travelled
    const path=M.map((m,k)=>this.at(k,p%m)),reach=this.pulse*4;g.lineWidth=3;g.strokeStyle='#ee9a12';g.lineJoin='round';g.beginPath();g.moveTo(path[0][0],path[0][1]);
    for(let k=1;k<5;k++){const f=Math.min(1,Math.max(0,reach-(k-1)));if(f<=0)break;g.lineTo(path[k-1][0]+(path[k][0]-path[k-1][0])*f,path[k-1][1]+(path[k][1]-path[k-1][1])*f);}g.stroke();
    for(let k=0;k<5;k++)if(reach>=k-0.001){ring(path[k],6.5,'#ee9a12');dot(path[k],3,'#18213a',1);}
    SC=1;return false;},
  read(v){const p=twins[v-1];return [['Outside in',this.M.map(m=>(p%m)+' mod '+m).join(' → ')],['Seats per donut','60 → 30 → 15 → 3 → 1'],['Twins seated','400 (up to '+twins[399]+')'],['Shares the mod 30 lane with',(()=>{let n=0;for(let i=0;i<400;i++)if(twins[i]%30===p%30)n++;return n+' of 400';})()]];}}
];
const tabs=document.getElementById('tabs'),sl=document.getElementById('sl'),$=id=>document.getElementById(id);
CONFIGS.forEach((c,i)=>{c.setup(c.sl);val[i]=c.sl.init;const b=document.createElement('button');b.type='button';b.innerHTML=(i+1)+' · '+c.name+'<small>'+c.sub+'</small>';b.addEventListener('click',()=>{mode=i;sync();});tabs.append(b);});
function sync(){const c=CONFIGS[mode];[...tabs.children].forEach((b,i)=>b.setAttribute('aria-pressed',String(i===mode)));if(mode!==5)CONFIGS[5].pulse=1;
  $('title').textContent=c.title;$('what').textContent=c.what;$('exact').textContent=c.exact;$('tag').textContent=c.tag;$('tag').className='tag'+(mode===3?' ill':'');$('play').hidden=mode<4;if(mode<4)playing=false;$('play').textContent=playing?'❚❚ Pause':(mode===5?'▶ Trace them back':'▶ Thread the beads');
  $('sl-name').textContent=c.sl.name;sl.min=c.sl.min;sl.max=c.sl.max;sl.step=c.sl.step;sl.value=val[mode];readout();dirty=true;}
function readout(){const c=CONFIGS[mode];$('sl-out').textContent=c.label(val[mode]);$('read').innerHTML=c.read(val[mode]).map(([k,v])=>'<div'+(String(v).length>26?' style="grid-column:1/-1"':'')+'><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('');}
sl.addEventListener('input',()=>{val[mode]=Number(sl.value);readout();dirty=true;});
$('spin').addEventListener('click',()=>{spin=!spin;$('spin').textContent=spin?'Pause':'Turn';});$('spin').textContent=spin?'Pause':'Turn';
let dirty=true,drag=null,last=0,playing=false,acc=0;
$('play').addEventListener('click',()=>{playing=!playing;if(playing&&mode===4&&val[4]>=400)val[4]=1;if(playing&&mode===5)CONFIGS[5].pulse=0;if(!playing)CONFIGS[5].pulse=1;sync();});
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,yaw,tilt];});
cv.addEventListener('pointermove',e=>{if(!drag)return;yaw=drag[2]+(e.clientX-drag[0])*0.008;tilt=Math.min(1.5,Math.max(0.1,drag[3]+(e.clientY-drag[1])*0.006));dirty=true;});
cv.addEventListener('pointerup',()=>{drag=null;});cv.addEventListener('pointercancel',()=>{drag=null;});
function size(){const b=cv.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);W=b.width;H=b.height;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);dirty=true;}
new ResizeObserver(size).observe(cv);
let remoteActive=!embedded,inView=true,raf=0;
const active=()=>remoteActive&&inView&&!document.hidden;
function wake(){if(active()&&!raf){last=0;raf=requestAnimationFrame(frame);}}
function frame(t){raf=0;if(!active())return;const dt=last?Math.min((t-last)/1000,0.05):0;last=t;if(spin&&!drag){yaw+=dt*0.16;dirty=true;}
  if(playing&&mode===4){acc+=dt*7;if(acc>=1){const add=Math.floor(acc);acc-=add;val[4]=Math.min(400,val[4]+add);sl.value=val[4];readout();dirty=true;if(val[4]>=400){playing=false;sync();}}}
  if(playing&&mode===5){const c=CONFIGS[5];c.pulse+=dt/1.5;if(c.pulse>=1.35){c.pulse=0;val[5]=val[5]>=400?1:val[5]+1;sl.value=val[5];readout();}dirty=true;}
  if(dirty){dirty=false;g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,W,H);if(mode<4)wire();if(CONFIGS[mode].draw(val[mode],dt))dirty=true;}raf=requestAnimationFrame(frame);}
document.addEventListener('visibilitychange',wake);
if('IntersectionObserver' in window)new IntersectionObserver(e=>{inView=e[0].isIntersecting;wake();},{rootMargin:'120px 0px'}).observe(lab);
window.addEventListener('message',event=>{if(event.source!==window.parent||event.origin!==location.origin||!event.data)return;
  if(event.data.type==='atlas-interactive-visibility'){remoteActive=event.data.active===true;wake();}
  if(event.data.type==='atlas-interactive-viewport'&&Number.isFinite(event.data.height))document.documentElement.style.setProperty('--ix-fit',Math.round(event.data.height)+'px');});
if(embedded){const announce=()=>window.parent.postMessage({type:'atlas-interactive-size',height:Math.ceil(document.body.getBoundingClientRect().height)+2},location.origin);
  new ResizeObserver(announce).observe(document.body);window.addEventListener('load',announce);window.parent.postMessage({type:'atlas-interactive-ready'},location.origin);}
window.addEventListener('pageshow',()=>{if(!embedded){remoteActive=true;wake();}else window.parent.postMessage({type:'atlas-interactive-ready'},location.origin);});
window.addEventListener('pagehide',()=>{remoteActive=false;});
size();sync();wake();
window.__lab={set(m,v){mode=m;if(v!==undefined)val[m]=v;sync();},stop(){spin=false;}};
}());
