/* Mathematical plates. The onscreen canvas and GIF use the same frame function. */
(function (root,factory) {
  'use strict';
  if (typeof module === 'object') module.exports = factory(require('./chamber-math.js'),require('../assets/atlas-gif.js'));
  else root.ChamberFilm = factory(root.ChamberMath,root.AtlasGif);
})(globalThis,function (math,gif) {
  'use strict';
  const W=900, H=510, duration=6000, count=60, tau=2*Math.PI;
  const ink='#11142b', paper='#fff9ed', gray='#b9bfdc', line='#383c60',
    lilac='#baacff', orange='#ff914a', gold='#ffdb59';
  const fmt=x=>x===0 ? '0' : String(Number(x.toPrecision(6))).replace('-','−');
  const seq=(n,f)=>Array.from({length:n},(_,i)=>f(i));
  const titles={green:'Cusp average',star:'Local star product',heights:'Cycle heights',series:'Star product series',
    twins:'Prime factors',phase:'Upper phase',cap:'Tower width',catalan:'Beta disk'};
  function modes(A) {
    if (!A.valid) return [];
    if (A.room==='arakelov') return A.compact ? ['green','star','heights','series'] : ['series','heights'];
    return [A.mode||A.room];
  }
  function at(p,n) { return Math.min(n-1,Math.floor(p*n)); }
  function pen(c) {
    function text(str,x,y,size=21,color=paper,align='left',family='monospace',max=W-76) {
      c.fillStyle=color; c.textAlign=align; c.font=size+'px '+family; c.fillText(str,x,y,max);
    }
    function path(points,color,width=1,fill=false) {
      c.beginPath(); c.moveTo(...points[0]);
      for (let i=1;i<points.length;++i) c.lineTo(...points[i]);
      if (fill) { c.fillStyle=color; c.fill(); }
      else { c.strokeStyle=color; c.lineWidth=width; c.stroke(); }
    }
    function segment(x,y,u,v,color=line,width=1) {path([[x,y],[u,v]],color,width);}
    function dot(x,y,r,color=gold) {
      c.fillStyle=color; c.beginPath(); c.arc(x,y,r,0,tau); c.fill();
    }
    function probe(x,y) {dot(x,y,15,'#ffdb5933');dot(x,y,8,ink);dot(x,y,5,gold);}
    function foot(a,b) {
      segment(36,440,864,440);
      text(a,38,484,23,paper,'left','monospace',470);
      text(b,862,484,22,gold,'right','monospace',340);
    }
    return {text,path,segment,dot,probe,foot};
  }
  function green(g,A,p) {
    const scale=t=>A.floor+(25-A.floor)*t;
    const y=scale(p), v=math.green(A,y,y);
    // Fixed axes in (y1,y2); a signed height scale is declared on the plate.
    const h=Math.abs(math.green(A,25,25)-math.green(A,A.floor,A.floor)) + 38;
    const mid=(math.green(A,25,25)+math.green(A,A.floor,A.floor))/2;
    const project=(u,v)=>[420+(u-v)*362,154+(u+v)*87-142*(math.green(A,scale(u),scale(v))-mid)/h];
    const grid=seq(29,i=>i/28);
    for(const u of grid) {
      g.path(grid.map(v=>project(u,v)),u===0||u===1?lilac:'#8179c8',1.2);
      g.path(grid.map(v=>project(v,u)),u===0||u===1?orange:'#ff985888',1.2);
    }
    g.path(grid.map(u=>project(u,u)),gold,2);
    g.path(seq(65,i=>project(p,i/64)),paper,2.8);
    g.path(seq(65,i=>project(i/64,p)),paper,2.8);
    g.probe(...project(p,p));
    g.text('y2',66,368,24,orange);g.text('y1',751,368,24,lilac);
    g.text('w = '+fmt(A.weight),861,101,20,gray,'right');
    g.text(A.floor+' ≤ y ≤ 25',861,131,19,gray,'right');
    g.foot('y1 = y2 = '+y.toFixed(2),'mean G ≈ '+fmt(v));
  }
  function star(g,A,p) {
    const y=t=>A.floor*(1+3*t);
    const sample=t=>math.localStar(A,y(t),y(t));
    const lo=sample(0), now=sample(p);
    for (const [key,label,x,color] of [['curvature','Curvature density',62,lilac],['first','Mean Green density',494,orange]]) {
      const maximum=Math.abs(lo[key])||1;
      const xy=t=>[x+330*t,254-108*sample(t)[key]/maximum];
      g.text(label,x,111,24,color);
      g.segment(x,130,x,374,line);g.segment(x,254,x+330,254,gray);
      g.path(seq(101,i=>xy(i/100)),color,3);
      g.segment(x+330*p,131,x+330*p,374,line);g.probe(...xy(p));
      g.text('≈ '+fmt(now[key]),x,410,23,paper);
    }
    g.foot('y1 = y2 = '+y(p).toFixed(2),'w x w(r) = '+fmt(A.pair));
  }
  function heights(g,A,p) {
    const rows=A.rows.filter(x=>x.kind==='compact');
    const max=Math.max(...rows.map(x=>Math.abs(x.height))) || 1;
    const split=rows.some(x=>x.height>0) && rows.some(x=>x.height<0);
    const base=split?248:rows[0].height<=0?144:389;
    const step=796/rows.length, idx=at(p,rows.length);
    g.text('T(m) in increasing m',46,102,21,gray);
    g.text('k = '+A.inputs.k+'    '+rows.length+' compact cycles',854,102,21,lilac,'right');
    g.segment(44,base,856,base,gray);
    rows.forEach((row,i)=>{
      const x=52+(i+0.5)*step, y=base-(split?130:237)*row.height/max;
      const color=i===idx?gold:row.m===A.M.m||row.m===A.R.m?orange:lilac;
      g.segment(x,base,x,y,color,Math.max(4,step*0.6));
      if(i===idx) g.probe(x,y);
      if(i%5===0) g.text(row.m,x,420,18,gray,'center');
    });
    g.foot('m = '+rows[idx].m+'   ·   vol = '+rows[idx].volume,'height ≈ '+fmt(rows[idx].height));
  }
  function series(g,A,p) {
    // Fixed imaginary part of tau with |q| = exp(-1/22). Each point is a partial sum.
    const points=[[0,0]]; let x=0,y=0;
    A.spectrum.forEach((a,i)=>{
      const angle=tau*(i+1)*p, radius=a*Math.exp(-(i+1)/22);
      x+=radius*Math.cos(angle); y+=radius*Math.sin(angle); points.push([x,y]);
    });
    const max=Math.max(...points.map(([a,b])=>Math.hypot(a,b)))||1;
    const coords=points.map(([a,b])=>[307+165*a/max,246-165*b/max]);
    g.segment(68,246,548,246); g.segment(307,74,307,421);
    g.text('Im',326,94,18,gray);g.text('Re',514,273,18,gray);
    g.path(coords,lilac,2.2);
    coords.forEach(([a,b],i)=>{ if(i&&A.spectrum[i-1])g.dot(a,b,2.7,orange); });
    g.probe(...coords.at(-1));
    g.text('120 coefficients',565,145,24,paper);
    g.text('deg(A * T(n) * Ck)',565,183,23,gold);
    g.text('|q| = exp(−1/22)',565,232,21,gray);
    g.text('Scale ≈ '+fmt(max),565,267,21,gray);
    g.text('Re ≈ '+fmt(x),565,326,22,paper);
    g.text('Im ≈ '+fmt(y),565,360,22,paper);
    g.foot('arg q / 2π = '+p.toFixed(3),'w = '+fmt(A.weight));
  }
  function twins(g,A,p) {
    const active=at(p,A.strip.length);
    g.text('Ω(m² − 1)',45,107,24,gray);
    g.text('Two factors',856,107,22,gold,'right');
    const unit=Math.min(22,240/Math.max(...A.strip.map(r=>r.omega)));
    for(let j=0;j<=Math.floor(245/unit);j+=2) {
      const y=374-j*unit;
      g.segment(55,y,857,y,j===2?gold:line);g.text(j,43,y+6,18,gray,'right');
    }
    A.strip.forEach(({centre,omega},i)=>{
      const x=68+i*19.4, y=374-unit*omega;
      const color=omega===2?gold:centre===A.inputs.m?orange:lilac;
      if (centre===A.inputs.m) g.segment(x,118,x,388,orange,2);
      g.segment(x,374,x,y,color,11);
      if(i===active) g.probe(x,y);
      if(i%5===0) g.text(centre,x,414,18,gray,'center');
    });
    const row=A.strip[active];
    g.foot('Probe m = '+row.centre+'   Ω = '+row.omega,'Selected m = '+A.inputs.m);
  }
  function tower(g,A,p) {
    if (A.mode==='cap') {
      const path=A.path, current=path[at(p,path.length)];
      const X=i=>65+774*(i-1)/Math.max(1,path.length-1), Y=u=>396-293*u;
      const top=path.map(row=>[X(row.i),Y(row.top)]);
      const bottom=path.map(row=>[X(row.i),Y(row.bottom)]);
      g.path(top.concat([...bottom].reverse()),'#393260',1,true);
      g.path(top,lilac,3);g.path(bottom,orange,3);
      g.text('1',48,Y(1)+5,19,gray,'right');g.text('0',48,Y(0)+5,19,gray,'right');
      g.segment(65,Y(0),839,Y(0));g.segment(65,Y(0),65,Y(1));
      const x=X(current.i);
      g.segment(x,Y(current.top),x,Y(current.bottom),gold,3);
      g.probe(x,Y(current.top));g.probe(x,Y(current.bottom));
      g.text('p / P* = '+(A.inputs.ratio/100).toFixed(2),854,102,21,gray,'right');
      g.text('Paired depth',838,380,19,gray,'right');
      g.foot('n = '+current.i+'   ·   repeated pair','width ≈ '+fmt(current.width));
    } else {
      const pos=t=>[65+128*t,380-(math.phase(t).v-1)*830];
      const t=6*p, xy=pos(t);
      g.segment(65,380,833,380);g.segment(65,113,833,113,line,2);
      g.path(seq(181,i=>pos(i/30)),lilac,4);
      g.segment(193,113,193,380,orange,1.8);
      g.text('v max ≈ '+fmt(A.ceiling.v),836,101,21,gold,'right');
      g.text('1',41,386,20,gray);
      g.dot(...pos(A.t),8,orange);g.probe(...xy);
      for(let i=0;i<=6;++i)g.text(i,65+128*i,414,19,gray,'center');
      g.foot('t = '+t.toFixed(2)+'    v ≈ '+fmt(math.phase(t).v),'Selected t = '+A.t);
    }
  }
  function catalan(g,A,p) {
    const row=A.path[at(p,A.path.length)], center=218;
    g.path(seq(161,i=>[center+145*Math.cos(tau*i/160),243+145*Math.sin(tau*i/160)]),lilac,3);
    g.segment(58,243,380,243);g.segment(center,86,center,401);
    g.dot(center,243,5,orange);g.probe(center+1.45*A.inputs.w,243);
    g.text('−1',48,252,17,gray,'right');g.text('1',382,252,17,gray);
    g.text('w = '+A.inputs.w/100,center,420,21,paper,'center');
    g.text('log10 truncation bound',443,111,21,gray);
    const xy=r=>[450+383*(r.i-1)/Math.max(1,A.path.length-1),142+223*Math.log10(4*r.i+1)/Math.log10(4*A.path.length+1)];
    g.segment(450,142,833,142);g.path(A.path.map(xy),orange,3);
    g.probe(...xy(row));
    g.text('0',430,149,18,gray,'right');
    g.text('≈ '+fmt(-A.s*Math.log10(4*row.i+1)),450,399,23,gold);
    g.foot('Pairs = '+row.i+'   s = '+fmt(A.s),'sum ≈ '+fmt(row.total));
  }
  function draw(c,A,mode,p) {
    if(!modes(A).includes(mode)) throw new RangeError('No plate for these hypotheses.');
    p=Math.max(0,Math.min(1,p));
    c.save();
    c.setTransform(c.canvas.width/W,0,0,c.canvas.height/H,0,0);
    c.fillStyle=ink; c.fillRect(0,0,W,H);
    const g=pen(c);
    g.text(titles[mode],37,51,32,paper,'left','Georgia, serif');
    const {D,m,k,a,b}=A.inputs;
    const label=D ? 'D '+D+'  ·  k '+k+'  ·  m '+m+'  ·  (a,b) '+a+','+b : 'ENCAPSULATOR P   /   FINITE VIEW';
    g.text(label,862,48,19,lilac,'right','monospace',485);
    ({green,star,heights,series,twins,phase:tower,cap:tower,catalan})[mode](g,A,p);
    c.restore();
  }
  function palette() {
    const colors=[ink,line,paper,gray,gold,orange,lilac,'#8179c8','#393260'];
    const out=new Uint8Array(768);
    const rgb=s=>[1,3,5].map(i=>parseInt(s.slice(i,i+2),16));
    const bg=rgb(ink);
    colors.forEach((hex,i)=>rgb(hex).forEach((v,k)=>{
      for(let t=0;t<28;t++)out[3*(i*28+t)+k]=Math.round(bg[k]+(v-bg[k])*t/27);
    }));
    return out;
  }
  async function encode(canvas,A,mode,progress) {
    const w=canvas.width=600, h=canvas.height=340;
    const c=canvas.getContext('2d',{willReadFrequently:true});
    const colors=palette(), encoder=new gif.Encoder(w,h,{palette:colors,loop:0});
    const quantize=gif.makeQuantizer(colors);
    let previous=null;
    for(let i=0;i<count;i++) {
      draw(c,A,mode,i/(count-1));
      const frame=quantize(c.getImageData(0,0,w,h).data), part=gif.delta(previous,frame,w,h);
      encoder.addFrame(part.indices,{...part,delay:duration/(10*count)});
      previous=frame;
      if (progress) await progress(i+1,count);
    }
    return encoder.finish();
  }
  return {draw,encode,modes,titles,duration};
});
