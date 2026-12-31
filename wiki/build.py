"""Build /wiki/ from actual site links, the public README snapshot and reviewed trails."""
from collections import Counter, defaultdict
from html import escape
from pathlib import Path
from urllib.parse import urlsplit
import json
import sys

from guide import ARCHIVE, COMPANIONS, ENTRIES, SUBJECTS, TRAILS
from snapshot import PROFILE, SITE

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT / "assets"))
from build_reach import DIRECTORIES, HOME, Links, analyse, pagerank, resolve
from build_sitemap import HOME_ROOMS, title_of, url_of

WIKI = "wiki/index.html"
ORG = "https://github.com/EncapsulatorP/"
BLOB = ORG + SITE + "/blob/main/"
GROUPS = {k: v[0] for k, v in TRAILS.items()}
GROUPS.update(guides="Maps & collections", rooms="Home rooms", repositories="Public repositories", archive="Earlier exhibits")
LABELS = {
    "exact": "Identity or proof", "finite": "Finite check", "reported": "Reported",
    "conjectural": "Conjecture", "exploratory": "Exploration", "tooling": "Tool",
    "conditional": "Conditional", "review": "Review", "counter": "Counterexample",
    "lab": "Experiment", "map": "Guide", "room": "Home room", "archive": "Archive",
    "repo": "GitHub", "lean": "Lean record", "written": "Written proof",
}
STRONG = {"lean", "written", "exact"}
BOUNDARIES = {"conditional", "conjectural", "exploratory", "counter", "reported", "finite"}
SPECIAL = {
    "atlas/collatz-mahler.html": ("lean", "Fixed-depth degree laws only. The stopping problem remains open."),
    "atlas/proofs/mixed-tower-criterion.html": ("written", "Convergence under caps. Lean checks are reported, with private source and outside review pending."),
    "proofs/four-gate/": ("lean", "A saved replay covers four prescribed first denominators. The unrestricted question remains open."),
    "proofs/lag-13/Lag-13.html": ("lab", "Compare the parity of mixed pairs with that of all pairs at lag 13."),
    "atlas/dyadic-classification.html": ("review", "Research draft on fixed-depth iterates."),
    "treasure-hunt/proof-of-annoyance/": ("conditional", "Dependence at harmonic 512. Check the external inputs to the Khinchin argument."),
    "treasure-hunt/water-bear/": ("counter", "A change of coordinates can erase the legs."),
    "interactive/wansun.html": ("finite", "Lean checks 1,360 cells. The general parity argument is written separately."),
    "atlas/entries/beta-catalan-disk.html": ("exact", "The disk coordinates are exact. The zero-location question remains open."),
    "atlas/entries/prime-sectors.html": ("exploratory", "The four-gate series has a separate proof. The general programme remains exploratory."),
    "atlas/entries/kesten-regimes.html": ("reported", "Distinguish the stochastic model from deterministic Collatz trajectories."),
    "atlas/entries/recaman-finite-gaps.html": ("finite", "A gap through a cutoff can close later."),
}


CHECKS = {
    "atlas/collatz-mahler.html": [("atlas/collatz-mahler-receipt.json", "Lean receipt")],
    "atlas/proofs/mixed-tower-criterion.html": [("atlas/verify_mixed_towers.py", "Numerical checks")],
    "proofs/four-gate/": [("proofs/four-gate/lean-replay.log", "Replay log")],
    "proofs/lag-13/Lag-13.html": [("proofs/lag-13/lean/ParityAudit.lean", "Parity audit"),
                                ("proofs/two-leg-lag13/README.md", "Two-leg extension")],
    "kernels/": [("proofs/kernel-bridge/KernelBridge.lean", "Fixed-point bridge")],
    "treasure-hunt/proof-of-annoyance/": [("proofs/proof-of-annoyance/README.md", "Assumptions")],
    "interactive/wansun.html": [("proofs/wansun/README.md", "Finite checks")],
    "interactive/zeta-branching.html": [("proofs/zeta-branch-pairing/BranchPairing.lean", "Cycle pairing")],
    "atlas/zeta-natural-folding.html": [("proofs/zeta-branch-pairing/global-cusp-certificate.md", "Certificate obligations")],
}


def load(path):
    return json.loads((ROOT / path).read_text(encoding="utf-8"))


def page(route):
    return route + HOME if not route or route.endswith("/") else route


def link(route, label):
    if route.startswith(("https://", "#", "../")):
        href = route
    else:
        href = "../" + route
    return f'<a href="{escape(href)}">{escape(label)}</a>'


def combined_graph(out, repos):
    """One node per public project. Only observed anchors count as transitions."""
    graph = {src: set(edges) for src, edges in out.items()}
    for name, edges in repos.items():
        graph[name] = set()
        for target in edges:
            dest = resolve("", target, out) if target.startswith("/") else target
            if dest not in repos and dest not in out:
                raise ValueError(f"Review README link from {name} to {target}")
            graph[name].add(dest)
    for path in out.keys() - DIRECTORIES:
        for href in Links((ROOT / path).read_text(encoding="utf-8")).hrefs:
            u = urlsplit(href)
            parts = u.path.strip("/").split("/")
            if (u.hostname == "github.com" and len(parts) >= 2 and
                    parts[0].lower() == "encapsulatorp" and parts[1] in repos):
                graph[path].add(parts[1])
    return graph


def subjects():
    lookup = {}
    for group, routes in SUBJECTS.items():
        for route in routes.split() + [f"atlas/entries/{e}.html" for e in ENTRIES.get(group, "").split()]:
            if route in lookup:
                raise ValueError(f"Duplicate assignment for {route}")
            lookup[route] = group
    return lookup


def trail(slug, data):
    subject, question, intro, *steps, source = data
    if not (ROOT / source[0]).is_file():
        raise ValueError(f"Missing trail source {source}")
    items = "".join(f'<li><span>{verb}</span>{link(route, label)}</li>'
                    for verb, (route, label) in zip(("Start", "Check", "Limits"), steps, strict=True))
    return f'''<article class="trail" id="{slug}" aria-labelledby="{slug}-title">
<p class="eyebrow">{escape(subject)}</p><h2 id="{slug}-title">{escape(question)}</h2>
<p>{escape(intro)}</p><ol>{items}</ol>
<div class="further">{link(BLOB + source[0], source[1] + " ↗")} {link("#shelf-" + slug, "More on this topic ↓")}</div>
</article>'''


def build():
    out, _, _ = analyse()
    out.setdefault(WIKI, set())  # Also build from a clean checkout with no generated wiki.
    repos = load("wiki/readmes.json")
    joint = combined_graph(out, repos)
    scores = pagerank(joint)
    incoming = Counter(dest for edges in out.values() for dest in edges)
    catalogue = {f'atlas/entries/{e["id"]}.html': e for e in load("atlas/catalog.json")["entries"]}
    proofs = {n["html"]: n for n in load("atlas/proof-library.json")["notes"]}
    flagship = {f["href"] for f in load("planning/flagships.json")["flagships"]}
    lookup = subjects()
    if set(lookup) != {url_of(p) for p in out.keys() - {HOME, WIKI}}:
        raise ValueError(f"Review topic assignments: {set(lookup) ^ {url_of(p) for p in out.keys() - {HOME, WIKI}}}")
    groups = defaultdict(list)
    cited = defaultdict(dict)
    titles = {p: title_of((ROOT / p).read_text(encoding="utf-8"), p) for p in out if p != WIKI}
    titles[HOME] = "Home"
    for route, topic in lookup.items():
        path = page(route)
        label, detail = "map", ""
        if route in catalogue:
            entry = catalogue[route]
            label = entry["status"]
            for s in entry["sources"]:
                if s["url"].startswith(ORG):
                    name = s["url"][len(ORG):].split("/")[0]
                    if name in repos and name != SITE:
                        cited[name].setdefault(route, s["url"])
        elif route in proofs:
            label, detail = proofs[route]["status"], proofs[route]["statusLabel"].replace(";", " ·")
        elif route.startswith("atlas/traps/"):
            label = "counter"
        elif route.startswith(("interactive/", "hopf-onion/", "treasure-hunt/")) and route not in ("interactive/", "treasure-hunt/"):
            label = "lab"
        label, detail = SPECIAL.get(route, (label, detail))
        checks = " · ".join(link(BLOB + file, title) for file, title in CHECKS.get(route, []))

        # Feature reviewed results first. Rank only orders peers within a tier.
        priority = 0 if route in flagship else 1 if label in STRONG else 2
        tier = "result" if label in STRONG else "limits" if label in BOUNDARIES else label
        groups[topic].append(((priority, -scores[path], route), row(
            route, titles[path], label, detail, tier, incoming[path], path, extra=checks)))
    for title, route, note in HOME_ROOMS:
        groups["rooms"].append(((), row("../" + route, title, "room", note, "room")))
    for route in ARCHIVE:
        text = (ROOT / page(route)).read_text(encoding="utf-8")
        groups["archive"].append(((), row(route, title_of(text, route), "archive", "", "archive")))
    projects = set(repos) - {PROFILE, SITE}
    if projects != set(cited) | set(COMPANIONS) or set(cited) & set(COMPANIONS):
        raise ValueError("Review project citations and companion entries")
    for name in sorted(projects):
        if name in cited:
            entry = max(cited[name], key=lambda r: (scores[r], r))
            relation = link(cited[name][entry], "Cited source ↗")
        else:
            entry = "atlas/entries/" + COMPANIONS[name] + ".html"
            relation = "Related project"
        desc = relation + " · " + link(entry, titles[entry])
        groups["repositories"].append(((-scores[name], name), row(
            ORG + name, name, "repo", "", "repo", extra=desc)))
    guides = {"repositories": "The Atlas cites specific files for some projects. The other links pair projects with reading on the same topic.",
              "archive": "These earlier experiments still open here. They remain outside the search-engine sitemap."}
    shelves = []
    for slug, title in GROUPS.items():
        rows = groups[slug]
        ident = slug if slug in guides else "shelf-" + slug
        note = f'<p>{guides[slug]}</p>' if slug in guides else ""
        items = "\n".join(markup for _, markup in sorted(rows, key=lambda r: r[0]))
        shelves.append(f'<details class="shelf" id="{ident}"><summary>{escape(title)} <span>{len(rows)}</span></summary>{note}<ul>{items}</ul></details>')
    # Compact link data for optional backlinks. Exclude global navigation from suggestions.
    content = {page(r) for r, group in lookup.items() if group != "guides"}
    content -= {"proofs/index.html", "treasures/index.html", "evidence/index.html", "treasure-hunt/index.html"}
    def best(nodes):
        return sorted(nodes & content, key=lambda p: (-scores[p], p))[:3]
    neighbors = {p: [best(edges), best({s for s in out if p in out[s]})] for p, edges in out.items() if p not in (HOME, WIKI)}
    menu = "".join(f'<a href="#{slug}">{escape(value[0])}</a>' for slug, value in TRAILS.items())
    journeys = "\n".join(trail(slug, data) for slug, data in TRAILS.items())
    return (HERE / "template.txt").read_text(encoding="utf-8").replace(
        "@@MENU@@", menu).replace("@@TRAILS@@", journeys).replace("@@SHELVES@@", "\n".join(shelves)).replace(
        "@@LINKS@@", json.dumps(neighbors, separators=(",", ":")).replace("<", "\\u003c")).replace(
        "@@PAGES@@", str(len(out) - 1)).replace("@@REPOS@@", str(len(projects)))


def row(route, title, label, note, kind, count=None, path=None, extra=""):
    key = f' data-path="{escape(path)}" data-in="{count}"' if path else ""
    main = link(route, title)
    detail = " ".join(part for part in (escape(note), extra) if part)
    info = f"<small>{detail}</small>" if detail else ""
    return (f'<li data-kind="{kind}"{key}><span class="status">{LABELS[label]}</span>'
            f'<div>{main}{info}</div></li>')


if __name__ == "__main__":
    output = HERE / "index.html"
    body = build()
    if "--check" in sys.argv:
        if not output.exists() or output.read_text(encoding="utf-8") != body:
            raise SystemExit("Stale wiki. Run python3 wiki/build.py")
    else:
        output.write_text(body, encoding="utf-8")
    print(f"Wiki · {len(TRAILS)} questions · {len(subjects())} linked pages plus Home · {len(ARCHIVE)} earlier exhibits")
