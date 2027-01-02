"""One ranked collection. Read the existing catalogues instead of copying their cards."""
from __future__ import annotations

from dataclasses import dataclass, field
from html import escape as h
import json
from pathlib import Path
import re
from urllib.parse import urlsplit

from treasure_external import external_groups
from treasure_lean import lean_groups
from treasure_labs import labs
from treasure_supplement import supplement

# Reading order is editorial. Keep scores internal, never treat them as confidence.
# A single topic can appear under several filters, with one stable rank across views.
ATLAS_PRIORITY = {
    "alternating-tower-convergence": 98, "prime-polynomial": 95,
    "logistic-quarter-turn": 91, "tower-envelope": 88, "wheel-210": 85,
    "twin-mobius": 83, "critical-tower": 81, "beta-catalan-disk": 79,
    "grassmannian-shear-invariance": 73, "prime-pair-coordinates": 72,
    "prime-layer-waves": 71, "goldbach-power-two-spine": 68,
    "abel-orbit-signature": 66, "factorial-valuations": 65,
    "egyptian-factor-gate": 63, "omega-stability": 62,
}
# Collapse a proof and its Atlas statement, or a Lean file and its lab, onto one row.
JOIN = {
    "alternating-towers": "alternating-tower-convergence",
    "prime-polynomial-counts": "prime-polynomial",
    "binary-repunit-flight": "kernel-bridge",
}
LABELS = {
    "collatz-mahler": "Collatz in two norms",
    "alternating-tower-convergence": "Alternating towers and their two limits",
    "prime-polynomial": "Counting Goldbach pairs and twin primes",
    "four-gate": "Zetheon and the four gates of 4/n",
    "lag-13": "The spinning top at lag 13",
    "two-leg": "Two legs and a missing neighbour",
    "kernel-bridge": "A repunit’s first flight",
    "zeta-pairing": "The zeta branch pairing law",
    "wheel-210": "Forty-eight lanes on the prime wheel",
    "mixed-towers": "Mixed power towers under caps",
    "prime-phases": "Khinchin’s constant and the prime phases",
}
ALIASES = {
    "dagger-and-exits": "Goldbach half-gap 93 exit 87381 high visits 1286448 1288747 3712235",
    "mersenne-shadows": "Mersenne 2047 8191 shortcut Lyapunov rank Grassmannian Moonshine 15AB",
    "exit-wall": "Brun recursion disjoint Collatz exits 21 85 341 1365 5461 21845 87381",
    "flight-towers": "Collatz reciprocal inverse tower sign flipping heights Brun deficit",
    "cross-spectra": "CrossSpectra Fourier odd Collatz flights Mertens Möbius Moebius partitions base 11",
    "wall-17": "Wall17 Collatz 3n−1 3n-1 7n+1 colouring coloring chromatic number phase shift diagonal interval graph",
    "collatz-mahler": "sixth bit 6th bit precision mahler polynomials 3n+1 3n−1 5n+1",
    "lag-13": "two leg lag13 rim 1016 freeze 5 to 7 delay",
    "two-leg": "parity AB BA D score B5b",
    "interactive-logistic-mobius-html-q3": "polygon map logistic map",
    "interactive-riemann-hypersphere-deductions-html-j": "tessellated tessellation trade routes",
    "prime-polynomial": "prime pairs Goldbach",
    "interactive-goldbach-involution-html": "Goldbach pairs",
    "atlas-grassmannian-html-two-rules": "five cells 5 cells Rule 150",
    "local-cusp": "zeta threshold alpha",
    "global-cusp": "zeta critical exponent alpha",
    "prime-phases": "proof of annoyance pirates against the crown Schanuel half_shift quarter_circle khinchin_atMostOne khinchin_joint folded_orders 512",
    "wheel-210": "wheel sieve 121 11 square coprime 210",
    "wansun": "solar fold sun wan parity fractal wansun",
    "finite-fields": "five cells 5 cells",
    "kernel-bridge": "31 242 repunit first flight",
}
# A priority rationale is separate from the scope of the mathematical result.
REASONS = {
    "dagger-and-exits": "Index 9 passes the isolation test and fails the prime-pair test. Two separate bounds constrain what an escape would cost.",
    "mersenne-shadows": "The first six steps agree for 2,047 and 8,191. Follow both to their meeting point and test a similar ambiguity in rank.",
    "exit-wall": "The number of available exits changes with the cutoff. The recursive extension works for any finite size from five onward.",
    "flight-towers": "Flip a choice of base and watch the upper heights stay fixed. Their exact differences recover the original visits.",
    "cross-spectra": "Switch from leg durations to remaining time to see which information about order survives.",
    "wall-17": "Lean checks both finite graphs. A separate interval calculation checks which diagonal the phase selects.",
    "lag-depth": "The limit holds along positive starts with odd stride at a shared positive scale. The first-block identity for every lag at depth three would settle an open cycle question.",
    "water-bear-ring": "Move only the grid to see how the mask can fail while the cycle stays put. Depth counts binary digits.",
    "zetheon-sky": "The sampler and the flight controls test separate results. Earlier gates and rotor work are included once in this module.",
    "collatz-mahler": "One classification predicts every higher precision. You can test three maps in the calculator and trace the proof to its receipt.",
    "alternating-tower-convergence": "This establishes the two phases needed to understand the sharp ceiling. The written proof includes a numerical cross-check.",
    "four-gate": "The classification, derivation and formal replay are available together. The first denominator is restricted.",
    "prime-polynomial": "One finite calculation connects two prime-pair questions. Neither infinite conjecture follows from the counting identity.",
    "prime-phases": "A finite scan and a conditional limit can give very different answers. Compare their assumptions before interpreting a close match.",
    "lag-13": "This connects a hands-on decoder to its full package of formal results. The orbit-to-leg rule is a modelling choice.",
    "zeta-pairing": "Read the unconditional pairing argument before the two cusp reductions, which need additional bounds.",
    "logistic-quarter-turn": "This local result explains what happens at the boundary of the two-cycle and supplies the starting point for the collapse calculation.",
    "kernel-bridge": "This connects a flight you can check by hand with the fixed-point method used across the kernel map.",
    "mixed-towers": "The criterion applies to a whole family of towers. The private Lean source limits independent verification.",
}
FILTERS = {"all": "All topics", "lean": "Lean", "proof": "Written proofs",
           "exact": "Exact results", "conditional": "Conditional"}
TAGS = {"lean": "Lean", "proof": "Proof", "exact": "Exact",
        "conditional": "Conditional", "reference": "Review"}
# What kind of result a card holds. Separate from the reading order above.
KINDS = {"kind-proof": "Proof", "kind-exact": "Exact result", "kind-novelty": "Novelty cool",
         "kind-curiosity": "Just a curiosity", "kind-speculative-cool": "Speculative but cool",
         "kind-speculative": "Speculative only", "kind-false": "False with counterexample"}
# Cards reviewed one by one. Every other card takes its kind from its evidence tags.
KIND_OF = {
    "cross-spectra": ["kind-proof", "kind-novelty"],
    "recaman-jumps": ["kind-exact"], "wansun": ["kind-exact"], "mersenne-shadows": ["kind-exact"],
    "flight-towers": ["kind-exact"], "zeta-pairing": ["kind-exact"], "kernel-bridge": ["kind-exact"],
    "local-cusp": ["kind-exact"], "global-cusp": ["kind-exact"],
    "two-leg": ["kind-curiosity"], "four-gate": ["kind-curiosity"], "water-bear-ring": ["kind-curiosity"],
    "wall-17": ["kind-curiosity"], "form-a5": ["kind-curiosity"],
    "dagger-and-exits": ["kind-speculative-cool"], "zetheon-sky": ["kind-speculative-cool"],
}


def kinds_of(entry):
    if entry.key in KIND_OF:
        return KIND_OF[entry.key]
    if "conditional" in entry.tags:
        return ["kind-speculative-cool"]
    if entry.tags & {"proof", "lean", "reference"}:
        return ["kind-proof"]
    return ["kind-exact"]


@dataclass
class Entry:
    key: str
    title: str
    summary: str
    priority: int
    tags: set[str] = field(default_factory=set)
    links: dict[str, str] = field(default_factory=dict)
    files: dict[str, str] = field(default_factory=dict)
    notes: list[str] = field(default_factory=list)
    formula: str = ""
    aliases: list[str] = field(default_factory=list)
    lab: tuple[str, str] | None = None

    def link(self, label, href):
        target = self.files if href.endswith(".lean") else self.links
        target.setdefault(href, label)


def collect(root: Path, twelve, forms):
    def read(file):
        return json.loads((root / file).read_text(encoding="utf-8"))

    entries = {}

    def get(key, title, summary, priority, *tags):
        key = JOIN.get(key, key)
        entry = entries.setdefault(key, Entry(key, LABELS.get(key, title), summary, priority))
        entry.priority = max(entry.priority, priority)
        entry.tags.update(tags)
        entry.aliases.append(title)
        return entry

    for g in lean_groups(root) + external_groups():
        row = get(g["id"], g["title"], g["why"], g["priority"], "lean")
        row.aliases.append(g["topic"])
        row.notes.append(g["evidence"])
        if g["conditional"]:
            row.tags.add("conditional")
        if g["id"] in {"collatz-mahler", "mixed-towers", "four-gate", "zeta-pairing"}:
            row.tags.add("proof")
        row.link("Read the result", g["href"])
        for link in g["links"]:
            row.link(link["label"], link["href"])
        for file in g["files"]:
            row.link(Path(file).name, "../" + file)

    for e in read("atlas/catalog.json")["entries"]:
        if e["status"] != "exact":
            continue
        key = e["id"]
        row = get(key, e["title"], e["summary"], ATLAS_PRIORITY.get(key, 50), "exact", "atlas")
        row.link("Atlas statement", "../atlas/entries/" + key + ".html")
        row.aliases.append(e["family"])
        row.formula = e.get("keyFormula") or ""
        if e.get("why"):
            row.notes.append(e["why"])

    for n in read("atlas/proof-library.json")["notes"]:
        category = n["status"]
        tags = ["reference"] if category == "review" else ["proof", category]
        row = get(n["slug"], n["title"], n["summary"], 64 if category == "exact" else 37, *tags)
        row.link("Review" if category == "review" else "Written proof", "../" + n["html"])
        row.notes.append(n["statusLabel"])

    if len(twelve) != 12:
        raise ValueError("The home collection changed. Review the Twelve filter.")
    for href, kind, title, formula, summary in twelve:
        key = urlsplit(href).fragment or Path(href).stem
        row = get(key, title, summary, 67, "exact", "twelve")
        row.link("Read the result", href)
        row.formula = formula
        row.aliases.append(kind)
        if "Gemini" in kind:
            row.notes.append(kind)
    for kind, anchor, title, formula, summary in forms:
        row = get("form-" + anchor, title, summary, 55, "exact", "prime-forms")
        row.link("Derivation and check", "../interactive/prime-forms-deductions.html#" + anchor)
        row.formula = formula
        row.aliases.append(kind)

    for f in read("planning/flagships.json")["flagships"]:
        row = entries[JOIN.get(f["id"], f["id"])]
        row.tags.add("flagships")
        row.aliases.append(f["title"])
        row.notes.extend([f["statusLine"], f["result"]])
        row.link("Flagship", f["href"] if f["href"].startswith("https:") else "../" + f["href"])

    for e in supplement(root):
        key = re.sub(r"[^a-z0-9]+", "-", e["href"].removeprefix("../").lower()).strip("-")
        row = get(key, e["title"], e["summary"], {1: 69, 2: 47, 3: 30}[e["priority"]], e["kind"])
        row.link("Read the argument" if e["kind"] == "proof" else "Open the result", e["href"])

    # Give the large proof bundle a reading order, independent of its build order.
    modules = ("TopThirteen Actual Original ParityAudit Boundary Schedule Rare RingRead "
               "Decode HopfRead Crossing Aim ParityLaw ParityPartition FractalSchedules "
               "TwoLeg Driver Envelope Growth Stationary Returns Histories ShiftPowers Audit").split()
    lag = entries["lag-13"]
    lag.link("Compare 9 and 18", "#result-lag-depth")
    entries["four-gate"].link("One sample through 751", "#result-zetheon-sky")
    entries["water-bear-ring"].link("Compare the Water Bear quest", "../treasure-hunt/water-bear/")
    positions = {name + ".lean": rank for rank, name in enumerate(modules)}
    lag.files = dict(sorted(lag.files.items(), key=lambda pair: positions.get(pair[1], len(positions))))
    lag.notes.append("Start with TopThirteen for the decoder, Actual for the flight and Original for the pairing convention. ParityAudit explains why equal pairs matter.")
    phases = entries["prime-phases"]
    phases.link("Proof of Annoyance", "../treasure-hunt/proof-of-annoyance/")
    phases.link("Prime Polarity", "https://github.com/EncapsulatorP/prime-polarity")
    entries["recaman-jumps"].link("See a gap close", "../atlas/entries/recaman-finite-gaps.html")
    entries["four-gate"].link("Zetheon in the Atlas", "../atlas/entries/prime-sectors.html")
    entries["four-gate"].notes.append("Zolton · GPT. The saved Lean replay covers the first channel of Zetheon.")
    entries["wheel-210"].link("Try the prime filter", "../treasure-hunt/proof-of-annoyance/#window")
    entries["twin-mobius"].link("Work the filter", "../index.html#lemmas")
    entries["factorial-valuations"].link("Carry drift", "../interactive/carry-drift.html")
    entries["prime-polynomial"].link("Goldbach lab", "../interactive/goldbach.html")
    entries["two-leg"].link("The spinning top", "../proofs/lag-13/Lag-13.html")
    unknown = set(KIND_OF) - set(entries)
    if unknown:
        raise ValueError(f"Kind table names missing cards: {sorted(unknown)}")
    for entry in entries.values():
        entry.tags.update(kinds_of(entry))
    return sorted(entries.values(), key=lambda e: (-e.priority, e.title.casefold()))


def link(url, label):
    return f'<a href="{h(url)}">{h(label)}</a>'


def phase_evidence():
    # Line links use the exact revision of the recorded source, also pinned in the lab.
    source = ("https://github.com/EncapsulatorP/EncapsulatorP.github.io/blob/"
              "4cdc5119e3990e4e1570de75aa758c83be867298/proofs/proof-of-annoyance/KhinchinAudit.lean")
    return f"""<dl class="tr-evidence">
<dt>Exact identity</dt><dd>At harmonic 512, a shift of 1/1024 becomes a half-turn. The cosine changes sign for every odd prime. <a href="../treasure-hunt/proof-of-annoyance/#test">Test harmonic 512</a> · <a href="{source}#L62-L70">Half-turn proof</a></dd>
<dt>Measured</dt><dd>For 13 terms, the forecast fixed before the scan was 540,859,905. The running cosine sum first reached zero or below at prime 540,852,167. The difference was 7,738 (0.00143%). <a href="../treasure-hunt/proof-of-annoyance/#crossing">Compare all six forecasts</a></dd>
<dt>Conditional</dt><dd>Under the stated assumptions, the mean squared gap between adjacent folded approximations tends to 1/6 when the prime limit comes first and to 0 in the reverse order. <a href="{source}#L1771-L1781">Limit proof</a> · <a href="{source}#L863-L872">One-exception proof</a></dd>
</dl>"""


def row_html(entry, rank):
    item_id = "prime-phases" if entry.key == "prime-phases" else "result-" + entry.key
    tags = sorted(entry.tags)
    aliases = " ".join(dict.fromkeys([entry.key, *entry.aliases, ALIASES.get(entry.key, "")]))
    play = ""
    if entry.lab:
        url, title = entry.lab
        play = f'<a class="tr-play" href="{h(url)}" aria-label="Open {h(title)}" title="{h(title)}">Open lab ↗</a>'
    kind = " · ".join(label for tag, label in KINDS.items() if tag in tags)
    badges = [f'<span class="badge b-kind">{kind}</span>']
    for tag, label in TAGS.items():
        if tag in tags:
            if tag == "lean":
                label = f"Lean · {len(entry.files)}" if entry.files else "Lean · private"
            badges.append(f'<span class="badge b-{tag}">{label}</span>')
    level = ("Foundation" if entry.priority >= 85 else "Connections" if entry.priority >= 60 else "Specialist")
    reason = REASONS.get(entry.key, {
        "Foundation": "An entry point with a direct route to the evidence.",
        "Connections": "Read alongside the related examples in the collection.",
        "Specialist": "A narrower argument, worked example or review for a specific question.",
    }[level])
    notes = "".join(f'<p>{h(note)}</p>' for note in entry.notes)
    formula = f'<p class="tr-formula">{h(entry.formula)}</p>' if entry.formula else ""
    links = " ".join(link(url, label) for url, label in entry.links.items())
    sources = ""
    if entry.files:
        files = " ".join(link(url, name) for url, name in entry.files.items())
        sources = f'<div class="tr-sources"><strong>Lean source files</strong><div>{files}</div></div>'
    plate = ""
    if entry.key in {"cross-spectra", "wall-17", "flight-towers", "exit-wall", "dagger-and-exits", "mersenne-shadows"}:
        plate = '<p class="tr-byline">Zolton &amp; ChatGPT (Codex) · <time datetime="2027-01-02">2 January 2027</time></p>'
    if entry.key == "prime-phases":
        notes = phase_evidence() + notes
        plate = """<details class="tr-plot">
<summary>Compare eight plots from the scan of 76,122 primes</summary>
<figure class="sx-plate"><a href="prime-phases.svg"><img src="prime-phases.svg" width="1600" height="1192" loading="lazy"
 alt="Eight scatter plots of folded prime phases. The 12-term sample lies close to the diagonal."></a>
<figcaption>The dots show samples. Across all 76,122 primes, the rank correlation with K rises from 0.00043 at five terms to 0.99983 at twelve. <a href="prime-phases.svg">Open the full-size plots</a></figcaption></figure>
</details>
<p class="tr-byline">Pirates against the crown · Zolton · GPT · <time datetime="2026-12-31">31 December 2026</time></p>"""
    strong_id = ' id="prime-phases-title"' if entry.key == "prime-phases" else ""
    return f"""<details id="{item_id}" class="tr-result" data-kind="{' '.join(tags)}" data-keywords="{h(aliases)}" data-rank="{rank}">
<summary><span class="tr-rank">{rank:02}</span><span class="tr-description"><strong{strong_id}>{h(entry.title)}</strong><span>{h(entry.summary)}</span></span>
<span class="tr-tags">{''.join(badges)}{play}</span><span class="tr-expand" aria-hidden="true"></span></summary>
<div class="tr-detail"><div class="tr-links">{links}</div>{formula}{notes}{sources}{plate}
<p class="tr-why"><b>{level}</b> · {h(reason)} <a href="#{item_id}">Permalink</a></p></div>
</details>"""


def render(root, twelve, forms):
    entries = collect(root, twelve, forms)
    files = [file for e in entries for file in e.files]
    if len(files) != len(set(files)):
        raise ValueError("Duplicate Lean source in index")
    counts = {tag: sum(tag == "all" or tag in e.tags for e in entries) for tag in FILTERS}
    choices = "".join(f'<a href="#{key}" id="{key}" data-filter="{key}"><b id="{key}-title">{name}</b> <span>{counts[key]}</span></a>'
                      for key, name in FILTERS.items())
    kinds = "".join(f'<a href="#{key}" id="{key}" data-filter="{key}"><b id="{key}-title">{name}</b> '
                    f'<span>{n}</span></a>' for key, name in KINDS.items()
                    if (n := sum(key in e.tags for e in entries)))
    shelf, links = labs(root, entries)
    for entry in entries:
        entry.lab = links.get(entry.key)
    rows = "\n".join(row_html(e, i) for i, e in enumerate(entries, 1))
    template = (root / "tools/treasures.inc").read_text(encoding="utf-8")
    hero, body = template.split("<!-- INDEX -->")
    return hero.replace("@COUNT@", str(len(entries))), (body.replace("@LABS@", shelf).replace("@FILTERS@", choices).replace("@KINDS@", kinds).replace("@ROWS@", rows)
                  .replace("@FILES@", str(len(files))).replace("@COUNT@", str(len(entries))))
