/* Exact pole preimage surface and numerical local complex fixed-point fold.
 * The pole is not a fixed point. Imaginary b is encoded by sign on the surface. */
(function(root){
'use strict';
const M=typeof module==='object'&&module.exports?require('./zeta-branching-math.js'):root.ZetaBranching;
const A=typeof module==='object'&&module.exports?require('./zeta-branching-analysis.js'):root.ZetaBranchingAnalysis;
const abs=z=>Math.hypot(...z), mul=(a,b)=>[a[0]*b[0]-a[1]*b[1],a[0]*b[1]+a[1]*b[0]];
const polar=(r,t)=>[r*Math.cos(t),r*Math.sin(t)];
const exp=z=>polar(Math.exp(z[0]),z[1]);
const power=(z,a)=>polar(abs(z)**a,a*Math.atan2(z[1],z[0]));
function G(s){const v=M.zetaDirect(s[0],s[1],s[0]-1,s[1]),e=exp(v),d=[1+e[0],e[1]],dd=d[0]**2+d[1]**2;
const r=[d[0]/dd,-d[1]/dd],r2=mul(r,r),r3=mul(r,r2);return [r[0]+r2[0]+r3[0],r[1]+r2[1]+r3[1]];}
function B(s,a){const t=power(G(s),a);return [s[0]-t[0],s[1]-t[1]];}
function bis(f,l,r){let fl=f(l),fr=f(r);if(fl===0)return l;if(fr===0)return r;if(!Number.isFinite(fl+fr)||fl*fr>0)return null;
for(let i=0;i<55;i++){const m=(l+r)/2,v=f(m);if(v===0)return m;if(v*fl>0){l=m;fl=v}else{r=m;fr=v}}return (l+r)/2}
function folds(a){const p={alpha:a,N:3,lam:1},out=[];let l=1.004,fl=A.multiplier(l,p)-1;for(let r=1.005;r<=1.8;r+=.001){const fr=A.multiplier(r,p)-1;if(fl*fr<0)out.push(bis(x=>A.multiplier(x,p)-1,l,r));l=r;fl=fr}return out;}
function make(mode,a){
 const pole=mode==='pole';let center=1,rad=1,b0=1,sf=null,other=null;
 if(!pole){const f=folds(a);if(f.length!==2)return null;[sf,other]=f;const dh=1e-7;sf=bis(t=>B([t,dh],a)[1]/dh,sf-2e-5,sf+2e-5)??sf;center=sf;b0=B([sf,0],a)[0];rad=Math.min((sf-1)**2*.65,(other-sf)*.28,.055);}
 const evalAt=(r,t)=>{const [u,v]=polar(r,t);const b=pole?[1-r**a*Math.cos(a*t),-(r**a)*Math.sin(a*t)]:B([center+rad*u,rad*v],a);return{u,v,b:b[0],im:b[1],state:pole?[u,v]:[center+rad*u,rad*v]};};
 const mesh=[];let max=0;const NR=16,NT=64;
 for(let i=0;i<=NR;i++){const row=[];for(let j=0;j<=NT;j++){const q=evalAt(i/NR,-Math.PI+2*Math.PI*j/NT);max=Math.max(max,Math.abs(q.b-b0),Math.abs(q.im));row.push(q)}mesh.push(row);}
 const curves=[];
 if(pole){for(let n=-Math.floor(a+1e-10);n<=Math.floor(a+1e-10);n++){const t=n*Math.PI/a;if(Math.abs(t)>Math.PI+1e-10)continue;const pts=[];for(let j=0;j<=80;j++)pts.push(evalAt(j/80,t));curves.push({pts,kind:n%2?'after':'before',principal:true,angle:t});}if(a<1){for(const t of [-Math.PI/a,Math.PI/a]){const pts=[];for(let j=0;j<=80;j++)pts.push(evalAt(j/80,t));curves.push({pts,kind:'after',principal:false,angle:t});}}}
 else{
 for(const t of [0,Math.PI]){const pts=[];for(let j=0;j<=80;j++)pts.push(evalAt(j/80,t));curves.push({pts,kind:'before',principal:true});}
 // The real-b contour intersects the positive imaginary half-plane near
 // a right angle at the fold. Solve Im B(s)=0 without fitting a sinusoid.
 const plus=[evalAt(0,0)],minus=[evalAt(0,0)];
 for(let j=1;j<=80;j++){const r=j/80,t=bis(t=>evalAt(r,t).im,Math.PI/4,3*Math.PI/4);if(t===null)break;plus.push(evalAt(r,t));minus.push(evalAt(r,-t));}
 curves.push({pts:plus,kind:'after',principal:true},{pts:minus,kind:'after',principal:true});
 }
 return {mode,a,center,rad,b0,max:Math.max(max,1e-15),mesh,curves,evalAt};
}
const api={make,G,B,folds};if(typeof module==='object'&&module.exports)module.exports=api;else root.ZetaPerpendicularLift=api;
}(typeof self!=='undefined'?self:this));
