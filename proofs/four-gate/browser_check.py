"""Optional Playwright checks. No online services used."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from classify import divisor_check, kind
root=Path(__file__).resolve().parent
out=os.environ.get('SHOTS')
with sync_playwright() as pw:
    br=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'))
    page=br.new_page(viewport={'width':1300,'height':1050},offline=True)
    err=[]
    page.on('pageerror',lambda e:err.append(str(e)))
    page.set_default_timeout(3000)
    page.goto((root/'Prime-Kinship.html').as_uri())
    def go(tab):
        page.click(f'[data-page="{tab}"]')
    def shot(tag):
        if out:
            page.screenshot(path=str(Path(out)/f'{tag}.png'),full_page=True)
    def size():
        assert page.evaluate('document.body.scrollWidth<=innerWidth')
    assert not err,err
    assert 'Friends with benefits' in page.inner_text('#title')
    assert '612816' in page.inner_text('#exact')
    shot('families')
    go('tower')
    page.click('#tower [data-nums="79,379"]')
    assert 'order changes' in page.inner_text('#order')
    import json
    tower=json.loads((root/'audit/towercheck.json').read_text())
    order=tower['row_and_column_order']
    reps=tower['small_representatives']
    ops=[[str(a)+op+str(b),order.index(tower[table][i][j])]
         for i,a in enumerate(reps) for j,b in enumerate(reps)
         for op,table in [('*','multiplication'),('^','power')]]
    assert page.evaluate("L=>L.every(([s,v])=>evaluateStates(s).every(t=>t===v))",ops)
    assert page.evaluate("()=>evaluateStates('79^1^3')")==[4]*7
    assert page.evaluate("()=>evaluateStates('(79^1)^3')")==[6]*7
    assert page.evaluate("()=>evaluateStates('(x*331)^(x^79)')")==[2,6,2,3,6,6,6]
    for bad in ('0','-1','1000001','x^','1 2','(x','x)','2+3','x/2','x()','x=3',''):
        page.fill('#expr',bad)
        page.click('#nested button')
        assert page.inner_text('#syntax') and not page.inner_text('#termrows')
    for k in range(7):
        page.locator('#exprpicks button').nth(k).click()
        assert page.locator('#termrows tr').count()==7
    page.locator('#exprpicks button').nth(3).click()
    shot('tower')
    go('proof')
    shot('newproof')
    go('pair')
    page.fill('#p','25')
    page.click('.apply')
    assert 'distinct primes' in page.inner_text('#error')
    for i in range(16):
        page.locator('#map button').nth(i).click()
        assert page.locator('#map button.active').count()==1
        assert not page.inner_text('#error')
    samples=[2,3,5,7,11,79,211,331,379,739,751,991,999979,999983]
    pairs=[[p,q] for p in samples for q in samples if p!=q]
    val=page.evaluate('L=>L.map(([p,q])=>[kind(p),kind(q),search([p,q]).map(x=>x&&x.map(String))])',pairs)
    for (p,q),(a,b,solutions) in zip(pairs,val):
        assert (a,b)==(kind(p),kind(q))
        for m,sol in enumerate(solutions,1):
            assert (sol is None)==(divisor_check([p,q],m) is None)
            if sol:
                r,b,c=map(int,sol)
                assert r==m*p*q and (4*m-1)*b*c==r*(b+c)
    for w in [390,340,780,1100]:
        page.set_viewport_size({'width':w,'height':860})
        for p,q in [(999979,999983),(739,751)]:
            page.evaluate('([a,b])=>run(a,b)',[p,q])
            for t in ('pair','tower','proof'):
                go(t)
                size()
                if w==390 and p==739 and t=='pair':
                    shot('family_mob')
    assert not err,err
    print('PASS 16 matrix cells, 182 pairs, 728 arithmetic checks, 98 profile operations, nested power and error cases, 4 responsive widths, offline')
    br.close()
