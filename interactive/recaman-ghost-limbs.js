(function(){
'use strict';
const $=id=>document.getElementById(id), D=window.RecamanGhost.compute(250000),fmt=x=>x.toLocaleString('en-US'),colors=['#3157a8','#d27816','#8759b9'],labels=['accepted subtraction','nonpositive wall','previously visited'];
const svgNS='http://www.w3.org/2000/svg';
function shape(parent,tag,attr,text){const el=document.createElementNS(svgNS,tag);for(const [k,v] of Object.entries(attr))el.setAttribute(k,v);if(text!=null)el.textContent=text;parent.append(el);return el}
function line(p,x1,y1,x2,y2,stroke,extra={}){return shape(p,'line',{x1,y1,x2,y2,stroke,...extra})}
function txt(p,x,y,t,extra={}){return shape(p,'text',{x,y,'font-size':11,fill:'#52617c',...extra},t)}
function point(p,x,y,r,fill,extra={}){return shape(p,'circle',{cx:x,cy:y,r,fill,...extra})}
const tail=D.N,wall=D.wall[tail],collision=D.collision[tail];
$('rg-rejected').textContent=fmt(wall+collision);$('rg-wall').textContent=fmt(wall);$('rg-collision').textContent=fmt(collision);
let n=6,angle=90,playing=false,timer=0,marker;
function makeTimeline(){
 const p=$('rg-timeline');line(p,20,92,780,92,'#9ba9c4');const w=760/250;
 for(let k=0;k<250;k++){const a=k*1000,b=a+1000,wa=D.wall[b]-D.wall[a],co=D.collision[b]-D.collision[a],ac=1000-wa-co,x=20+k*w;let y=92;for(const [v,c] of [[wa,colors[1]],[co,colors[2]],[ac,'#dce5f6']]){const h=v*.075;y-=h;shape(p,'rect',{x,y,width:w+.1,height:h,fill:c})}}
 for(const i of [0,50000,100000,150000,200000,250000])txt(p,20+760*i/tail,110,fmt(i),{'text-anchor':i===0?'start':i===tail?'end':'middle'});
 marker=line(p,20,10,20,94,'#17233b',{'stroke-width':2});
 p.addEventListener('click',e=>{const r=p.getBoundingClientRect(),x=(e.clientX-r.left)*800/r.width;select(Math.round((x-20)/760*tail))});
}
function drawOrbit(){
 const p=$('rg-orbit');p.replaceChildren();const lo=Math.max(0,n-18),hi=Math.min(tail,n+18);
 let min=0,max=1;for(let i=lo;i<=hi;i++){min=Math.min(min,D.actual[i],i?D.ghost[i]:0);max=Math.max(max,D.actual[i],i?D.ghost[i]:0)}
 const X=i=>32+366*(i-lo)/Math.max(1,hi-lo),Y=v=>250-218*(v-min)/(max-min);
 line(p,32,Y(0),398,Y(0),'#9ba9c4',{'stroke-dasharray':'4 3'});txt(p,30,Y(0)-5,'0',{'text-anchor':'end'});
 let d='';for(let i=lo;i<=hi;i++)d+=(i===lo?'M':'L')+X(i)+' '+Y(D.actual[i])+' ';
 shape(p,'path',{d,fill:'none',stroke:colors[0],'stroke-width':1.8});
 for(let i=Math.max(1,lo);i<=hi;i++){const reason=D.reasons[i];if(reason){line(p,X(i),Y(D.actual[i]),X(i),Y(D.ghost[i]),colors[reason],{'stroke-dasharray':'2 4',opacity:i===n?1:.35});point(p,X(i),Y(D.ghost[i]),i===n?5:2.5,colors[reason]);}}
 line(p,X(n),26,X(n),258,'#9ba9c4',{'stroke-dasharray':'4 3'});point(p,X(n),Y(D.actual[n]),5,colors[0],{stroke:'#fff','stroke-width':1.5});
 txt(p,32,275,fmt(lo));txt(p,398,275,fmt(hi),{'text-anchor':'end'});txt(p,215,292,'Step n',{'text-anchor':'middle'});txt(p,32,15,'State / candidate'); 
 $('rg-readout').textContent='Step '+fmt(n)+': aₙ₋₁ = '+fmt(D.actual[n-1])+', candidate '+fmt(D.ghost[n])+', aₙ = '+fmt(D.actual[n])+' · '+labels[D.reasons[n]]+'.';
}
function drawRoute(){
 const p=$('rg-route');p.replaceChildren();const reason=D.reasons[n],cx=210,cy=190,R=125,rad=angle*Math.PI/180;
 line(p,45,cy,375,cy,'#9ba9c4');line(p,cx,24,cx,230,'#9ba9c4',{'stroke-dasharray':'4 3'});
 shape(p,'path',{d:'M85 190 A125 125 0 0 1 335 190',fill:'none',stroke:reason?colors[reason]:'#9ba9c4','stroke-width':2.5,'stroke-dasharray':reason?'':'5 4'});
 point(p,85,cy,5,reason?colors[reason]:colors[0]);point(p,335,cy,5,reason?colors[0]:'#9ba9c4');point(p,cx,cy-R,4,'#d27816');
 txt(p,85,214,reason?'−1 ghost':'−1 accepted',{'text-anchor':'middle'});txt(p,335,214,reason?'+1 accepted':'+1 unused',{'text-anchor':'middle'});txt(p,cx,50,'i · perpendicular',{'text-anchor':'middle'});txt(p,cx,242,'Normalized displacement (z − aₙ₋₁)/n',{'text-anchor':'middle'});
 if(reason){const x=cx+R*Math.cos(rad),y=cy-R*Math.sin(rad);line(p,cx,cy,x,y,colors[reason],{'stroke-width':2});point(p,x,y,6,colors[reason]);const [zr,zi]=window.RecamanGhost.lift(D.actual[n-1],n,rad);$('rg-route-out').textContent='zₙ('+angle+'°) = '+zr.toLocaleString('en-US',{maximumFractionDigits:2})+' + '+zi.toLocaleString('en-US',{maximumFractionDigits:2})+'i · exact endpoint distance 2n = '+fmt(2*n)+'.';}
 else $('rg-route-out').textContent='No rejected subtraction at this step. Select a break to activate the shadow path.';
 $('rg-angle-out').textContent=angle+'°';
}
function select(value){if(!Number.isFinite(value))return;n=Math.max(1,Math.min(tail,Math.round(value)));$('rg-step').value=n;$('rg-step-out').textContent=fmt(n);$('rg-jump').value=n;const x=20+760*n/tail;marker.setAttribute('x1',x);marker.setAttribute('x2',x);drawOrbit();drawRoute()}
function adjacent(dir){const a=D.breaks;let l=0,r=a.length;while(l<r){const m=(l+r)>>1;if(a[m]<n+(dir>0?1:0))l=m+1;else r=m}const idx=dir>0?l:l-1;if(idx>=0&&idx<a.length)select(a[idx])}
function stop(){playing=false;clearInterval(timer);$('rg-play').textContent='Play steps'}
$('rg-step').addEventListener('input',e=>{stop();select(+e.target.value)});$('rg-jump').addEventListener('change',e=>{stop();select(+e.target.value)});
$('rg-prev').addEventListener('click',()=>{stop();adjacent(-1)});$('rg-next').addEventListener('click',()=>{stop();adjacent(1)});
$('rg-angle').addEventListener('input',e=>{angle=+e.target.value;drawRoute()});for(const [id,a] of [['rg-perp',90],['rg-ghost',180]])$(id).addEventListener('click',()=>{angle=a;$('rg-angle').value=a;drawRoute()});
$('rg-play').addEventListener('click',()=>{if(playing)return stop();if(n===tail)select(1);playing=true;$('rg-play').textContent='Pause';timer=setInterval(()=>{if(n>=tail)return stop();select(n+1)},140)});
window.addEventListener('pagehide',stop);makeTimeline();select(n);
})();
