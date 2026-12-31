"""Offline regression checks. Run with python3 assets/test_reach.py."""

from pathlib import Path
from tempfile import TemporaryDirectory
import unittest
from unittest.mock import patch

if __package__:
    from . import build_reach as reach
else:
    import build_reach as reach


class ReachTest(unittest.TestCase):
    def test_anchor_extraction(self):
        source = """
        <a href='one.html?a=1&amp;b=2'>One</a>
        <A HREF=/two/>Two</A>
        <script>const fake = '<a href="ghost">';</script>
        <!-- <a href="ghost"> -->
        <template><template></template><a href="ghost"></a></template>
        <a data-href="ghost">Three</a>
        """
        self.assertEqual(reach.Links(source).hrefs, {"one.html?a=1&b=2", "/two/"})

    def test_paths_and_aliases(self):
        src = "x/a.html"
        known = {src, "index.html", "proofs/index.html"}
        aliases = {"old.html": "new.html", "new.html": "proofs/index.html",
                   "a.html": "b.html", "b.html": "a.html"}
        for href in ("../proofs", "/proofs/", "/p%72oofs/", "../old.html#intro",
                     "//EncapsulatorP.github.io/proofs/?utm=1#intro",
                     "https://encapsulatorp.com/proofs/index.html"):
            self.assertEqual(reach.resolve(src, href, known, aliases), "proofs/index.html")
        for href in ("#same", "/x/a.html", "../a.html", "/missing/", "mailto:x",
                     "https://encapsulatorp.com.example.org/proofs/"):
            self.assertIsNone(reach.resolve(src, href, known, aliases))

    def test_directory_links_cannot_hide_orphans(self):
        files = {
            "index.html": '<a href="wiki/">Wiki</a><a href="old.html">Redirect</a>',
            "wiki/index.html": '<a href="../leaf.html">Leaf</a>',
            "leaf.html": '<a href="/">Home</a>',
            "live.html": '<a href="/">Home</a>',
            "old.html": "<meta content='0; URL=live.html#result' HTTP-EQUIV='refresh'>",
            "copy.html": '<link rel="canonical" href="live.html">',
            "private.html": '<meta name="robots" content="NOINDEX">',
            "qa/test.html": "",
        }
        with TemporaryDirectory() as tmp, patch.object(reach, "ROOT", Path(tmp)):
            for name, text in files.items():
                path = Path(tmp) / name
                path.parent.mkdir(exist_ok=True)
                path.write_text(text, encoding="utf-8")
            out, rank, depth = reach.analyse()
            self.assertEqual(set(out), {"index.html", "live.html", "wiki/index.html", "leaf.html"})
            self.assertEqual(out["index.html"], {"live.html", "wiki/index.html"})
            self.assertAlmostEqual(sum(rank.values()), 1)
            self.assertNotIn("leaf.html", depth)
            self.assertEqual(reach.analyse(directories=True)[2]["leaf.html"], 2)

    def test_hub_scope_matches_site(self):
        out = reach.graph()
        self.assertEqual({reach.sitemap.url_of(r) for r in out},
                         {url for url, _ in reach.sitemap.collect()})
        hub = (reach.ROOT / "assets/interactive-space.js").read_text(encoding="utf-8")
        topics = reach.hub_topics(hub)
        self.assertTrue(topics)
        self.assertLessEqual(topics, out[reach.HUB])
        self.assertTrue(all(not out[r] for r in reach.DIRECTORIES if r in out))

    def test_personalized_rank(self):
        out = {"a": {"b"}, "b": set()}
        # With 3:1 restarts, a receives 3/4 of the restart and dangling mass.
        # r(a) = (3/4) * (0.15 + 0.85 * (1 - r(a))).
        score = reach.pagerank(out, {"a": 3, "b": 1})
        self.assertAlmostEqual(score["a"], 60 / 131)
        self.assertAlmostEqual(sum(score.values()), 1)
        self.assertEqual(score, reach.pagerank(out, {"a": 6, "b": 2}))
        self.assertEqual(reach.pagerank(out), reach.pagerank(out, {"a": 3, "b": 3}))
        for weights in ({"a": 1}, {"a": 1, "b": 0}, {"a": 1, "b": float("nan")}):
            with self.assertRaises(ValueError):
                reach.pagerank(out, weights)

    def test_dangling_rank_and_stable_shortest_path(self):
        # For a → b with b dangling, r(a) = (0.15 + 0.85 * (1 - r(a))) / 2.
        ranks = reach.pagerank({"a": {"b"}, "b": set()})
        self.assertAlmostEqual(ranks["a"], 20 / 57)
        self.assertAlmostEqual(ranks["b"], 37 / 57)
        out = {reach.HOME: {"b", "a"}, "b": {"c"}, "a": {"c"}, "c": set()}
        depth, parents = reach.paths(out, reach.pagerank(out))
        self.assertEqual(depth["c"], 2)
        self.assertEqual(parents["c"], "a")


if __name__ == "__main__":
    unittest.main()
