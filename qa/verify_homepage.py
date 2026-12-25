"""Run python3 qa/verify_homepage.py from a checkout. No browser or network needed."""
import json
import re
import sys
from pathlib import Path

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
        assert (ROOT / href.partition("?")[0]).exists(), href
print("Homepage, navigation, search rooms and exact-results source passed.")
