
  (function(){
    "use strict";
    const root=document.getElementById("zeta-boundary-lab");
    const $=id=>root.querySelector("#"+id);
    const data=window.ZetaBoundaryAtlasData;
    const A=window.ZetaBranchingAnalysis;
    const state={alpha:.35,b:1.06,zoom:0,log:true,gap:"fold"};
    const svgNS="http://www.w3.org/2000/svg";
    const ids=["zbb-map","zbb-slice"];
    const labels=["1","2","3","4","5–8","9–16","Unresolved"];
    const vars=["--viz-series-1","--viz-series-2","--viz-series-3","--viz-series-4","--viz-series-5","--viz-series-6","--muted-foreground"];
    const resolve=v=>{const test=document.createElement("span");test.style.color="var("+v+")";root.append(test);const color=getComputedStyle(test).color;test.remove();return color};
    const colors=()=>vars.map(resolve);
    const cat=q=>q===0?6:q<=4?q-1:q<=8?4:5;
    const svgEl=(name,attrs={},text)=>{const e=document.createElementNS(svgNS,name);for(const [k,v] of Object.entries(attrs))e.setAttribute(k,String(v));if(text!==undefined)e.textContent=text;return e};
    function el(parent,name,attrs,text){const e=svgEl(name,attrs,text);parent.append(e);return e}
    const lin=(a,b,c,d)=>v=>c+(v-a)*(d-c)/(b-a);
    const params=()=>({alpha:state.alpha,b:state.b,N:3,lam:1,a:0,cut:0});
    const bound=()=>data.maps[state.zoom];
    let sliceCache=null, rasterCache={}, selectedTimer, drawTimer;
    function sync(){
      const m=bound(), alpha=$("zbb-alpha"), b=$("zbb-b");
      alpha.min=m.a0;alpha.max=m.a1;b.min=m.b0;b.max=m.b1;
      alpha.value=state.alpha;b.value=state.b;
      $("zbb-av").textContent=state.alpha.toFixed(3);
      $("zbb-bv").textContent=state.b.toFixed(3);
      $("zbb-full").setAttribute("aria-pressed",String(state.zoom===0));
      $("zbb-cusp").setAttribute("aria-pressed",String(state.zoom===1));
      $("zbb-linear").setAttribute("aria-pressed",String(!state.log));
      $("zbb-log").setAttribute("aria-pressed",String(state.log));
    }
    function theme(){
      const key=$("zbb-period-key");key.replaceChildren();
      const c=colors();
      labels.forEach((v,i)=>{const span=document.createElement("span");span.className="z-key";const sw=document.createElement("span");sw.className="z-swatch";sw.style.background=c[i];span.append(sw,document.createTextNode(v));key.append(span)});
    }
    function raster(m){
      const cs=colors(),k=state.zoom+cs.join("/");
      if(rasterCache[k])return rasterCache[k];
      const canvas=document.createElement("canvas");canvas.width=m.w;canvas.height=m.h;
      const c=canvas.getContext("2d");
      for(let j=0;j<m.h;j++)for(let i=0;i<m.w;i++){
        c.fillStyle=cs[cat(m.cells[j*m.w+i])];c.globalAlpha=.72;c.fillRect(i,m.h-1-j,1,1);
      }
      c.globalAlpha=1;
      return rasterCache[k]=canvas.toDataURL("image/png");
    }
    function frame(id,domain,xlabel,ylabel){
      const svg=$(id),w=Math.max(280,svg.clientWidth),h=Math.max(210,svg.clientHeight);
      svg.setAttribute("viewBox","0 0 "+w+" "+h);svg.replaceChildren();
      const left=64,right=15,top=15,bottom=37,pw=w-left-right,ph=h-top-bottom;
      const X=lin(domain[0],domain[1],left,left+pw),Y=lin(domain[2],domain[3],top+ph,top);
      const Xinv=lin(left,left+pw,domain[0],domain[1]),Yinv=lin(top+ph,top,domain[2],domain[3]);
      const defs=el(svg,"defs"),clip=el(defs,"clipPath",{id:id+"-clip"});
      el(clip,"rect",{x:left,y:top,width:pw,height:ph});
      const marks=el(svg,"g",{"clip-path":"url(#"+id+"-clip)"});
      return {svg,w,h,left,top,pw,ph,X,Y,Xinv,Yinv,domain,marks,xlabel,ylabel};
    }
    function axes(f,xt,yt,xformat=v=>v.toFixed(2),yformat=v=>v.toFixed(2)){
      const {svg,left,top,pw,ph,X,Y,domain,w,h}=f;
      const c="var(--border)";
      el(svg,"rect",{x:left,y:top,width:pw,height:ph,fill:"none",stroke:c,"data-chart-frame":""});
      xt.filter(v=>v>=domain[0]-1e-8&&v<=domain[1]+1e-8).forEach(v=>{const x=X(v);el(svg,"path",{d:"M"+x+","+(top+ph)+" v5",stroke:c,fill:"none"});el(svg,"text",{x,y:top+ph+17,"text-anchor":x<left+5?"start":x>left+pw-5?"end":"middle"},xformat(v))});
      yt.filter(v=>v>=domain[2]-1e-8&&v<=domain[3]+1e-8).forEach(v=>{const y=Y(v);el(svg,"path",{d:"M"+left+","+y+" h-5",stroke:c,fill:"none"});el(svg,"text",{x:left-9,y:y+4,"text-anchor":"end"},yformat(v))});
      el(svg,"text",{x:left+pw/2,y:h-3,"text-anchor":"middle",class:"axis-title","data-axis":"x"},f.xlabel);
      el(svg,"text",{x:12,y:top+ph/2,transform:"rotate(-90 12 "+(top+ph/2)+")","text-anchor":"middle",class:"axis-title","data-axis":"y"},f.ylabel);
    }
    function path(f,points,color,width,dash,alpha=1){
      let d="",pen=false;
      for(const q of points){if(!q||!q.every(Number.isFinite)){pen=false;continue}d+=(pen?"L":"M")+f.X(q[0]).toFixed(2)+","+f.Y(q[1]).toFixed(2);pen=true}
      return el(f.marks,"path",{d,fill:"none",stroke:color,"stroke-width":width,"stroke-dasharray":dash||"",opacity:alpha,"stroke-linecap":"round","stroke-linejoin":"round"});
    }
    function lineHalo(f,points,dash){
      path(f,points,"var(--background)",4.2,dash);
      path(f,points,"var(--foreground)",1.9,dash);
    }
    function pole(f){
      if(f.domain[0]<=1&&f.domain[1]>=1)path(f,[[1,f.domain[2]],[1,f.domain[3]]],"var(--red)",1.7,"3 4");
    }
    function hit(f,click,kind){
      const hit=el(f.svg,"rect",{x:f.left,y:f.top,width:f.pw,height:f.ph,fill:"transparent",class:"cursor-interaction z-hit","data-chart-hit":"","data-chart-hover-overlay":"cross-series","aria-label":kind});
      hit.addEventListener("pointerdown",e=>{
        const r=f.svg.getBoundingClientRect(),x=(e.clientX-r.left)*f.w/r.width,y=(e.clientY-r.top)*f.h/r.height;
        if(x<f.left||x>f.left+f.pw||y<f.top||y>f.top+f.ph)return;
        click(f.Xinv(x),f.Yinv(y));
      });
    }
    function drawMap(){
      const m=bound(),f=frame("zbb-map",[m.b0,m.b1,m.a0,m.a1],"Shift b","Exponent α");
      el(f.marks,"image",{x:f.left,y:f.top,width:f.pw,height:f.ph,href:raster(m),preserveAspectRatio:"none",style:"image-rendering:pixelated"});
      pole(f);
      data.collisions.forEach(curve=>lineHalo(f,curve,"5 5"));
      data.folds.forEach(curve=>lineHalo(f,curve,""));
      const cp=data.cusp;
      const cx=f.X(cp.b),cy=f.Y(cp.alpha);
      el(f.marks,"circle",{cx,cy,r:5,fill:"var(--background)",stroke:"var(--foreground)","stroke-width":2});
      if(state.zoom===1)el(f.svg,"text",{x:cx-7,y:cy-8,"text-anchor":"end"},"Local cusp");
      const x=f.X(state.b),y=f.Y(state.alpha);
      path(f,[[state.b,m.a0],[state.b,m.a1]],"var(--background)",2,"2 3");
      path(f,[[m.b0,state.alpha],[m.b1,state.alpha]],"var(--background)",2,"2 3");
      el(f.marks,"circle",{cx:x,cy:y,r:6,fill:"var(--background)",stroke:"var(--foreground)","stroke-width":2});
      el(f.marks,"circle",{cx:x,cy:y,r:2.4,fill:"var(--foreground)"});
      const narrow=f.w<450,xt=state.zoom?(narrow?[.90,1,1.10]:[.9,.95,1,1.05,1.1,1.15]):(narrow?[-1,0,1,2]:[-1.2,-.5,0,.5,1,1.5,2,2.5]);
      const yt=state.zoom?[.25,.30,.35,.40,.45]:[.25,.5,1,1.5,2];
      axes(f,xt,yt,v=>Number(v.toFixed(2)).toString(),v=>Number(v.toFixed(2)).toString());
      hit(f,(b,a)=>{state.b=Math.round(b*1000)/1000;state.alpha=Math.round(a*1000)/1000;change(true)},"Select a parameter point");
    }
    function foldWidth(a){
      function at(curve){
        if(a<curve[0][1]||a>curve[curve.length-1][1])return null;
        let lo=0,hi=curve.length-1;while(hi-lo>1){let m=(lo+hi)>>1;if(curve[m][1]<=a)lo=m;else hi=m;}
        let p=curve[lo],q=curve[hi],t=(a-p[1])/(q[1]-p[1]);return p[0]+t*(q[0]-p[0]);
      }
      const l=at(data.folds[0]),r=at(data.folds[1]);return l===null||r===null?null:Math.abs(l-r);
    }
    function drawGap(){
      const m=bound(),kind=state.gap,detail=$("zbb-gap-detail");
      $("zbb-gap-title").textContent=kind==="fold"?"Fold gap · Δb":kind==="pole"?"Pole jump · ΔC":"Zeta ghost limbs · lifted plane";
      for(const [id,k] of [["zbb-fold-gap","fold"],["zbb-pole-gap","pole"],["zbb-ghost-mode","ghost"]])$(id).setAttribute("aria-pressed",String(k===kind));
      if(kind==="ghost"){
        const curves=window.ZetaBoundaryGhost.limbs(state.b,state.alpha),all=curves.flatMap(c=>c.points).filter(Boolean);
        if(!all.length){detail.textContent="No numerically resolved limbs.";return;}
        const xs=all.map(p=>p.z[0]),ys=all.map(p=>p.z[1]);let xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);
        const mid=(xmin+xmax)/2,my=(ymin+ymax)/2;const svg=$("zbb-gap"),span=Math.max(1e-12,xmax-xmin,ymax-ymin)*.6,w=Math.max(280,svg.clientWidth),h=Math.max(210,svg.clientHeight),aspect=(w-79)/(h-52);
        let xspan=span*Math.max(1,aspect),yspan=span*Math.max(1,1/aspect);
        const f=frame("zbb-gap",[mid-xspan,mid+xspan,my-yspan,my+yspan],"Re z","Im z");
        const pal=["var(--orange)","var(--purple)","var(--viz-series-1)","var(--viz-series-5)"];
        curves.forEach((c,i)=>path(f,c.points.map(p=>p?p.z:null),pal[Math.floor(i/2)],2,c.k<0?"4 3":""));
        const ticks=(lo,hi)=>[lo,(lo+hi)/2,hi];
        axes(f,ticks(mid-xspan,mid+xspan),ticks(my-yspan,my+yspan),v=>v.toPrecision(3),v=>v.toPrecision(3));
        detail.textContent=all.length+" sampled preimages; k = ±2, ±4, ±8, ±16 (dashed: negative k). Worst |ζ(w)−target| ≈ "+Math.max(...all.map(p=>p.error)).toExponential(2)+". Lifted sheets, not necessarily principal-sheet orbits.";
        return;
      }
      const f=frame("zbb-gap",[0,kind==="fold"?.13:9.5,m.a0,m.a1],kind==="fold"?"Fold separation Δb":"Pole jump ΔC","Exponent α"),pts=[];
      for(let j=0;j<=240;j++){
        const a=m.a0+(m.a1-m.a0)*j/240,v=kind==="fold"?foldWidth(a):3**a;
        if(v!==null)pts.push([v,a]);
      }
      if(kind==="fold"&&data.cusp.alpha>=m.a0&&data.cusp.alpha<=m.a1)pts.push([0,data.cusp.alpha]);
      if(pts.length>1){
        pts.sort((a,b)=>a[1]-b[1]);
        const d="M"+f.X(0)+","+f.Y(pts[0][1])+" "+pts.map(p=>"L"+f.X(p[0])+","+f.Y(p[1])).join(" ")+" L"+f.X(0)+","+f.Y(pts[pts.length-1][1])+" Z";
        el(f.marks,"path",{d,fill:"var(--orange)",opacity:.15});
        path(f,pts,"var(--orange)",2.6,"");
      }
      const v=kind==="fold"?foldWidth(state.alpha):3**state.alpha;
      path(f,[[0,state.alpha],[f.domain[1],state.alpha]],"var(--foreground)",1.3,"3 3");
      if(v!==null)el(f.marks,"circle",{cx:f.X(v),cy:f.Y(state.alpha),r:5,fill:"var(--background)",stroke:"var(--orange)","stroke-width":2});
      const yt=state.zoom?[.25,.30,.35,.40,.45]:[.25,.5,1,1.5,2];
      axes(f,kind==="fold"?[0,.03,.06,.09,.12]:[0,3,6,9],yt,v=>Number(v.toFixed(2)).toString(),v=>Number(v.toFixed(2)).toString());
      hit(f,(_,a)=>{state.alpha=Math.round(a*1000)/1000;change(true)},"Select an exponent in the gap view");
      detail.textContent=kind==="fold"?(v===null?"No traced fold pair at the selected α.":"Δb ≈ "+v.toPrecision(5)+"; separation of the two traced fixed-point folds."):"ΔC = 3^α = "+v.toPrecision(6)+"; an exact jump in the transformed C coordinate, not a b-width.";
    }
    function orbit(b,a,n=248){
      const p=params();let s=b+.7137**a,ss=[],gs=[];
      for(let i=0;i<n;i++){if(s===1||!Number.isFinite(s))return {q:0,gs};const g=A.G(s,p);s=b+Math.exp(a*g.log);if(i>=n-48){ss.push(s);gs.push(g)}}
      let q=0;outer:for(let k=1;k<=16;k++){for(let j=0;j<Math.max(16,2*k);j++){const i=ss.length-1-j;if(Math.abs(ss[i]-ss[i-k])>1e-8*Math.max(1,Math.abs(ss[i])))continue outer;}q=k;break}
      return {q,gs};
    }
    function buildSlice(){
      const m=bound(),p=params(),key=[state.alpha,state.zoom].join("/");
      if(sliceCache?.key===key)return sliceCache;
      const n=235,obs=[];
      for(let i=0;i<n;i++){
        const b=m.b0+(m.b1-m.b0)*(i+.5)/n;
        const o=orbit(b,p.alpha);
        const final=o.q?o.gs.slice(-o.q):o.gs.slice(-16);
        obs.push({b,final});
      }
      sliceCache={key,obs,fixed:A.fixedCurves(p),pairs:A.pairCurves(p)};
      return sliceCache;
    }
    function sliceHeight(q){return state.log?Math.max(-30,q.log/Math.LN10):q.x}
    function branches(f,curve,color,side){
      let stable=[],unstable=[];
      function flush(){if(stable.length>1)path(f,stable,color,1.9,"");if(unstable.length>1)path(f,unstable,color,1.8,"4 4");stable=[];unstable=[]}
      let prev=null,prevG=null,prevStable=true;
      for(const p of curve){
        const g=p&&(side?p[side]:p);
        if(!p||!g||!Number.isFinite(g.log)||!Number.isFinite(p.b)){flush();prev=null;continue}
        const q=[p.b,sliceHeight(g)],st=Math.abs(p.mu)<1;
        if(prev&&Math.abs(q[0]-prev[0])<.18&&Math.abs(q[1]-prev[1])<(state.log?15:3)){
          if(st!==prevStable){flush();(st?stable:unstable).push(prev,q)}
          else{const arr=st?stable:unstable;if(!arr.length)arr.push(prev);arr.push(q)}
        }else flush();
        prev=q;prevG=g;prevStable=st;
      }
      flush();
    }
    function drawSlice(){
      const m=bound(),cache=buildSlice(),lo=state.log?-30:0,hi=state.log?Math.log10(3)*1.12:3.05;
      const f=frame("zbb-slice",[m.b0,m.b1,lo,hi],"Shift b",state.log?"log₁₀ x":"Orbit value x");
      for(const col of cache.obs)for(const g of col.final){const y=sliceHeight(g);if(!Number.isFinite(y))continue;el(f.marks,"circle",{cx:f.X(col.b),cy:f.Y(y),r:1.05,fill:"var(--muted-foreground)",opacity:.48})}
      cache.fixed.forEach(c=>branches(f,c,"var(--orange)"));
      branches(f,cache.pairs,"var(--purple)","left");branches(f,cache.pairs,"var(--purple)","right");
      pole(f);path(f,[[state.b,lo],[state.b,hi]],"var(--foreground)",1.3,"3 3");
      const xt=state.zoom?(f.w<450?[.90,1,1.1]:[.9,.95,1,1.05,1.1,1.15]):(f.w<450?[-1,0,1,2]:[-1.2,-.5,0,.5,1,1.5,2,2.5]);
      axes(f,xt,state.log?[-30,-20,-10,0]:[0,1,2,3],v=>Number(v.toFixed(2)).toString(),v=>v.toFixed(0));
      hit(f,b=>{state.b=Math.round(b*1000)/1000;change(false)},"Select a shift in the cross-section");
    }
    function updateSelected(){
      const p=params(),o=orbit(p.b,p.alpha),roots=A.fixedAt(p.b,p);
      $("zbb-orbit-status").textContent="α = "+p.alpha.toFixed(3)+" · b = "+p.b.toFixed(3)+" · "+(o.q?"sampled period "+o.q:"unresolved / pole proximity");
      $("zbb-root-count").textContent=roots.length+" bracketed fixed point"+(roots.length===1?"":"s");
      const list=$("zbb-roots");list.replaceChildren();
      roots.forEach(q=>{const s=document.createElement("span");const strong=document.createElement("strong");strong.textContent=q.x>0?q.x.toPrecision(5):"exp("+q.log.toPrecision(4)+")";s.append("x = ",strong,document.createTextNode(" · μ ≈ "+q.mu.toPrecision(4)+" · "+(Math.abs(q.mu)<1?"attracting":"repelling / neutral")));list.append(s)});
      if(!roots.length)list.textContent="No bracketed fixed root in the sampled parameterization.";
    }
    function change(recalc){
      const m=bound();state.alpha=Math.max(m.a0,Math.min(m.a1,state.alpha));state.b=Math.max(m.b0,Math.min(m.b1,state.b));sync();drawMap();drawGap();
      $("zbb-attractor-result").textContent="Parameters changed. Run the complex search again.";
      clearTimeout(drawTimer);drawTimer=setTimeout(drawSlice,recalc?100:10);
      clearTimeout(selectedTimer);selectedTimer=setTimeout(updateSelected,100);
    }
    $("zbb-alpha").addEventListener("input",e=>{state.alpha=+e.target.value;change(true)});
    $("zbb-b").addEventListener("input",e=>{state.b=+e.target.value;change(false)});
    $("zbb-full").addEventListener("click",()=>{state.zoom=0;change(true)});
    $("zbb-cusp").addEventListener("click",()=>{state.zoom=1;if(state.alpha>.46||state.b<.88||state.b>1.16){state.alpha=.35;state.b=1.06}change(true)});
    $("zbb-bistable").addEventListener("click",()=>{state.zoom=1;state.alpha=.35;state.b=1.06;state.log=true;change(true)});
    $("zbb-linear").addEventListener("click",()=>{state.log=false;sync();drawSlice()});
    $("zbb-log").addEventListener("click",()=>{state.log=true;sync();drawSlice()});
    for(const [id,kind] of [["zbb-fold-gap","fold"],["zbb-pole-gap","pole"],["zbb-ghost-mode","ghost"]])$(id).addEventListener("click",()=>{state.gap=kind;drawGap()});
    $("zbb-attractor-search").addEventListener("click",()=>{
      const r=window.ZetaBoundaryAttractors.search(state.b,state.alpha);
      const summary=r.seeds+" seeds · "+r.resolvedReal+" real numerical outcomes · "+r.resolvedNonreal+" nonreal numerical outcomes · "+r.unresolved+" unresolved/rejected · "+r.candidates.length+" distinct nonreal candidate cycles.";
      $("zbb-attractor-result").textContent=summary+(r.candidates.length?" Closest to target band: period "+r.candidates[0].period+", distance "+r.candidates[0].gapDistance.toPrecision(4)+", |μ| ≈ "+r.candidates[0].mult.toPrecision(4)+", return error ≈ "+r.candidates[0].error.toExponential(2)+".":" No resolved nonreal attracting cycle in this finite search; not an exclusion proof.");
    });
    const resize=new ResizeObserver(()=>{theme();drawMap();drawGap();drawSlice()});
    resize.observe($("zbb-map"));resize.observe($("zbb-gap"));
    if(window.matchMedia){const mq=window.matchMedia("(prefers-color-scheme: dark)");mq.addEventListener?.("change",()=>{rasterCache={};theme();drawMap();drawGap();drawSlice()})}
    sync();theme();drawMap();drawGap();drawSlice();updateSelected();
  })();
  