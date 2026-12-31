"""Build /map/reach/ from indexed pages and explicitly reviewed archive exhibits.

Run from the repository root: python3 assets/build_reach.py
The chart ignores directory outlinks so indexing a page cannot hide a missing
path through the content. analyse() retains the indexed-only audit. Use
analyse(archive=True) for chart scope, directories=True for the full navigation.
"""
from __future__ import annotations

from collections import deque
from html.parser import HTMLParser
from urllib.parse import unquote, urljoin, urlsplit
import html
import math
import re

if __package__:
    from . import build_sitemap as sitemap
else:
    import build_sitemap as sitemap

ROOT = sitemap.ROOT
DIRECTORIES = {"map/index.html", "map/reach/index.html", "wiki/index.html"}
HOME = "index.html"
HUB = "interactive/index.html"
HOSTS = {"encapsulatorp.com", "www.encapsulatorp.com", "encapsulatorp.github.io"}
# Search indexing and human navigation have different scopes. Only the eight
# reviewed exhibits get a place here. Each has a contextual route in BOTH directions.
# URL -> (reader, scope note). A compact view can share another view's source.
ARCHIVE = {
    "interactive/phase-slip.html": ("atlas/entries/phase-sophomore-dream.html",
                                    "A full turn restores the angle. The lift records the turns."),
    "interactive/torus.html": ("interactive/trade-routes.html",
                               "Four passes overlap under a chosen reset rule."),
    "interactive/threshold.html": ("atlas/entries/delay-geometry.html",
                                   "Compact view of the threshold model in the Poincaré experiment."),
    "interactive/poincare.html": ("atlas/entries/delay-geometry.html",
                                  "Step through a toy map. No physical flow is assumed."),
    "interactive/recaman.html": ("atlas/entries/recaman-finite-gaps.html",
                                 "Compare coordinates for the same finite sequence."),
    "interactive/recaman-obstructions.html": ("atlas/entries/recaman-finite-gaps.html",
                                              "The red markers represent missing numbers in a finite run."),
    "interactive/recaman-ghost-limbs.html": ("atlas/entries/recaman-finite-gaps.html",
                                            "Follow rejected steps alongside the chosen path."),
    "recaman/": ("atlas/entries/recaman-finite-gaps.html",
                 "A gap at one cutoff can close later."),
}
TRICKY = {
    "treasure-hunt/water-bear/index.html": "a change of chart erases the legs",
    "interactive/zeta-collatz-abc-lab.html": "overlap measured on a chosen display coordinate",
    "interactive/zeta-collatz-flight-3d.html": "shared flight on a chosen display coordinate",
}


class Links(HTMLParser):
    """Collect real anchors, ignoring examples in scripts, comments and templates."""

    def __init__(self, text):
        super().__init__()
        self.hrefs = set()
        self.template = 0
        self.feed(text)
        self.close()

    def handle_starttag(self, tag, attrs):
        if tag == "template":
            self.template += 1
        elif not self.template and tag == "a":
            href = dict(attrs).get("href")
            if href:
                self.hrefs.add(href)

    def handle_endtag(self, tag):
        if tag == "template":
            self.template = max(0, self.template - 1)


class Alias(sitemap.PageHead):
    """Take redirect targets from the head, never arbitrary links in a stub."""

    refresh = None

    def handle_starttag(self, tag, attrs):
        super().handle_starttag(tag, attrs)
        values = dict(attrs)
        if tag == "meta" and (values.get("http-equiv") or "").lower() == "refresh":
            match = re.search(r";\s*url\s*=\s*(.+)", values.get("content") or "", re.I)
            if match:
                self.refresh = match[1].strip(" \"'")


def local_path(src, href):
    try:
        url = urlsplit(urljoin(sitemap.BASE + src, href.strip()))
    except ValueError:
        return None
    if url.scheme not in {"http", "https"} or url.hostname not in HOSTS:
        return None
    path = unquote(url.path).lstrip("/")
    return path + HOME if not path or path.endswith("/") else path


def resolve(src, href, known, aliases=None):
    """Resolve only existing internal pages. Ignore self-links and alias cycles."""
    target = local_path(src, href)
    seen = {src}
    while target and target not in seen:
        if target in known:
            return target
        seen.add(target)
        if aliases and target in aliases:
            target = aliases[target]
        elif not target.endswith("/" + HOME):
            target += "/" + HOME  # directory URL without a trailing slash
        else:
            return None
    return None


def hub_topics(script):
    # The featured and legacy topic selectors both open topic.id + '.html'.
    topics = re.search(r"\bconst\s+topics\s*=\s*\[(.*?)\]\s*;", script, re.S)
    ids = re.findall(r"""\{\s*id:\s*['"]([a-z0-9-]+)['"]""", topics[1]) if topics else []
    if not ids:
        raise ValueError("No topics in assets/interactive-space.js. Check the hub format.")
    return {f"interactive/{topic}.html" for topic in ids}


def graph(directories=False, *, archive=False):
    raw, aliases = {}, {}
    for file in sorted(ROOT.rglob("*.html")):
        rel = file.relative_to(ROOT).as_posix()
        if rel in sitemap.EXCLUDE_FILES or rel.startswith(sitemap.EXCLUDE_PREFIX) or "/vendor/" in rel:
            continue
        text = file.read_text(encoding="utf-8", errors="ignore")
        url = sitemap.url_of(rel)
        if sitemap.indexable(text, sitemap.BASE + url) or (archive and url in ARCHIVE):
            raw[rel] = set() if rel in DIRECTORIES and not directories else Links(text).hrefs
        else:
            head = Alias()
            head.feed(re.split(r"</head>|<body\b", text, 1, re.I)[0])
            if head.refresh or head.canonical:
                aliases[rel] = local_path(rel, head.refresh or head.canonical)

    if archive:
        missing = ARCHIVE.keys() - {sitemap.url_of(r) for r in raw}
        if missing:
            raise ValueError(f"Missing archived exhibits: {sorted(missing)}")
    out = {src: {t for h in hrefs if (t := resolve(src, h, raw, aliases))}
           for src, hrefs in raw.items()}
    if HUB in out:
        topics = hub_topics((ROOT / "assets/interactive-space.js").read_text(encoding="utf-8"))
        missing = topics - out.keys()
        if missing:
            raise ValueError(f"Interactive topics missing from public pages: {sorted(missing)}")
        out[HUB].update(topics)
    return out


def pagerank(out, weights=None):
    """Damping 0.85. Restarts and dangling pages use the same distribution."""
    if weights is None:
        weights = dict.fromkeys(out, 1)
    if (not out or weights.keys() != out.keys() or
            any(not math.isfinite(w) or w <= 0 for w in weights.values())):
        raise ValueError("Supply one finite positive restart weight per node")
    total = math.fsum(weights.values())
    restart = {r: weights[r] / total for r in sorted(out)}
    rank = restart
    for _ in range(200):
        dangling = sum(rank[r] for r in rank if not out[r])
        new = {r: (0.15 + 0.85 * dangling) * restart[r] for r in rank}
        for r in rank:
            for t in out[r]:
                new[t] += 0.85 * rank[r] / len(out[r])
        if sum(abs(new[r] - rank[r]) for r in rank) < 1e-13:
            return new
        rank = new
    raise ArithmeticError("PageRank failed to converge")


def paths(out, rank):
    """BFS. Break ties by rank, then path, so regenerated charts stay stable."""
    depth, parent, queue = {HOME: 0}, {}, deque([HOME])
    while queue:
        r = queue.popleft()
        for t in sorted(out[r], key=lambda x: (-rank[x], x)):
            if t not in depth:
                depth[t] = depth[r] + 1
                parent[t] = r
                queue.append(t)
    return depth, parent


def analyse(directories=False, *, archive=False):
    """Return adjacency sets, PageRank probabilities and hops for reachable pages."""
    out = graph(directories, archive=archive)
    rank = pagerank(out)
    depth, _ = paths(out, rank)
    return out, rank, depth


def render(*, report=False):
    out = graph(archive=True)
    archived = {r: ARCHIVE[sitemap.url_of(r)] for r in out if sitemap.url_of(r) in ARCHIVE}
    rank = pagerank(out)
    depth, parent = paths(out, rank)
    names = sorted(out)
    n = len(names)
    titles = {r: sitemap.title_of((ROOT / r).read_text(encoding="utf-8"), r) for r in names}
    titles[HOME] = "Home"
    inbound = {r: 0 for r in names}
    for r in names:
        for t in out[r]: inbound[t] += 1
    tricky = {r: TRICKY.get(r, "a counterexample") for r in names
              if r in TRICKY or r.startswith("atlas/traps/")}
    maxd = max(depth.values()); OUTER = maxd + 1
    ring = {r: depth.get(r, OUTER) for r in names}
    far = n - len(depth)
    rings = OUTER if far else maxd
    # ---- radial chart: ring = links from home, dot radius scaled by sqrt(PageRank)
    W = 1100; C = W / 2; R0 = 214; step = (C - 98 - R0) / max(rings - 1, 1)
    pos = {HOME: (C, C)}
    angle = {HOME: 0.0}
    for d in range(1, rings + 1):
        members = [r for r in names if ring[r] == d]
        if not members: continue
        members.sort(key=lambda r: (angle.get(parent.get(r, HOME), 0.0), -rank[r]))
        if d == 1:                        # spread the large hub pages around the first ring
            m = len(members); stride = next(s for s in range(max(2, m // 5), m + 2) if math.gcd(s, m) == 1)
            slots = [None] * m
            for k, r in enumerate(members): slots[(k * stride) % m] = r
            members = slots
        for k, r in enumerate(members):
            # Leave a gap at noon for the ring label.
            gap = (84 if d == OUTER else 46) / (R0 + step * (d - 1))
            a = gap + (2 * math.pi - 2 * gap) * (k + 0.5) / len(members) - math.pi / 2
            angle[r] = a
            rad = R0 + step * (d - 1) + (min(36, step * 0.3) if k % 2 else 0) * (len(members) > 44)
            pos[r] = (C + rad * math.cos(a), C + rad * math.sin(a))
    rmax = max(rank.values())
    size = lambda r: 4 + 13 * math.sqrt(rank[r] / rmax)
    url = lambda r: "../../" + sitemap.url_of(r)
    esc = lambda s: html.escape(s, quote=True)
    svg = [f'<svg class="rc-chart" viewBox="0 0 {W} {W}" role="group" aria-label="PageRank by distance from Home. The list below gives the same links and scores.">']
    occupied = [(x - size(r), y - size(r), x + size(r), y + size(r)) for r, (x, y) in pos.items()]
    for d in range(1, rings + 1):
        rad = R0 + step * (d - 1)
        lab = f"{d} link{'s' if d > 1 else ''}" if d <= maxd else "no content path"
        occupied.append((C - 5 * len(lab), C - rad - 22, C + 5 * len(lab), C - rad))
        svg.append(f'<circle class="rc-ring" cx="{C}" cy="{C}" r="{rad:.1f}"/><text class="rc-ringlab" x="{C}" y="{C - rad - 6:.1f}">{lab}</text>')
    for r in names:
        if r in parent:
            (x1, y1), (x2, y2) = pos[parent[r]], pos[r]
            svg.append(f'<line class="rc-edge" x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}"/>')
    for r in sorted(names, key=lambda r: rank[r]):
        x, y = pos[r]; t = titles[r]
        cls = "rc-node" + (" rc-tricky" if r in tricky else "") + (" rc-far" if ring[r] == OUTER and r != HOME else "")
        if r in archived:
            cls += " rc-archive"
            t += " · Earlier experiment"
        svg.append(f'<a href="{esc(url(r))}" aria-label="{esc(t)}"><circle class="{cls}" cx="{x:.1f}" cy="{y:.1f}" r="{size(r):.1f}"><title>{esc(t)} · rank {1000 * rank[r]:.1f} · {inbound[r]} pages link here</title></circle></a>')
    # Prefer a clear label for each leading page. The list retains every full title.
    for r in sorted(names, key=lambda r: -rank[r])[:10]:
        x, y = pos[r]
        short = titles[r].split(" · ")[0]
        if len(short) > 20:
            short = short[:19].rstrip() + "…"
        w, offset = 4.7 * len(short), size(r) + 16
        for dx, dy in ((0, offset), (0, -offset), (-w - offset, 0), (w + offset, 0),
                       (-w, offset), (w, offset), (-w, -offset), (w, -offset)):
            cx, cy = x + dx, y + dy
            if not (w < cx < W - w and 15 < cy < W - 15):
                continue
            if any(l < cx + w and right > cx - w and top < cy + 12 and b > cy - 12
                   for l, top, right, b in occupied):
                continue
            occupied.append((cx - w, cy - 12, cx + w, cy + 12))
            svg.append(f'<text class="rc-lab" x="{cx:.1f}" y="{cy + 4:.1f}">{esc(short)}</text>')
            break
    svg.append("</svg>")
    # ---- the list: every page, by ring then rank
    groups = []
    for d in range(rings + 1):
        members = sorted([r for r in names if ring[r] == d], key=lambda r: -rank[r])
        if not members: continue
        head = "Home" if d == 0 else (f"{d} link{'s' if d > 1 else ''} from Home" if d <= maxd else "No path through the content")
        items = []
        for r in members:
            t = titles[r]
            chip = f' <span class="rc-chip" title="{esc(tricky[r])}">Tricky oceans</span>' if r in tricky else ""
            via = ""
            if r in parent and parent[r] != HOME:
                prev = parent[r]
                via = f'<span class="rc-note">Via <a href="{esc(url(prev))}">{esc(titles[prev])}</a></span>'
            if r in archived:
                reader, note = archived[r]
                chip += ' <span class="rc-chip rc-earlier">Earlier experiment</span>'
                via += (f'<span class="rc-note">{esc(note)} '
                        f'<a href="{esc(url(reader))}">{esc(titles[reader])}</a></span>')
            bar = max(2, round(100 * math.sqrt(rank[r] / rmax)))
            items.append(f'<li><a href="{esc(url(r))}">{esc(t)}</a>{chip}{via}<span class="rc-meta"><i style="width:{bar}%"></i></span><span class="rc-num">{1000 * rank[r]:.1f} · {inbound[r]} in</span></li>')
        groups.append(f'<section class="sx-section"><div class="sx-head"><h2>{head}</h2><p>{len(members)} page{"s" if len(members) != 1 else ""}</p></div><ol class="rc-list">{"".join(items)}</ol></section>')
    if far:
        coverage = (f'<span><i class="rc-dot rc-dot-far"></i>Outer ring · {far} '
                    f'page{"s" if far != 1 else ""} without a content path</span>')
    else:
        coverage = f'<span>All pages reachable within {maxd} links from Home</span>'
    nt = len(tricky)
    page = f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="Follow the shortest paths from Home to EncapsulatorP research pages and compare their internal PageRank.">
<meta name="theme-color" content="#f4f5fa">
<title>Reach chart · EncapsulatorP</title>
<link rel="canonical" href="https://encapsulatorp.com/map/reach/">
<link rel="icon" type="image/png" sizes="32x32" href="../../assets/favicon-32.png">
<link rel="stylesheet" href="../../assets/atlas-palette.css?v=paper-tabs">
<link rel="stylesheet" href="../../assets/site-index.css?v=1">
<link rel="stylesheet" href="../../assets/site-reach.css?v=2">
<script src="../../assets/pq-wordmark.js?v=violet-unify-1" defer></script>
<script async src="/assets/site-analytics.js"></script></head>
<body class="sx-page">
<!-- Generated by assets/build_reach.py; rebuild after adding or linking pages. -->
<nav class="top" aria-label="Primary"><div class="topin"><a class="brand" href="../../"><img src="../../assets/logo-encapsulatorp-96.png" alt=""><span>ENCAPSULATORP</span></a><div class="atlas-top-tabs"><a href="../../">Home</a><a href="../../wiki/">Wiki</a><a href="../../treasures/">Treasures</a><a href="../../interactive/">Interactive</a><a href="../../proofs/">Proofs</a><a href="../../atlas/README.html">Atlas</a><a href="../" aria-current="page">Map</a><a href="../../evidence/">Evidence</a></div></div></nav>
<header class="sx-hero"><div class="sx-wrap">
<p class="sx-kicker">Pirates against the crown · the sailing chart</p>
<h1>Reach chart.</h1>
<p class="sx-lede">Follow a dot to one of {n - len(archived)} indexed pages or {len(archived)} earlier experiments. Rings count links from Home. Larger dots have higher PageRank within this site.</p>
</div></header>
<main class="sx-wrap" id="main-content">
<p class="rc-key"><span><i class="rc-dot"></i>Page</span><span><i class="rc-dot rc-dot-tricky"></i>Tricky oceans · {nt} pages built on a counterexample or a speculative comparison</span><span><i class="rc-dot rc-dot-archive"></i><a href="../../wiki/#archive">Earlier experiments</a></span>{coverage}</p>
<figure class="rc-figure">{"".join(svg)}</figure>
<p class="rc-how">The chart includes the sitemap, the Interactive selector and the earlier experiments kept out of search indexes. It skips links out of the <a href="../../wiki/">wiki</a>, the <a href="../">site map</a> and this chart so missing connections stay visible. Each line shows one shortest route.</p>
<p class="rc-how">“In” counts distinct pages linking here. Scores show internal PageRank × 1,000 with damping 0.85. They measure link structure. Compare <a href="../../wiki/#ranking">wiki rankings with and without evidence weights</a> or check a result’s <a href="../../evidence/">evidence</a>.</p>
{"".join(groups)}
<p class="sx-next"><a href="../">The Site map →</a> <a href="../../kernels/">The Kernel map →</a></p>
</main>
<footer class="sx-foot"><div class="sx-wrap"><a href="../../treasures/">Treasures</a> · <a href="../../interactive/">Interactive</a> · <a href="../../proofs/">Proofs</a> · <a href="../../atlas/README.html">Atlas</a> · <a href="../">Map</a></div></footer>
</body>
</html>
'''
    if report:
        print(f"map/reach/index.html: {n} pages including {len(archived)} earlier experiments, "
              f"deepest {maxd} links, {far} in the outer ring, {nt} tricky")
        for r in sorted(names, key=lambda r: -rank[r])[:6]:
            print(f"  {1000*rank[r]:6.1f}  d={ring[r]}  {r}")
        print("  outer ring:", sorted(out.keys() - depth.keys()))
    return page


def main():
    dest = ROOT / "map/reach/index.html"
    dest.parent.mkdir(parents=True, exist_ok=True)
    dest.write_text(render(report=True), encoding="utf-8")


if __name__ == "__main__":
    main()
