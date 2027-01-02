"""Offline regression checks. Run python3 tools/test_treasures.py from the project root."""
from html.parser import HTMLParser
import json
from pathlib import Path
import sys
import unittest
from urllib.parse import urlsplit

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT / "assets"))
from build_site_index import build_treasures
from link_markdown import rewrite
from treasure_external import external_groups


class Index(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids, self.hrefs, self.rows = [], [], []

    def handle_starttag(self, tag, attributes):
        attrs = dict(attributes)
        if "id" in attrs:
            self.ids.append(attrs["id"])
        if tag == "a":
            self.hrefs.append(attrs["href"])
        if tag == "details" and "data-rank" in attrs:
            self.rows.append((int(attrs["data-rank"]), set(attrs["data-kind"].split())))


class Checks(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.raw = (ROOT / "treasures/index.html").read_text(encoding="utf-8")
        cls.index = Index()
        cls.index.feed(cls.raw)

    def test_experiment_directory(self):
        labs = Index()
        labs.feed(self.raw.split('<div class="lab-groups">', 1)[1].split('</div>', 1)[0])
        self.assertEqual(len(set(labs.hrefs)), len(labs.hrefs))
        self.assertIn(f"Browse all {len(labs.hrefs)} interactives", self.raw)
        hub = Index()
        hub.feed((ROOT / "interactive/index.html").read_text(encoding="utf-8"))
        for path in ROOT.glob("interactive/*.html"):
            if path.name == "index.html":
                continue
            self.assertIn(path.name, hub.hrefs)
            if not path.name.endswith("-deductions.html"):
                self.assertIn("../interactive/" + path.name, [urlsplit(h).path for h in labs.hrefs])
        for name in ("../proofs/lag-13/Lag-13.html", "../interactive/logistic-mobius.html#q3",
                     "../interactive/wansun.html"):
            self.assertIn(name, labs.hrefs)
            self.assertGreaterEqual(self.index.hrefs.count(name), 3)

    def test_rebuild(self):
        result, _ = rewrite("treasures/index.html", build_treasures())
        self.assertTrue(result == self.raw, "Regenerate with python3 assets/build_site_index.py")

    def test_links(self):
        self.assertEqual(len(set(self.index.ids)), len(self.index.ids))
        for old in ("lean", "exact", "flagships", "twelve", "prime-forms", "prime-phases"):
            self.assertIn(old, self.index.ids)
            self.assertIn(old + "-title", self.index.ids)
        for href in self.index.hrefs:
            u = urlsplit(href)
            if u.scheme:
                self.assertEqual(u.scheme, "https")
                continue
            path = ROOT / "treasures" / (u.path or "index.html")
            if path.is_dir():
                path /= "index.html"
            self.assertTrue(path.is_file(), href)
            if u.fragment:
                self.assertIn('id="' + u.fragment + '"', path.read_text(encoding="utf-8"), href)

    def test_coverage(self):
        hrefs = set(self.index.hrefs)
        for e in json.loads((ROOT / "atlas/catalog.json").read_text(encoding="utf-8"))["entries"]:
            if e["status"] == "exact":
                self.assertIn("../atlas/entries/" + e["id"] + ".html", hrefs)
        for n in json.loads((ROOT / "atlas/proof-library.json").read_text(encoding="utf-8"))["notes"]:
            self.assertIn("../" + n["html"], hrefs)
        for f in json.loads((ROOT / "planning/flagships.json").read_text(encoding="utf-8"))["flagships"]:
            self.assertIn("../" + f["href"], hrefs)
        files = [u for u in self.index.hrefs if u.endswith(".lean")]
        self.assertEqual(len(files), len(set(files)))
        for path in [*ROOT.glob("atlas/*.lean"), *ROOT.glob("proofs/**/*.lean")]:
            if not set(path.parts).intersection({".lake", "vendor", "node_modules"}) and path.name != "lakefile.lean":
                self.assertIn("../" + path.relative_to(ROOT).as_posix(), files)
        for group in external_groups():
            for link in group["links"]:
                self.assertIn(link["href"], hrefs)
        self.assertIn(f"{len(files)} public Lean files", self.raw)

    def test_new_lean_trails(self):
        proofs = Index()
        proofs.feed((ROOT / "proofs/index.html").read_text(encoding="utf-8"))
        for key, page, names in [
            ("lag-depth", "lag-13/Lag-13.html#doubling", ["lean/Lag13Doubling", "lean/LagDepthLaw"]),
            ("water-bear-ring", "water-bear-ring/Water-Bear-Ring-Pirate.html", ["WaterBearRingPirate"]),
            ("zetheon-sky", "zetheon-sky/Zetheon-Sky.html#sampler", ["ZetheonSky"]),
        ]:
            anchor = "#result-" + key
            self.assertIn("../treasures/" + anchor, proofs.hrefs)
            row = self.raw.split('<details id="' + anchor[1:] + '"', 1)[1].split("</details>", 1)[0]
            self.assertIn('class="tr-play" href="../proofs/' + page + '"', row)
            file = ROOT / "proofs" / urlsplit(page).path
            lab = Index()
            lab.feed(file.read_text(encoding="utf-8"))
            self.assertIn("../../treasures/" + anchor, lab.hrefs)
            for name in names:
                path = name + ".lean"
                self.assertIn(path, lab.hrefs)
                self.assertIn("../" + (file.parent / path).relative_to(ROOT).as_posix(), row)
                self.assertIn("../" + (file.parent / path).relative_to(ROOT).as_posix(), proofs.hrefs)

    def test_flight_field(self):
        proofs = Index()
        proofs.feed((ROOT / "proofs/index.html").read_text(encoding="utf-8"))
        folder = "../proofs/flight-field/"
        for key, module in [("cross-spectra", "CrossSpectra"), ("wall-17", "Wall17"),
                            ("flight-towers", "Landscape"), ("exit-wall", "ExitLaw"),
                            ("exit-wall", "ExitWitness"), ("exit-wall", "ExitBound"),
                            ("dagger-and-exits", "Dagger"),
                            ("dagger-and-exits", "Bridge"),
                            ("dagger-and-exits", "Harmonic"),
                            ("dagger-and-exits", "Sharp"),
                            ("dagger-and-exits", "Adjacency"),
                            ("dagger-and-exits", "Escape"),
                            ("dagger-and-exits", "Stop"),
                            ("mersenne-shadows", "Mersenne"),
                            ("mersenne-shadows", "Shadow"),
                            ("mersenne-shadows", "Six")]:
            with self.subTest(key=key):
                anchor = "result-" + key
                back = "../treasures/#" + anchor
                url = f"../interactive/{key}.html"
                source = folder + module + ".lean"
                row = self.raw.split(f'<details id="{anchor}"', 1)[1].split("</details>", 1)[0]
                self.assertIn(f'class="tr-play" href="{url}"', row)
                self.assertIn(folder + "verify_lean.py", row)
                self.assertIn(back, proofs.hrefs)
                for href in (url, source, folder + "verification.json"):
                    self.assertIn(href, row)
                    self.assertIn(href, proofs.hrefs)
                lab = Index()
                lab.feed((ROOT / "interactive" / f"{key}.html").read_text(encoding="utf-8"))
                self.assertIn(source, lab.hrefs)
                self.assertIn(back, lab.hrefs)

    def test_phase_evidence(self):
        self.assertIn('<details id="prime-phases" class="tr-result"', self.raw)
        self.assertIn('Pirates against the crown · Zolton · GPT', self.raw)
        self.assertIn('<details class="tr-plot">', self.raw)
        for label in ("Exact identity", "Measured", "Conditional"):
            self.assertIn(f'<dt>{label}</dt>', self.raw)
        source = (ROOT / "proofs/proof-of-annoyance/KhinchinAudit.lean").read_text().splitlines()
        lines = [int(urlsplit(h).fragment[1:].split("-")[0]) for h in self.index.hrefs
                 if "KhinchinAudit.lean#L" in h]
        self.assertEqual({source[n-1].split()[1] for n in lines},
                         {"half_shift", "folded_orders", "khinchin_atMostOne"})

    def test_proof_routes(self):
        proofs = Index()
        proofs.feed((ROOT / "proofs/index.html").read_text(encoding="utf-8"))
        for route in ("proofs/lag-13/lean/TopThirteen.lean", "proofs/lag-13/lean/ParityAudit.lean",
                      "proofs/two-leg-lag13/TwoLegLag13.lean", "proofs/wansun/WansunCheck.lean",
                      "atlas/collatz-mahler-receipt.json", "treasures/#result-recaman-jumps",
                      "treasures/#prime-phases"):
            self.assertIn("../" + route, proofs.hrefs)
            path, _, fragment = route.partition("#")
            if fragment:
                self.assertIn(fragment, self.index.ids)
            else:
                self.assertTrue((ROOT / path).is_file(), path)

    def test_ranks_and_filters(self):
        self.assertEqual([i for i, _ in self.index.rows], list(range(1, len(self.index.rows)+1)))
        self.assertEqual(sum("twelve" in kinds for _, kinds in self.index.rows), 12)
        for tag in ["all", "lean", "proof", "exact", "conditional"]:
            n = sum(tag == "all" or tag in kinds for _, kinds in self.index.rows)
            self.assertRegex(self.raw, rf'data-filter="{tag}"><b[^>]*>[^<]+</b> <span>{n}</span>')
        for _, kinds in self.index.rows:
            self.assertFalse({"conditional", "exact"} <= kinds)
        self.assertNotIn("under Schanuel’s theorem", (ROOT / "treasures/prime-phases.svg").read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
