"""Run locally with Python, Playwright and Chromium. CHROMIUM may point to an installed browser.

From the repository root, run python3 proofs/zetheon-sky/sky_browser_test.py.
No server or external requests are required.
"""

import csv
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent


def check(w):
    br = w.chromium.launch(executable_path=os.environ.get("CHROMIUM"))
    t = br.new_page(viewport={"width": 1280, "height": 900}, offline=True)
    errors = []
    t.set_default_timeout(7500)
    t.on(
        "request",
        lambda r: (
            errors.append("Unexpected network request: " + r.url)
            if r.url.startswith(("https:", "http:"))
            else None
        ),
    )
    t.on("pageerror", lambda e: errors.append(str(e)))
    t.goto((ROOT / "Zetheon-Sky.html").as_uri())
    for href in (
        "ZetheonSky.lean",
        "PrimeTapes.csv",
        "../../treasures/#result-zetheon-sky",
        "../four-gate/",
    ):
        assert t.locator(f'#sky-proof a[href="{href}"]').count() == 1, href
        assert (ROOT / href.split("#")[0]).exists(), href
    assert t.locator(".sf-top a.sf-brand").is_visible()
    if os.environ.get("SHOTS"):
        t.screenshot(path="desk.png", full_page=True)
    print(
        "Reduced classes verified",
        t.evaluate("""()=>{
 let tot=0;
 for(let r=0;r<210;r++){if(!(r%2&&r%3&&r%5&&r%7))continue;
 const seen=new Map()
 for(let [i,j] of coords){
 let a=H(i,j),b=H(i+1,j+1),actual=age(r,i,j);
 if(accept(r,a,b)!==(actual===7))throw Error([r,i,j]);
 let k=a+'-'+H(i+4,j+4);if(seen.has(k)&&seen.get(k)!==actual)throw Error(k);seen.set(k,actual);tot++}}
 let mat=new Set();
 for(let [i,j] of coords){let d=[1,2,17,18].includes(H(i,j))?3:1;mat.add([H(i,j),H(i+d,j+d),H(i+2*d,j+2*d)].join(','))}
 if(mat.size!==180)throw Error(mat.size);return tot
}"""),
        flush=True,
    )
    t.click("#fly")
    t.wait_for_function("atB")
    assert "confirmed" in t.inner_text("#verdict")
    t.click("#fly")
    t.click('[data-p="36451"]')
    t.emulate_media(reduced_motion="reduce")
    t.click("#fly")
    t.wait_for_function("atB")
    assert "ruled out" in t.inner_text("#verdict")
    t.click("#more summary")
    for width in (1280, 930, 750, 641, 430, 390, 320):
        t.set_viewport_size({"width": width, "height": 900})
        t.click('[data-p="54091"]')
        for mode in ["six", "three", "two"]:
            t.click(f'[data-mode="{mode}"]')
            assert t.evaluate("document.documentElement.scrollWidth<=innerWidth")
            if mode == "six":
                assert "after 6 reads" in t.inner_text("#legend")
                if os.environ.get("SHOTS") and width == 390:
                    t.screenshot(path="mob.png", full_page=True)
            if mode == "three":
                assert "Recovered pair" in t.inner_text("#legend")
        t.fill("#prime", "11")
        t.press("#prime", "Enter")
        assert "excludes" in t.inner_text("#match")
        for i in [10, 12, 1000001]:
            t.fill("#prime", str(i))
            t.press("#prime", "Enter")
            assert t.inner_text("#error")
        t.fill("#prime", "999983")
        t.press("#prime", "Enter")
        assert t.evaluate("document.documentElement.scrollWidth<=innerWidth")
        t.press("#fly", "Enter")
        t.wait_for_function("atB")
    # Independent arithmetic checks against direct iteration and finite summation.
    print(t.evaluate("""()=>{
 const check=(ok,s)=>{if(!ok)throw Error(s)};
 let probes=0,detours=0,trials=0,words=0;
 for(let n=0;n<418;n++){
  const m=measure(n,n%209);
  check(m.bit===n%2&&m.tests[0]!==m.tests[1]&&m.tests[m.bit]===m.observed&&m.next===(n%2===0?n/2:(3*n+1)/2)%209,'probe '+n);
  detours+=m.d;probes++
 }
 check(detours===22,'detours');
 for(const base of [11,19,109,751,44641,999983]){
  for(let size=1;size<=6;size++){
   const D=makeBand(base,size);
   check(new Set(D.flights.map(v=>v.word)).size===D.q,'word coverage');
   words+=D.q;
   for(let j=0;j<4096;j+=base===751?1:29){
    const z=predict(D,j),v=flight(base+GAP*j,size),w=flight(base+GAP*(j+D.q),size);
    check(z.value===BigInt(v.end)&&v.word===w.word&&w.end-v.end===21945*3**v.a,'Newton or period');
    for(let cursor=1;cursor<size;cursor++){
     const hop=2**(cursor-1);
     const m=flight(base+GAP*(j+hop),size);
     check(m.word.slice(0,cursor)===v.word.slice(0,cursor)&&m.order[cursor]!==v.order[cursor],'steering')
    }
    trials++;
   }
  }
 }
 for(let h=0;h<209;h++)check(H(751+210*h)===H(44641+210*h),'sensor');
 const sample=Array.from({length:100},(_,i)=>121+210*i).reduce((v,n)=>v+(isPrime(n)?1/n**4:0),0);
 check(sample-9.91812e-11> -1.5e-16 && sample-9.91812e-11+1/(630*(121+210*99)**3)<1.5e-16,'reference');
 for(const x of [-9e-15,0,9e-15])check(sampleDecode(x).map(m=>m.bit).join('')==='0111','decode');
 check(sampleDecode(-5e-12).map(m=>m.bit).join('')!=='0111','overload');
 const cover=Array.from({length:32},(_,r)=>{let h=0;while(h<9&&!isPrime(751+43890*(r+32*h)))h++;return h});check(Math.max(...cover)===8,'prime cover'); return {probes,detours,trials,words,cover,scores:sampleDecode(0).map(x=>x.score.toFixed(8))}
 }"""))
    t.click('[data-hex="#166cec"]')
    assert t.get_attribute("#enamel", "stop-color") == "#166cec"
    t.evaluate(
        "()=>{const c=document.getElementById('picker');c.value='#498bee';c.dispatchEvent(new Event('input'))}"
    )
    t.reload()
    assert t.get_attribute("#enamel", "stop-color") == "#498bee"
    t.click("#probe summary")
    t.click("#tryTie")
    assert "Detour" in t.inner_text("#baseProbe")
    t.click("#reset")
    t.click('[data-k="6"]')
    t.click("#newton summary")
    # Exercise the real picker for each downloadable witness.
    t.click("#cover")
    with (ROOT / "PrimeTapes.csv").open(newline="", encoding="utf-8") as stream:
        rows = list(csv.DictReader(stream))
    assert len(rows) == 32
    for i, row in enumerate(rows):
        assert int(row["residue_i"]) == i
        column = f'[data-r="{i}"]'
        t.click(column)
        t.click("#primeSeek")
        assert "Prime" in t.text_content("#seedLabel"), i
        assert t.get_attribute(column, "aria-pressed") == "true"
        assert t.inner_text("#seedN").replace(",", "") == row["prime"]
        assert (
            "".join(t.locator("#seedTape button").all_inner_texts())
            == row["parity_before_each_step"]
        )
        assert t.inner_text("#seedEnd").split()[-1].replace(",", "") == row["endpoint"]
    print(
        "All 32 table rows agree with the displayed primes, parity tapes and endpoints."
    )
    t.click("#seedTape button:nth-child(4)")
    old = "".join(t.locator("#seedTape button").all_inner_texts())
    t.click("#flip")
    new = "".join(t.locator("#seedTape button").all_inner_texts())
    assert old[:3] == new[:3] and old[3] != new[3]
    t.fill("#index", "4095")
    t.press("#index", "Enter")
    assert t.is_disabled("#next") and t.is_disabled("#period")
    t.click("#flip")
    assert "Matches" in t.inner_text("#equality")
    t.click("#sampler summary")
    for n in (-25, -9, 0, 9, 25):
        t.evaluate(
            'n=>{const c=document.getElementById("noise");c.value=n;c.dispatchEvent(new Event("input"))}',
            n,
        )
        if abs(n) < 10:
            assert t.inner_text("#bits") == "0111"
        if n == -25:
            assert t.inner_text("#bits") != "0111"
    t.click("#zero")
    assert t.inner_text("#bits") == "0111"
    for width in (1280, 1024, 960, 750, 720, 641, 520, 430, 390, 320):
        t.set_viewport_size({"width": width, "height": 900})
        assert t.evaluate("document.documentElement.scrollWidth<=innerWidth"), width
        assert t.evaluate('document.querySelector("#newton p").clientWidth>=230'), width
        if os.environ.get("SHOTS") and width in (1280, 390):
            t.screenshot(path=f"open-{width}.png", full_page=True)
    t.fill("#prime", "11")
    t.press("#prime", "Enter")
    t.click("#primeSeek")
    assert "multiples" in t.inner_text("#notice")
    t.click('[data-k="1"]')
    assert t.is_disabled("#flip")
    print(
        "Colour persistence, probe detour, adaptive prime search, parity steering, numerical noise, finite exceptions and responsive layout passed."
    )
    assert not errors, errors
    br.close()
    print("pass")


if __name__ == "__main__":
    with sync_playwright() as w:
        check(w)
