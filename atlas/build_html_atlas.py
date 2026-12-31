#!/usr/bin/env python3
"""Publish the complete source catalogue as semantic HTML and individual readers.

The catalogue is authoritative. Evidence labels, formulas, source trails and
credits are carried through verbatim. Animation is a progressive enhancement;
the initial document always contains the complete, selectable English text.
Run build_zyntalic.py after generating readers to attach deterministic language
records. No network access or document export is needed to build the HTML.
"""
from __future__ import annotations

import html
import json
from pathlib import Path
from urllib.parse import urlsplit

from reader_navigation import ATLAS_CONTENTS, HOME, primary_navigation, site_href

ROOT = Path(__file__).resolve().parents[1]
ATLAS = ROOT / "atlas"
LABELS = {
    "exact": "Exact identity / written proof",
    "finite": "Finite-depth observation",
    "reported": "Reported computation",
    "conjectural": "Conjectural direction",
    "exploratory": "Exploratory construction",
    "tooling": "Research tooling",
}
KINDS = {
    "exact": "treasure", "finite": "observation", "reported": "reported",
    "conjectural": "open-question", "exploratory": "exploration", "tooling": "tool",
}
READ_EVIDENCE = (
    "Exact entries contain an identity or a written argument under stated assumptions. "
    "Finite-depth observations concern the displayed construction and cutoff. Reported "
    "computations retain their original provenance and are not described as reruns. "
    "Classical identities are credited as mathematical background; no priority claim follows from inclusion."
)
REVEAL_PREPAINT = '''<style>html.ar-reveal-pending #reader-content,html.ar-reveal-pending [data-reader-reveal]{visibility:hidden!important}</style>
<script>(function(){try{if(!window.matchMedia('(prefers-reduced-motion: reduce)').matches){document.documentElement.classList.add('ar-reveal-pending');window.setTimeout(function(){document.documentElement.classList.remove('ar-reveal-pending');},8000);}}catch(e){document.documentElement.classList.remove('ar-reveal-pending');}}());</script>'''


def esc(value):
    return html.escape(str(value), quote=True)


def script_json(value):
    return json.dumps(value, ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c").replace("\u2028", "\\u2028").replace("\u2029", "\\u2029")


def html_link(url):
    """Change only this site's former delivery routes; preserve scholarly URLs."""
    parsed = urlsplit(url)
    if parsed.hostname in ("encapsulatorp.github.io", "encapsulatorp.com", "www.encapsulatorp.com", None) and parsed.path.endswith(".pdf"):
        url = url.replace(".pdf", ".html")
        if "logistic-collapse-vanishing.html#page=6" in url:
            url = url.replace("#page=6", "#coefficient-decay")
    return url


def shell(title, description, content, config, depth=1, canonical="README.html", source=None, extra=""):
    prefix = "../" * depth
    output = ATLAS / canonical
    home = site_href(HOME, output)
    config = {"menuHref": home, **config, "logoSrc": f"{prefix}assets/logo-encapsulatorp-512.png"}
    source_script = f'<script type="application/json" id="catalog-source">{script_json(source)}</script>' if source is not None else ""
    return f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="description" content="{esc(description)}">
<meta name="theme-color" content="#ffffff">
<title>{esc(title)} · EncapsulatorP</title>
{"" if config.get("startPlain") else REVEAL_PREPAINT}
<link rel="canonical" href="https://encapsulatorp.com/atlas/{esc(canonical)}">
<link rel="icon" href="{prefix}assets/favicon-32.png">
<link rel="stylesheet" href="{prefix}assets/atlas-reader.css?v=reading-3">
<link rel="stylesheet" href="{prefix}assets/atlas-reveal.css">
<script src="{prefix}assets/atlas-gif.js" defer></script>
<script src="{prefix}assets/pq-wordmark.js?v=violet-unify-1" defer></script>
<script src="{prefix}assets/atlas-reveal.js?v=reading-3" defer></script>
<script src="{prefix}assets/atlas-reader-init.js?v=reading-2" defer></script>
<script async src="/assets/site-analytics.js"></script></head>
<body data-reader-status="{esc(config.get('status', 'collection'))}">
<a class="reader-skip" data-reader-chrome href="#reader-content">Skip to the document</a>
<header class="reader-header">
  <a class="reader-brand" data-reader-chrome href="{esc(home)}"><img src="{esc(config['logoSrc'])}" alt="EncapsulatorP" width="64" height="64"><span>ENCAPSULATORP<small>THE PIRATE CHEST · READING ROOM</small></span></a>
  {primary_navigation(output)}
</header>
<div class="reader-shell">
<div id="reader-tools" class="reader-tools" data-reader-chrome aria-label="Reading and export controls"></div>
<main id="reader-content">{content}</main>
{extra}
<footer class="reader-footer"><p data-reader-reveal>Research direction: Zolton / EncapsulatorP. Contributor and source credits are retained with each entry.</p><a data-reader-chrome href="{esc(home)}">Back to Home <span aria-hidden="true">↗</span></a></footer>
</div>
{source_script}
<script type="application/json" id="reader-config">{script_json(config)}</script>
<noscript><p class="reader-noscript">The complete English document is available above. Animation and GIF export use JavaScript.</p></noscript>
</body></html>
'''


def explanation(guide, level="h3"):
    return (f'<section class="entry-guide" data-reader-chrome>'
            f'<{level}>{esc(guide["question"])}</{level}>'
            f'<p>{esc(guide["answer"])}</p>'
            f'<p class="guide-limit">{esc(guide["limit"])}</p></section>')


def entry_markup(entry, index, by_id, guide, *, standalone=False):
    """Return complete HTML, exact prose passages, and lossless GIF text blocks."""
    eid, status = entry["id"], entry["status"]
    passages, blocks = [], []
    rel = "" if standalone else "entries/"
    heading = "h1" if standalone else "h2"

    def prose(field, value, *, detail_index=None, tag="p", cls=""):
        pid = f"{eid}-{field}" + (f"-{detail_index}" if detail_index is not None else "")
        marker = f'data-detail-index="{detail_index}"' if detail_index is not None else f'data-catalog-field="{field}"'
        # Origin and source labels are never obscured.
        animate = field in ("title", "summary", "why", "detail")
        attr = f' data-passage-id="{esc(pid)}" data-zyntalic' if animate else ""
        if animate:
            passages.append({"id": pid, "selector": f'[data-passage-id="{pid}"]', "english": value, "status": status})
        blocks.append({"type": "heading" if tag.startswith("h") else "paragraph", "text": value, **({"passageId": pid} if animate else {}), "status": status})
        return f'<{tag} class="{cls}" {marker}{attr}>{esc(value)}</{tag}>'

    blocks.append({"type": "caption", "text": f"{index + 1:02d} / {len(by_id)} · {LABELS[status]} · {entry['family']}", "status": status})
    parts = [f'<article id="{esc(eid)}" class="reader-document catalog-entry" data-entry-id="{esc(eid)}" data-source-status="{status}" data-reader-kind="{KINDS[status]}">',
             f'<header class="document-heading"><div data-reader-chrome class="reader-kicker"><span>{index + 1:02d} / {len(by_id)} · {esc(entry["family"])}</span><span class="reader-evidence" data-evidence="{status}">{esc(LABELS[status])}</span></div>']
    if entry.get("promoted"):
        parts.append(f'<p class="reader-promotion">{esc(entry["promoted"])}</p>')
        blocks.append({"type": "caption", "text": entry["promoted"]})
    parts.append(prose("title", entry["title"], tag=heading))
    if guide:
        parts.append(explanation(guide, "h2" if standalone else "h3"))
    parts.append(prose("summary", entry["summary"], cls="reader-lead"))
    parts.append(prose("origin", entry["origin"], cls="reader-origin"))
    parts.append("</header>")
    parts.append(f'<pre class="reader-equation catalog-formula" data-catalog-field="formula">{esc(entry["formula"])}</pre>')
    blocks.extend({"type": "math", "text": line, "status": status} for line in entry["formula"].splitlines() if line.strip())
    if entry.get("keyFormula"):
        parts.append(f'<details class="reader-key-formula"{" open" if guide else ""}><summary>Key formula</summary><p data-catalog-field="keyFormula">{esc(entry["keyFormula"])}</p></details>')
        blocks.append({"type": "caption", "text": "Key formula"})
        blocks.append({"type": "math", "text": entry["keyFormula"]})
    parts.append('<div class="reader-prose">')
    parts.append('<h3>Why follow it</h3>')
    blocks.append({"type": "heading", "text": "Why follow it"})
    parts.append(prose("why", entry["why"]))
    for n, paragraph in enumerate(entry["detail"]):
        parts.append(prose("detail", paragraph, detail_index=n))
    parts.append('</div><section class="reader-sources" aria-label="Sources"><h3>Sources</h3><ol>')
    blocks.append({"type": "heading", "text": "Sources"})
    for n, source in enumerate(entry["sources"]):
        parts.append(f'<li><a data-source-index="{n}" href="{esc(html_link(source["url"]))}">{esc(source["label"])}</a></li>')
        blocks.append({"type": "caption", "text": source["label"] + "\n" + html_link(source["url"])})
    parts.append('</ol></section>')
    if entry["connections"]:
        parts.append('<nav class="reader-related" aria-label="Connected entries"><h3>Connected threads</h3><ul>')
        blocks.append({"type": "heading", "text": "Connected threads"})
        for n, related in enumerate(entry["connections"]):
            parts.append(f'<li><a data-connection-index="{n}" data-related-entry="{esc(related)}" href="{rel}{esc(related)}.html">{esc(by_id[related]["title"])} <span aria-hidden="true">↗</span></a></li>')
            blocks.append({"type": "caption", "text": by_id[related]["title"]})
        parts.append('</ul></nav>')
    if not standalone:
        parts.append(f'<p class="reader-entry-action"><a href="entries/{esc(eid)}.html">Read this entry &amp; export its GIF <span aria-hidden="true">↗</span></a><a href="#contents">Contents ↑</a></p>')
    parts.append('</article>')
    for block in blocks:
        block.setdefault("status", status)
    return "\n".join(parts), passages, blocks


def build_catalog_html():
    data = json.loads((ATLAS / "catalog.json").read_text())
    entries = data["entries"]
    by_id = {e["id"]: e for e in entries}
    guides = json.loads((ATLAS / "entry-guides.json").read_text(encoding="utf-8"))
    exact_ids = {entry["id"] for entry in entries if entry["status"] == "exact"}
    if not exact_ids <= set(guides) <= set(by_id):
        raise ValueError("An exact entry is missing a guide or a guide has no matching entry")
    # The interactive directory shares the same copy as the static readers.
    (ROOT / "assets/atlas-guides.js").write_text(
        "/* Generated from atlas/entry-guides.json. */\nwindow.ATLAS_GUIDES = "
        + script_json(guides) + ";\n", encoding="utf-8")
    total = len(entries)
    exact_count = sum(e["status"] == "exact" for e in entries)
    family_count = len({e["family"] for e in entries})
    (ATLAS / "entries").mkdir(exist_ok=True)
    toc = []
    articles, passages, blocks = [], [], []
    intro_blocks = [
        {"type": "heading", "text": "Research atlas.", "passageId": "atlas-reading-title", "status": "exact"},
        {"type": "paragraph", "text": f"{total} entries. Every equation. Every source trail.", "passageId": "atlas-reading-lead", "status": "exact"},
        {"type": "caption", "text": f"Edition {data['edition']} · {total} entries · {exact_count} exact results"},
        {"type": "paragraph", "text": data["coverage"]},
        {"type": "paragraph", "text": READ_EVIDENCE},
        {"type": "caption", "text": data["attribution"]},
    ]
    # Navigation stays outside the frozen claims, GIF text and source records.
    next_reading = json.loads((ATLAS / "next-reading.json").read_text(encoding="utf-8"))
    if next_reading.keys() - by_id.keys():
        raise ValueError("Next reading references a missing entry")
    for index, entry in enumerate(entries):
        eid = entry["id"]
        guide = guides.get(eid)
        keywords = " ".join([entry["title"], entry["family"], LABELS[entry["status"]], *list((guide or {}).values())])
        toc.append(f'<li data-contents-item data-status="{esc(entry["status"])}" data-search="{esc(keywords.lower())}"><a href="#{esc(eid)}"><span class="contents-number">{index + 1:02d}</span><span>{esc(entry["title"])}<small>{esc(LABELS[entry["status"]])}</small></span><span aria-hidden="true">↓</span></a></li>')
        article, ps, bs = entry_markup(entry, index, by_id, guide)
        articles.append(article); passages.extend(ps); blocks.extend(bs)
        single, single_ps, single_bs = entry_markup(entry, index, by_id, guide, standalone=True)
        single_bs.append({"type": "caption", "text": data["attribution"], "status": entry["status"]})
        config = {"entryId": eid, "title": entry["title"], "status": entry["status"], "root": "#reader-content", "controls": "#reader-tools", "passages": single_ps, "gifBlocks": single_bs, "sourceLabel": "Zolton / EncapsulatorP · with ChatGPT", "sourceUrl": f"https://encapsulatorp.github.io/atlas/entries/{eid}.html", "credit": data["attribution"]}
        if guide:
            config["startPlain"] = True
        if eid in next_reading:
            links = []
            for target, label in next_reading[eid].items():
                href = site_href(target, ATLAS / "entries" / f"{eid}.html")
                links.append(f'<li><a href="{esc(href)}">{esc(label)}</a></li>')
            single += ('<nav class="reader-related" data-reader-chrome aria-label="Further reading">'
                       '<h3>Follow the argument</h3><ul>' + "".join(links) + '</ul></nav>')
        single += f'<p class="reader-document-end"><a href="../README.html#{esc(eid)}">← Back to the complete atlas</a></p>'
        (ATLAS / "entries" / f"{eid}.html").write_text(shell(entry["title"], entry["summary"], single, config, 2, f"entries/{eid}.html", entry))
    intro = f'''<section class="atlas-introduction">
<p class="reader-kicker">THE COMPLETE READING EDITION · {esc(data['edition'])}</p>
<h1 class="atlas-title" data-zyntalic data-passage-id="atlas-reading-title">Research atlas.</h1>
<p class="reader-lead" data-zyntalic data-passage-id="atlas-reading-lead">{total} entries. Every equation. Every source trail.</p>
<p>{esc(data['coverage'])}</p>
<p data-reader-chrome class="reader-entry-action"><a href="#contents">Search all {total} entries ↓</a><a href="proof-review-board.html">Read the proof guides →</a></p>
<div data-reader-chrome class="atlas-stats" aria-label="Atlas evidence counts"><span><b>{exact_count}</b> exact results</span><span><b>{family_count}</b> research families</span><span><b>{total}</b> connected entries</span></div>
<details class="reader-evidence-guide"><summary>Evidence and credits</summary><p>{esc(READ_EVIDENCE)}</p><p>{esc(data['attribution'])}</p></details>
</section>
<section data-reader-chrome id="grassmannian-collection" class="atlas-contents" aria-labelledby="grassmannian-collection-title">
<div class="contents-heading"><h2 id="grassmannian-collection-title">Grassmannian research collection</h2></div>
<p><a href="grassmannian.html">Open the Grassmannian room ↗</a> · <a href="#grassmannian-shear-invariance">Read the exact identity ↓</a></p>
<ol class="contents-list">
<li><div><a href="grassmannian.html#foundations"><span class="contents-number">01</span><span>Grassmannian foundations &amp; Moonshine</span><span aria-hidden="true">↗</span></a><ul><li><a href="grassmannian.html#moonshine">Graded shadows and Moonshine</a></li></ul></div></li>
<li><a href="grassmannian.html#newton"><span class="contents-number">02</span><span>Newton fractals &amp; triangulation</span><span aria-hidden="true">↗</span></a></li>
<li><a href="grassmannian.html#cocycles"><span class="contents-number">03</span><span>Newton–Pisot cocycles</span><span aria-hidden="true">↗</span></a></li>
<li><a href="grassmannian.html#alpha"><span class="contents-number">04</span><span>Alpha-decoupling &amp; prime towers</span><span aria-hidden="true">↗</span></a></li>
<li><a href="grassmannian.html#finite-fields"><span class="contents-number">05</span><span>Finite-field geometry</span><span aria-hidden="true">↗</span></a></li>
<li><a href="grassmannian.html#inverse-flights"><span class="contents-number">06</span><span>Collatz inverse flights</span><span aria-hidden="true">↗</span></a></li>
<li><a href="grassmannian.html#recaman"><span class="contents-number">07</span><span>Recamán shadows</span><span aria-hidden="true">↗</span></a></li>
</ol>
</section>
<section data-reader-chrome id="contents" class="atlas-contents" aria-labelledby="contents-title">
<div class="contents-heading"><h2 id="contents-title">Choose a thread</h2><label class="contents-search" hidden>Find an entry<input id="contents-filter" type="search" placeholder="Title, subject or evidence" autocomplete="off"></label></div>
<p class="reader-entry-action"><button id="exact-filter" type="button" hidden aria-pressed="false">Show {exact_count} exact results</button><span id="contents-count" role="status"></span></p>
<div class="atlas-route-grid" aria-label="Research routes">
<a href="#prime-pair-coordinates"><small>Prime pairs &amp; arithmetic</small><strong>p + q · p·q · centres and gaps</strong><span>Start with the arithmetic route →</span></a>
<a href="#omega-stability"><small>Towers &amp; constants</small><strong>recursive layers · fixed points · remainders</strong><span>Start with the tower route →</span></a>
<a href="#logistic-quarter-turn"><small>Dynamics &amp; geometry</small><strong>orbits · cycles · geometric signals</strong><span>Start with dynamics →</span></a>
<a href="#beta-catalan-disk"><small>Complex &amp; spectral</small><strong>disks · phases · analytic structure</strong><span>Start with complex structure →</span></a>
<a href="#rolt-depth"><small>Models &amp; methods</small><strong>finite experiments · tooling · validation</strong><span>Start with methods →</span></a>
</div>
<details class="atlas-full-index"><summary>Browse all {total} entries</summary><ol class="contents-list">{''.join(toc)}</ol></details><p id="contents-empty" hidden>No matching entries. Clear the search to see all {total}.</p>
</section>'''
    passages = [{"id": "atlas-reading-title", "english": "Research atlas.", "status": "exact"}, {"id": "atlas-reading-lead", "english": f"{total} entries. Every equation. Every source trail.", "status": "exact"}] + passages
    config = {"entryId": "research-atlas", "startPlain": True, "title": "Research atlas · complete reading edition", "status": "collection", "root": "#reader-content", "controls": "#reader-tools", "passages": passages, "gifBlocks": intro_blocks + blocks, "sourceLabel": "Zolton / EncapsulatorP · with ChatGPT", "sourceUrl": "https://encapsulatorp.github.io/atlas/README.html", "credit": data["attribution"]}
    (ATLAS / "README.html").write_text(shell("Research atlas", f"The complete EncapsulatorP research atlas: all {total} entries, equations, evidence labels and sources, with Zyntalic reading and animated GIF export.", intro + "\n".join(articles), config, source=data))
    (ATLAS / "index.html").write_text('''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta http-equiv="refresh" content="0;url=README.html"><link rel="canonical" href="https://encapsulatorp.com/atlas/README.html"><title>Research atlas · EncapsulatorP</title></head><body><p><a href="README.html">Open the complete research atlas</a></p><script>location.replace('README.html'+location.search+location.hash);</script></body></html>''')
    print(f"HTML atlas: {len(entries)} complete entries, {sum(e['status']=='exact' for e in entries)} exact, {len(passages)} reveal passages")


def build_traps():
    path = ATLAS / "traps.json"
    if not path.exists():
        return
    source = json.loads(path.read_text())
    titles = {e["id"]: e["title"] for e in json.loads((ATLAS / "catalog.json").read_text())["entries"]}
    (ATLAS / "traps").mkdir(exist_ok=True)
    guides = {
        "logistic-global-identity": {
            "question": "What happens if we start at one half?",
            "answer": "Four steps take us from 0.5 to about 0.4774. That single example rules out a four-step return for every starting number.",
            "limit": "The graph of the change still has a flat tangent at each of the two cycle points.",
        },
        "tower-two-bases-at-ceiling": {
            "question": "How many times can a horizontal line meet the curve?",
            "answer": "Draw a line at height 1.1. It crosses the curve on the way up and again on the way down. Slide the line up to the peak and the two crossings merge.",
            "limit": "Only one base gives the maximum height.",
        },
    }
    for entry in source["entries"]:
        eid = entry["id"]
        ps = [{"id": f"{eid}-claim", "selector": f'[data-passage-id="{eid}-claim"]', "english": entry["claim"], "status": "false"}]
        blocks = [{"type": "heading", "text": entry["title"]}, {"type": "caption", "text": "False claim · correction retained"}, {"type": "paragraph", "text": entry["claim"], "passageId": f"{eid}-claim", "role": "claim", "status": "false"}, {"type": "heading", "text": "The correction"}, {"type": "paragraph", "text": entry["correction"], "role": "correction"}]
        proof = ''.join(f'<p>{esc(p)}</p>' for p in entry['proof'])
        blocks.extend({"type": "paragraph", "text": p, "role": "correction"} for p in entry["proof"])
        formulas = entry.get("formulaText", entry.get("formulas", []))
        eqs = ''.join(f'<pre class="reader-equation">{esc(p)}</pre>' for p in formulas)
        blocks.extend({"type": "math", "text": p, "role": "correction"} for p in formulas)
        facts = ''.join(f'<li>{esc(p)}</li>' for p in entry["preservedFacts"])
        blocks.extend({"type": "paragraph", "text": p, "role": "correction"} for p in entry["preservedFacts"])
        sources = ''.join(f'<li><a href="{esc(html_link(s.get("href", s.get("path", ""))))}">{esc(s["label"])}</a></li>' for s in entry["sources"])
        blocks.extend({"type": "caption", "text": s["label"] + "\n" + html_link(s.get("href", s.get("path", ""))), "role": "correction"} for s in entry["sources"])
        for block in blocks[3:]:
            block["role"] = "correction"
            block["status"] = "exact"
        output = ATLAS / "traps" / f"{eid}.html"
        back = site_href(ATLAS_CONTENTS, output)
        content = f'''<article id="{esc(eid)}" class="reader-document trap-document" data-trap-id="{esc(eid)}" data-reader-kind="trap" data-source-status="refuted"><header class="document-heading"><p class="reader-kicker">REJECTED CLAIM</p><h1>{esc(entry['title'])}</h1><p class="reader-origin">This sentence is false. Its precise correction remains available below.</p></header><section id="trap-claim" aria-label="False claim"><p class="trap-claim" data-passage-id="{eid}-claim">{esc(entry['claim'])}</p></section><p class="reader-entry-action"><a href="{esc(back)}">Back to the Atlas contents →</a></p><details open id="trap-correction" data-trap-correction class="reader-correction"><summary>Read the correction</summary><h2>The correction</h2>{explanation(guides[eid])}<p>{esc(entry['correction'])}</p>{proof}{eqs}<h3>What remains true</h3><ul>{facts}</ul><h3>Sources</h3><ul>{sources}</ul></details></article>'''
        config = {"entryId": eid, "startPlain": True, "title": entry["title"], "status": "false", "root": "#reader-content", "controls": "#reader-tools", "passages": ps, "gifBlocks": blocks, "trapSelector": "#trap-claim", "correctionSelector": "#trap-correction", "menuHref": back, "credit": "Zolton / EncapsulatorP · exact corrections retained"}
        related = "".join(f'<li><a href="../entries/{esc(key)}.html">{esc(titles[key])}</a></li>'
                          for key in entry["relatedEntries"])
        if eid in {"tower-two-bases-at-ceiling", "logistic-global-identity"}:
            related += '<li><a href="../../kernels/#k1">Compare the fixed points in K1</a></li>'
        content += ('<nav class="reader-related" data-reader-chrome aria-label="Further reading">'
                    '<h3>Return to the argument</h3><ul>' + related + '</ul></nav>')
        output.write_text(shell(entry["title"], entry["correction"], content, config, 2, f"traps/{eid}.html"))
    print(f"Separate rejected-claim readers: {len(source['entries'])}")


if __name__ == "__main__":
    build_catalog_html()
    build_traps()
