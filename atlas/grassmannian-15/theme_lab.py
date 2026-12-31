"""Build index.html, the lab in the site's palette, from Grassmannian-15.html. The mathematics and data are untouched.
Run from this directory: python3 theme_lab.py"""
from pathlib import Path
s = Path('Grassmannian-15.html').read_text(encoding='utf-8')
def rep(a, b, n=1):
    global s
    assert s.count(a) == n, (a[:60], s.count(a))
    s = s.replace(a, b)
# palette: site ink, blue, violet, pink on paper
rep("--ink:#181831;--violet:#503dbe;--hair:#dfdfed;--muted:#505471;--gold:#ffda4d;--orange:#fc862e;--paper:#fff;--lav:#f3f2fc;",
    "--ink:#18243a;--violet:#284cad;--hair:#dde2ef;--muted:#525c74;--gold:#dfe8ff;--orange:#8054b5;--paper:#fff;--lav:#f3f5fc;")
rep("button[aria-pressed=true]{background:var(--gold);border-color:var(--gold)}", "button[aria-pressed=true]{background:#dfe8ff;border-color:#9ab9f5;color:#253b7d}")
rep(".brand:before{content:'';display:inline-block;width:19px;height:14px;transform:skewX(-24deg);margin-right:12px;background:linear-gradient(to right,var(--gold) 38%,#fff 38% 50%,var(--orange) 50%)}", ".brand{text-decoration:none;color:var(--ink)}")
rep(".tag{border-radius:5px;padding:4px 7px;color:#553b0b;background:#fff2c1}", ".tag{border-radius:5px;padding:4px 7px;color:#253b7d;background:#e9edf9}")
rep("figure{margin:0;min-width:0;background:#13152e;border-radius:16px;color:white;padding:14px}figcaption{color:#dfdef8;", "figure{margin:0;min-width:0;background:#f6f7fc;border:1px solid var(--hair);border-radius:16px;color:var(--ink);padding:14px}figcaption{color:var(--muted);")
rep(".dark{background:#161833;color:white}.dark small{color:#ccc8f8}.dark strong{color:#ffdb62}.dark em{color:#cdc2ff}", ".dark{background:#f1eaf9;border-color:#ddd0f0;color:var(--ink)}.dark small{color:#61518b}.dark strong{color:#61518b}.dark em{color:#6c46c4}")
rep(".insight{background:#fff8e9;border-left:4px solid var(--orange);", ".insight{background:#f6f1fb;border-left:4px solid var(--orange);")
rep(".A{color:#873c04;background:#fff0d0}", ".A{color:#a3214f;background:#fbe6ee}")
rep(".dark .formula{background:#242448;color:white}", ".dark .formula{background:#fff;color:var(--ink)}")
rep("em{color:var(--violet)}", "em{color:#6c46c4}")
# drawing colours
rep("const label=(x,y,s,c='#d4d5ed',size=14)", "const label=(x,y,s,c='#525c74',size=14)")
rep("if(r)svg+=circle(240,199,r,'none','#5d578c');", "if(r)svg+=circle(240,199,r,'none','#c5ccdd');")
rep("svg+=circle(x,y,17,isImage?'#ffda4d':fixed?'#bdb1fc':'#2c2a56',fixed?'#ffda4d':'#8379bb');", "svg+=circle(x,y,17,isImage?'#e0457f':fixed?'#dfe8ff':'#284cad',fixed?'#e0457f':'#284cad');")
rep("svg+=label(x,y+5,cycle[i],isImage||fixed?'#141330':'#fff');", "svg+=label(x,y+5,cycle[i],fixed&&!isImage?'#18243a':'#fff');")
rep("stroke=\"#47466b\"", "stroke=\"#dde2ef\"")
rep("stroke=\"#b6a4ff\"", "stroke=\"#6c46c4\"")
rep("svg+=circle(X(x),Y(y),3.6,'#b6a4ff');", "svg+=circle(X(x),Y(y),3.6,'#6c46c4');")
rep("svg+=circle(X(w),Y(size),7,'#ffda4d')+label(X(w),19,w,'#ffda4d',16);", "svg+=circle(X(w),Y(size),7,'#e0457f')+label(X(w),19,w,'#e0457f',16);")
rep("Amber marks the image", "Pink marks the image")
rep("Gold marks the first full width.", "Pink marks the first full width.")
# chrome: back link, title, signature
rep('<header><div class="brand">Encapsulator<b>P</b></div><div class="eyebrow">Grassmannian studies &nbsp; / &nbsp; 15</div></header>',
    '<header><a class="brand" href="../grassmannian.html#two-rules">← Grassmannian room · Encapsulator<b>P</b></a><div class="eyebrow">Grassmannian studies &nbsp; / &nbsp; 15</div></header>')
rep('<title>Two rules, one eta product · EncapsulatorP</title>',
    '<title>Two rules, one eta product · EncapsulatorP</title>\n<meta name="description" content="Five cells, two automaton rules and a 24-point code: an explicit order-15 element of the Mathieu group M24, its level-15 eta product, a prime-valuation statistic for the inverse flight of 137, and Recamán ranks through depth 12.">\n<link rel="canonical" href="https://encapsulatorp.com/atlas/grassmannian-15/">\n<link rel="icon" href="../../assets/favicon-32.png">')
rep('<footer><span>EncapsulatorP · Research prototype · 24 December 2026</span><span>All computations and data are local.</span></footer>',
    '<footer><span>Zolton · ChatGPT, on proposals by Grok · independent checks by Claude · 24 December 2026</span><span>All computations and data are local. <a href="README.md">Package notes</a> · <a href="independent_check.py">independent check</a> · <a href="Grassmannian-15.html">lab as supplied</a></span></footer>')
# site header, palette file and serif headline, as on the other standalone pages
rep('<html lang="en">', '<html lang="en" class="sf-type">')
rep('<style>', '<link rel="stylesheet" href="../../assets/atlas-palette.css?v=paper-tabs">\n<link rel="stylesheet" href="../../assets/site-frame.css?v=1">\n<style>')
rep('<body>\n', '<body>\n<div class="sf-band"><div class="sf-top" role="banner"><a class="sf-brand" href="../../"><img src="../../assets/logo-encapsulatorp-96.png" alt="" width="27" height="27">EncapsulatorP</a><nav class="is-standalone-nav" aria-label="Site navigation"><a href="../../">Home</a><a href="../../treasures/">Treasures</a><a href="../../interactive/">Interactive</a><a href="../../proofs/">Proofs</a><a href="../../atlas/README.html">Atlas</a><a href="../../map/">Map</a><a href="../../evidence/">Evidence</a></nav></div></div>\n')
rep('← Grassmannian room · Encapsulator<b>P</b></a><div class="eyebrow">Grassmannian studies &nbsp; / &nbsp; 15</div>',
    '← Grassmannian room</a><div class="eyebrow">The crown’s 24 jewels &nbsp; / &nbsp; Grassmannian 15</div>')
# plain statements in place of the "does not" sentences
rep('The quotient sets below are sets of orbits, not quotient vector spaces.', 'The quotient sets below are sets of orbits.')
rep('The 15-cycle alone does not specify a code. The construction below supplies the missing compatibility.',
    'The code comes from the 15-cycle together with the compatibility built below.')
rep('The labels A, B, C describe individual prime contributions. They do not classify the logarithmic plane as a rational plane.',
    'The labels A, B, C describe individual prime contributions, one prime at a time.')
rep('The frequency does not establish a special status for 137 or a claim about a physical constant.',
    'The frequency is the density over the whole family m = 6t + 5; 137 is one seed that hits all three planes.')
rep('It does not compute the whole Siegel product or derive the Mathieu mock modular module from the automaton.',
    'The software’s part is that one coefficient, expanded through q²⁰.')
Path('index.html').write_text(s, encoding='utf-8')
print('index.html written,', len(s), 'characters')
