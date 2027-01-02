"""Build /wiki/ from actual site links, the public README snapshot and reviewed trails."""
from collections import Counter, defaultdict
from html import escape
from pathlib import Path
from urllib.parse import urlsplit
import json
import sys

from guide import COMPANIONS, ENTRIES, SUBJECTS, TRAILS
from snapshot import PROFILE, SITE

HERE = Path(__file__).resolve().parent
ROOT = HERE.parent
sys.path.insert(0, str(ROOT / "assets"))
from build_reach import ARCHIVE, DIRECTORIES, HOME, Links, analyse, graph, pagerank, resolve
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
    "interactive/flight-towers.html": ("lean", "Inspect the arithmetic of one flight and its three-dimensional projection."),
    "interactive/exit-wall.html": ("lean", "Distinct exits separate terminating flights. Test a witness with five flights."),
    "interactive/dagger-and-exits.html": ("conditional", "At index 9 the nearest half-gap is 93. Escape bounds depend on measured exit caps."),
    "interactive/mersenne-shadows.html": ("counter", "The six-step stretch agrees for 2,047 and 8,191. Only one is prime."),
    "interactive/cross-spectra.html": ("lean", "Compare two completed flights with equal duration autocorrelations at every lag."),
    "interactive/wall-17.html": ("lean", "Exchange one diagonal and the graph needs three colours instead of four."),
    "atlas/collatz-mahler.html": ("lean", "Fixed-depth degree laws only. The stopping problem remains open."),
    "atlas/proofs/mixed-tower-criterion.html": ("written", "Convergence under caps. Lean checks are reported, with private source and outside review pending."),
    "proofs/four-gate/": ("lean", "A saved replay covers four prescribed first denominators. The unrestricted question remains open."),
    "proofs/lag-13/Lag-13.html": ("lean", "Compare the words for 9 and 18. Check the 24/25 limit against the first block."),
    "proofs/water-bear-ring/Water-Bear-Ring-Pirate.html": ("lean", "A binary mask loses a point at digit 92 while the orbit stays stable."),
    "proofs/zetheon-sky/Zetheon-Sky.html": ("lean", "Recover four prime indicators from one sample. General prime steering assumes PrimeSupply."),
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
    "interactive/flight-towers.html": [("proofs/flight-field/Landscape.lean", "Flight geometry")],
    "interactive/exit-wall.html": [("proofs/flight-field/ExitLaw.lean", "Exit law"),
                                   ("proofs/flight-field/ExitWitness.lean", "Witness")],
    "interactive/dagger-and-exits.html": [("proofs/flight-field/Dagger.lean", "Half-gap"),
                                          ("proofs/flight-field/Stop.lean", "Stopping rule"),
                                          ("proofs/flight-field/Escape.lean", "Larger census")],
    "interactive/mersenne-shadows.html": [("proofs/flight-field/Mersenne.lean", "Stretch"),
                                          ("proofs/flight-field/Shadow.lean", "Rank and coefficients"),
                                          ("proofs/flight-field/Six.lean", "Six-step test")],
    "interactive/cross-spectra.html": [("proofs/flight-field/CrossSpectra.lean", "Flight proofs"),
                                       ("proofs/flight-field/verification.json", "Replay record")],
    "interactive/wall-17.html": [("proofs/flight-field/Wall17.lean", "Orbit and colouring proofs"),
                                 ("proofs/flight-field/verification.json", "Replay record")],
    "proofs/water-bear-ring/Water-Bear-Ring-Pirate.html": [
        ("proofs/water-bear-ring/WaterBearRingPirate.lean", "Survival proof"),
        ("proofs/water-bear-ring/reproduce.py", "36 cases")],
    "proofs/zetheon-sky/Zetheon-Sky.html": [("proofs/zetheon-sky/ZetheonSky.lean", "Sky proofs"),
                                           ("proofs/zetheon-sky/check_tapes.py", "Flight checks")],
    "atlas/entries/alternating-tower-convergence.html": [("atlas/reproduce.py", "Decimal check")],
    "atlas/collatz-mahler.html": [("atlas/collatz-mahler-receipt.json", "Lean receipt"),
                                 ("atlas/verify_collatz_mahler.cjs", "Integer check")],
    "atlas/entries/recaman-finite-gaps.html": [("atlas/verify_recaman.cjs", "Prefix checks")],
    "atlas/proofs/mixed-tower-criterion.html": [("atlas/verify_mixed_towers.py", "Numerical checks")],
    "proofs/four-gate/": [("proofs/four-gate/lean-replay.log", "Replay log")],
    "proofs/lag-13/Lag-13.html": [("proofs/lag-13/lean/ParityAudit.lean", "Parity audit"),
                                ("proofs/lag-13/lean/TopThirteen.lean", "Schedule recovery"),
                                ("proofs/lag-13/lean/LagDepthLaw.lean", "Lag and depth law"),
                                ("proofs/two-leg-lag13/TwoLegLag13.lean", "Two-leg extension")],
    "kernels/": [("proofs/kernel-bridge/KernelBridge.lean", "Fixed-point bridge")],
    "treasure-hunt/proof-of-annoyance/": [("proofs/proof-of-annoyance/README.md", "Assumptions"),
                                       ("proofs/proof-of-annoyance/KhinchinAudit.lean", "Lean deductions")],
    "interactive/wansun.html": [("proofs/wansun/README.md", "Checked ranges"),
                                ("proofs/wansun/WansunCheck.lean", "Finite checks")],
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


def classification(route, catalogue, proofs):
    if route in SPECIAL:
        return SPECIAL[route]
    if route in catalogue:
        return catalogue[route]["status"], ""
    if route in proofs:
        return proofs[route]["status"], proofs[route]["statusLabel"].replace(";", " ·")
    if route.startswith("atlas/traps/"):
        return "counter", ""
    if route.startswith(("interactive/", "hopf-onion/", "treasure-hunt/")) and route not in ("interactive/", "treasure-hunt/"):
        return "lab", ""
    return "map", ""


def restart_weights(nodes, labels, flagships, cited):
    """Editorial reading preferences only. Never change an edge or evidence label."""
    stops = {page(route.split("#")[0]) for trail in TRAILS.values() for route, _ in trail[3:6]}
    weights = {}
    for node in nodes:
        label = labels.get(node)
        proof = 3 if label in STRONG else {"counter": 2, "finite": 1}.get(label, 0)
        checks = CHECKS.get(url_of(node), [])
        replay = 2 if any(f.endswith((".py", ".cjs", ".lean", ".log")) for f, _ in checks) else 0
        relevance = 2 if node in flagships else int(node in stops or node in cited)
        weights[node] = 1 + proof + replay + relevance
    return weights


def comparison(nodes, ordinary, weighted, titles):
    """Rank positions on identical nodes and edges. Ties break by path."""
    def positions(scores):
        return {n: i for i, n in enumerate(sorted(scores, key=lambda n: (-scores[n], n)), 1)}
    before, after = positions(ordinary), positions(weighted)
    return "\n".join(
        f'<tr><th scope="row">{link(url_of(n), titles[n])}</th>'
        f'<td>{before[n]}</td><td>{after[n]}</td></tr>' for n in nodes)


def build():
    out = graph(archive=True)
    out.setdefault(WIKI, set())  # Also build from a clean checkout with no generated wiki.
    repos = load("wiki/readmes.json")
    joint = combined_graph(out, repos)
    incoming = Counter(dest for edges in out.values() for dest in edges)
    catalogue = {f'atlas/entries/{e["id"]}.html': e for e in load("atlas/catalog.json")["entries"]}
    proofs = {n["html"]: n for n in load("atlas/proof-library.json")["notes"]}
    flagships = [page(f["href"]) for f in load("planning/flagships.json")["flagships"]]
    lookup = subjects()
    expected = {url_of(p) for p in out.keys() - {HOME, WIKI}} - ARCHIVE.keys()
    if set(lookup) != expected:
        raise ValueError(f"Review topic assignments: {set(lookup) ^ expected}")
    groups = defaultdict(list)
    cited = defaultdict(dict)
    for route, entry in catalogue.items():
        for source in entry["sources"]:
            if source["url"].startswith(ORG):
                name = source["url"][len(ORG):].split("/")[0]
                if name in repos and name != SITE:
                    cited[name].setdefault(route, source["url"])
    records = {route: classification(route, catalogue, proofs) for route in lookup}
    labels = {page(route): label for route, (label, _) in records.items()}
    ordinary = pagerank(joint)
    scores = pagerank(joint, restart_weights(joint, labels, flagships, cited))
    titles = {p: title_of((ROOT / p).read_text(encoding="utf-8"), p) for p in out if p != WIKI}
    titles[HOME] = "Home"
    for route, topic in lookup.items():
        path = page(route)
        label, detail = records[route]
        checks = " · ".join(link(BLOB + file, title) for file, title in CHECKS.get(route, []))

        # Feature reviewed results first. Rank only orders peers within a tier.
        priority = 0 if path in flagships else 1 if label in STRONG else 2
        tier = "result" if label in STRONG else "limits" if label in BOUNDARIES else label
        groups[topic].append(((priority, -scores[path], route), row(
            route, titles[path], label, detail, tier, incoming[path], path, extra=checks)))
    for title, route, note in HOME_ROOMS:
        groups["rooms"].append(((), row("../" + route, title, "room", note, "room")))
    for route, (reader, note) in ARCHIVE.items():
        path = page(route)
        groups["archive"].append(((), row(route, titles[path], "archive", note, "archive",
                                           incoming[path], path, extra=link(reader, titles[reader]))))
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
            ORG + name, name, "repo", "", "repo", path=name, extra=desc)))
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
    content.update(page(r) for r in ARCHIVE)
    content.update(projects)

    def best(nodes):
        return sorted(nodes & content, key=lambda p: (-scores[p], p))[:3]
    neighbors = {p: [best(edges), best({s for s in joint if p in joint[s]})]
                 for p, edges in joint.items() if p not in (HOME, WIKI, PROFILE, SITE)}
    sample = flagships + sorted(p for p in out if p.startswith("atlas/traps/"))
    menu = "".join(f'<a href="#{slug}">{escape(value[0])}</a>' for slug, value in TRAILS.items())
    journeys = "\n".join(trail(slug, data) for slug, data in TRAILS.items())
    return (HERE / "template.txt").read_text(encoding="utf-8").replace(
        "@@MENU@@", menu).replace("@@TRAILS@@", journeys).replace("@@SHELVES@@", "\n".join(shelves)).replace(
        "@@LINKS@@", json.dumps(neighbors, separators=(",", ":")).replace("<", "\\u003c")).replace(
        "@@PAGES@@", str(len(out) - len(ARCHIVE) - 1)).replace("@@REPOS@@", str(len(projects))).replace(
        "@@RANKS@@", comparison(sample, ordinary, scores, titles)).replace("@@NODES@@", str(len(joint)))


def row(route, title, label, note, kind, count=None, path=None, extra=""):
    key = f' data-path="{escape(path)}"' if path else ""
    if count is not None:
        key += f' data-in="{count}"'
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
