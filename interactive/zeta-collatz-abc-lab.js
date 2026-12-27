(function(){
'use strict';
const M=SharedFlight,$=id=>document.getElementById(id),C={blue:'#315bbb',violet:'#744cba',gold:'#c57a13',rose:'#bd3159',muted:'#657189',line:'#dce3ed',ink:'#1b2a45'};
const p={sigma:.5,alpha:0,beta:4,eta:.65,threshold:1,seed:405,yaw:-.48,pitch:.40,step:0,play:false};
let atlas, samples, result, grid, drag=null, timer=null;
const fmt=(n,d=3)=>Number(n).toFixed(d);
function rebuildZeta(){
 atlas=M.foldAtlas(p.sigma,p.alpha);
 samples=Array.from({length:481},(_,i)=>{const t=48*i/480,z=M.zeta(p.sigma,t),d=M.zeta(1-p.sigma,-t),c=M.coefficients(p.sigma,t,p.alpha);return {t,z,d,fold:c.fold,abs:Math.hypot(z.re,z.im)}});
 const marks=[0];for(let i=1;i<samples.length-1;i++){const q=samples[i];if(q.abs<.72&&q.abs<samples[i-1].abs&&q.abs<=samples[i+1].abs&&q.t-marks.at(-1)>2.2)marks.push(q.t)}marks.push(48);
 const sigmoid=x=>1/(1+Math.exp(-Math.max(-40,Math.min(40,x))));
 for(const q of samples){let w=0,re=0,im=0;for(let k=0;k<marks.length-1;k++){const a=marks[k],b=marks[k+1],u=Math.max(0,Math.min(1,(q.t-a)/(b-a))),wk=sigmoid(p.beta*(q.t-a))*(1-sigmoid(p.beta*(q.t-b))),l=p.eta*sigmoid(1.4*p.beta*(u-.5));w+=wk;re+=wk*((1-l)*q.z.re-l*q.d.im);im+=wk*((1-l)*q.z.im+l*q.d.re)}q.blend=[re/w,im/w];}
 $('cuspRows').replaceChildren();for(const c of atlas.cusps){const z=M.zeta(p.sigma,c.t);const tr=document.createElement('tr'),btn=document.createElement('button');btn.textContent=fmt(c.t,6)+(c.endpoint?' (edge)':'');btn.onclick=()=>{p.alpha=c.alpha;$('alpha').value=String(c.alpha);rebuildZeta();drawAll()};const first=document.createElement('td');first.append(btn);tr.append(first);for(const v of [fmt(c.alpha,6),fmt(Math.hypot(z.re,z.im),6),fmt(Math.abs(c.transversality),6)]){const td=document.createElement('td');td.textContent=v;tr.append(td)}$('cuspRows').append(tr)}
}
function setSeed(n){if(!Number.isInteger(n)||n<2||n>100000){$('flightStatus').textContent='Enter an integer from 2 to 100,000.';return}
 p.seed=n;$('seed').value=String(n);p.step=0;result=M.orbit(n);$('step').max=String(result.entries.length-1);$('step').value='0';$('flightStatus').textContent='Seed '+n+' · '+(result.entries.length-1)+' displayed transitions · '+result.reason;drawAll();
}
function spikes(){return result.entries.filter(e=>e.odd&&M.spike(e.odd,p.threshold))}
function setup(id){const e=$(id),r=e.getBoundingClientRect(),d=Math.min(2,window.devicePixelRatio||1),w=r.width,h=r.height;if(e.width!==Math.round(w*d)||e.height!==Math.round(h*d)){e.width=Math.round(w*d);e.height=Math.round(h*d)}const g=e.getContext('2d');g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);return {g,w,h}}
function line(g,points,color,lw=1,dash=[]){if(points.length<2)return;g.strokeStyle=color;g.lineWidth=lw;g.setLineDash(dash);g.beginPath();g.moveTo(...points[0]);for(const v of points.slice(1))g.lineTo(...v);g.stroke();g.setLineDash([])}
function dot(g,x,y,r,color){g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill()}
function text(g,t,x,y,align='left',color=C.muted){g.font='11px system-ui';g.textAlign=align;g.fillStyle=color;g.fillText(t,x,y)}
function flight(){
 const {g,w,h}=setup('flight'),sc=Math.min(w/2.85,h/2.65),ca=Math.cos(p.yaw),sa=Math.sin(p.yaw),cp=Math.cos(p.pitch),sp=Math.sin(p.pitch);
 const project=(t,x,y)=>{const u=(t/48-.5)*2.0,v=x*.29,zz=y*.30,xx=ca*u-sa*v,yy=sa*u+ca*v;return [w*.5+sc*xx,h*.52+sc*(sp*yy-cp*zz)]};
 for(let i=0;i<=6;i++){const t=i*8;line(g,[project(t,-3,-2),project(t,3,-2)],C.line);text(g,String(t),...project(t,3.1,-2.1),'center')}
 for(let v=-3;v<=3;v+=1.5)line(g,[project(0,v,-2),project(48,v,-2)],C.line);
 const bound=Math.max(1,...samples.flatMap(q=>[Math.abs(q.blend[0]),Math.abs(q.blend[1]),Math.abs(q.d.re),Math.abs(q.d.im)]));
 const norm=2.5/bound;
 line(g,samples.map(q=>project(q.t,q.blend[0]*norm,q.blend[1]*norm)),C.blue,2);
 line(g,samples.map(q=>project(q.t,-q.d.im*norm,q.d.re*norm)),C.violet,1.5);
 const entries=result.entries,N=Math.max(1,entries.length-1),max=Math.max(1,...entries.map(e=>Math.log2(Number(e.n))));
 const points=entries.map(e=>project(e.step/N*48,e.odd?2.2:1.6,-1.4+4*Math.log2(Number(e.n))/max));
 line(g,points,C.gold,2);
 if($('spikes').checked)for(const e of spikes()){const v=points[e.step];dot(g,...v,5,C.rose);text(g,String(e.n),v[0]+7,v[1]-7,'left',C.rose)}
 const current=points[Math.min(p.step,points.length-1)];dot(g,...current,7,'white');dot(g,...current,4.5,C.gold);text(g,'t',...project(48,3.3,-2.1),'center');
}
function fold(){
 const {g,w,h}=setup('fold'),l=45,r=14,top=17,bottom=32,W=w-l-r,H=h-top-bottom,x=t=>l+t/48*W;
 const lo=Math.min(-5,p.alpha,...samples.map(q=>q.fold))-.15,hi=Math.max(12,p.alpha,...samples.map(q=>q.fold))+.15,y=a=>top+H*(hi-a)/(hi-lo);
 grid={l,top,W,H,lo,hi};
 for(let t=0;t<=48;t+=8){line(g,[[x(t),top],[x(t),top+H]],C.line);text(g,t,x(t),h-12,'center')}
 for(let i=0;i<=4;i++){const a=lo+(hi-lo)*i/4;line(g,[[l,y(a)],[l+W,y(a)]],C.line);text(g,fmt(a,1),l-5,y(a)+3,'right')}
 const pts=samples.map(q=>[x(q.t),y(q.fold)]);
 g.fillStyle='rgba(49,91,187,.075)';g.beginPath();g.moveTo(l,top);g.lineTo(l+W,top);for(const v of pts.slice().reverse())g.lineTo(...v);g.closePath();g.fill();
 line(g,pts,C.blue,2);line(g,[[l,y(p.alpha)],[l+W,y(p.alpha)]],C.violet,1.7,[5,4]);
 for(const f of atlas.folds)dot(g,x(f.t),y(p.alpha),3.2,C.violet);
 for(const c of atlas.cusps){const a=x(c.t),b=y(c.alpha);g.fillStyle=C.gold;g.beginPath();g.moveTo(a,b-5);g.lineTo(a+5,b);g.lineTo(a,b+5);g.lineTo(a-5,b);g.closePath();g.fill()}
 if($('spikes').checked)for(const e of spikes()){const t=e.step*48/Math.max(1,result.entries.length-1);line(g,[[x(t),top],[x(t),top+H]],C.rose,1,[3,3]);dot(g,x(t),top+H-4,4,C.rose)}
 const current=result.entries[p.step];if(current)line(g,[[x(current.step*48/Math.max(1,result.entries.length-1)),top],[x(current.step*48/Math.max(1,result.entries.length-1)),top+H]],C.gold,1.2,[3,4]);
 text(g,'α',8,12,'left');text(g,'t',w-8,h-12,'right');
}
function telemetry(){
 const e=result.entries[p.step],a=e.odd,t=e.step*48/Math.max(1,result.entries.length-1);
 $('step').value=String(p.step);$('stepV').textContent=p.step+'/'+(result.entries.length-1);
 $('flightRead').textContent='n = '+e.n+' · step '+e.step+' · display t='+fmt(t,4)+(a?' · 3n+1='+a.c+' = 2^'+a.v+' × '+a.m+' · rad='+a.R+' · q='+fmt(a.q,9)+' · exact q>1: '+a.lhs+' > '+a.rhs+' is '+(a.high?'true':'false'):e.n===1n?' · reached 1':' · even division');
}
function summary(){
 for(const [id,v,d] of [['sigmaV',p.sigma,2],['alphaV',p.alpha,3],['betaV',p.beta,1],['etaV',p.eta,2],['qualityV',p.threshold,2]])$(id).textContent=fmt(v,d);
 const a=M.alignment(result.entries,atlas.folds,p.threshold),count=spikes().length;
 $('alignment').textContent=atlas.folds.length+' numerical fold crossings · '+atlas.cusps.filter(c=>!c.endpoint).length+' interior cusp candidates · '+count+' selected spikes. '+(a?'Observed mean distance '+fmt(a.observed,5)+' versus rotation mean '+fmt(a.mean,5)+'; rotation rank '+a.rank+'/'+a.slots+' ('+fmt(a.fraction*100,1)+'%). Descriptive only.':'Rotation comparator unavailable (needs folds and a nonempty proper subset of odd-step slots).');
 $('spikeRows').replaceChildren();for(const e of spikes()){const q=e.odd,tr=document.createElement('tr'),td=document.createElement('td'),btn=document.createElement('button');btn.textContent=e.step;btn.onclick=()=>{stop();p.step=e.step;drawStep()};td.append(btn);tr.append(td);for(const v of [q.n,q.m,q.v,q.R,fmt(q.q,9)]){const el=document.createElement('td');el.textContent=String(v);tr.append(el)}$('spikeRows').append(tr)}
 if(!count){const tr=document.createElement('tr'),td=document.createElement('td');td.colSpan=6;td.textContent='No odd transition exceeds this threshold.';tr.append(td);$('spikeRows').append(tr)}
}
function drawStep(){flight();fold();telemetry()}
function drawAll(){summary();drawStep()}
function stop(){if(timer!==null)clearInterval(timer);timer=null;p.play=false;$('play').textContent='Play flight'}
 $('play').onclick=()=>{if(p.play){stop();return}if(p.step>=result.entries.length-1)p.step=0;p.play=true;$('play').textContent='Pause flight';timer=setInterval(()=>{if(p.step>=result.entries.length-1){stop();return}p.step++;drawStep()},120)};
 $('reset').onclick=()=>{stop();p.step=0;drawStep()};$('camera').onclick=()=>{p.yaw=-.48;p.pitch=.40;flight()};
 $('apply').onclick=()=>{stop();setSeed(Number($('seed').value))};$('seed').addEventListener('keydown',e=>{if(e.key==='Enter')$('apply').click()});
 for(const b of document.querySelectorAll('[data-seed]'))b.onclick=()=>{stop();setSeed(Number(b.dataset.seed))};
 $('step').oninput=e=>{stop();p.step=Number(e.target.value);drawStep()};
 let pending=null,needsRebuild=false;
 function schedule(rebuild){needsRebuild=needsRebuild||rebuild;if(pending!==null)cancelAnimationFrame(pending);pending=requestAnimationFrame(()=>{pending=null;const refresh=needsRebuild;needsRebuild=false;if(refresh)rebuildZeta();drawAll()})}
 for(const id of ['sigma','alpha','beta','eta'])$(id).oninput=e=>{p[id]=Number(e.target.value);schedule(true)};
 $('quality').oninput=e=>{p.threshold=Number(e.target.value);schedule(false)};$('spikes').onchange=drawStep;
 $('fold').onpointerdown=e=>{if(!grid)return;const r=$('fold').getBoundingClientRect(),v=grid.hi-(e.clientY-r.top-grid.top)/grid.H*(grid.hi-grid.lo);p.alpha=Math.max(-5,Math.min(12,v));$('alpha').value=p.alpha;schedule(true)};
 $('flight').onpointerdown=e=>{drag=[e.clientX,e.clientY];$('flight').setPointerCapture(e.pointerId)};
 $('flight').onpointermove=e=>{if(!drag)return;p.yaw+=(e.clientX-drag[0])*.009;p.pitch=Math.max(-1,Math.min(1.1,p.pitch+(e.clientY-drag[1])*.008));drag=[e.clientX,e.clientY];flight()};
 for(const ev of ['pointerup','pointercancel','lostpointercapture'])$('flight').addEventListener(ev,()=>drag=null);
 $('flight').addEventListener('keydown',e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){e.preventDefault();if(e.key==='ArrowLeft')p.yaw-=.1;if(e.key==='ArrowRight')p.yaw+=.1;if(e.key==='ArrowUp')p.pitch=Math.min(1.1,p.pitch+.1);if(e.key==='ArrowDown')p.pitch=Math.max(-1,p.pitch-.1);flight()}});
 window.addEventListener('resize',()=>drawStep());document.addEventListener('visibilitychange',()=>{if(document.hidden)stop()});
 rebuildZeta();setSeed(p.seed);
})();
