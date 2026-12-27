(function(){
'use strict';
const root=document.getElementById('zeta-natural-lab'),$=id=>root.querySelector('#'+id),L=window.ZetaPerpendicularLift,M=window.ZetaBranching,PI=Math.PI;
const AC=.4206486094564236,SC=1.2090350357311478;
let mode='natural',alpha=.35,naturalAlpha=.35,foldAlpha=.35,poleAlpha=2,sigma=.5,tmax=40,threshold=.38,selection=.35,morph=1,surface=true,ghost=true,hinges=true,model=null,phase=null;
let yaw=.62,pitch=.49,zoom=1,pan=[0,0],anim=null,frame=null,phaseGeometry=null,planeHits=[];
const A=window.ZetaBranchingAnalysis,SB0=1.025,SB1=1.52,AB0=.02,AB1=.85,EXCLUDE=.420648609456424;
let nat=null,natPlane=null;
const scene=$('zi-scene'),plane=$('zi-plane');
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v)),mix=(a,b,t)=>a+(b-a)*t;
const norm=v=>Math.hypot(...v),add=(a,b)=>a.map((v,i)=>v+b[i]),sub=(a,b)=>a.map((v,i)=>v-b[i]),scale=(a,k)=>a.map(v=>v*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=v=>scale(v,1/Math.max(norm(v),1e-15));
function rot(v,axis,t){return add(add(scale(v,Math.cos(t)),scale(cross(axis,v),Math.sin(t))),scale(axis,dot(axis,v)*(1-Math.cos(t))));}
function bis(f,l,r){let fl=f(l),fr=f(r);if(!Number.isFinite(fl+fr)||fl*fr>0)return null;for(let j=0;j<50;j++){let t=(l+r)/2,v=f(t);if(v===0)return t;if(fl*v>0){l=t;fl=v}else r=t;}return (l+r)/2;}

function gateAt(s,a){
 const p={N:3,lam:1,alpha:1},ell=-A.G(s,p).log,h=Math.min(1e-6*s,(s-1)/100);
 const q=(A.G(s+h,p).log-A.G(s-h,p).log)/(2*h),mu=a*q*Math.exp(-a*ell);
 return {s,a,ell,q,mu,cap:q/(Math.E*ell),b:s-Math.exp(-a*ell)};
}
function gateRoots(g){
 if(!(g.cap>=1))return [];
 const f=t=>g.q/g.ell*t*Math.exp(-t)-1;
 if(Math.abs(g.cap-1)<1e-11)return [1/g.ell,1/g.ell];
 const lo=bis(f,0,1),hi=bis(f,1,100);
 if(lo===null||hi===null)return [];
 return [lo/g.ell,hi/g.ell];
}
function buildNatural(){
 const rows=[],ridge=[[],[]],mesh=[];let bmin=Infinity,bmax=-Infinity;
 for(let i=0;i<=220;i++){
  const ss=mix(SB0,SB1,i/220),g=gateAt(ss,alpha);rows.push(g);
  for(const [j,a] of gateRoots(g).entries()){const v={s:ss,a,b:ss-Math.exp(-a*g.ell)};ridge[j].push(a>=AB0&&a<=AB1?v:null);}
 }
 // Include the true endpoint where the two alpha solutions coalesce.
 const sc=bis(ss=>gateAt(ss,alpha).cap-1,1.25,1.4);
 if(sc!==null){const g=gateAt(sc,alpha),a=1/g.ell,v={s:sc,a,b:sc-Math.exp(-a*g.ell)};for(const r of ridge){const i=r.findIndex((q,i)=>i>0&&q===null&&rows[i].s>sc);if(i>=0)r[i]=v;}}
 for(let j=0;j<=30;j++){const a=mix(AB0,AB1,j/30),row=[];for(let i=0;i<=44;i++){const ss=mix(SB0,SB1,i/44),g=gateAt(ss,a);row.push(g);bmin=Math.min(bmin,g.b);bmax=Math.max(bmax,g.b);}mesh.push(row);}
 return {rows,ridge,mesh,bmin,bmax,sc};
}
function natPoint(){return gateAt(mix(SB0,SB1,(selection+1)/2),alpha);}
function natCoord(g){return [2*(g.b-nat.bmin)/(nat.bmax-nat.bmin)-1,2*(g.s-SB0)/(SB1-SB0)-1,2*(g.a-AB0)/(AB1-AB0)-1];}
function splitCurve(arr,fn){let seg=[];for(const q of arr){if(q){seg.push(q)}else{if(seg.length>1)fn(seg);seg=[];}}if(seg.length>1)fn(seg);}
function natDraw(c){
 const {ctx,w,h}=prep(scene),k=Math.min((w-62)/2.95,(h-52)/2.8)*zoom,cx=w/2+pan[0],cy=h/2+pan[1],C=Math.cos,S=Math.sin;
 function P(p){const [x,y,z]=p;return[cx+k*(C(yaw)*x-S(yaw)*y),cy+k*(S(pitch)*(S(yaw)*x+C(yaw)*y)-C(pitch)*z),C(pitch)*(S(yaw)*x+C(yaw)*y)+S(pitch)*z];}
 const points=q=>P(natCoord(q));
 const level=2*(EXCLUDE-AB0)/(AB1-AB0)-1;
 for(let t=-1;t<=1.001;t+=.5){stroke(ctx,[P([t,-1,-1]),P([t,1,-1])],c.border,.8);stroke(ctx,[P([-1,t,-1]),P([1,t,-1])],c.border,.8);}
 // Exclusion threshold plane. The volume above it is rigorously fold-free.
 const square=[[-1,-1,level],[1,-1,level],[1,1,level],[-1,1,level]].map(P);
 ctx.save();ctx.fillStyle=c.muted;ctx.globalAlpha=.12;ctx.beginPath();ctx.moveTo(...square[0].slice(0,2));for(const p of square.slice(1))ctx.lineTo(...p.slice(0,2));ctx.closePath();ctx.fill();ctx.restore();
 stroke(ctx,[...square,square[0]],c.muted,1,[5,4],.7);
 if(surface){
  const faces=[];for(let i=1;i<nat.mesh.length;i++)for(let j=1;j<nat.mesh[i].length;j++){const q=[nat.mesh[i-1][j-1],nat.mesh[i][j-1],nat.mesh[i][j],nat.mesh[i-1][j]],p=q.map(points);faces.push({p,depth:p.reduce((s,v)=>s+v[2],0)/4,rare:q.some(v=>v.mu>1)});}
  faces.sort((a,b)=>a.depth-b.depth);for(const f of faces){ctx.save();ctx.beginPath();ctx.moveTo(f.p[0][0],f.p[0][1]);for(const p of f.p.slice(1))ctx.lineTo(p[0],p[1]);ctx.closePath();ctx.fillStyle=f.rare?c.b:c.muted;ctx.globalAlpha=f.rare?.26:.10;ctx.fill();ctx.strokeStyle=c.border;ctx.globalAlpha=.5;ctx.lineWidth=.5;ctx.stroke();ctx.restore();}
 }
 if(ghost)for(const r of nat.ridge)splitCurve(r,pts=>{stroke(ctx,pts.map(points),c.bg,5,[],.85);stroke(ctx,pts.map(points),c.b,2.7);});
 const sel=nat.rows.map(g=>({s:g.s,a:alpha,b:g.s-Math.exp(-alpha*g.ell)}));
 stroke(ctx,sel.map(points),c.bg,5.5,[],.9);stroke(ctx,sel.map(points),c.a,3);
 const O=P([-1,-1,-1]);for(const [v,t] of [[[1.13,-1,-1],'b'],[[-1,1.13,-1],'s'],[[-1,-1,1.13],'α']]){const q=P(v);stroke(ctx,[O,q],c.fg,1.1,[],.65);if(q[0]>10&&q[0]<w-10&&q[1]>10&&q[1]<h-10)label(ctx,[clamp(q[0],15,w-15),clamp(q[1]-10,12,h-12)],t,c.fg);}
 if(hinges)circle(ctx,points({s:SC,a:AC,b:L.B([SC,0],AC)[0]}),5,c.bg,c.hinge,2);
 circle(ctx,points(natPoint()),5.8,c.bg,c.a,2.4);
}
function natPlaneDraw(c){
 const {ctx,w,h}=prep(plane),left=44,right=11,top=12,bottom=34,pw=w-left-right,ph=h-top-bottom;
 const X=s=>left+(s-SB0)/(SB1-SB0)*pw,Y=a=>top+(AB1-a)/(AB1-AB0)*ph;
 natPlane={left,top,pw,ph};
 ctx.save();ctx.fillStyle=c.muted;ctx.globalAlpha=.15;ctx.fillRect(left,top,pw,Y(EXCLUDE)-top);
 if(nat.sc!==null){ctx.fillRect(X(nat.sc),top,X(SB1)-X(nat.sc),ph);}
 ctx.restore();
 for(const s of [1.05,1.2,1.35,1.5]){stroke(ctx,[[X(s),top],[X(s),top+ph]],c.border,.75);label(ctx,[X(s),top+ph+13],s.toFixed(2),c.muted);}
 for(const a of [.1,.3,.5,.7]){stroke(ctx,[[left,Y(a)],[left+pw,Y(a)]],c.border,.75);label(ctx,[left-6,Y(a)],a.toFixed(1),c.muted,'right');}
 ctx.strokeStyle=c.border;ctx.strokeRect(left,top,pw,ph);
 stroke(ctx,[[left,Y(EXCLUDE)],[left+pw,Y(EXCLUDE)]],c.muted,1.5,[4,3]);
 label(ctx,[left+5,top+10],'α ≥ 0.420649 (rounded)',c.fg,'left');
 if(ghost)for(const r of nat.ridge)splitCurve(r,pts=>stroke(ctx,pts.map(q=>[X(q.s),Y(q.a)]),c.b,2.5));
 stroke(ctx,[[left,Y(alpha)],[left+pw,Y(alpha)]],c.a,1.5,[4,3]);
 if(hinges)circle(ctx,[X(SC),Y(AC)],4.4,c.bg,c.hinge,2);
 const q=natPoint();circle(ctx,[X(q.s),Y(q.a)],5,c.bg,c.a,2);
 label(ctx,[left+pw/2,h-7],'Real state s',c.fg);
 ctx.save();ctx.translate(10,top+ph/2);ctx.rotate(-PI/2);label(ctx,[0,0],'Exponent α',c.fg);ctx.restore();
}
function cuspModel(){
 const center=SC,b0=L.B([center,0],AC)[0],rad=.022,evalAt=(r,t)=>{const u=r*Math.cos(t),v=r*Math.sin(t),state=[center+rad*u,rad*v],b=L.B(state,AC);return{u,v,b:b[0],im:b[1],state};};
 let max=0,mesh=[],curves=[];
 for(let i=0;i<=16;i++){const row=[];for(let j=0;j<=64;j++){const q=evalAt(i/16,-PI+2*PI*j/64);max=Math.max(max,Math.abs(q.b-b0),Math.abs(q.im));row.push(q)}mesh.push(row);}
 for(let k=0;k<6;k++){const t0=k*PI/3,pts=[evalAt(0,0)];for(let i=1;i<=80;i++){const r=i/80,t=k===0||k===3?t0:bis(t=>evalAt(r,t).im,t0-.28,t0+.28);if(t===null)break;pts.push(evalAt(r,t));}const kind=pts.at(-1).b>b0?'after':'before';curves.push({pts,kind,principal:true});}
 return {mode:'cusp',a:AC,center,b0,rad,max,mesh,curves};
}
function makePhase(){
 const samples=[];const n=Math.ceil(tmax/.055);
 for(let i=0;i<=n;i++){const t=tmax*i/n;if(t===0&&Math.abs(sigma-1)<1e-10)continue;const z=M.zeta(sigma,t);if(!z.every(Number.isFinite))continue;samples.push({t,z,mag:norm(z),gap:norm(z)<threshold});}
 let span=Math.max(.5,...samples.map(p=>p.mag));const segments=[];for(const p of samples){if(!segments.length||segments.at(-1).gap!==p.gap)segments.push({gap:p.gap,pts:[]});segments.at(-1).pts.push(p);}
 phase={samples,segments,span,gaps:segments.filter(s=>s.gap).length};phaseGeometry=null;
}
function buildPhaseGeometry(){
 const raw=p=>[(p.t/tmax-.5)*3,p.z[0]/phase.span*1.75,p.z[1]/phase.span*1.75];
 let transforms=[],last=null,pending=false,breaks=[],routes=[],count=0,all=[];
 const apply=v=>transforms.reduce((q,r)=>rot(q,r.axis,r.angle),v);
 for(const seg of phase.segments){
  if(seg.gap){pending=true;routes.push({kind:'gap',pts:seg.pts.map(p=>({world:raw(p),p}))});continue;}
  if(!seg.pts.length)continue;
  const start=raw(seg.pts[0]),next=seg.pts.length>1?raw(seg.pts[1]):add(start,[.01,0,0]);
  let ref=null;
  if(pending&&last){
   const tangent=unit(apply(sub(next,start))),basis=Math.abs(tangent[2])<.8?[0,0,1]:[0,1,0],axis=unit(cross(tangent,basis)),a=PI/2*morph;
   transforms.push({axis,angle:a});breaks.push(last.slice());count++;
  }
  const anchor=last&&pending?mix3(start,last,morph):last?start:start;
  // Transform displacement from segment start, then anchor it to the preceding hinge.
  const origin=(last&&pending)?anchor:start;
  const pts=seg.pts.map(p=>({world:add(origin,apply(sub(raw(p),start))),p}));
  if(!pending&&last){const delta=sub(last,pts[0].world);for(const q of pts)q.world=add(q.world,delta);}
  last=pts.at(-1).world;pending=false;
  routes.push({kind:count?'after':'before',pts});all.push(...pts.map(q=>q.world));
 }
 if(!all.length)all=phase.samples.map(raw);
 const mins=[0,1,2].map(i=>Math.min(...all.map(p=>p[i]))),maxs=[0,1,2].map(i=>Math.max(...all.map(p=>p[i]))),center=mins.map((x,i)=>(x+maxs[i])/2),extent=Math.max(.5,...maxs.map((x,i)=>(x-mins[i])/2));
 const normalized=p=>scale(sub(p,center),1/extent);
 for(const r of routes)for(const q of r.pts)q.world=normalized(q.world);
 return {routes,hinges:breaks.map(normalized),count};
}
function mix3(a,b,t){return a.map((v,i)=>mix(v,b[i],t));}
function rebuild(){if(mode==='natural'){if(!nat)nat=buildNatural();}else if(mode==='phase')makePhase();else model=mode==='cusp'?cuspModel():L.make(mode,alpha);schedule();}
function getSpan(){if(!model)return 1;const ss=model.curves.map(c=>Math.abs(c.pts.at(-1).b-model.b0)).filter(v=>v>1e-14);return Math.min(...ss);}
function chosen(){return mode==='phase'?(selection+1)/2*tmax:model.b0+selection*getSpan();}
function pointsAt(){const b=chosen(),out=[];for(const c of model.curves){if(!ghost&&!c.principal)continue;for(let j=1;j<c.pts.length;j++){const p=c.pts[j-1],q=c.pts[j];if((p.b-b)*(q.b-b)<=0&&p.b!==q.b){const f=(b-p.b)/(q.b-p.b),r={u:mix(p.u,q.u,f),v:mix(p.v,q.v,f),b,c};if(!out.some(z=>Math.hypot(z.u-r.u,z.v-r.v)<1e-6&&z.c.principal===c.principal))out.push(r);break;}}}return out;}
const varNames=['--foreground','--muted-foreground','--border','--background','--viz-series-1','--viz-series-2','--viz-series-3'];
function colors(){let e=document.createElement('span');root.append(e);const c={};for(const v of varNames){e.style.color='var('+v+')';c[v]=getComputedStyle(e).color}e.remove();return {fg:c[varNames[0]],muted:c[varNames[1]],border:c[varNames[2]],bg:c[varNames[3]],a:c[varNames[4]],b:c[varNames[5]],hinge:c[varNames[6]]};}
function prep(canvas){const r=canvas.getBoundingClientRect(),w=Math.max(240,r.width),h=Math.max(220,r.height),d=Math.min(2,window.devicePixelRatio||1);if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);}const ctx=canvas.getContext('2d');ctx.setTransform(d,0,0,d,0,0);ctx.clearRect(0,0,w,h);ctx.lineCap='round';ctx.lineJoin='round';return{ctx,w,h};}
function stroke(ctx,pts,col,width=1,dash=[],opacity=1){if(pts.length<2)return;ctx.save();ctx.strokeStyle=col;ctx.globalAlpha=opacity;ctx.lineWidth=width;ctx.setLineDash(dash);ctx.beginPath();ctx.moveTo(pts[0][0],pts[0][1]);for(const p of pts.slice(1))ctx.lineTo(p[0],p[1]);ctx.stroke();ctx.restore();}
function circle(ctx,p,r,fill,col,width=1){ctx.beginPath();ctx.arc(p[0],p[1],r,0,2*PI);ctx.fillStyle=fill;ctx.fill();if(col){ctx.strokeStyle=col;ctx.lineWidth=width;ctx.stroke();}}
function label(ctx,p,t,c,align='center'){ctx.save();ctx.fillStyle=c;ctx.font='12px system-ui';ctx.textAlign=align;ctx.textBaseline='middle';ctx.fillText(t,...p);ctx.restore();}
function sceneDraw(c){
 if(mode==='natural'){natDraw(c);return;}
 const {ctx,w,h}=prep(scene),k=Math.min((w-62)/2.95,(h-52)/2.8)*zoom,cx=w/2+pan[0],cy=h/2+pan[1],C=Math.cos,S=Math.sin;
 function P(p){const [x,y,z]=p;return[cx+k*(C(yaw)*x-S(yaw)*y),cy+k*(S(pitch)*(S(yaw)*x+C(yaw)*y)-C(pitch)*z),C(pitch)*(S(yaw)*x+C(yaw)*y)+S(pitch)*z];}
 const tone=r=>r.kind==='before'?c.a:r.kind==='after'?c.b:c.muted;
 if(mode==='phase'){
  if(!phaseGeometry)phaseGeometry=buildPhaseGeometry();
  const g=phaseGeometry;
  for(let t=-1;t<=1.01;t+=.5){stroke(ctx,[P([t,-1,0]),P([t,1,0])],c.border,.7,[],.6);stroke(ctx,[P([-1,t,0]),P([1,t,0])],c.border,.7,[],.6);}
  for(const r of g.routes){if(r.kind==='gap'&&!ghost)continue;stroke(ctx,r.pts.map(q=>P(q.world)),tone(r),r.kind==='gap'?1.4:3,r.kind==='gap'?[4,5]:[],r.kind==='gap'?.45:1);}
  if(hinges)for(const q of g.hinges)circle(ctx,P(q),4,c.bg,c.hinge,2);
  let selected=null,dist=Infinity;
  for(const r of g.routes)for(const p of r.pts){const d=Math.abs(p.p.t-chosen());if(d<dist){selected=p;dist=d;}}
  if(selected)circle(ctx,P(selected.world),5,c.bg,c.fg,2);
  return;
 }
 const d=model;
 const raw=q=>[(q.b-d.b0)/d.max,q.u,q.v];
 const deform=(q,curve)=>{let [x,u,v]=raw(q);if(curve.kind==='after'&&morph!==1){const r=Math.hypot(u,v),theta=(curve.angle===undefined?Math.atan2(v,u):curve.angle)*morph;u=r*Math.cos(theta);v=r*Math.sin(theta);}return [x,u,v];};
 for(let t=-1;t<=1.01;t+=.5){stroke(ctx,[P([t,-1,0]),P([t,1,0])],c.border,.8,[],.7);stroke(ctx,[P([-1,t,0]),P([1,t,0])],c.border,.8,[],.7);}
 if(surface){
  const faces=[];for(let i=1;i<d.mesh.length;i++)for(let j=1;j<d.mesh[i].length;j++){const q=[d.mesh[i-1][j-1],d.mesh[i][j-1],d.mesh[i][j],d.mesh[i-1][j]],p=q.map(v=>P(raw(v)));faces.push({p,depth:p.reduce((s,v)=>s+v[2],0)/4,im:q.reduce((s,v)=>s+v.im,0)/4});}
  faces.sort((a,b)=>a.depth-b.depth);
  for(const f of faces){ctx.save();ctx.beginPath();ctx.moveTo(f.p[0][0],f.p[0][1]);for(const p of f.p.slice(1))ctx.lineTo(p[0],p[1]);ctx.closePath();ctx.fillStyle=c.muted;ctx.globalAlpha=.065+.18*Math.min(1,Math.abs(f.im)/d.max);ctx.fill();ctx.strokeStyle=c.border;ctx.lineWidth=.55;ctx.globalAlpha=.55;ctx.stroke();ctx.restore();}
 }
 // True curves are shown even during a partial display morph, but thinner.
 for(const r of d.curves){if(!r.principal&&!ghost)continue;const isMorph=r.kind==='after'&&morph!==1;if(isMorph&&ghost)stroke(ctx,r.pts.map(q=>P(raw(q))),tone(r),1.3,[4,5],.55);const pp=r.pts.map(q=>P(deform(q,r)));stroke(ctx,pp,c.bg,5.5,[],.85);stroke(ctx,pp,tone(r),3,(!r.principal||isMorph)?[6,4]:[]);}
 const x=(chosen()-d.b0)/d.max;stroke(ctx,[[x,-1,-1],[x,1,-1],[x,1,1],[x,-1,1],[x,-1,-1]].map(P),c.muted,1,[3,5],.65);
 for(const q of pointsAt())circle(ctx,P(deform(q,q.c)),5,c.bg,tone(q.c),2);
 if(hinges)circle(ctx,P([0,0,0]),5,c.bg,c.hinge,2);
 const O=P([0,0,0]);for(const [v,t] of [[[1.14,0,0],'Re b'],[[0,1.14,0],mode==='pole'?'Re z':'Re Δs'],[[0,0,1.14],mode==='pole'?'Im z':'Im Δs']]){const q=P(v);stroke(ctx,[O,q],c.fg,1.1,[],.7);if(q[0]>14&&q[0]<w-14&&q[1]>15&&q[1]<h-15)label(ctx,[clamp(q[0]+(q[0]<cx?-15:15),30,w-30),clamp(q[1]+(v[2]?-11:11),12,h-12)],t,c.fg);}
}
function planeDraw(c){
 if(mode==='natural'){natPlaneDraw(c);return;}
 const {ctx,w,h}=prep(plane),cx=(w+20)/2,cy=(h-20)/2,k=Math.min((w-67)/2.05,(h-55)/2.05),P=(u,v)=>[cx+k*u,cy-k*v];
 let range=mode==='phase'?phase.span:model.rad;
 ctx.strokeStyle=c.border;ctx.strokeRect(cx-k,cy-k,2*k,2*k);
 for(const t of [-1,-.5,0,.5,1]){stroke(ctx,[P(t,-1),P(t,1)],t===0?c.fg:c.border,t===0?1:.65,[],t===0?.65:.85);stroke(ctx,[P(-1,t),P(1,t)],t===0?c.fg:c.border,t===0?1:.65,[],t===0?.65:.85);}
 const fmt=v=>Math.abs(v)<1e-12?'0':Number(v.toPrecision(2)).toString();
 for(const t of [-1,0,1]){label(ctx,[cx+k*t,cy+k+12],fmt(t*range),c.muted);if(t)label(ctx,[cx-k-6,cy-k*t],fmt(t*range),c.muted,'right');}
 label(ctx,[cx,h-8],mode==='phase'?'Re ζ':mode==='pole'?'Re z':'Re Δs',c.fg);
 ctx.save();ctx.translate(9,cy);ctx.rotate(-PI/2);label(ctx,[0,0],mode==='phase'?'Im ζ':mode==='pole'?'Im z':'Im Δs',c.fg);ctx.restore();
 planeHits=[];
 if(mode==='phase'){
  for(const s of phase.segments){if(s.gap&&!ghost)continue;const pp=s.pts.map(q=>P(q.z[0]/range,q.z[1]/range));stroke(ctx,pp,s.gap?c.muted:c.a,s.gap?1:1.8,s.gap?[3,4]:[]);for(let i=0;i<pp.length;i++)planeHits.push({p:pp[i],value:2*s.pts[i].t/tmax-1});}
  ctx.beginPath();ctx.arc(cx,cy,Math.min(k,k*threshold/range),0,2*PI);ctx.strokeStyle=c.hinge;ctx.setLineDash([4,3]);ctx.stroke();ctx.setLineDash([]);
  const q=phase.samples.reduce((a,b)=>Math.abs(a.t-chosen())<Math.abs(b.t-chosen())?a:b);circle(ctx,P(q.z[0]/range,q.z[1]/range),4.6,c.bg,c.a,2);
 }else{
  for(const r of model.curves){if(!r.principal&&!ghost)continue;const pp=r.pts.map(q=>P(q.u,q.v));stroke(ctx,pp,r.kind==='before'?c.a:c.b,2.5,r.principal?[]:[5,4]);for(let i=0;i<pp.length;i++)planeHits.push({p:pp[i],value:clamp((r.pts[i].b-model.b0)/getSpan(),-1,1)});}
  for(const p of pointsAt())circle(ctx,P(p.u,p.v),4.8,c.bg,p.c.kind==='before'?c.a:c.b,2);
  if(hinges)circle(ctx,[cx,cy],3.7,c.bg,c.hinge,1.8);
 }
}
function readout(){
 if(mode==='natural'){
  const q=natPoint(),roots=gateRoots(q),glob=alpha>=EXCLUDE,cap=q.cap<1;
  const h=Math.min(5e-5*q.s,(q.s-1)/100),qp=(gateAt(q.s+h,alpha).q-gateAt(q.s-h,alpha).q)/(2*h),curvature=-alpha*Math.exp(-alpha*q.ell)*(qp+alpha*q.q*q.q);
  $('zi-pv').textContent=q.s.toFixed(6);$('zi-av').textContent=alpha.toFixed(6);
  $('zi-hud').textContent='Real fixed-point surface · b = '+q.b.toFixed(8);
  $('zi-gate-mu').textContent='μ ≈ '+q.mu.toPrecision(6)+' · B′ ≈ '+(1-q.mu).toPrecision(5)+' · B″ ≈ '+curvature.toPrecision(4);
  $('zi-gate-vars').textContent='L ≈ '+q.ell.toPrecision(5)+' · q ≈ '+q.q.toPrecision(5)+' · b ≈ '+q.b.toFixed(6);
  $('zi-gate-cap').textContent='max over α of μ ≈ '+q.cap.toPrecision(6)+(roots.length?' · fold α ≈ '+roots.map(a=>a.toFixed(5)).join(', '):' · no α root estimated');
  $('zi-gate-verdict').textContent=glob?'Excluded globally on s > 1 (global interval bound α ≥ '+EXCLUDE.toFixed(15)+').':cap?'Locally excluded for all α by estimated envelope < 1.':Math.abs(q.mu-1)<1e-5?'Near a numerical fold/cusp candidate (μ ≈ 1).':'Regular point in the sampled model (μ ≠ 1).';
  $('zi-status').textContent='Cusp marker: α ≈ '+AC.toFixed(9)+' · shaded upper region: global interval exclusion · right shaded region: numerical local envelope exclusion.';
  return;
 }
 $('zi-pv').textContent=mode==='phase'?chosen().toFixed(2):chosen().toFixed(mode==='pole'?3:9);$('zi-mv').textContent=Math.round(morph*100)+'%';
 if(mode==='phase'){const q=phase.samples.reduce((a,b)=>Math.abs(a.t-chosen())<Math.abs(b.t-chosen())?a:b);$('zi-hud').textContent='Geometric phase scan · '+phase.gaps+' threshold gaps';$('zi-status').textContent='ζ('+sigma.toFixed(2)+' + '+q.t.toFixed(2)+'i) ≈ '+q.z[0].toFixed(4)+(q.z[1]>=0?' + ':' − ')+Math.abs(q.z[1]).toFixed(4)+'i · rotated segments are display geometry, not analytic continuation.';}
 else{const pts=pointsAt(),lift=pts.filter(q=>!q.c.principal).length;$('zi-hud').textContent=mode==='pole'?'Pole preimage · b₀ = 1':(mode==='fold'?'Numerical fold':'Cubic cusp · α ≈ '+AC.toFixed(9))+' · b₀ = '+model.b0.toFixed(8);$('zi-status').textContent=pts.length+' selected '+(mode==='pole'?'preimage projections':'fixed-point roots (interpolated)')+(lift?' · '+lift+' lifted sheet':'')+(morph<1?' · partial morph is illustrative; plane shows the actual locus.':mode==='pole'?(alpha<1?' · no principal-sheet route after b=1; lifted sheets only.':' · not an attractor.'):' · attraction not certified.');}
}
function draw(){frame=null;if((mode==='natural'&&!nat)||(mode==='phase'&&!phase)||(mode!=='phase'&&mode!=='natural'&&!model))return;const c=colors();sceneDraw(c);planeDraw(c);readout();}
function schedule(){if(frame===null)frame=requestAnimationFrame(draw);}
function stop(){if(anim){cancelAnimationFrame(anim.id);anim=null;}$('zi-play').textContent=mode==='natural'?'Sweep s':mode==='phase'?'Play scan':'Play crossing';$('zi-mplay').textContent='Play morph';}
function play(which){if(anim&&anim.which===which){stop();return;}stop();const reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
 const duration=which==='morph'?2600:5000,start=performance.now(),control=which==='morph'?$('zi-mplay'):$('zi-play');control.textContent='Pause';
 const update=f=>{if(which==='morph'){morph=f;$('zi-morph').value=String(Math.round(f*100));phaseGeometry=null;}else{selection=-1+2*f;$('zi-param').value=String(Math.round(selection*100));}schedule();};
 if(reduced){update(1);stop();return;}
 function tick(now){const f=clamp((now-start)/duration,0,1);update(f);if(f<1)anim.id=requestAnimationFrame(tick);else stop();}
 anim={which,id:requestAnimationFrame(tick)};update(0);
}
function camera(y,p){yaw=y;pitch=p;pan=[0,0];zoom=1;schedule();}
function changeMode(m){stop();mode=m;for(const k of ['natural','pole','fold','cusp','phase'])$('zi-'+k).setAttribute('aria-pressed',String(k===m));const isPhase=m==='phase',isCusp=m==='cusp',isNatural=m==='natural';
 $('zi-alpha-wrap').hidden=isPhase||isCusp;$('zi-morph-wrap').hidden=isNatural;$('zi-gate-detail').hidden=!isNatural;$('zi-plane-title').textContent=isNatural?'Fold-permission plane':'Complex plane';$('zi-complex').textContent=isNatural?'s–α plane':'Complex plane';plane.setAttribute('aria-label',isNatural?'Parameter plane s and alpha showing numerical fold ridge and analytic exclusion boundary. Click to select.':'Complex state or zeta phase trace. Click to select.');$('zi-ghost-label').textContent=isNatural?'Fold ridge':'Ghost routes';for(const id of ['zi-sigma-wrap','zi-tmax-wrap','zi-thresh-wrap'])$(id).hidden=!isPhase;$('zi-surface-wrap').hidden=isPhase;
 if(!isPhase&&!isCusp){alpha=isNatural?naturalAlpha:m==='pole'?poleAlpha:foldAlpha;$('zi-alpha').min=isNatural?'.02':'.25';$('zi-alpha').max=isNatural?'.85':m==='pole'?'2':'.418';$('zi-alpha').step=isNatural?'any':m==='pole'?'.01':'.001';$('zi-alpha').value=String(alpha);$('zi-av').textContent=alpha.toFixed(m==='pole'?2:3);}
 $('zi-key1').textContent=isNatural?'Selected α section':isPhase?'Unfolded segment':'Before break';$('zi-key2').textContent=isNatural?'Natural fold ridge':isPhase?'Rotated segment':'After break';$('zi-key3-line').style.color=isNatural?'var(--muted-foreground)':'var(--viz-series-2)';$('zi-key3').textContent=isNatural?'Exclusion boundary':isPhase?'Threshold gap':'Other sheet / morph';
 $('zi-param-name').textContent=isNatural?'Real state s':isPhase?'Height t':'Shift b';$('zi-play').textContent=isNatural?'Sweep s':isPhase?'Play scan':'Play crossing';$('zi-center').textContent=isNatural?'At cusp s':isPhase?'At first gap':'At break';selection=isNatural?2*(SC-SB0)/(SB1-SB0)-1:isPhase?-.3:.35;$('zi-param').step=isNatural?'any':'1';$('zi-param').value=String(isNatural?selection*100:Math.round(selection*100));morph=1;$('zi-morph').value='100';camera(.62,.49);rebuild();}
 for(const m of ['natural','pole','fold','cusp','phase'])$('zi-'+m).addEventListener('click',()=>changeMode(m));
 $('zi-alpha').addEventListener('input',e=>{stop();alpha=+e.target.value;if(mode==='natural')naturalAlpha=alpha;else if(mode==='pole')poleAlpha=alpha;else foldAlpha=alpha;$('zi-av').textContent=alpha.toFixed(mode==='pole'?2:3);rebuild();});
 for(const [id,key] of [['zi-sigma','sigma'],['zi-tmax','tmax'],['zi-thresh','threshold']])$(id).addEventListener('input',e=>{stop();const v=+e.target.value;if(key==='sigma'){sigma=v;$('zi-sv').textContent=v.toFixed(2);}else if(key==='tmax'){tmax=v;$('zi-tv').textContent=String(v);}else{threshold=v;$('zi-hv').textContent=v.toFixed(2);}rebuild();});
 $('zi-param').addEventListener('input',e=>{stop();selection=+e.target.value/100;schedule();});
 $('zi-morph').addEventListener('input',e=>{stop();morph=+e.target.value/100;phaseGeometry=null;schedule();});
 $('zi-play').addEventListener('click',()=>play('parameter'));$('zi-mplay').addEventListener('click',()=>play('morph'));
 $('zi-center').addEventListener('click',()=>{stop();selection=mode==='natural'?2*(SC-SB0)/(SB1-SB0)-1:mode==='phase'?(phase.segments.find(s=>s.gap)?.pts[0].t??0)*2/tmax-1:0;$('zi-param').value=String(Math.round(selection*100));schedule();});
 $('zi-critical').addEventListener('click',()=>{stop();alpha=AC;naturalAlpha=AC;selection=2*(SC-SB0)/(SB1-SB0)-1;$('zi-alpha').value=String(alpha);$('zi-param').value=String(selection*100);rebuild();});
 $('zi-forbid').addEventListener('click',()=>{stop();alpha=.421;naturalAlpha=alpha;$('zi-alpha').value=String(alpha);rebuild();});
 $('zi-surface').addEventListener('change',e=>{surface=e.target.checked;schedule();});$('zi-ghost').addEventListener('change',e=>{ghost=e.target.checked;schedule();});$('zi-hinges').addEventListener('change',e=>{hinges=e.target.checked;schedule();});
 $('zi-iso').addEventListener('click',()=>camera(.62,.49));$('zi-reset').addEventListener('click',()=>camera(.62,.49));$('zi-complex').addEventListener('click',()=>camera(-PI/2,0));$('zi-sideview').addEventListener('click',()=>camera(0,0));$('zi-in').addEventListener('click',()=>{zoom=clamp(zoom*1.22,.5,4);schedule();});$('zi-out').addEventListener('click',()=>{zoom=clamp(zoom/1.22,.5,4);schedule();});$('zi-azminus').addEventListener('click',()=>{yaw-=PI/9;schedule();});$('zi-azplus').addEventListener('click',()=>{yaw+=PI/9;schedule();});
 const pointers=new Map();
 scene.addEventListener('pointerdown',e=>{pointers.set(e.pointerId,[e.clientX,e.clientY]);scene.setPointerCapture?.(e.pointerId);});
 scene.addEventListener('pointermove',e=>{const old=pointers.get(e.pointerId);if(!old)return;const dx=e.clientX-old[0],dy=e.clientY-old[1];if(pointers.size>1){const other=[...pointers.entries()].find(([id])=>id!==e.pointerId)[1],a=Math.hypot(old[0]-other[0],old[1]-other[1]),b=Math.hypot(e.clientX-other[0],e.clientY-other[1]);if(a>4)zoom=clamp(zoom*b/a,.5,4);}else if(e.shiftKey){pan[0]+=dx;pan[1]+=dy;}else{yaw+=dx*.009;pitch=clamp(pitch+dy*.009,-1.52,1.52);}pointers.set(e.pointerId,[e.clientX,e.clientY]);schedule();});
 for(const event of ['pointerup','pointercancel','lostpointercapture'])scene.addEventListener(event,e=>pointers.delete(e.pointerId));
 scene.addEventListener('wheel',e=>{e.preventDefault();zoom=clamp(zoom*Math.exp(-e.deltaY*.0015),.5,4);schedule();},{passive:false});
 scene.addEventListener('dblclick',()=>camera(.62,.49));
 plane.addEventListener('pointerdown',e=>{const r=plane.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;if(mode==='natural'&&natPlane){const {left,top,pw,ph}=natPlane;if(x<left||x>left+pw||y<top||y>top+ph)return;stop();selection=2*(x-left)/pw-1;alpha=AB1-(y-top)/ph*(AB1-AB0);naturalAlpha=alpha;
 // Snap to the displayed numerical fold ridge within 12 screen pixels.
 let p0=null,bestDistance=12;for(const track of nat.ridge)for(const q of track){if(!q)continue;const px=left+(q.s-SB0)/(SB1-SB0)*pw,py=top+(AB1-q.a)/(AB1-AB0)*ph,d=Math.hypot(px-x,py-y);if(d<bestDistance){bestDistance=d;p0=q;}}
 if(p0){alpha=p0.a;naturalAlpha=alpha;selection=2*(p0.s-SB0)/(SB1-SB0)-1;}
 $('zi-alpha').value=String(alpha);$('zi-param').value=String(Math.round(selection*100));schedule();return;}let best=null,d=Infinity;for(const q of planeHits){const dd=Math.hypot(q.p[0]-x,q.p[1]-y);if(dd<d){d=dd;best=q;}}if(best&&d<24){stop();selection=best.value;$('zi-param').value=String(Math.round(selection*100));schedule();}});
 const ro=new ResizeObserver(schedule);ro.observe(scene);ro.observe(plane);if(window.matchMedia)window.matchMedia('(prefers-color-scheme: dark)').addEventListener?.('change',schedule);
 changeMode('natural');
})();
