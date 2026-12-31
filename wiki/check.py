"""Fail on missing reading routes, stale coverage or broken wiki targets."""
from collections import Counter
import re
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET

from build import (ARCHIVE, BLOB, DIRECTORIES, HOME, HERE, Links, ORG, ROOT, TRAILS,
                   WIKI, analyse, build, load, page, url_of)
from build_reach import HUB, local_path, paths, render
from build_sitemap import BASE, HOME_ROOMS


def check_archive(indexed):
    out, rank, depth = analyse(archive=True)
    assert set(out) - set(indexed) == {page(r) for r in ARCHIVE}
    # Dropping a row from ARCHIVE must not make a disconnected experiment disappear.
    experiments = {p.relative_to(ROOT).as_posix() for p in (ROOT / "interactive").glob("*.html")}
    assert experiments | {"recaman/index.html"} <= out.keys(), "Review the exhibit inventory"
    assert set(out) == set(depth), f"Unreachable: {out.keys() - depth.keys()}"
    assert max(depth.values()) <= 2
    assert not any(out[d] for d in DIRECTORIES)
    # A path back to Home as well as a path from it implies a single strong
    # component, apart from directories whose outgoing links are disabled.
    incoming = {p: {s for s in out if p in out[s]} for p in out}
    returning, _ = paths(incoming, rank)
    assert not (lost := out.keys() - DIRECTORIES - returning.keys()), sorted(lost)
    for route, (reader, _) in ARCHIVE.items():
        p = page(route)
        assert p not in indexed and reader in indexed
        assert p in out[HUB] and p in out[reader] and reader in out[p], (p, reader)
        assert len(incoming[p]) >= 2, p
        assert not any("?topic=" in h for h in Links((ROOT / p).read_text(encoding="utf-8")).hrefs), p
    # A directory or a general experiment selector cannot substitute for the reading path.
    via_content = {p: edges - {HUB} for p, edges in out.items()}
    reached, _ = paths(via_content, rank)
    assert all(page(r) in reached for r in ARCHIVE)
    for a, b in [
        ("interactive/phase-slip.html", "interactive/torus.html"),
        ("interactive/threshold.html", "interactive/poincare.html"),
        ("interactive/recaman.html", "interactive/recaman-obstructions.html"),
        ("atlas/section.html", "atlas/entries/omega-stability.html"),
        ("planning/room.html", "atlas/entries/validatron.html"),
        ("atlas/traps/logistic-global-identity.html", "atlas/entries/logistic-quarter-turn.html"),
        ("atlas/traps/tower-two-bases-at-ceiling.html", "atlas/entries/tower-envelope.html"),
    ]:
        assert b in out[a] and a in out[b], (a, b)
    for path in ("atlas/grassmannian-15/study.html", "atlas/logistic-collapse-vanishing.html"):
        assert path not in out and (ROOT / path).is_file()
    for path in ("atlas/grassmannian-15/index.html", "atlas/proofs/logistic-collapse-vanishing.html"):
        assert path in reached
    chart = (ROOT / "map/reach/index.html").read_text(encoding="utf-8")
    assert chart == render(), "Rebuild the Reach chart"
    assert chart.count('class="rc-node') == len(out)
    assert chart.count('class="rc-node rc-archive"') == len(ARCHIVE)
    print(f"With archive · {len(depth)}/{len(out)} reachable · {sum(map(len, out.values()))} links · "
          f"{len(returning)} content pages in one strong component")
    return out


def check():
    text = (HERE / "index.html").read_text(encoding="utf-8")
    assert text == build(), "Run python3 wiki/build.py"
    out, rank, depth = analyse()
    assert set(depth) == set(out), f"Directory-only pages: {out.keys() - depth.keys()}"
    incoming = Counter(t for links in out.values() for t in links)
    assert not (weak := [p for p in out if incoming[p] < 2]), f"Need two ways in: {weak}"
    assert not (far := [p for p in depth if depth[p] > 2]), f"More than two links: {far}"
    assert not (dead := [p for p in out.keys() - DIRECTORIES if not out[p]]), f"Dead ends: {dead}"
    extended = check_archive(out)
    xml = ET.parse(ROOT / "sitemap.xml")
    assert {n.text for n in xml.findall(".//{*}loc")} == {BASE + url_of(p) for p in out}
    assert {"/" + url_of(p) for p in out} == set(load("assets/site-titles.json")["titles"])
    full, _, _ = analyse(directories=True)
    assert all(full.values())
    for directory in DIRECTORIES:
        assert set(full) - {directory} <= full[directory], f"Missing from {directory}"
    for item in load("planning/flagships.json")["flagships"]:
        assert depth[item["href"]] == 1
        print(f'{item["id"]} · {incoming[item["href"]]} incoming · PageRank × 1000 {rank[item["href"]]*1000:.3f}')
    hrefs = Links(text).hrefs
    assert "../proofs/four-gate/Prime-Kinship.html" in hrefs
    assert all("../" + r in hrefs for r in ARCHIVE)
    assert all("../" + h in hrefs for _, h, _ in HOME_ROOMS)
    assert all("#" + topic in hrefs for topic in TRAILS)
    assert 'id="repositories"' in text
    for name in load("wiki/readmes.json"):
        assert any(h == ORG + name or h.startswith(ORG + name + "/") for h in hrefs)
    for href in hrefs:
        target = local_path(WIKI, href)
        if href.startswith(BLOB):
            target = urlsplit(href[len(BLOB):]).path
        if target:
            assert (ROOT / target).is_file(), href
            fragment = urlsplit(href).fragment
            if fragment and target != HOME:
                source = (ROOT / target).read_text(encoding="utf-8")
                assert re.search(r'''\bid=["']''' + re.escape(fragment) + r'''["']''', source), href
    for entry, targets in load("atlas/next-reading.json").items():
        path = f"atlas/entries/{entry}.html"
        links = Links((ROOT / path).read_text(encoding="utf-8")).hrefs
        for route in targets:
            dest = page(route.split("#")[0])
            assert dest in extended[path], (path, dest)
            assert any(local_path(path, h) == dest and urlsplit(h).fragment == urlsplit(route).fragment for h in links)
    print(f"{len(out)} pages · {sum(map(len, out.values()))} directed links · {max(depth.values())} links from Home at most")


if __name__ == "__main__":
    check()
