/* One controller for four proof chambers. State belongs to the URL fragment.
 * Inputs are validated in ChamberMath before reaching text, graphs or exports.
 */
(function (math, film) {
  'use strict';
  const $=id=>document.getElementById(id);
  const put=(id,text)=>{$(id).textContent=text;};
  function node(tag,text,cls) {
    const e=document.createElement(tag);
    if(text!==undefined) e.textContent=text;
    if(cls) e.className=cls;
    return e;
  }
  function button(text,run) {
    const b=node('button',text); b.type='button'; b.addEventListener('click',run); return b;
  }
  const decimals=x=>x===0?'0':String(Number(x.toPrecision(9))).replace('-','−');
  const approx=x=>'≈ '+decimals(x);
  const signed=x=>x>0?'+'+x:String(x).replace('-','−');
  const factors=f=>f.length?f.join(' × '):'1';
  const abs=Math.abs;
  const copy={
    arakelov:['Arakelov arithmetic','How do two Fourier coefficients change a divisor, its Green function and an arithmetic intersection number?',
      'Published formulas','Hirzebruch–Zagier classes over ℚ(√D). Exact weights and rounded arithmetic degrees, with compact heights where defined.'],
    twins:['The twin-prime test','What separates 11 × 13 from 33 × 35 when both products have Möbius value +1?',
      'Exact equivalence','For integers m ≥ 3 the count Ω(m² − 1) detects a twin pair. It gives no assertion about how many pairs exist.'],
    towers:['Mixed power towers','When do all permitted choices of bases forget the far end of the tower?',
      'Written proof','The atlas records Lean checks for the core criterion and threshold. Outside review is pending. The plot measures a single example.'],
    catalan:['Catalan at the centre','Where does the disk take the alternating odd series, and how much can the omitted terms change its value?',
      'Exact identity','The disk map is exact. This view evaluates the alternating series along the real diameter at finite depth.']
  };
  const captions={
    green:'Average over both real coordinates at the cusp. White curves meet at y₁ = y₂. The full Green function also has nonconstant modes.',
    star:'Local representative on the diagonal y₁ = y₂. Violet gives the normalized curvature density. Orange gives the first coefficient of the averaged Green form. Each vertical axis is scaled separately.',
    heights:'Each bar gives one normalized height in increasing index order. Orange marks the input indices when compact. Gold tracks the current height.',
    series:'The path joins partial sums of the positive-index series for deg(A ⋆ T̂(n) ⋆ Cₖ). Each frame rotates q, with a fixed modulus and a rescaled plot. The gold point includes all 120 terms.',
    twins:'Bar height counts prime factors with multiplicity. Gold marks twin centres. The vertical line marks the selected centre.',
    cap:'The band shows the images of 1 and ∞ in the coordinate u = x^(−1/√2). Its width measures this repeated pair at finite depth.',
    phase:'The curve gives v as a function of t. Orange marks the selected phase. The moving point traces the curve, including the limiting endpoint at t = 0.',
    catalan:'The gold point locates the real input w on the disk. The curve shows the base-10 logarithm of the first omitted term as the number of pairs grows.'
  };
  let room,inputs,A,mode='',position=.38,playing=false,raf=0,last=null,busy=false;
  const reduce=window.matchMedia('(prefers-reduced-motion: reduce)');
  const context=$('canvas').getContext('2d');
  const pause=()=>{playing=false;cancelAnimationFrame(raf);last=null;put('play','Play');};
  function draw() {
    if (!mode) return;
    film.draw(context,A,mode,position);
    $('seek').value=String(Math.round(position*1000));
    const second=(position*film.duration/1000).toFixed(1)+' s';
    if(mode==='star'||mode==='green') {
      const y=mode==='star'?A.floor*(1+3*position):A.floor+(25-A.floor)*position;
      const point=math.localStar(A,y,y);
      put('probe','y₁ = y₂ = '+decimals(y)+' · mean G '+approx(math.green(A,y,y))+
          (mode==='star'?' · curvature '+approx(point.curvature)+' · Green coefficient '+approx(point.first):''));
    } else put('probe','');
    put('time',second);$('seek').setAttribute('aria-valuetext',second);
  }
  function tick(now) {
    if (!playing) return;
    if (last===null) last=now;
    if (now-last>=32) {
      position=Math.min(1,position+(now-last)/film.duration);
      last=now; draw();
    }
    if (position===1) pause(); else raf=requestAnimationFrame(tick);
  }
  function play() {
    if (!mode || playing) return;
    if (position>=1) position=0;
    playing=true;put('play','Pause');raf=requestAnimationFrame(tick);
  }
  $('play').addEventListener('click',()=>playing?pause():play());
  $('seek').addEventListener('input',()=>{pause();position=Number($('seek').value)/1000;draw();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});
  reduce.addEventListener?.('change',()=>{if(reduce.matches)pause();});
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(([entry])=>{if(!entry.isIntersecting)pause();}).observe($('plate'));
  }
  function seed() {
    const params=new URLSearchParams(inputs);
    if(mode) params.set('film',mode);
    return '#'+room+'?'+params;
  }
  function remember() {
    try {history.replaceState(null,'',seed());} catch { /* File preview has no history access. */ }
  }
  function openRoom() {
    const [key,query]=location.hash.slice(1).split('?');
    if (key==='lab' && room) return;
    room=Object.hasOwn(math.defaults,key)?key:'arakelov';
    const params=new URLSearchParams(query);
    inputs={...math.defaults[room]};
    let invalid=false;
    for(const field of Object.keys(inputs)) {
      if(!params.has(field))continue;
      const raw=params.get(field);
      if (field==='mode') inputs[field]=raw;
      else if (/^-?\d{1,4}$/.test(raw)) inputs[field]=Number(raw);
      else invalid=true;
    }
    try { math.evaluate(room,inputs); } catch { invalid=true; }
    if(invalid) inputs={...math.defaults[room]};
    for(const a of $('rooms').children) {
      const active=a.getAttribute('href')==='#'+room;
      if(active) a.setAttribute('aria-current','page'); else a.removeAttribute('aria-current');
    }
    for (const key of Object.keys(copy)) $('ref-'+key).hidden=key!==room;
    for(const [i,id] of ['name','question','badge','scope'].entries()) put(id,copy[room][i]);
    document.title=copy[room][0]+' · Proof chambers · EncapsulatorP';
    mode=params.get('film')||'';
    pause();position=.38;
    render(true);
    if (invalid) put('notice','Unrecognised parameters. Showing the labelled starting values for this chamber.');
  }
  function change(patch,rebuild=true) {
    inputs={...inputs,...patch};render(rebuild);
  }
  $('reset').addEventListener('click',()=>{mode='';position=.38;pause();change(math.defaults[room]);});
  window.addEventListener('hashchange',openRoom);

  // The boundary presets are separate from ranges that stay inside a theorem.
  function example(text,patch) {
    $('examples').append(button(text,()=>change(patch)));
  }
  function select(key,label,choices,onchange) {
    const wrap=node('label'), row=node('span',undefined,'between'), s=node('select');
    s.id='input-'+key;
    for (const [value,title] of choices) {
      const opt=node('option',title);opt.value=String(value);s.append(opt);
    }
    s.value=String(inputs[key]);
    s.addEventListener('change',()=>onchange(s.value));
    row.append(label,s);wrap.append(row);$('controls').append(wrap);
  }
  function range(key,label,min,max,format=String,values=null) {
    const wrap=node('label'), row=node('span',undefined,'between');
    const input=node('input'),out=node('output');
    input.type='range';input.id='input-'+key; input.min=min;input.max=max;input.step=1;
    out.setAttribute('for',input.id);
    input.value=String(values?values.indexOf(inputs[key]):inputs[key]);
    function show() {
      out.textContent=format(inputs[key]);
      input.setAttribute('aria-valuetext',out.textContent);
    }
    show();
    input.addEventListener('input',()=>{
      const v=Number(input.value);
      change({[key]:values?values[v]:v},false);
      show();
    });
    row.append(label,out);wrap.append(row,input);$('controls').append(wrap);
  }
  function controls() {
    $('controls').replaceChildren(); $('examples').replaceChildren();
    if(room==='arakelov') {
      select('D','Discriminant D',[[5,'5'],[13,'13'],[17,'17'],[29,'29 · boundary']],v=>{
        const D=Number(v);
        change({D,m:D===29?14:math.cycles(D,inputs.k).filter(x=>x.kind==='compact')[1].m});
      });
      if(inputs.D===29) return example('D = 5',math.defaults.arakelov);
      const support=A.rows.filter(x=>x.character!==-1).map(x=>x.m);
      const compact=A.rows.filter(x=>x.kind==='compact');
      const r=A.R.m;
      if(A.valid) {
        range('k','Petersson weight k',1,24);
        range('m','Supported index m',0,support.length-1,String,support);
        range('a','a · coefficient at −'+r,-6,6,signed);
        range('b','b · coefficient at −m',-6,6,signed);
      }
      example('Compact pair',{m:compact[1].m,a:2,b:1});
      example('Cusp · T(1)',{m:1,b:1});
      example('D divides m',{m:inputs.D,b:1});
      example('Cancel',{m:r,a:1,b:-1});
      example('Excluded index',{m:A.rows.find(x=>x.character===-1).m,b:1});
    } else if (room==='twins') {
      if(A.valid)range('m','Centre m',3,500);
      example('Twin · 12',{m:12});example('Möbius trap · 34',{m:34});
      example('Repeated prime · 9',{m:9});example('Boundary · 2',{m:2});
    } else if (room==='towers') {
      select('mode','Family',[['cap','Mixed cap'],['phase','Phase ceiling']],v=>change({mode:v}));
      if(inputs.mode==='cap') {
        if(inputs.ratio<=100)range('ratio','Cap as a share of P*',1,100,x=>x+'%');
        range('n','Pairs n',1,160);
        example('Below · 80%',{ratio:80});example('Critical · 100%',{ratio:100});
        example('Repeller · 110%',{ratio:110});
      } else {
        if(A.valid)range('t','Phase coordinate t',1,600,x=>(x/100).toFixed(2));
        example('Rising · 0.5',{t:50});example('Peak · 1',{t:100});
        example('Falling · 2',{t:200});example('Boundary · c = 1',{t:0});
      }
    } else {
      if(A.valid) {
        range('w','Real coordinate w',-100,99,x=>(x/100).toFixed(2));
        range('n','Term pairs N',1,128);
      }
      example('Centre',{w:0});example('s = 1',{w:-50});
      example('Rim · −1',{w:-100});example('Pole of map · 1',{w:100});
    }
  }
  function metric(label,value) {
    const row=node('div');row.append(node('dt',label),node('dd',value));$('metrics').append(row);
  }
  function finding(title,text,boundary=false) {
    put('verdict',title);put('detail',text);$('readout').dataset.boundary=String(boundary);
    if(!A.valid) {put('stop-title',title);put('stop-detail',text);}
  }
  const kinds={exact:'Exact',theorem:'Published result',finite:'Finite calculation',boundary:'Boundary',proof:'Written proof'};
  function trace(kind,title,detail) {
    const i=$('trace').children.length;
    const row=node('li');row.dataset.kind=kind;
    row.append(node('span','0'+(i+1)+' / '+kinds[kind],'step-label'),node('h3',title),node('p',detail));
    if(previous[i]!==row.textContent)row.classList.add('lit');
    $('trace').append(row);
  }
  let previous=[];
  function arithmetic() {
    const {D,m,a,b,k}=inputs;
    if(A.reason==='obstruction') {
      put('rule','D = 29  ·  dim M₂⁺ = 2');
      finding('A cusp condition is missing','At D = 29 the dimension formula gives two independent forms. One cuspidal direction remains. Arbitrary principal parts can no longer be accepted automatically.',true);
      trace('exact','⌊(29 + 19)/24⌋ = 2','The Eisenstein line accounts for one dimension.');
      trace('boundary','Coefficient test withheld','The principal part must pair to zero against the cusp space. This chamber has no such test for D = 29.');
      return;
    }
    const {R,M,F}=A;
    put('rule',a+' q⁻'+sup(R.m)+' '+(b<0?'−':'+')+' '+abs(b)+' q⁻'+sup(m));
    trace('theorem','D = '+D+' · cusp space of dimension zero','The only obstruction left here is the support of the principal part. We fix r = '+R.m+', the first compact index, and vary m.');
    if(!A.valid) {
      finding('χ('+m+') = −1','The index m lies outside the plus space. This two-index calculation requires both selected indices to be supported, even if one coefficient is zero.',true);
      trace('boundary','No lift asserted','The input fails the chamber’s index condition. There is no height or product displayed for this selection.');
      return;
    }
    const div=A.divisor.map(({row,mult},i)=>(mult<0?'− ':i?'+ ':'')+(abs(mult)===1?'':abs(mult))+'T̂('+row.m+')').join(' ')||'0';
    finding('A = '+div,'The lift has weight '+A.weight+'. '+(A.compact?
      'The compact height and the Green integral give a second way to evaluate deg(A ⋆ Cₖ²).':
      'The selected divisor reaches a cusp. The compact height formula and the compact Green average are withheld.'),!A.compact);
    metric('Lift weight w',A.weight);
    metric('Class A ⋆ T̂('+R.m+')',A.pair+' C²');
    metric('deg(A ⋆ T̂('+R.m+') ⋆ Cₖ)',approx(A.star));
    metric('Petersson deg(Cₖ³)',approx(A.cube));
    metric('Integral ∫ G_A ω²',approx(A.integral));
    metric('deg(A ⋆ Cₖ²)',approx(A.degree));
    metric('Height H(A)',A.compact?approx(A.height):'Withheld');
    metric('Volume V('+m+')',M.volume);
    trace('exact','χ('+m+') = '+M.character+' · σ('+m+', −1) = '+M.sigma,
      'At r = '+R.m+' the volume is '+R.volume+'. At m = '+m+' it is '+M.volume+'. '+
      (m===R.m?'Both inputs refer to the same index, so the coefficients add. ': '')+
      (M.doubled===2?'The multiplicity at m doubles because D divides m.':'The multiplicity at m uses the ordinary coefficient.'));
    trace('exact','Z = '+F.exactZ+' · A = '+A.weight+' C',
      'Using 2V/Z gives weights '+R.weightQ+' and '+M.weightQ+'. The product with T̂('+R.m+') is '+A.pair+' C² in the rational Chow ring.');
    trace('finite','ζ′K/ζK at −1 '+approx(F.d),
      'ζ′/ζ '+approx(F.z)+' and L′/L '+approx(F.ell)+'. Together these give J '+approx(F.J)+' and deg(C³) '+approx(F.cube)+'.');
    trace(A.compact?'exact':'boundary',A.compact?'Compact height applies':'Height withheld',
      A.divisor.length===0?'The input divisor cancels. Its integral, height and all linear pairings vanish.':
      A.divisor.map(({row})=>row.kind==='compact'?'T('+row.m+') has inert primes of odd exponent '+row.oddInert.join(', ')+'.':
        'T('+row.m+') is noncompact because '+row.m+' is an ideal norm.').join(' '));
    trace('finite','Two evaluations of the degree',
      'The class product and the weighted sum of cycle degrees differ by '+abs(A.starResidual).toExponential(2)+'. '+
      (A.compact?'The absolute difference between H(A) + k²∫G_A ω² and deg(A ⋆ Cₖ²) is '+abs(A.residual).toExponential(2)+'. ':'')+
      'These are floating-point checks of the formulas.');
  }
  function sup(n) {return String(n).split('').map(x=>'⁰¹²³⁴⁵⁶⁷⁸⁹'[Number(x)]).join('');}
  function twins() {
    const {m}=inputs;
    put('rule','Ω(m² − 1) = 2  ⇔  both prime');
    if(!A.valid) {
      finding('One neighbour is 1','At m = 2 the product is 1 × 3 = 3. The lower bound of one prime factor per neighbour fails.',true);
      trace('boundary','m must be at least 3','Ω(1) = 0. The implication from a total of two requires two factors greater than one.');return;
    }
    const trap=A.mu===1&&!A.both;
    finding(A.both?(m-1)+' and '+(m+1)+' are twin primes':trap?'Positive Möbius sign, composite neighbour':'The neighbours do not form a prime pair',
      A.product+' = '+factors(A.left.concat(A.right))+'. '+(trap?'A squarefree product with an even factor count can pass the sign test while failing Ω = 2.':'The equivalence counts factors with multiplicity.'),trap);
    metric('m² − 1',A.product);metric('Ω(m² − 1)',A.omega);metric('μ(m² − 1)',signed(A.mu));
    trace('exact','Both neighbours exceed one',(m-1)+' = '+factors(A.left)+' and '+(m+1)+' = '+factors(A.right)+'.');
    trace('exact','Ω is additive on products','Prime factor counts add even when a factor is repeated. Here '+A.left.length+' + '+A.right.length+' = '+A.omega+'.');
    trace('exact','Two directions','Two primes contribute one each. Conversely, two positive counts totalling two must each equal one.');
    trace(trap?'boundary':'exact','What the sign tells us',A.mu===0?'A prime occurs more than once, so μ vanishes.':'The product is squarefree with '+(A.mu===1?'an even':'an odd')+' number of factors. Only the count resolves the test.');
  }
  function towers() {
    if(A.mode==='phase') {
      put('rule','v log v = t exp(−t)');
      if(!A.valid) {
        finding('The phases coincide','At t = 0 we obtain c = u = v = 1. The strict inequalities defining the two phases stop here.',true);
        trace('boundary','The theorem assumes c > 1','The endpoint still solves the two equations, but gives no separation of phases.');return;
      }
      finding(A.t===1?'The upper phase attains its ceiling':A.t<1?'On the rising branch':'On the falling branch',
        'For a constant sign-flipping base the upper phase cannot exceed exp(W₀(1/e)). The parameter t determines c through log c = t/v.');
      metric('Base c',approx(A.base));metric('Lower u',approx(A.u));metric('Upper v',approx(A.v));metric('Ceiling',approx(A.ceiling.v));
      trace('exact','A contracting map','For c > 1 the pair map takes v ≥ 1 into [1, exp(1/e)] with a uniform derivative bound below one.');
      trace('exact','Put t = v log c','Then u = exp(−t) and v log v = t exp(−t). The left side increases strictly for v ≥ 1.');
      trace('exact','Equality precisely at t = 1','The derivative (1 − t) exp(−t) changes sign there. The maximum of the right side is 1/e.');
      trace('finite','Check the displayed phases','The absolute difference between the sides of v log v = t exp(−t) is '+abs(A.defect).toExponential(2)+'.');return;
    }
    put('rule','P* = (3 − 2√2) exp(2√2)');
    finding(A.critical?'At the critical cap':A.universal?'Every permitted tower converges':'A repeated pair can fail to converge',
      A.critical?'Every permitted tower converges. At this cap the worst width satisfies √n Δₙ → 0.9890730646… . This is an asymptotic limit.':
      A.universal?'The chosen constant cap is strictly below P*. The general criterion applies to every admissible sequence of scales.':
      'This pair has a repelling fixed point. A single such example defeats the universal guarantee. Other towers under the same cap may converge.',!A.universal);
    metric('Threshold P*',approx(A.cap));metric('Chosen cap p',approx(A.p));metric('Example width',approx(A.width));metric('Fixed point slope |F′|',A.critical?'1':approx(A.slope));
    trace('proof','Every tower converges ⇔ Bₙ → ∞','The general theorem permits changing caps. This control holds all caps equal to p. The resulting sharp condition is p ≤ P*.');
    trace('exact','One pair inside the cap','Choose t = 1 + √2, s = W₀(p t exp(−t)) and L = t exp(−s). Then exp(s) is fixed by F and |F′| there is ts.');
    trace(A.universal?'proof':'boundary',A.critical?'At equality the slope has magnitude one':A.universal?'The slope has magnitude below one':'The slope has magnitude above one',
      A.critical?'Here s = √2 − 1. Convergence at equality uses the width estimate in the written proof.':A.universal?'The universal conclusion comes from the threshold theorem. A single attracting example would be insufficient.':
      'The decreasing pair map has a unique fixed point. Its orbit from 1 cannot land on that point by injectivity or converge to it under local expansion.');
    trace('finite','L '+approx(A.L)+' · fixed point '+approx(A.fixed),
      'At depth '+inputs.n+', the separation in the u coordinate is '+approx(A.width)+'. Δₙ is a supremum over all permitted pairs. This plot follows just one.');
  }
  function catalan() {
    put('rule','F(w) = β((2 + w)/(1 − w))');
    if(!A.valid) {
      finding('The disk map has a pole','At w = 1 the numerator is 3 and the denominator is zero. No finite value of s is assigned.',true);
      trace('boundary','No evaluation at w = 1','The boundary correspondence with the critical line excludes this point.');return;
    }
    const n=inputs.n;
    finding(A.centre?'The centre gives Catalan’s constant':A.inside?'Away from the centre':'The critical line at s = ½',
      A.centre?'F(0) = β(2) = G exactly. The displayed sum includes only '+(2*n)+' odd terms.':
      'This value of w maps to s '+approx(A.s)+'. The identity F(0) = G belongs to the centre.',!A.absolute);
    metric('s',approx(A.s));metric('Finite sum',approx(A.total));metric('log₁₀ error bound',approx(A.log10Error));
    trace(A.inside?'exact':'boundary','Real slice of the disk',A.inside?'The point lies inside the unit circle. Its image has real part greater than ½.':'The point −1 lies on the rim and maps to ½.');
    trace(A.absolute?'exact':'boundary',A.absolute?'Separate the odd terms':'Keep the alternating pairs',
      A.absolute?'Absolute convergence allows splitting into the 1 and 3 classes modulo four. Their difference is the Hurwitz expression below.':
      'The two separate Hurwitz series diverge here. The alternating sum still converges. At s = 1 the poles cancel in the continued difference.');
    trace('exact','The centre requires w = 0','Solving (2 + w)/(1 − w) = 2 gives 3w = 0. At this point the alternating odd squares define G.');
    trace('finite','Bound the omitted tail','After N pairs the exact sum is above the partial sum by at most (4N + 1)^(−s). The logarithmic display avoids underflow. Rounding of the partial sum is separate.');
  }
  function heat() {
    const on=room==='arakelov' && !!A.rows;
    $('atlas-map').hidden=!on;
    if(!on)return;
    const rows=A.rows.filter(x=>x.kind==='compact');
    const peak=Math.max(...rows.map(x=>abs(x.height)));
    put('map-key',rows.length+' compact indices through '+math.limit+' for D = '+inputs.D+' and k = '+inputs.k+'. Each cell selects m. Darker shading means larger absolute height. Values are rounded.');
    const grid=$('heat');
    if(grid.dataset.field!==String(inputs.D)) {
      grid.dataset.field=String(inputs.D);
      grid.replaceChildren(...rows.map(x=>button('',()=>change({m:x.m}))));
    }
    rows.forEach((row,i)=>{
      const b=grid.children[i];
      b.replaceChildren('T('+row.m+')',node('small',row.height.toFixed(3)));
      b.style.setProperty('--tone','hsl(35 100% '+(97-30*abs(row.height)/peak)+'%)');
      b.setAttribute('aria-label','Select m = '+row.m+', height '+approx(row.height));
      b.setAttribute('aria-pressed',String(inputs.m===row.m));
    });
  }
  function updateFilm() {
    const opts=film.modes(A);
    if(!opts.includes(mode))mode=opts[0]||'';
    $('plate').hidden=!mode;$('stopped').hidden=!!mode;
    if(!mode){pause();put('probe','');}
    const list=$('modes');
    if(list.dataset.options!==opts.join()) {
      list.dataset.options=opts.join();
      list.replaceChildren(...opts.map(key=>button(film.titles[key],()=>{
        pause();mode=key;position=.38;updateFilm();remember();
      })));
    }
    opts.forEach((key,i)=>list.children[i].setAttribute('aria-pressed',String(key===mode)));
    put('caption',mode?captions[mode]:'No film is generated outside this calculation’s domain.');
    if(mode) {
      $('canvas').setAttribute('aria-label',film.titles[mode]+'. '+$('verdict').textContent);
      draw();
    }
  }
  function render(rebuild) {
    A=math.evaluate(room,inputs);
    if(rebuild)controls();
    if(!busy)put('notice','');
    previous=Array.from($('trace').children,x=>x.textContent);
    $('trace').replaceChildren();$('metrics').replaceChildren();
    ({arakelov:arithmetic,twins,towers,catalan})[room]();
    heat();updateFilm();remember();$('live').hidden=false;
  }
  function save(bytes,type,filename) {
    const uri=URL.createObjectURL(new Blob([bytes],{type}));
    const a=node('a');a.href=uri;a.download=filename;document.body.append(a);a.click();a.remove();
    setTimeout(()=>URL.revokeObjectURL(uri),30000);
  }
  $('copy').addEventListener('click',async()=>{
    const link=location.href.split('#')[0]+seed();
    try {await navigator.clipboard.writeText(link);put('notice','View link copied.');}
    catch {put('notice',link);}
  });
  $('data').addEventListener('click',()=>{
    const record={version:1,view:location.href.split('#')[0]+seed(),film:mode||null,
      claim:$('verdict').textContent,scope:$('detail').textContent,
      checks:Array.from($('trace').children,row=>Array.from(row.children,x=>x.textContent)),
      sources:Array.from($('ref-'+room).querySelectorAll('a'),a=>a.href),
      calculation:A};
    save(JSON.stringify(record,null,2),'application/json','encapsulatorp-'+room+'.json');
  });
  $('gif').addEventListener('click',async()=>{
    if(busy||!mode)return;
    pause();busy=true;$('gif').disabled=true;
    // Snapshot the computation. A control can change while frames are encoded.
    const snapshot=A, selected=mode;
    try {
      const bytes=await film.encode(node('canvas'),snapshot,selected,async(i,total)=>{
        if(i%3===0) {
          put('gif',Math.round(i*100/total)+'%');
          await new Promise(resolve=>setTimeout(resolve,0));
        }
      });
      save(bytes,'image/gif','encapsulatorp-'+selected+'-'+Object.values(snapshot.inputs).join('-')+'.gif');
      put('notice',film.titles[selected]+' · six-second GIF generated from the selected inputs.');
    } catch {
      put('notice','GIF encoding failed in this browser. The calculation and playback remain available.');
    } finally {busy=false;$('gif').disabled=false;put('gif','Save GIF');}
  });
  if (window.parent && window.parent !== window) {
    document.documentElement.classList.add('ix-embedded');
    const tellHub = message => window.parent.postMessage(message, location.origin);
    const reportSize = () => tellHub({
      type:'atlas-interactive-size',
      height:Math.ceil(document.body.getBoundingClientRect().height)+2
    });
    // Keep the parent in sync as the active proof, height map and notes change.
    new ResizeObserver(reportSize).observe(document.body);
    window.addEventListener('load',()=>{
      tellHub({type:'atlas-interactive-ready'});
      reportSize();
    });
    window.addEventListener('message',event=>{
      if(event.source!==window.parent || event.origin!==location.origin)return;
      if(event.data?.type==='atlas-interactive-visibility' && !event.data.active)pause();
    });
  }
  openRoom();
})(globalThis.ChamberMath,globalThis.ChamberFilm);
