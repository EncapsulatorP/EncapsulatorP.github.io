/* Run as `node atlas/verify_reader.cjs` after copying the helper to
 * atlas/tests/reader-dom.cjs. No browser is launched.
 * Requires @napi-rs/canvas; the supplied runtime is also recognized.
 */
const fs=require('fs'),path=require('path'),assert=require('assert'),crypto=require('crypto');
const ATLAS=process.env.ATLAS_SOURCE_DIR||__dirname;
const ASSETS=process.env.ATLAS_ASSET_DIR||path.join(ATLAS,'..','assets');
const HELPER=process.env.ATLAS_DOM_HELPER||path.join(ATLAS,'tests','reader-dom.cjs');
const A=require(path.join(ASSETS,'atlas-reveal.js')),G=require(path.join(ASSETS,'atlas-gif.js'));
let canvas;try{canvas=require('@napi-rs/canvas')}catch{canvas=require(path.join(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES||'', '@napi-rs/canvas'))}
const {createCanvas,loadImage}=canvas,{runDomChecks}=require(HELPER);
const readConfig=file=>{const html=fs.readFileSync(file,'utf8'),match=html.match(/<script[^>]*id="reader-config"[^>]*>([\s\S]*?)<\/script>/);assert(match,'reader-config missing: '+file);return JSON.parse(match[1])};
const checks=[];function pass(name,detail){checks.push({name,status:'PASS',detail});console.log('PASS '+name+(detail?' — '+detail:''))}
(async()=>{
 const logoPath=path.join(ASSETS,'logo-encapsulatorp-512.png'),logoImage=await loadImage(logoPath);assert.equal(crypto.createHash('sha256').update(fs.readFileSync(logoPath)).digest('hex'),'9b28152f5f5f8e59f0b1a6e24e31cc8191ec46097a4ab5bbbb80d7441e194d27');
 const common={createCanvas,logoImage,readHoldMs:3500,readPerWordMs:0};
 const catalog = JSON.parse(fs.readFileSync(path.join(ATLAS, 'catalog.json'), 'utf8'));
 const entryFiles = fs.readdirSync(path.join(ATLAS, 'entries')).filter(name => name.endsWith('.html')).sort();
 const expectedFiles = catalog.entries.map(entry => entry.id + '.html').sort();
 assert.deepStrictEqual(entryFiles, expectedFiles, 'Reader filenames must match the canonical catalogue IDs.');
 let blocks=0,pages=0;
 for(const name of entryFiles){const config=readConfig(path.join(ATLAS,'entries',name)),plan=A.buildGifPlan(config,common);assert.equal(plan.inputBlockCount,config.gifBlocks.filter(b=>String(b.text||'').trim()||b.image).length);blocks+=plan.inputBlockCount;pages+=plan.pages.length;for(const page of plan.pages)for(const chunk of page.chunks){if(chunk.keepTogether){assert.equal(chunk.wordStart,0);assert.equal(chunk.wordEnd,chunk.wordTotal)}assert(chunk.y+chunk.height<=plan.height-plan.padding-plan.footerHeight+.1);if(A.evidenceKind(chunk.status)==='neutral')assert.equal(chunk.kind,'neutral')}}
 pass(`GIF pagination retains every block across ${entryFiles.length} catalogue entries`,blocks+' blocks across '+pages+' bounded pages');
 const full=readConfig(path.join(ATLAS,'README.html')),plan=A.buildGifPlan(full,common);assert.equal(plan.inputBlockCount,full.gifBlocks.filter(b=>String(b.text||'').trim()||b.image).length);for(const coverage of plan.coverage){let end=0;for(const part of coverage.parts){assert.equal(part.start,end);end=part.end}assert.equal(end,coverage.words)}pass('Full atlas GIF has contiguous complete coverage',plan.inputBlockCount+' blocks, '+plan.pages.length+' pages');
 assert(['exploratory','conjectural','conditional','numerical'].every(s=>A.evidenceKind(s)==='neutral'));assert(!fs.readFileSync(path.join(ASSETS,'atlas-reveal.js'),'utf8').includes('Math.random'));pass('Evidence classification is deterministic and uncertainty stays neutral');
 const tower=readConfig(path.join(ATLAS,'proofs','alternating-towers.html')),trap=readConfig(path.join(ATLAS,'traps','logistic-global-identity.html'));
 const authentic=tower.passages.filter(p=>p.zyntalic),falsePassage=trap.passages.find(p=>p.zyntalic);assert(authentic.length>=2);assert(falsePassage);
 for(const result of await runDomChecks(A,authentic,falsePassage))pass(result.name);
 // Check every page's deterministic state, not just its mapped prose paragraphs.
 for(const page of plan.pages){const initial=A.gifFrameState(plan,page.index,0),final=A.gifFrameState(plan,page.index,page.transitionMs);assert.equal(initial.title.progress,0);assert(!/[A-Za-z0-9]/.test(initial.title.text));assert.equal(final.title.text,plan.title);assert.equal(initial.source.progress,0);assert.equal(final.source.text,plan.footerLines.join('\n'));for(let i=0;i<page.chunks.length;i++){const c=page.chunks[i],first=initial.chunks[i],last=final.chunks[i];assert.equal(first.progress,0);if(c.type==='image'){assert.equal(first.imageVisible,0);assert.equal(last.imageVisible,1)}else{assert.equal(first.text,c.mask);assert.equal(last.text,c.text);if(c.maskKind==='visual')assert(!/[A-Za-z0-9]/.test(first.text),'Visual mask exposed human-readable content')}}}
 for(const page of plan.pages)for(const chunk of page.chunks)if(chunk.keepTogether){assert.equal(chunk.wordStart,0);assert.equal(chunk.wordEnd,chunk.wordTotal)}
 pass('Semantic paragraphs and equations stay whole whenever they fit one fresh page');
 const firstPage=plan.pages[0],early=A.gifFrameState(plan,0,1700);assert(early.title.progress>early.chunks.at(-1).progress);if(early.chunks.length>1)assert(early.chunks[0].progress>=early.chunks.at(-1).progress);
 pass('Every full-atlas page begins fully ciphered and cascades to exact source','Title, all prose, headings, formulas, captions and source labels');
 const towerImages=new Map();for(const b of tower.gifBlocks)if(b.image&&!towerImages.has(b.image))towerImages.set(b.image,await loadImage(path.resolve(ATLAS,'proofs',b.image)));
 const towerPlan=A.buildGifPlan(tower,{...common,preparedImages:towerImages}),surface=createCanvas(towerPlan.width,towerPlan.height);assert.equal(towerPlan.logoBounds.width,112);assert.equal(towerPlan.logoBounds.height,112);for(const page of towerPlan.pages)for(const chunk of page.chunks)if(chunk.keepTogether){assert.equal(chunk.wordStart,0);assert.equal(chunk.wordEnd,chunk.wordTotal)}let referenceLogo;
 for(const page of towerPlan.pages){for(const time of [0,1700,page.transitionMs]){const state=A.gifFrameState(towerPlan,page.index,time);for(const item of state.chunks)if(item.chunk.type==='image'){if(time===0)assert.equal(item.imageVisible,0);if(time===page.transitionMs)assert.equal(item.imageVisible,1)}A.renderGifFrame(towerPlan,page.index,time,surface);const b=towerPlan.logoBounds,roi=Buffer.from(surface.getContext('2d').getImageData(b.x,b.y,b.width,b.height).data);if(referenceLogo)assert(roi.equals(referenceLogo),'Logo changed across frame/page');else referenceLogo=roi}}
 const pageImage=createCanvas(300,380),pc=pageImage.getContext('2d');pc.fillStyle='#fff';pc.fillRect(0,0,300,380);pc.fillStyle='#000';pc.font='20px sans-serif';pc.fillText('EXACT ORIGINAL PAGE  x^2 = 1',10,20);
 const imageConfig={entryId:'whole-original-page-check',title:'Complete printed mathematical page',status:'historical',logoSrc:'existing-logo.png',gifOptions:{width:1200,height:1640},gifBlocks:[{type:'image',text:'EXACT ORIGINAL PAGE x^2 = 1',image:'page.svg',width:300,height:380,pageArtwork:true,status:'historical'}]};
 const imagePlan=A.buildGifPlan(imageConfig,{...common,width:1200,height:1640,preparedImages:new Map([['page.svg',pageImage]])});assert(imagePlan.pages[0].chunks.find(c=>c.type==='image').width>300);assert.equal(A.gifFrameState(imagePlan,0,0).chunks.find(c=>c.chunk.type==='image').imageVisible,0);const end=A.gifFrameState(imagePlan,0,imagePlan.pages[0].transitionMs).chunks.find(c=>c.chunk.type==='image');assert.equal(end.imageVisible,1);assert.equal(end.chunk.kind,'neutral');
 pass('Whole mathematical SVG pages start concealed and restore unchanged at readable size');
 A.renderGifFrame(towerPlan,0,0,surface);const quantize=G.makeQuantizer(towerPlan.palette),indexed=quantize(surface.getContext('2d').getImageData(0,0,surface.width,surface.height).data),bounds=towerPlan.logoBounds;let amber=0,blue=0;for(let y=bounds.y;y<bounds.y+bounds.height;y++)for(let x=bounds.x;x<bounds.x+bounds.width;x++){const at=indexed[y*surface.width+x]*3,[r,g,b]=towerPlan.palette.slice(at,at+3);if(r>g*1.12&&g>b*1.2&&r>100)amber++;if(b>r*1.2&&b>g*1.03)blue++}assert(amber>0,'Logo amber diamond lost during quantization');assert(blue>0,'Logo blue sphere lost during quantization');
 const proofEncoder=new G.Encoder(surface.width,surface.height,{palette:towerPlan.palette});proofEncoder.addFrame(indexed);const proofBytes=proofEncoder.finish(),proofDecoded=await loadImage(Buffer.from(proofBytes)),decoded=createCanvas(surface.width,surface.height),dc=decoded.getContext('2d');dc.drawImage(proofDecoded,0,0);const pixels=dc.getImageData(0,0,surface.width,surface.height).data;for(let i=0;i<indexed.length;i++)for(let c=0;c<3;c++)assert.equal(pixels[i*4+c],towerPlan.palette[indexed[i]*3+c]);
 pass('Approved logo is identical on all tested pages/frames and survives GIF pixel decoding',amber+' amber pixels; '+blue+' blue pixels');
 await assert.rejects(A.exportGifData({...tower,logoSrc:undefined},{createCanvas}),/requires logoSrc/);await assert.rejects(A.exportGifData({...tower,logoSrc:'missing-logo.png'},{createCanvas,loadImage:async()=>{throw new Error('missing file')}}),/logo could not load/);assert.throws(()=>A.renderGifFrame({...towerPlan,logoImage:null},0,0,surface),/logo is required/);pass('Browser/API exports fail clearly if the existing logo is absent');
 const abort=new AbortController();let encoded=0;await assert.rejects(A.exportGifData(full,{...common,signal:abort.signal,onProgress:p=>{if(p.phase==='encoding'){encoded=p.frame;if(p.frame===2)abort.abort()}}}),e=>e.name==='AbortError');assert.equal(encoded,2);pass('Actual full-atlas export cancels promptly without producing a partial download');
 const palette=G.rgb332();let seed=0x12345678;
 for(let frame=0;frame<3;frame++){
  const width=113,height=79,indices=new Uint8Array(width*height);for(let i=0;i<indices.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;indices[i]=frame===0?seed>>>24:frame===1?i%256:255}
  const encoder=new G.Encoder(width,height,{palette});encoder.addFrame(indices);const bytes=encoder.finish();assert.equal(Buffer.from(bytes.slice(0,6)).toString(),'GIF89a');const image=await loadImage(Buffer.from(bytes)),surface=createCanvas(width,height),ctx=surface.getContext('2d');ctx.drawImage(image,0,0);const rgba=ctx.getImageData(0,0,width,height).data;
  for(let i=0;i<indices.length;i++)for(let c=0;c<3;c++)assert.equal(rgba[i*4+c],palette[indices[i]*3+c]);
 }
 pass('Independent native GIF decoder reproduces every indexed test pixel','random/dictionary reset, palette ramp and solid frame');
 if(process.env.ATLAS_QA_REPORT){fs.mkdirSync(path.dirname(process.env.ATLAS_QA_REPORT),{recursive:true});fs.writeFileSync(process.env.ATLAS_QA_REPORT,JSON.stringify({status:'PASS',checks,logoSHA256:crypto.createHash('sha256').update(fs.readFileSync(logoPath)).digest('hex'),browserUsed:false},null,2)+'\n')}
 console.log('Reader verification complete: '+checks.length+' checks; no browser used.');
})().catch(error=>{console.error('FAIL '+error.stack);process.exitCode=1});
