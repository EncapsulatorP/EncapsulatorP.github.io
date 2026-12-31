"""Build /map/reach/: every published page placed by reachability and sized by PageRank.

Run from the repository root:  python3 assets/build_reach.py

Links are the <a href> links between pages, plus the exhibits the Interactive hub loads.
The Site map and this chart list everything, so they are left out as link sources: the
rings then show how a visitor reaches a page through the content itself.
"Tricky oceans" marks pages whose subject is a counterexample or a speculative comparison;
the list is TRICKY below, plus every page under atlas/traps/.
"""
from __future__ import annotations
import html, json, math, pathlib, posixpath, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
EXCLUDE_PREFIX = ("qa/", ".git/", "node_modules/", "map/reach/")
EXCLUDE_FILES = {"404.html", "paper-atlas-preview.html", "reading-room-preview.html"}
DIRECTORIES = {"map/index.html"}          # list every page; not counted as link sources
HOME = "index.html"
TRICKY = {
    "treasure-hunt/water-bear/index.html": "a change of chart erases the legs",
    "interactive/zeta-collatz-abc-lab.html": "overlap measured on a chosen display coordinate",
    "interactive/zeta-collatz-flight-3d.html": "shared flight on a chosen display coordinate",
}
NOTES = {
    "atlas/grassmannian-15/study.html": "build template of the lab",
    "atlas/grassmannian-15/Grassmannian-15.html": "lab as supplied",
}

def pages():
    out = []
    for p in sorted(ROOT.rglob("*.html")):
        rel = p.relative_to(ROOT).as_posix()
        if rel.startswith(EXCLUDE_PREFIX) or rel in EXCLUDE_FILES:
            continue
        text = p.read_text(encoding="utf-8", errors="ignore")
        if re.search(r'http-equiv="refresh"', text[:2500], re.I):
            continue                      # redirect stub
        out.append((rel, text))
    return out

def resolve(src: str, href: str, known: set[str]):
    href = href.split("#")[0].split("?")[0]
    own = re.match(r"https?://(?:www\.)?encapsulatorp\.(?:com|github\.io)(/.*)?$", href, re.I)
    if not href and not own:
        return None
    if own:                               # both site hostnames are local pages
        target = (own.group(1) or "/")[1:]
    elif re.match(r"[a-z][a-z0-9+.-]*:", href, re.I) or href.startswith("//"):
        return None
    elif href.startswith("/"):
        target = href[1:]
    else:
        target = posixpath.normpath(posixpath.join(posixpath.dirname(src), href))
    if target in ("", "."):
        target = "index.html"
    if target.endswith("/") or (ROOT / target).is_dir():
        target = posixpath.join(target, "index.html")
    target = posixpath.normpath(target)
    return target if target in known and target != src else None

def title_of(rel: str, text: str, titles: dict) -> str:
    key = "/" + rel.replace("index.html", "")
    if key in titles: return titles[key]
    if "/" + rel in titles: return titles["/" + rel]
    m = re.search(r"<title>([^<]*)", text)
    t = html.unescape(m.group(1)) if m else rel
    return re.sub(r"\s*·\s*EncapsulatorP\s*$", "", t).strip() or rel

def main():
    ps = pages(); known = {r for r, _ in ps}
    titles = json.loads((ROOT / "assets/site-titles.json").read_text(encoding="utf-8")).get("titles", {})
    out = {r: set() for r in known}
    for rel, text in ps:
        if rel in DIRECTORIES: continue
        for h in re.findall(r'<a\b[^>]*\bhref="([^"]+)"', text):
            t = resolve(rel, html.unescape(h), known)
            if t: out[rel].add(t)
    hub = (ROOT / "assets/interactive-space.js").read_text(encoding="utf-8")
    for i in re.findall(r"id: *'([a-z0-9-]+)'", hub):
        t = f"interactive/{i}.html"
        if t in known: out["interactive/index.html"].add(t)
    names = sorted(known); n = len(names)
    # PageRank, damping 0.85; a page with no outgoing link spreads its weight evenly
    rank = {r: 1 / n for r in names}
    for _ in range(100):
        dangling = sum(rank[r] for r in names if not out[r])
        new = {r: 0.15 / n + 0.85 * dangling / n for r in names}
        for r in names:
            for t in out[r]:
                new[t] += 0.85 * rank[r] / len(out[r])
        rank = new
    # clicks from home, and the link that first reaches each page
    depth = {HOME: 0}; parent = {}; frontier = [HOME]
    while frontier:
        nxt = []
        for r in frontier:
            for t in sorted(out[r], key=lambda x: -rank[x]):
                if t not in depth:
                    depth[t] = depth[r] + 1; parent[t] = r; nxt.append(t)
        frontier = nxt
    inbound = {r: 0 for r in names}
    for r in names:
        for t in out[r]: inbound[t] += 1
    tricky = dict(TRICKY); tricky.update({r: "a counterexample" for r in names if r.startswith("atlas/traps/")})
    maxd = max(depth.values()); OUTER = maxd + 1
    ring = {r: depth.get(r, OUTER) for r in names}
    # ---- radial chart: ring = clicks from home, radius of a dot = PageRank
    W = 1100; C = W / 2; R0 = 170; step = (C - 46 - R0) / max(OUTER - 1, 1)
    pos = {HOME: (C, C)}
    angle = {HOME: 0.0}
    for d in range(1, OUTER + 1):
        members = [r for r in names if ring[r] == d]
        members.sort(key=lambda r: (angle.get(parent.get(r, HOME), 0.0), -rank[r]))
        if d == 1:                        # spread the large hub pages around the first ring
            m = len(members); stride = next(s for s in range(max(2, m // 5), m + 2) if math.gcd(s, m) == 1)
            slots = [None] * m
            for k, r in enumerate(members): slots[(k * stride) % m] = r
            members = slots
        for k, r in enumerate(members):
            a = 2 * math.pi * (k + 0.5) / len(members) - math.pi / 2
            angle[r] = a
            rad = R0 + step * (d - 1) + (step * 0.3 if k % 2 else 0) * (len(members) > 44)
            pos[r] = (C + rad * math.cos(a), C + rad * math.sin(a))
    rmax = max(rank.values())
    size = lambda r: 4 + 13 * math.sqrt(rank[r] / rmax)
    url = lambda r: "../../" + r.replace("index.html", "")
    esc = lambda s: html.escape(s, quote=True)
    svg = [f'<svg class="rc-chart" viewBox="0 0 {W} {W}" role="img" aria-label="Every page placed by clicks from Home; dot size is PageRank.">']
    for d in range(1, OUTER + 1):
        rad = R0 + step * (d - 1)
        lab = f"{d} click{'s' if d > 1 else ''}" if d <= maxd else "chart and map only"
        svg.append(f'<circle class="rc-ring" cx="{C}" cy="{C}" r="{rad:.1f}"/><text class="rc-ringlab" x="{C}" y="{C - rad - 6:.1f}">{lab}</text>')
    for r in names:
        if r in parent:
            (x1, y1), (x2, y2) = pos[parent[r]], pos[r]
            svg.append(f'<line class="rc-edge" x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}"/>')
    top = set(sorted(names, key=lambda r: -rank[r])[:10])
    for r in sorted(names, key=lambda r: rank[r]):
        x, y = pos[r]; t = title_of(r, dict(ps)[r], titles)
        cls = "rc-node" + (" rc-tricky" if r in tricky else "") + (" rc-far" if ring[r] == OUTER and r != HOME else "")
        svg.append(f'<a href="{esc(url(r))}"><circle class="{cls}" cx="{x:.1f}" cy="{y:.1f}" r="{size(r):.1f}"><title>{esc(t)} · rank {1000 * rank[r]:.1f} · {inbound[r]} pages link here</title></circle></a>')
        if r in top:
            short = t.split(" · ")[0][:26]
            svg.append(f'<text class="rc-lab" x="{x:.1f}" y="{y + size(r) + 13:.1f}">{esc(short)}</text>')
    svg.append("</svg>")
    # ---- the list: every page, by ring then rank
    groups = []
    for d in range(0, OUTER + 1):
        members = sorted([r for r in names if ring[r] == d], key=lambda r: -rank[r])
        if not members: continue
        head = "Home" if d == 0 else (f"{d} click{'s' if d > 1 else ''} from Home" if d <= maxd else "Reached from this chart and the Site map")
        items = []
        for r in members:
            t = title_of(r, dict(ps)[r], titles)
            chip = f' <span class="rc-chip" title="{esc(tricky[r])}">Tricky oceans</span>' if r in tricky else ""
            note = f' <span class="rc-note">{esc(NOTES[r])}</span>' if r in NOTES else ""
            bar = max(2, round(100 * math.sqrt(rank[r] / rmax)))
            items.append(f'<li><a href="{esc(url(r))}">{esc(t)}</a>{chip}{note}<span class="rc-meta"><i style="width:{bar}%"></i></span><span class="rc-num">{1000 * rank[r]:.1f} · {inbound[r]} in</span></li>')
        groups.append(f'<section class="sx-section"><div class="sx-head"><h2>{head}</h2><p>{len(members)} page{"s" if len(members) != 1 else ""}</p></div><ol class="rc-list">{"".join(items)}</ol></section>')
    far = sum(1 for r in names if ring[r] == OUTER)
    nt = len(tricky)
    page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="Every page of EncapsulatorP placed by how many clicks it is from Home and sized by PageRank, with the Tricky oceans marked.">
<meta name="theme-color" content="#f4f5fa">
<title>Reach chart · EncapsulatorP</title>
<link rel="canonical" href="https://encapsulatorp.com/map/reach/">
<link rel="icon" type="image/png" sizes="32x32" href="../../assets/favicon-32.png">
<link rel="stylesheet" href="../../assets/atlas-palette.css?v=paper-tabs">
<link rel="stylesheet" href="../../assets/site-index.css?v=1">
<link rel="stylesheet" href="../../assets/site-reach.css?v=1">
<script src="../../assets/pq-wordmark.js?v=violet-unify-1" defer></script>
<script async src="/assets/site-analytics.js"></script></head>
<body class="sx-page">
<!-- Generated by assets/build_reach.py; rebuild after adding or linking pages. -->
<nav class="top" aria-label="Primary"><div class="topin"><a class="brand" href="../../"><img src="../../assets/logo-encapsulatorp-96.png" alt=""><span>ENCAPSULATORP</span></a><div class="atlas-top-tabs"><a href="../../">Home</a><a href="../../treasures/">Treasures</a><a href="../../interactive/">Interactive</a><a href="../../proofs/">Proofs</a><a href="../../atlas/README.html">Atlas</a><a href="../" aria-current="page">Map</a><a href="../../evidence/">Evidence</a></div></div></nav>
<header class="sx-hero"><div class="sx-wrap">
<p class="sx-kicker">Pirates against the crown · the sailing chart</p>
<h1>Reach chart.</h1>
<p class="sx-lede">All {n} pages. A ring is the number of clicks from Home, a dot’s size is its PageRank, and every dot and every line of the list opens its page.</p>
</div></header>
<main class="sx-wrap" id="main-content">
<p class="rc-key"><span><i class="rc-dot"></i>Page</span><span><i class="rc-dot rc-dot-tricky"></i>Tricky oceans · {nt} pages built on a counterexample or a speculative comparison</span><span><i class="rc-dot rc-dot-far"></i>Outer ring · {far} pages reached from this chart and the Site map</span></p>
<figure class="rc-figure">{"".join(svg)}</figure>
<p class="rc-how">Links counted: the links between pages and the exhibits the Interactive hub loads. The Site map and this chart list everything, so they are not counted as sources. Rank is PageRank with damping 0.85, shown ×1000. “In” is the number of pages that link to a page.</p>
{"".join(groups)}
<p class="sx-next"><a href="../">The Site map →</a> <a href="../../kernels/">The Kernel map →</a></p>
</main>
<footer class="sx-foot"><div class="sx-wrap"><a href="../../treasures/">Treasures</a> · <a href="../../interactive/">Interactive</a> · <a href="../../proofs/">Proofs</a> · <a href="../../atlas/README.html">Atlas</a> · <a href="../">Map</a></div></footer>
</body>
</html>
'''
    dest = ROOT / "map/reach/index.html"; dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(page, encoding="utf-8")
    print(f"map/reach/index.html: {n} pages, deepest {maxd} clicks, {far} in the outer ring, {nt} tricky")
    for r in sorted(names, key=lambda r: -rank[r])[:6]: print(f"  {1000*rank[r]:6.1f}  d={ring[r]}  {r}")
    print("  outer ring:", [r for r in names if ring[r] == OUTER])

if __name__ == "__main__":
    main()
