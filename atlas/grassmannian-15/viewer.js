'use strict';
const D=JSON.parse(document.getElementById('study').textContent);
const G=D.golay, $=id=>document.getElementById(id);
const put=(id,value)=>$(id).textContent=String(value);
const table=(headers,rows)=>'<table><thead><tr>'+headers.map(x=>'<th>'+x+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>'<tr>'+r.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
const label=(x,y,s,c='#d4d5ed',size=14)=>'<text text-anchor="middle" x="'+x+'" y="'+y+'" fill="'+c+'" font-size="'+size+'" font-family="monospace">'+s+'</text>';
const circle=(x,y,r,c,stroke='none')=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="'+stroke+'"/>';
const gcd=(a,b)=>b===0?Math.abs(a):gcd(b,a%b);
const allViews=Array.from(document.querySelectorAll('nav button'));
function openView(key){
  allViews.forEach(b=>{
    const name=b.dataset.view;
    $(name).hidden=name!==key;
    b.setAttribute('aria-pressed',String(name===key));
  });
}
allViews.forEach(b=>b.onclick=()=>openView(b.dataset.view));
openView('orbit');
let motion=1;
function orbit(){
  const n=Number($('step').value), k=motion*n;
  const record=G.powers[gcd(k,15)];
  const cycles=record.cycle_lengths;
  put('cycle',Array.from(new Set(cycles)).map(x=>x+'^'+cycles.filter(t=>t===x).length).join(' · '));
  put('power',n);put('fixed',record.trace_on_24);put('words',record.fixed_words);put('octads',record.fixed_octads);
  $('rule150').setAttribute('aria-pressed',motion===1);
  $('rule90').setAttribute('aria-pressed',motion===11);
  put('poly','Generator on H   ·   '+(motion===1?'x⁴ + x + 1':'x⁴ + x³ + 1'));
  let svg='';
  for(const cycle of G.cycles){
    const count=cycle.length,r={1:0,15:169,5:112,3:57}[count];
    if(r)svg+=circle(240,199,r,'none','#5d578c');
    for(let i=0;i<count;i++){
      const a=2*Math.PI*i/count-Math.PI/2;
      const x=240+r*Math.cos(a),y=199+r*Math.sin(a);
      const isImage=i===k%count, fixed=k%count===0;
      svg+=circle(x,y,17,isImage?'#ffda4d':fixed?'#bdb1fc':'#2c2a56',fixed?'#ffda4d':'#8379bb');
      svg+=label(x,y+5,cycle[i],isImage||fixed?'#141330':'#fff');
    }
  }
  $('atlas').innerHTML=svg;
}
$('rule90').onclick=()=>{motion=11;orbit();};
$('rule150').onclick=()=>{motion=1;orbit();};
$('back').onclick=()=>{$('step').value=(Number($('step').value)+15)%16;orbit();};
$('advance').onclick=()=>{$('step').value=(Number($('step').value)+1)%16;orbit();};
$('step').oninput=orbit;
const codes={110011:'A','011110':'B',101101:'C'};
const badge=c=>'<span class="symbol '+codes[c]+'">'+codes[c]+' · '+c+'</span>';
function primal(z){
  const v=z.map(x=>4*x-z.reduce((s,t)=>s+t,0)),u=[-3,-1,1,3],w=[];
  for(let i=0;i<4;i++)for(let j=i+1;j<4;j++)w.push(u[i]*v[j]-u[j]*v[i]);
  const d=w.reduce(gcd,0);
  return w.map(x=>Math.abs(x/d)%2).join('');
}
function analyse(m){
  const values=[1,3,5,7].map(k=>(m*2**k-1)/3);
  const factors=new Map();
  values.forEach((x,i)=>{
    function take(p){
      if(!factors.has(p))factors.set(p,[0,0,0,0]);
      while(x%p===0){factors.get(p)[i]++;x/=p;}
    }
    for(let p=2;p*p<=x;p++)if(x%p===0)take(p);
    if(x>1)take(x);
  });
  const rows=[...factors].sort(([a],[b])=>a-b).map(([p,z])=>[p,z,primal(z)]);
  const cover=[...new Set(rows.map(row=>codes[row[2]]))].sort();
  return {rows,values,cover};
}
function flight(){
  const m=Number($('seed').value);
  const valid=Number.isInteger(m)&&m>=5&&m<=599999&&m%6===5;
  put('error',valid?'':'Enter an integer of the form 6t + 5 from 5 through 599999.');
  if(!valid){for(const id of ['answer','values','prime-table'])put(id,'');return;}
  const {rows,values,cover}=analyse(m);
  put('values','m = '+m+'   →   '+values.join(' · '));
  put('answer',cover.join(' + ')+'   /   '+cover.length+' of 3 planes represented');
  $('prime-table').innerHTML=table(['Prime','Valuations','Primitive bits'],rows.map(([p,z,c])=>[p,'('+z.join(', ')+')',badge(c)]));
}
$('seed').onchange=flight;$('compute').onclick=flight;
for(const m of [5,11,17,137,1001]){
  const b=document.createElement('button');
  b.textContent=String(m);b.onclick=()=>{$('seed').value=m;flight();};$('examples').append(b);
}
$('plane-table').innerHTML=table(['Plane','State masks','Orbit size','Four octad labels'],
 G.pencil.map(i=>[badge(G.symbols[i]),G.planes[i].join(', '),G.plane_orbits.find(x=>x.includes(i)).length,G.octad_halves[i].map(x=>x+16).join(', ')]).sort((x,y)=>x[0].localeCompare(y[0])));
$('hits').innerHTML=['C','AC','BC','ABC'].map(x=>'<div><small>'+x.split('').join(' + ')+'</small><b>'+D.flights.hits[x].toLocaleString('en')+'</b></div>').join('');
function modular(){
  const n=Number($('degree').value),row=D.modular.first_fourier_jacobi[n-1];
  put('which','n = '+n);put('an',G.eta[n-1]);put('tn',D.modular.symmetric_trace[n]);
  const powers=Object.keys(row).map(Number).sort((a,b)=>a-b);
  $('fj').innerHTML=powers.map((k,i)=>{
    const x=row[k],sign=x<0?' − ':i?' + ':'';
    return sign+(Math.abs(x)===1&&k?'':Math.abs(x))+(k===0?'':k===1?'y':'y<sup>'+k+'</sup>');
  }).join('');
  put('moments','At y = 1 the sum is '+powers.reduce((s,k)=>s+row[k],0)+'. Half the second moment in the y-exponent is '+powers.reduce((s,k)=>s+k*k*row[k]/2,0)+', matching the newform coefficient.');
}
$('degree').oninput=modular;
const pairs=entry=>entry.last_relation.map(([i,r])=>'('+i+', '+r+')').join(' ');
function rank(){
  const j=Number($('depth').value),data=D.ranks.profiles[j],w=data.first_full_width,size=data.directions;
  put('j',j);put('small-r',data.rank[256]);put('full-r',size);put('full-d',w.toLocaleString('en'));
  put('last',j>=11?'The last two columns to separate come from depth 11. At steps 52,201,960 and 52,201,962 their bits are 0 and 1.':'The last relation involves '+data.last_relation.length+' columns and disappears at width '+w+'.');
  const points=Object.entries(data.rank).map(([d,r])=>[Number(d),r]);
  points.push([w-1,size-1],[w,size]);points.sort((a,b)=>a[0]-b[0]);
  const X=v=>55+(Math.log2(v)-6)*45,Y=r=>227-189*r/size;
  let svg='';
  for(const q of [0,.5,1]){
    const y=Y(q*size);
    svg+='<path d="M55 '+y+' h405" stroke="#47466b"/>'+label(25,y+5,100*q+'%');
  }
  for(const x of [64,256,1024,4096,32768])svg+=label(X(x),251,x);
  svg+='<polyline fill="none" stroke="#b6a4ff" stroke-width="3" points="'+points.map(([x,y])=>X(x)+','+Y(y)).join(' ')+'"/>';
  for(const [x,y] of points)svg+=circle(X(x),Y(y),3.6,'#b6a4ff');
  svg+=circle(X(w),Y(size),7,'#ffda4d')+label(X(w),19,w,'#ffda4d',16);
  $('chart').innerHTML=svg;
}
$('depth').oninput=rank;
$('full-table').innerHTML=table(['j','D','Final relation, summed modulo 2'],D.ranks.profiles.map(e=>[e.depth,e.first_full_width,pairs(e)]));
$('controls').innerHTML=table(['Slip placement','Rank range','Median','Rank ≤ 221'],[['uniform','Uniform'],['local','Within blocks'],['gaps','Reordered gaps'],['rotate','Rotated blocks']].map(([k,t])=>{
  const v=D.controls[k];return [t,v.min+'–'+v.max,v.median,v.at_or_below+' / 500'];
}));
orbit();flight();modular();rank();
