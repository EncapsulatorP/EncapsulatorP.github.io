"""Fail on missing reading routes, stale coverage or broken wiki targets."""
from collections import Counter
import re
from urllib.parse import urlsplit
import xml.etree.ElementTree as ET

from build import (ARCHIVE, BLOB, DIRECTORIES, HOME, HERE, Links, ORG, ROOT, TRAILS,
                   WIKI, analyse, build, load, page, url_of)
from build_reach import local_path
from build_sitemap import BASE, HOME_ROOMS


def check():
    text = (HERE / "index.html").read_text(encoding="utf-8")
    assert text == build(), "Run python3 wiki/build.py"
    out, rank, depth = analyse()
    assert set(depth) == set(out), f"Directory-only pages: {out.keys() - depth.keys()}"
    incoming = Counter(t for links in out.values() for t in links)
    assert not (weak := [p for p in out if incoming[p] < 2]), f"Need two ways in: {weak}"
    assert not (far := [p for p in depth if depth[p] > 2]), f"More than two links: {far}"
    assert not (dead := [p for p in out.keys() - DIRECTORIES if not out[p]]), f"Dead ends: {dead}"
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
            assert dest in out[path], (path, dest)
            assert any(local_path(path, h) == dest and urlsplit(h).fragment == urlsplit(route).fragment for h in links)
    print(f"{len(out)} pages · {sum(map(len, out.values()))} directed links · {max(depth.values())} links from Home at most")


if __name__ == "__main__":
    check()
