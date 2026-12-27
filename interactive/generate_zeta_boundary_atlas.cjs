const fs=require('fs');const A=require('./zeta-branching-analysis.js');
const p0={N:3,lam:1,alpha:.5,b:0};
function bis(f,lo,hi){let a=f(lo),b=f(hi);if(!Number.isFinite(a)||!Number.isFinite(b)||a*b>0)return NaN;for(let i=0;i<60;i++){let x=(lo+hi)/2,y=f(x);if(a*y<=0){hi=x;b=y}else{lo=x;a=y}}return(lo+hi)/2}
function cycle(b,a,p0){let s=b+.7137**a,vs=[];for(let i=0;i<248;i++){if(s===1||!Number.isFinite(s))return 0;s=b+Math.exp(a*A.G(s,p0).log);if(i>=200)vs.push(s);}
for(let q=1;q<=16;q++){let ok=true;for(let i=0;i<Math.max(16,2*q);i++){let j=vs.length-1-i;if(Math.abs(vs[j]-vs[j-q])>1e-8*Math.max(1,Math.abs(vs[j]))){ok=false;break}}if(ok)return q}
return 0}
function raster(b0,b1,a0,a1,w,h){const cells=[];for(let j=0;j<h;j++){let a=a0+(a1-a0)*(j+.5)/h;for(let i=0;i<w;i++){let b=b0+(b1-b0)*(i+.5)/w;cells.push(cycle(b,a,p0));}}return{b0,b1,a0,a1,w,h,cells}}
let result={maps:[],folds:[[],[]],collisions:[[],[]]};const cusp={alpha:0.4206486094564236,b:1.1048360481559257,s:1.2090350357311478,x:0.004625784893467264};result.cusp=cusp;
for(let i=0;i<=180;i++){
 const a=.25+(cusp.alpha-.25)*i/180,p={...p0,alpha:a};
 if(i===180){for(const c of result.folds)c.push([cusp.b,cusp.alpha]);break}
 let roots=[],prev=1.003,vprev=A.multiplier(prev,p)-1;
 for(let s=1.004;s<=1.8;s+=.001){let v=A.multiplier(s,p)-1;if(v*vprev<0){const t=bis(x=>A.multiplier(x,p)-1,prev,s);if(Number.isFinite(t))roots.push(t)}prev=s;vprev=v}
 if(roots.length===2)roots.forEach((s,j)=>result.folds[j].push([A.B(s,p),a]));
}
for(let i=0;i<=175;i++){const a=.25+1.75*i/175,p={...p0,alpha:a};let l=bis(s=>A.C(s,p)-1,-1.2,1-1e-9);let t=bis(s=>A.C(s,p)-(1+3**a),1+1e-9,1+3**a);if(Number.isFinite(l))result.collisions[0].push([l,a]);if(Number.isFinite(t))result.collisions[1].push([t-3**a,a])}
console.log('fold counts',result.folds.map(x=>x.length),'collision counts',result.collisions.map(x=>x.length));
result.maps.push(raster(-1.2,2.5,.25,2,188,120));console.log('global grid done');
result.maps.push(raster(.88,1.16,.25,.46,160,100));console.log('cusp grid done');
for(const m of result.maps){const counts={};for(const q of m.cells)counts[q]=(counts[q]||0)+1;console.log('grid period counts',counts)}
fs.writeFileSync(require('path').join(__dirname,'zeta-boundary-atlas-data.js'),'window.ZetaBoundaryAtlasData = '+JSON.stringify(result)+';\n')
