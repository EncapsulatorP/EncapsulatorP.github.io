"""Run python3 qa/verify_homepage.py from a checkout. No browser or network needed."""
import json
import re
import sys
from pathlib import Path
from urllib.parse import parse_qs, urlsplit

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))
from assets.build_site_index import home_twelve
from assets.build_sitemap import HOME_ROOMS
from atlas.verify_html_semantics import Document

source = (ROOT / "index.html").read_text(encoding="utf-8")
doc = Document(source).root
pages = doc.find(attr="data-page")
rooms = {p.attrs["data-page"]: p for p in pages}
assert len(rooms) == len(pages)
assert [p for p in pages if "on" in p.attrs["class"].split()] == [rooms["home"]]
ids = [el.attrs["id"] for el in doc.find(attr="id")]
assert len(ids) == len(set(ids)), "duplicate IDs can send readers to the wrong room"

home = rooms["home"]
assert home.find(tag="h1")[0].text().strip() == "Pirates in Motion"
assert not home.find(attr="id", value="jump-step")
assert "assets/pirates-in-motion.js" not in source
banquet = home.find(tag="a", attr="href", value="interactive/?topic=banquet-after-conquest")
assert len(banquet) == 1
still = banquet[0].find(tag="img")[0].attrs
assert still["alt"] and (ROOT / still["src"]).is_file()
registry = (ROOT / "assets/interactive-space.js").read_text(encoding="utf-8")
for topic in ("banquet-after-conquest", "riemann-hypersphere"):
    assert f"id: '{topic}'" in registry and (ROOT / "interactive" / (topic + ".html")).is_file()
shell = (ROOT / "assets/site-shell.js").read_text(encoding="utf-8")
assert not re.search(r"math[ -]films", source + shell + str(HOME_ROOMS), re.I)
links = [a.attrs["href"] for a in home.find(tag="a", attr="href")]
assert links[0] == "interactive/" and "proofs/" in links
assert {"interactive/?topic=riemann-hypersphere", "#goldbach", "#towers", "#tr-collatz-flight", "#site-map"} <= set(links)
# Keep the published comparison tied to the same depth and bit settings as the calculator.
degrees = home.find(tag="table", attr="class", value="voyage-degrees")[0]
assert [h.text() for h in degrees.find(tag="th", attr="scope", value="col")][1:] == ["5 bits", "6 bits"]
assert [[int(d.text()) for d in row.find(tag="td")] for row in degrees.find(tag="tbody")[0].find(tag="tr")] == [
    [8 * ((b + 1) // 2) for b in (5, 6)], [4 * (b + 1) for b in (5, 6)]
]
assert "atlas/collatz-mahler.html" in links
studies = {n.attrs["data-study"]: n for n in home.find(tag="article", attr="data-study")}
assert set(studies) == {"frequency", "symmetry", "rank"}
for note in studies.values():
    assert note.find(tag="a", attr="href") and note.find(tag="svg", attr="aria-label")

def record(path):
    return json.loads((ROOT / "atlas" / path).read_text(encoding="utf-8"))

def chart(study):
    return studies[study].find(tag="svg")[0].text(scripts=True)

predictions = record("mixed-tower-checks.json")["oscillation"]["frequency"]
for theta in ("1 rad", "2.5 rad"):
    case = next(row for row in predictions if row["theta"] == theta)
    assert case["alpha"] == 2 and case["beta"] == 1
    assert format(case["predicted"], ".3f") in chart("frequency")
assert "Proposed" in studies["frequency"].text()
golay = record("grassmannian-15/golay.json")
for value in (sum(golay["weights"].values()), golay["negative_retained"]):
    assert format(value, ",") in chart("symmetry")
ranks = record("grassmannian-15/ranks.json")["profiles"]
for value in (ranks[7]["rank"]["256"], ranks[7]["first_full_width"], ranks[7]["directions"]):
    assert str(value) in chart("rank")
for value in (ranks[12]["directions"], ranks[12]["first_full_width"] - 1, 2**14 - 1):
    assert format(value, ",") in studies["rank"].text()
assert len(home_twelve()) == 12
assert not rooms["exact-results"].find(attr="id", value="flagships")

# Check the router against actual element ownership, including past bookmarks.
table = re.search(r"var alias=\{(.*?)\};", source, re.S).group(1)
aliases = dict(re.findall(r"'?([\w-]+)'?\s*:\s*'([\w-]+)'", table))
for key in ("exact-results", "research-films", "home-proofs", "site-map", "flagships",
            "home-mathematics", "coordinate-primer", "evidence-start", "xo2-atlantis",
            "research-paths", "pirate-emancipation", "disappointment-islands"):
    target = aliases[key]
    assert target != "home" and rooms[target].find(attr="id", value=key), key

data = json.loads((ROOT / "assets/site-titles.json").read_text(encoding="utf-8"))
assert data["rooms"] == [{"title": t, "path": "/" + h, "note": n} for t, h, n in HOME_ROOMS]
for href in links + [h for _, h, _ in HOME_ROOMS]:
    if href.startswith("#"):
        assert aliases.get(href[1:]) in rooms, href
    else:
        target = urlsplit(href)
        path = ROOT / target.path
        assert path.exists(), href
        if target.fragment:
            assert path.is_file(), href
            page = Document(path.read_text(encoding="utf-8")).root
            assert len(page.find(attr="id", value=target.fragment)) == 1, href
        for topic in parse_qs(target.query).get("topic", []):
            assert f"id: '{topic}'" in registry and (ROOT / "interactive" / (topic + ".html")).is_file(), href
print("Homepage, navigation, search rooms and exact-results source passed.")
