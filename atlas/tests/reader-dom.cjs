/* Controlled DOM/animation-clock checks; this is not a browser renderer. */
const assert=require('assert');
function makeDom({reduced=false,collection=false}={}){
 let now=0,next=1;const pending=new Map(),events={},intersections=[];
 class Text{constructor(value){this.nodeType=3;this.nodeValue=value;this.parentNode=null}get parentElement(){return this.parentNode}get textContent(){return this.nodeValue}set textContent(v){this.nodeValue=String(v)}}
 class Element{
  constructor(tag='div'){this.nodeType=1;this.tagName=tag.toUpperCase();this.childNodes=[];this.parentNode=null;this.attrs={};this.dataset={};this.style={setProperty(k,v){this[k]=v}};this.className='';this.hidden=false;this.open=false;this.handlers={};this.classList={contains:c=>this.className.split(/\s+/).includes(c),remove:(...cs)=>{this.className=this.className.split(/\s+/).filter(c=>!cs.includes(c)).join(' ')},add:(...cs)=>{this.className=[...new Set([...this.className.split(/\s+/).filter(Boolean),...cs])].join(' ')}}}
  get parentElement(){return this.parentNode}get children(){return this.childNodes.filter(n=>n.nodeType===1)}
  get textContent(){return this.childNodes.map(n=>n.textContent).join('')}set textContent(v){this.replaceChildren(new Text(String(v)))}
  setAttribute(k,v){this.attrs[k]=String(v);if(k.startsWith('data-'))this.dataset[k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase())]=String(v);if(k==='id')this.id=String(v);if(k==='class')this.className=String(v)}
  getAttribute(k){if(k.startsWith('data-')){const key=k.slice(5).replace(/-([a-z])/g,(_,c)=>c.toUpperCase());return Object.hasOwn(this.dataset,key)?String(this.dataset[key]):null}return this.attrs[k]??null}
  hasAttribute(k){return this.getAttribute(k)!==null}
  append(...nodes){for(let node of nodes){if(typeof node==='string')node=new Text(node);if(node.parentNode){const at=node.parentNode.childNodes.indexOf(node);if(at>=0)node.parentNode.childNodes.splice(at,1)}node.parentNode=this;node.ownerDocument=doc;this.childNodes.push(node)}}
  replaceChildren(...nodes){this.childNodes=[];this.append(...nodes)}
  replaceChild(next,old){const i=this.childNodes.indexOf(old);assert(i>=0);next.parentNode=this;next.ownerDocument=doc;this.childNodes[i]=next;old.parentNode=null;return old}
  insertBefore(next,before){if(next.parentNode){const at=next.parentNode.childNodes.indexOf(next);if(at>=0)next.parentNode.childNodes.splice(at,1)}const i=this.childNodes.indexOf(before);assert(i>=0);next.parentNode=this;next.ownerDocument=doc;this.childNodes.splice(i,0,next)}
  remove(){if(this.parentNode){const i=this.parentNode.childNodes.indexOf(this);this.parentNode.childNodes.splice(i,1);this.parentNode=null}}
  contains(node){return this===node||this.childNodes.some(n=>n.nodeType===1&&n.contains(node))}
  matches(selector){return selector.split(',').some(part=>{part=part.trim();if(part.startsWith('.'))return this.classList.contains(part.slice(1));if(part.startsWith('#'))return this.id===part.slice(1);const attr=part.match(/^\[([^=\]]+)(?:="([^"]*)")?\]$/);if(attr)return attr[2]===undefined?this.hasAttribute(attr[1]):this.getAttribute(attr[1])===attr[2];return this.tagName.toLowerCase()===part.toLowerCase()})}
  closest(selector){let at=this;while(at){if(at.matches?.(selector))return at;at=at.parentNode}return null}
  querySelectorAll(selector){return this.children.flatMap(n=>[...(n.matches(selector)?[n]:[]),...n.querySelectorAll(selector)])}
  querySelector(s){return this.querySelectorAll(s)[0]||null}
  addEventListener(name,fn){(this.handlers[name]??=[]).push(fn)}click(){for(const fn of this.handlers.click||[])fn({target:this})}
 }
 const doc={readyState:'loading',hidden:false,createElement:t=>new Element(t),createTextNode:s=>new Text(s),addEventListener(){},querySelector:s=>doc.body.querySelector(s),querySelectorAll:s=>doc.body.querySelectorAll(s),getElementById:id=>doc.body.querySelector('#'+id),createTreeWalker(el,type,filter){const found=[];function visit(n){if(n.nodeType===3){if(filter.acceptNode(n)===1)found.push(n)}else for(const c of n.childNodes)visit(c)}visit(el);let i=0;return {nextNode:()=>found[i++]||null}}};
 const win={matchMedia:()=>({matches:reduced,addEventListener(){}}),requestAnimationFrame:fn=>{const id=next++;pending.set(id,fn);return id},cancelAnimationFrame:id=>pending.delete(id),addEventListener:(k,f)=>(events[k]??=[]).push(f),removeEventListener(){},setTimeout(){return 0},clearTimeout(){},IntersectionObserver:class{constructor(fn){this.fn=fn;this.targets=[];intersections.push(this)}observe(el){this.targets.push(el)}unobserve(el){this.targets=this.targets.filter(target=>target!==el)}disconnect(){this.targets=[]}}};
 doc.defaultView=win;doc.documentElement=new Element('html');doc.documentElement.classList.add('ar-reveal-pending');doc.body=new Element('body');doc.body.ownerDocument=doc;
 const tools=new Element('div');tools.id='reader-tools';tools.ownerDocument=doc;const root=new Element('main');root.id='reader-content';root.ownerDocument=doc;doc.body.append(tools,root);
 function paragraph(id,text){const p=new Element('p');p.dataset.passageId=id;p.append(new Text(text));root.append(p);return p}
 function advance(ms){for(let i=0;i<ms;i+=16){now+=16;const jobs=[...pending.values()];pending.clear();for(const fn of jobs)fn(now)}}
 function intersect(el,value=true){for(const observer of intersections)if(observer.targets.includes(el))observer.fn([{target:el,isIntersecting:value}])}
 function install(){global.document=doc;global.window=win}
 function visibleText(el){if(el.nodeType===3)return el.nodeValue;if(el.hidden||el.style.opacity==='0'||el.classList.contains('ar-sr-only'))return'';return el.childNodes.map(visibleText).join('')}
 function visibleBlock(el){return visibleText(el.parentNode?.classList?.contains('ar-shell')?el.parentNode:el)}
 return{doc,win,root,tools,paragraph,advance,intersect,install,visibleText,visibleBlock,pending:()=>pending.size,fire:name=>{for(const fn of events[name]||[])fn()}};
}
async function runDomChecks(A,treasurePassages,trapPassage){
 const checks=[],record=name=>checks.push({name,status:'PASS'}),selected=treasurePassages.slice(0,2).map((p,i)=>({...p,id:'t'+i,selector:undefined,status:'exact'}));assert.equal(selected.length,2);
 let d=makeDom();d.install();const els=selected.map(p=>d.paragraph(p.id,p.english));
 const cfg={root:'#reader-content',controls:'#reader-tools',entryId:'actual-proof-playback',status:'exact',passages:selected,gifBlocks:selected.map(p=>({type:'paragraph',text:p.english,passageId:p.id,status:'exact'}))};
 let a=A.mount(cfg);assert.equal(d.pending(),1);selected.forEach((p,i)=>assert.equal(d.visibleBlock(els[i]),p.zyntalic));const toolCount=d.tools.childNodes.length;assert.strictEqual(A.mount(cfg),a);assert.equal(d.tools.childNodes.length,toolCount);a.play();assert.equal(d.pending(),1);d.advance(1500);a.pause();const paused=d.visibleBlock(els[0]);d.advance(1000);assert.equal(d.visibleBlock(els[0]),paused);assert.equal(d.pending(),0);a.play();d.advance(7000);selected.forEach((p,i)=>assert.equal(d.visibleBlock(els[i]),p.english));assert.equal(d.pending(),0);record('Exact real endpoints, pause/resume, one RAF, duplicate mount guard');
 a.replay();d.advance(800);a.plain();assert.equal(d.pending(),0);selected.forEach((p,i)=>assert.equal(d.visibleBlock(els[i]),p.english));a.destroy();record('Whole-document plain reading cancels active animation');
 d=makeDom({reduced:true});d.install();selected.forEach(p=>d.paragraph(p.id,p.english));a=A.mount(cfg);assert.equal(d.pending(),0);a.replay();assert.equal(d.pending(),0);assert(a.snapshot().plain);record('Reduced-motion replay remains complete readable English');a.destroy();
 d=makeDom({collection:true});d.install();const lazy=selected.map(p=>d.paragraph(p.id,p.english));a=A.mount({...cfg,status:'collection'});assert.equal(a.snapshot().prepared,0);assert.equal(a.snapshot().masked,2);assert.equal(d.pending(),0);assert(!d.doc.documentElement.classList.contains('ar-reveal-pending'));assert.equal(d.visibleBlock(lazy[1]),selected[1].zyntalic);d.intersect(lazy[0]);assert.equal(d.pending(),1);d.advance(1500);assert.equal(a.snapshot().prepared,1);assert.equal(d.visibleBlock(lazy[1]),selected[1].zyntalic);d.advance(2500);assert.equal(d.pending(),0);assert.equal(d.visibleBlock(lazy[0]),selected[0].english);d.intersect(lazy[1]);d.advance(1400);d.intersect(lazy[1],false);assert.equal(d.pending(),0);const offscreen=d.visibleBlock(lazy[1]);assert.equal(offscreen,selected[1].english,'a passage the reader has met settles to English when it leaves the screen');d.advance(5000);assert.equal(d.visibleBlock(lazy[1]),offscreen);d.intersect(lazy[1]);d.advance(4000);assert.equal(d.visibleBlock(lazy[1]),selected[1].english);a.plain();a.replay();assert.equal(d.pending(),1);assert.equal(d.visibleBlock(lazy[1]),selected[1].zyntalic);record('Collection masks every offscreen passage before cloak release; live shuffle stays lazy');a.destroy();
 d=makeDom();d.install();const trap={...trapPassage,id:'scope-trap',selector:undefined,status:'false'},p=d.paragraph(trap.id,trap.english),correction=d.doc.createElement('details');correction.id='correction';correction.textContent='The exact counterexample remains.';d.root.append(correction);a=A.mount({root:'#reader-content',controls:'#reader-tools',entryId:'trap-only',status:'false',passages:[trap],correctionSelector:'#correction',returnUrl:'/atlas/README.html',gifBlocks:[{type:'paragraph',text:trap.english,passageId:trap.id,status:'false',role:'claim'}]});a.renderAt(0);assert.equal(d.visibleBlock(p),trap.english);a.renderAt(4200);assert.equal(d.visibleBlock(p),trap.zyntalic);assert(!p.hidden);a.renderAt(a.durationMs);assert(p.hidden);assert(correction.open);assert.equal(correction.textContent,'The exact counterexample remains.');assert(!d.root.querySelector('.ar-return-panel').hidden);assert(!d.tools.querySelector('[data-mode]'));a.plain();assert(!p.hidden);assert.equal(d.visibleBlock(p),trap.english);record('Dedicated trap follows English → authentic Zyntalic → vanish; correction survives');a.destroy();
 d=makeDom();d.install();const p2=d.paragraph('sup-test','A term x');const sup=d.doc.createElement('sup');sup.textContent='2';p2.append(sup,d.doc.createTextNode(' stays exact.'));const originalSup=sup,originalSupText=sup.childNodes[0];a=A.mount({root:'#reader-content',controls:'#reader-tools',status:'exact',passages:[{id:'sup-test',english:'A term x2 stays exact.',zyntalic:selected[0].zyntalic,status:'exact'}],gifBlocks:[{type:'paragraph',text:'A term x^(2) stays exact.'}]});a.renderAt(a.durationMs);assert.strictEqual(p2.querySelector('sup'),originalSup);assert.strictEqual(sup.childNodes[0],originalSupText);assert.equal(d.visibleText(p2),'A term x2 stays exact.');record('Original sup/sub/math parent DOM and protected text are never flattened');a.destroy();
 d=makeDom();d.install();const title=d.doc.createElement('h1');title.textContent='A complete title with its exact solution';title.dataset.readerReveal='';d.doc.body.insertBefore(title,d.tools);const neutral=d.paragraph('unknown','A conditional claim remains conditional.'),figure=d.doc.createElement('figure'),image=d.doc.createElement('img');image.setAttribute('alt','x squared plus y squared equals one');figure.append(image);d.root.append(figure);const caption=d.doc.createElement('figcaption');caption.textContent='Exact source caption';figure.append(caption);const originalImage=image,originalCaption=caption;const originalText=neutral.childNodes[0];a=A.mount({root:'#reader-content',status:'conditional',passages:[],gifBlocks:[{type:'paragraph',text:neutral.textContent}]});assert(!d.visibleBlock(title).includes('complete'));assert(!d.visibleBlock(neutral).includes('conditional'));assert.equal(figure.style.opacity,'0');assert.equal(a.snapshot().masked,3);assert.equal(title.parentNode.dataset.arKind,'neutral');a.renderAt(3100);assert.notEqual(title.dataset.arPhase,figure.dataset.arPhase);a.renderAt(a.durationMs);assert.strictEqual(neutral.childNodes[0],originalText);assert.strictEqual(figure.querySelector('img'),originalImage);assert.strictEqual(figure.querySelector('figcaption'),originalCaption);assert.equal(d.visibleBlock(title),'A complete title with its exact solution');assert.equal(figure.style.clipPath,'');a.replay();A.restorePlainDOM(d.doc);assert.equal(neutral.style.opacity,'');assert.equal(d.visibleBlock(title),'A complete title with its exact solution');record('Headings, captions and equation images start masked, cascade, preserve neutral status and exact DOM');a.destroy();
 d=makeDom({collection:true});d.install();const exactSection=d.doc.createElement('section'),neutralSection=d.doc.createElement('section');exactSection.dataset.sourceStatus='exact';neutralSection.dataset.sourceStatus='conjectural';const exactHeading=d.doc.createElement('h2'),neutralHeading=d.doc.createElement('h2');exactHeading.textContent='Exact section heading';neutralHeading.textContent='Unresolved section heading';exactSection.append(exactHeading);neutralSection.append(neutralHeading);const conditional=d.doc.createElement('p');conditional.dataset.passageId='conditional-override';conditional.textContent=selected[0].english;exactSection.append(conditional);d.root.append(exactSection,neutralSection);a=A.mount({root:'#reader-content',status:'collection',passages:[{...selected[0],id:'conditional-override',status:'conditional'}],gifBlocks:[{type:'paragraph',text:'Status inheritance test'}]});assert.equal(exactHeading.parentNode.dataset.arKind,'treasure');assert.equal(neutralHeading.parentNode.dataset.arKind,'neutral');assert.equal(conditional.parentNode.dataset.arKind,'neutral');record('Source-status ancestors style exact sections while neutral and passage overrides remain neutral');a.destroy();
 for(const observe of [true,false]){
  d=makeDom();d.install();
  d.doc.addEventListener=d.win.addEventListener;
  let scrolls=0;d.root.scrollIntoView=()=>scrolls++;
  if(!observe)delete d.win.IntersectionObserver;
  const paragraphs=selected.map(p=>d.paragraph(p.id,p.english));
  for(let i=0;i<25;i++)d.paragraph('extra-'+i,'Proof step '+i);
  const equation=d.doc.createElement('div');equation.className='reader-equation';
  equation.append(d.doc.createElement('svg'));d.root.append(equation);
  a=A.mount({...cfg,startPlain:true});
  assert(a.snapshot().plain);assert.equal(a.snapshot().masked,0);
  assert.equal(d.root.querySelectorAll('.ar-mask').length,0);
  d.intersect(paragraphs[0]);d.advance(1500);
  assert.equal(d.pending(),0);assert.equal(d.visibleBlock(paragraphs[1]),selected[1].english);
  const play=d.tools.querySelector('[data-reader-action="play"]');
  assert.equal(d.tools.dataset.readingMode,'plain');
  assert.equal(play.textContent,'Play Zyntalic reveal');play.click();
  assert.equal(scrolls,1);assert.equal(d.tools.dataset.readingMode,'reveal');
  assert.equal(d.pending(),1);assert.equal(d.visibleBlock(paragraphs[0]),selected[0].zyntalic);
  assert.equal(equation.style.opacity,'0');
  d.intersect(equation.parentNode);
  d.advance(1100);play.click();const frozen=d.visibleBlock(paragraphs[0]);
  d.advance(1000);assert.equal(d.visibleBlock(paragraphs[0]),frozen);
  play.click();assert.equal(scrolls,1);d.advance(8000);
  assert.equal(d.visibleBlock(paragraphs[0]),selected[0].english);
  assert.equal(equation.style.opacity,'','equation must finish even if its own clip has zero area');
  assert.equal(equation.style.clipPath,'');
  d.tools.querySelector('[data-reader-action="replay"]').click();
  assert.equal(d.visibleBlock(paragraphs[0]),selected[0].zyntalic);
  d.fire('hashchange');assert.equal(a.snapshot().masked,0);assert.equal(d.tools.dataset.readingMode,'plain');
  play.click();
  d.advance(1300);d.doc.hidden=true;d.fire('visibilitychange');
  assert.equal(d.pending(),0);assert.equal(a.snapshot().masked,0);assert(a.snapshot().plain);
  assert.equal(equation.style.opacity,'');assert.equal(equation.style.clipPath,'');
  d.doc.hidden=false;d.intersect(paragraphs[1]);d.advance(1200);
  assert.equal(d.visibleBlock(paragraphs[1]),selected[1].english);
  a.replay();d.tools.querySelector('[data-reader-action="plain"]').click();
  assert.equal(a.snapshot().masked,0);assert.equal(d.pending(),0);a.destroy();
 }
 record('English proofs unveil on demand, pause, resume and replay, then restore on navigation or tab change');
 d=makeDom();d.install();d.doc.addEventListener=d.win.addEventListener;
 const worked=d.paragraph(selected[0].id,selected[0].english);
 const lab=d.doc.createElement('div'),control=d.doc.createElement('button');
 let clicks=0;control.addEventListener('click',()=>clicks++);lab.append(control);d.root.append(lab);
 const other=d.paragraph('other','Measured result');
 a=A.mount({...cfg,status:'reference',startPlain:true,passagesOnly:true,passages:[selected[0]]});
 assert.equal(a.snapshot().passages,1);d.intersect(worked);a.play();
 assert.equal(d.visibleBlock(worked),selected[0].zyntalic);
 control.click();assert.equal(clicks,1);assert.strictEqual(control.parentNode,lab);
 assert.equal(d.visibleBlock(other),'Measured result');assert.strictEqual(other.parentNode,d.root);
 d.advance(4200);assert.equal(d.visibleBlock(worked),selected[0].english);a.destroy();
 record('Interactive examples animate independently of live controls and measured results');
 d=makeDom();d.install();d.doc.addEventListener=d.win.addEventListener;
 const autoEquation=d.doc.createElement('figure');autoEquation.append(d.doc.createElement('svg'));d.root.append(autoEquation);
 a=A.mount({...cfg,passages:[],status:'collection'});
 d.intersect(autoEquation.parentNode);d.advance(4500);
 assert.equal(autoEquation.style.opacity,'');assert.equal(autoEquation.style.clipPath,'');
 a.replay();d.doc.hidden=true;d.fire('visibilitychange');assert(a.snapshot().plain);
 assert.equal(a.snapshot().masked,0);a.destroy();
 record('Automatic readers observe the equation wrapper and restore English when leaving the tab');
 d=makeDom();d.install();
 const disclosure=d.doc.createElement('details'),summary=d.doc.createElement('summary');
 summary.textContent='Key formula';disclosure.open=true;disclosure.append(summary);
 const expression=d.doc.createElement('p');expression.textContent='C² = −I';disclosure.append(expression);
 d.root.append(disclosure);
 a=A.mount({...cfg,passages:[],startPlain:true});
 for(const step of [a.play,a.replay,a.plain]){
  step();
  assert.strictEqual(disclosure.firstElementChild||disclosure.children[0],summary);
  assert.strictEqual(summary.parentNode,disclosure);
  assert.equal(d.visibleText(summary),'Key formula');
 }
 assert.equal(d.visibleBlock(expression),'C² = −I');a.destroy();
 record('Playback preserves native summary taps and the exact formula underneath');
 d=makeDom();d.install();
 const longProof=Array.from({length:26},(_,i)=>d.paragraph('lemma-'+i,'Proof step '+i));
 a=A.mount({...cfg,startPlain:true,passages:[]});
 d.intersect(longProof[0]);a.play();d.advance(3500);
 assert(a.snapshot().playing);assert.equal(a.snapshot().masked,25);
 a.pause();d.fire('beforeprint');d.fire('afterprint');
 function assertReading(){
  const state=a.snapshot();
  assert(state.plain&&!state.playing&&!state.masked&&!state.exporting);
  assert.equal(d.pending(),0);
  assert.equal(d.tools.querySelector('[data-reader-action="play"]').textContent,'Play Zyntalic reveal');
  longProof.forEach((p,i)=>assert.equal(d.visibleBlock(p),'Proof step '+i));
 }
 assertReading();a.replay();d.advance(1300);
 await assert.rejects(a.exportGif(),/requires logoSrc/);
 assertReading();
 record('Dismissed printing and failed exports release every mask, including offscreen proofs');
 a.play();longProof.forEach(p=>d.intersect(p));d.advance(3600);
 assertReading();a.play();assert(a.snapshot().playing);assert.equal(a.snapshot().masked,26);
 longProof.forEach(p=>d.intersect(p,false));assertReading();a.destroy();
 record('Completed passages restore the English controls and a fresh replay, even after scrolling away');
 delete global.document;delete global.window;return checks;
}
module.exports={runDomChecks,makeDom};
