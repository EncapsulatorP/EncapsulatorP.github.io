"""Build sitemap.xml, assets/site-titles.json and the HTML links on /map/.

Run from the repository root:  python3 assets/build_sitemap.py
Redirect stubs, QA pages, previews and 404 are left out of both maps.
"""
from __future__ import annotations

import html
import json
import pathlib
import re
from html.parser import HTMLParser
from urllib.parse import urljoin

ROOT = pathlib.Path(__file__).resolve().parent.parent
BASE = "https://encapsulatorp.com/"

EXCLUDE_PREFIX = ("qa/", ".git/", "node_modules/")
EXCLUDE_FILES = {
    "404.html", "paper-atlas-preview.html", "reading-room-preview.html",
    # Original offline calculator is part of the checksummed kit at /proofs/four-gate/.
    "proofs/four-gate/Prime-Kinship.html",
    # Lab template and offline export. Its published page is /atlas/grassmannian-15/.
    "atlas/grassmannian-15/study.html", "atlas/grassmannian-15/Grassmannian-15.html",
}

# Rooms that live on the home page as hash routes.
HOME_ROOMS = [
    ("Pirates in Motion", "#home", "Collatz and Mahler degrees, mixed power towers, five-cell symmetry, Recamán rank and the Dinner sphere"),
    ("Zeta and Catalan", "#research-films", "Zeta branching, Catalan and the interactive exhibits"),
    ("Project results", "#flagships", "Alternating towers, mixed power towers and Collatz degree laws"),
    ("Research notes", "#research-notes", "Coordinate primer, identities, asymptotics and kernels"),
    ("XO₂ Atlantis", "#xo2-atlantis", "XO2, Goldbach, Catalan and zeta"),
    ("Open questions", "#research-paths", "Counterexamples and finite experiments"),
    ("Research atlas", "#atlas", "The orbital entrance to the research entries"),
    ("Goldbach observatory", "#goldbach", "Every unordered prime pair for an even sum"),
    ("Collatz", "#collatz", "Integer flights and the complex Metamorphoses"),
    ("Towers", "#towers", "Sign-flipping power towers, two phase limits"),
    ("Curious Cabinet", "#cabinet", "Catalan's critical disk and C3.2Z dynamics"),
    ("Hibernating Lemmas", "#lemmas", "The exact twin-prime criterion at work"),
    ("Pirate Chest", "#pirate-chest", "Rudin–Shapiro energy circle and its argument"),
    ("Paper workbench", "#paper-table", "Paper models of the shapes"),
    ("Validatron", "#validatron", "Research tooling and checks"),
    ("Pirates Plan", "#pirates-plan", "Repository connections and evidence"),
    ("Subject map & repositories", "#archive", "Mathematics by subject, with repository links"),
    ("Map credits", "#map-credits", "Who drew which part of the map"),
    ("Co-authors", "#atlas-credits", "Signatures and collaborators"),
]

GROUPS = [
    ("Main routes", lambda r: "/" not in r.rstrip("/") or r == "map/reach/"),
    ("Proof projects", lambda r: r.startswith("proofs/")),
    ("Interactive exhibits", lambda r: r.startswith("interactive/")),
    ("Atlas · written proofs", lambda r: r.startswith("atlas/proofs/")),
    ("Atlas · entries", lambda r: r.startswith("atlas/entries/")),
    ("Atlas · traps (claims that fail)", lambda r: r.startswith("atlas/traps/")),
    ("Atlas · reading copies & boards", lambda r: r.startswith("atlas/")),
    ("Treasure hunt", lambda r: r.startswith("treasure-hunt/")),
    ("Other pages", lambda r: True),
]


class PageHead(HTMLParser):
    """Read directives regardless of attribute order, spacing or capitalization."""
    def __init__(self):
        super().__init__()
        self.skip = False
        self.canonical = None

    def handle_starttag(self, tag, attrs):
        values = {key: value or "" for key, value in attrs}
        if tag == "meta":
            if values.get("http-equiv", "").lower() == "refresh":
                self.skip = True
            if values.get("name", "").lower() in {"robots", "googlebot"}:
                directives = re.split(r"[,\s]+", values.get("content", "").lower())
                if {"none", "noindex"}.intersection(directives):
                    self.skip = True
        if tag == "link" and "canonical" in values.get("rel", "").lower().split():
            self.canonical = values.get("href")


def indexable(text: str, url: str) -> bool:
    head = PageHead()
    head.feed(re.split(r"</head>|<body\b", text, 1, re.I)[0])
    if head.skip or (head.canonical and urljoin(url, head.canonical) != url):
        return False
    return not re.search(r"<body>\s*<p>\s*<a[^>]*>[^<]*</a>\s*</p>\s*<script>location\.replace", text)


def title_of(text: str, fallback: str) -> str:
    # Keep the subject searchable where the page title is intentionally short.
    expanded = {
        "interactive/wansun.html": "Wansun · the Sun–Wan parity fractal and its counting series",
        "proofs/lag-13/Lag-13.html": "One rim, five exits · lag 13 at depth three",
        "map/reach/index.html": "Reach chart · internal PageRank and shortest routes",
        "atlas/section.html": "Interactive research atlas",
    }
    if fallback in expanded:
        return expanded[fallback]
    m = re.search(r"<title>(.*?)</title>", text, re.S | re.I)
    t = html.unescape(m.group(1)).strip() if m else fallback
    return re.sub(r"\s*[·|–-]\s*EncapsulatorP\s*$", "", t) or fallback


def url_of(rel: str) -> str:
    return rel[: -len("index.html")] if pathlib.PurePosixPath(rel).name == "index.html" else rel


def collect():
    pages = []
    for p in sorted(ROOT.rglob("*.html")):
        rel = p.relative_to(ROOT).as_posix()
        if rel in EXCLUDE_FILES or rel.startswith(EXCLUDE_PREFIX) or "/vendor/" in rel:
            continue
        text = p.read_text(errors="ignore")
        if not indexable(text, BASE + url_of(rel)):
            continue
        pages.append((url_of(rel), title_of(text, rel)))
    return pages


def write_html_map(data):
    """Provide the full directory before search JS runs, including on a failed fetch."""
    path = ROOT / "map" / "index.html"
    start, end = "<!-- begin generated links -->", "<!-- end generated links -->"
    before, remainder = path.read_text(encoding="utf-8").split(start)
    _, after = remainder.split(end)
    lines = []
    for group, paths in data["groups"].items():
        lines.append(f'<section class="site-directory-group"><h3>{html.escape(group)}</h3><ul>')
        for route in paths:
            title = html.escape(data["titles"][route])
            lines.append(f'  <li><a href="..{html.escape(route)}">{title}</a></li>')
        lines.append('</ul></section>')
    path.write_text(before + start + "\n      " + "\n      ".join(lines) + "\n      " + end + after,
                    encoding="utf-8")


def build():
    pages = collect()
    grouped: dict[str, list] = {g: [] for g, _ in GROUPS}
    for url, title in pages:
        for name, test in GROUPS:
            if test(url):
                grouped[name].append((url, title))
                break

    data = {
        "titles": {"/" + u: t for u, t in pages},
        "rooms": [{"title": t, "path": "/" + h, "note": d} for t, h, d in HOME_ROOMS],
        "groups": {name: ["/" + u for u, _ in items] for name, items in grouped.items() if items},
    }
    data["titles"]["/"] = "Home"
    (ROOT / "assets" / "site-titles.json").write_text(json.dumps(data, ensure_ascii=False, indent=1))
    write_html_map(data)

    # No reliable per-page edit dates are recorded. Never use the build date for lastmod.
    urls = sorted({url for url, _ in pages})
    xml = ['<?xml version="1.0" encoding="UTF-8"?>', '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">']
    xml += [f"  <url><loc>{html.escape(BASE + url)}</loc></url>" for url in urls]
    xml.append("</urlset>\n")
    (ROOT / "sitemap.xml").write_text("\n".join(xml))
    print(f"titles: {len(pages)} pages + {len(HOME_ROOMS)} rooms, sitemap.xml: {len(urls)} urls")


if __name__ == "__main__":
    build()
