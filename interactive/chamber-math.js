/* Shared domain checks and computations. No DOM, network or random input.
 * BBK numbers refer to Bruinier, Burgos Gil & Kühn, arXiv:math/0310201.
 * Bounds keep every integer product used for an exact label below 2^53.
 */
(function (root, factory) {
  'use strict';
  if (typeof module === 'object') module.exports = factory(require('./chamber-constants.js'));
  else root.ChamberMath = factory(root.ChamberConstants);
})(globalThis, function (data) {
  'use strict';
  const {log, exp, sqrt, PI} = Math;
  const limit = 120;
  const defaults = {
    arakelov: {D:5, k:2, m:14, a:2, b:1},
    twins: {m:12},
    towers: {mode:'cap', ratio:100, t:100, n:48},
    catalan: {w:0, n:32}
  };
  function integer(x, min, max) {
    if (!Number.isSafeInteger(x) || x < min || x > max) throw new RangeError('Input outside the chamber controls.');
    return x;
  }
  function fraction(a, b) {
    let x = Math.abs(a), y = b;
    while (y) [x,y] = [y, x%y];
    return x === b ? String(a/b) : (a/x) + '/' + (b/x);
  }
  function factors(n) {
    const f = [];
    for (let p = 2; p*p <= n; ++p) while (n%p === 0) { f.push(p); n /= p; }
    if (n > 1) f.push(n);
    return f;
  }
  function chi(n, D) {
    let x = 1;
    for (let j=0; j<(D-1)/2; ++j) x = (x*n)%D;
    return x === D-1 ? -1 : x;
  }
  function field(D) {
    const table = data.fields[D], z = Number(data.riemann);
    const Z = table.num/table.den, ell = Number(table.ell), d = Number(table.dedekind);
    const J = d + z + 1.5 + 0.5*log(D);
    return {D,Z,exactZ:fraction(table.num,table.den),z,ell,d,J,cube:-Z*J};
  }
  function cycle(F, k, m) {
    const {D,z,Z,J,ell} = F, character = chi(m,D);
    if (character === -1) return {m,character,kind:'excluded'};
    const primes = factors(m);
    const oddInert = [...new Set(primes)].filter(p =>
      chi(p,D) === -1 && primes.filter(q => q===p).length%2 === 1);
    const compact = oddInert.length > 0;
    // BBK (2.23) and its derivative, evaluated before dividing by sigma.
    let sigma = 0, derivative = 0;
    for (let d=1; d<=m; ++d) if (m%d === 0) {
      const term = (m/d)*(chi(d,D) + chi(m/d,D));
      sigma += term;
      derivative += term*(log(d)-log(m)/2);
    }
    const lambda = derivative/sigma, vol = sigma/24;
    const wNum = sigma*data.fields[D].den, wDen = 12*data.fields[D].num;
    const weight = wNum/wDen, doubled = character === 0 ? 2 : 1;
    const integral = -vol*(2*ell - 2*lambda + 1 + log(D)); // (3.19)
    const height = compact ? -4*k*k*vol*(z + 0.5 + lambda/2) : null; // Thm 6.8
    const degree = -2*k*k*vol*J; // Thm 6.7, via B_D(m) = -4 vol / Z
    return {m,character,kind:compact?'compact':'isotropic',oddInert,primes,
      doubled,sigma,lambda,vol,volume:fraction(sigma,24),weight,weightQ:fraction(wNum,wDen),
      integral,height,degree};
  }
  function cycles(D,k) {
    if (![5,13,17].includes(D)) throw new RangeError('Unsupported field.');
    integer(k,1,24);
    const F = field(D);
    return Array.from({length:limit}, (_,i)=>cycle(F,k,i+1));
  }
  function arakelov({D,k,m,a,b}) {
    integer(k,1,24); integer(m,1,limit); integer(a,-6,6); integer(b,-6,6);
    if (D === 29) return {valid:false,reason:'obstruction'};
    const rows = cycles(D,k), F = field(D);
    const R = rows.find(x=>x.kind==='compact'), M = rows[m-1];
    if (M.character === -1) return {valid:false,reason:'support',R,M,rows,F};
    // c(-r) and c(-m) are ordinary coefficients. Combine equal indices first.
    const terms = R.m===m ? [[R,a+b]] : [[R,a],[M,b]];
    const divisor = terms.filter(([,c])=>c!==0).map(([row,c])=>({row,c,mult:c*row.doubled}));
    const sum = key=>divisor.reduce((v,x)=>v+x.mult*x.row[key],0);
    const compact = divisor.every(x=>x.row.kind==='compact');
    const weight = sum('weight'), integral = sum('integral');
    const height = compact ? sum('height') : null;
    const degree = sum('degree'), cube = k*k*k*F.cube;
    // Arithmetic Chow classes with Q coefficients, not singular pointwise products.
    const pair = weight*R.weight, star = pair*k*F.cube;
    const residual = compact ? degree - (height + k*k*integral) : null;
    const starResidual = star - degree * R.weight/k;
    const spectrum = rows.map(row=>row.character===-1 ? 0 : weight*row.weight*k*F.cube);
    const floor = Math.floor(sqrt(Math.max(m,R.m)/D))+1;
    return {valid:true,rows,R,M,F,compact,floor,divisor,weight,integral,height,degree,cube,pair,star,
      residual,starResidual,spectrum};
  }
  // BBK (2.33), Definition 2.13. Average over both real parts at the cusp.
  // With compact support there is no Weyl vector. The other modes average to zero.
  function green(A,y1,y2) {
    if (!A.valid || !A.compact || !(y1>0 && y2>0)) return null;
    return -A.weight/2 * log(16*PI*PI*y1*y2);
  }
  // BBK (1.5), (2.37), Theorem 4.3. On this open chart both supports
  // are absent. Use the constant cutoff giving the G_A omega_r term.
  // Divide the two forms by (2 pi i)^2 and 2 pi i respectively.
  function localStar(A,y1,y2) {
    if (!A.valid || !A.compact || !(y1*y2>Math.max(A.R.m,A.M.m)/A.F.D) ||
        !(y1>0 && y2>0)) return null;
    const eta1=1/(4*PI*y1*y1), eta2=1/(4*PI*y2*y2);
    const average=green(A,y1,y2);
    return {curvature:2*A.pair*eta1*eta2,
      first:average*A.R.weight*eta1,second:average*A.R.weight*eta2};
  }
  function twins({m}) {
    integer(m,2,500);
    const left=factors(m-1), right=factors(m+1), all=left.concat(right);
    const omega=all.length, mu=new Set(all).size<omega ? 0 : (-1)**omega;
    return {valid:m>=3,left,right,omega,mu,both:left.length===1 && right.length===1,
      product:m*m-1,strip:Array.from({length:41},(_,i)=>{
        const centre=Math.max(3,m-20)+i;
        return {centre,omega:factors(centre-1).length+factors(centre+1).length};
      })};
  }
  const cap=(3-2*sqrt(2))*exp(2*sqrt(2));
  const criticalWidth=sqrt(3/((1+Math.SQRT1_2)*exp(2*Math.SQRT1_2*(sqrt(2)-1))));
  function W(x) {
    let y=0;
    for(let j=0;j<12;++j) y-=(y*exp(y)-x)/(exp(y)*(1+y));
    return y;
  }
  function phase(t) {
    const v=exp(W(t*exp(-t))), L=t/v;
    return {t,v,L,u:exp(-t),base:exp(L)};
  }
  function towers({mode,ratio,t,n}) {
    integer(ratio,1,120); integer(t,0,600); integer(n,1,160);
    if (!['cap','phase'].includes(mode)) throw new RangeError('Unknown tower family.');
    const ceiling=phase(1);
    if (mode==='phase') {
      const ph=phase(t/100);
      return {valid:t>0,mode,ceiling,...ph,defect:ph.v*log(ph.v)-ph.t*ph.u};
    }
    // At t*=1+sqrt(2), choose L so exp(s) is a fixed point.
    // |F'|=t*s. At the critical cap this equals one exactly.
    const p=cap*ratio/100, T=1+sqrt(2), s=W(p*T*exp(-T)), fixed=exp(s), L=T/fixed;
    const f=x=>exp(p*L*exp(-L*x)), path=[];
    let lo=1,hi=Infinity;
    for(let i=1;i<=n;++i) {
      [lo,hi]=[f(hi),f(lo)];
      const top=lo**(-Math.SQRT1_2), bottom=hi**(-Math.SQRT1_2);
      path.push({i,top,bottom,width:top-bottom});
    }
    return {valid:true,mode,cap,p,L,fixed,T,s,slope:s*T,universal:ratio<=100,
      critical:ratio===100,criticalWidth,path,width:path[n-1].width};
  }
  function catalan({w,n}) {
    integer(w,-100,100); integer(n,1,128);
    if (w===100) return {valid:false,reason:'pole'};
    const s=(200+w)/(100-w), path=[];
    let total=0;
    // Each pair is an even alternating partial sum. All error bounds concern
    // the mathematical truncation; floating-point rounding is separate.
    for(let j=0;j<n;++j) {
      const add=(4*j+1)**(-s), subtract=(4*j+3)**(-s);
      total+=add-subtract;
      const error=(4*j+5)**(-s);
      path.push({i:j+1,add,subtract,total,error});
    }
    return {valid:true,s,centre:w===0,absolute:w>-50,inside:Math.abs(w)<100,
      path,total,error:path[n-1].error,log10Error:-s*Math.log10(4*n+1)};
  }
  const functions={arakelov,twins,towers,catalan};
  function evaluate(room,p) {
    if (!Object.hasOwn(functions,room)) throw new RangeError('Unknown chamber.');
    return {room,inputs:{...p},...functions[room](p)};
  }
  return {limit,defaults,evaluate,green,localStar,cycles,phase,cap,criticalWidth};
});
