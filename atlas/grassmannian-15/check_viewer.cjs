'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const html=fs.readFileSync('Grassmannian-15.html','utf8');
function element(){
  return {attrs:{},content:[],setAttribute(k,v){this.attrs[k]=String(v);},append(e){this.content.push(e);}};
}
const elements={};
for(const [tag,id] of html.matchAll(/<[^>]*?\bid="([a-z0-9-]+)"[^>]*>/ig)){
  assert.ok(!elements[id],id);
  elements[id]=element();
  elements[id].value=tag.match(/value="([0-9]+)"/)?.[1];
}
elements.study.textContent=html.split('<script id="study" type="application/json">')[1].split('</script>')[0];
const buttons=['orbit','flight','form','rank','proof'].map(view=>({...element(),dataset:{view}}));
const sandbox=vm.createContext({document:{getElementById:id=>elements[id],createElement:element,querySelectorAll:()=>buttons},assert,console});
const script=html.split('<script>')[1].split('</script>')[0];
vm.runInContext(script,sandbox);
vm.runInContext(`
for(const button of allViews) {
  button.onclick();
  assert.equal(allViews.filter(b=>!$(b.dataset.view).hidden).length,1);
}
assert.match($('answer').textContent,/3 of 3/);
for(const b of ['rule150','rule90']) {
  $(b).onclick();
  for(let i=0;i<=15;i++){
    $('step').value=i; orbit();
    assert.equal(Number($('fixed').textContent),[1,3,5,15].filter(l=>i%l===0).reduce((u,v)=>u+v,0));
    assert.doesNotMatch($('atlas').innerHTML,/undefined|NaN/);
  }
}
for(let i=5;i<=12;i++){$('depth').value=i;rank();assert.doesNotMatch($('chart').innerHTML,/undefined|NaN/);}
for(let i=1;i<=20;i++){$('degree').value=i;modular();assert.doesNotMatch($('fj').innerHTML,/undefined|NaN/);}
for(const m of [-1,0,3,21,600005]){$('seed').value=m;flight();assert.ok($('error').textContent);}
const counts={};
for(let i=0;i<100000;i++){
  const a=analyse(i*6+5);
  assert.ok(a.cover.includes('C')&&!a.cover.includes(undefined));
  const s=a.cover.join('');
  counts[s]=(counts[s]||0)+1;
}
assert.deepEqual(counts,D.flights.hits);
console.log('PASS, all views, both generators, 20 modular rows, all chart depths and 100,000 independently factored seeds',counts);
`,sandbox);
