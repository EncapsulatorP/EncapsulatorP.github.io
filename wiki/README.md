# Research wiki

Zolton & ChatGPT (Codex) · 31 December 2026

Open [the wiki](https://encapsulatorp.com/wiki/) or the [reach chart](https://encapsulatorp.com/map/reach/). The reader can follow a question, browse all topics or find code by repository name. Every page has an ordinary HTML link. JavaScript adds search, filters, history and up to three links each way under **Connections**.

## Rebuild and check

From the repository root with Python 3.10+ and Node, run the following commands.

```sh
npm run build:wiki
npm run check:wiki
python3 wiki/audit.py
python3 atlas/verify_html_semantics.py
python3 tools/test_treasures.py
```

Optional browser checks use Playwright with local page fixtures and no external requests. Set `CHROMIUM` to an installed browser binary if needed, then run `python3 wiki/browser_check.py` and `python3 tools/treasures_browser.py`.

- Edit `guide.py` for topics, questions and the five related projects without Atlas file citations. Add every new site page to a topic. Keep each status and qualification in its source. The wiki reads the catalog, proof library and flagships, with a handful of explicit scope notes in `build.py`.
- Edit `atlas/next-reading.json` for links out of a reader. These are outside the reviewed source and GIF text. Regenerate the affected readers using the Atlas build and its Zyntalic cache before rebuilding the wiki.
- The dated repository snapshot in `readmes.json` records links in the public default-branch READMEs on 31 December 2026, before the wiki and profile edits. To refresh, put only verified public checkouts in a clean directory named by project, including the site and .github. Run `python3 wiki/snapshot.py /path/to/checkouts > /tmp/readmes.json`, review the diff against this file and replace it. Profile links come from `.github/profile/README.md`. The extractor covers inline Markdown and HTML links. Review unusual markup by hand. Site links use paths, project links use repository names. Empty arrays mean no observed outgoing links in this scope.
- See `assets/build_sitemap.py` for public scope. The eight older noindex exhibits are available in the archive. Redirect stubs resolve to their targets. QA, templates, duplicated offline exports, assets and source files are outside the page count. The original four-gate calculator remains downloadable and unchanged.

## What the rankings mean

**Reach** counts distinct links between site pages, including selectable Interactive exhibits. It collapses fragments, queries and host aliases. It ignores the outlinks of the site map, Reach and the wiki, plus shared navigation injected by JavaScript. A directory listing alone cannot repair a missing reading path. Distance counts page transitions. Expanding a section can take another interaction.

The chart uses ordinary PageRank with damping 0.85. The sitemap has 114 pages. Reach adds eight reviewed, non-indexed experiments from `ARCHIVE` in `assets/build_reach.py`. Each needs a link from its reader and a route back. The check repeats the walk with the Interactive hub removed. Keep the reader links in the generated Atlas navigation or in the source page for a hand-built reader. Keep the return path in static HTML.

**The wiki** adds 21 nodes from the dated README snapshot, including the site repository and organization profile. Links to project files resolve to that project. The 19 research projects have their own entries. Only observed links count. The five editorial companion suggestions do not create edges.

The [ranking comparison](https://encapsulatorp.com/wiki/#ranking) measures two restart distributions on the same graph of 143 nodes. Ordinary PageRank gives each node one share. The weighted version starts with one for every node and adds the following preferences. Pages with no outgoing edges restart from that same distribution.

| Preference | Extra shares |
| --- | --- |
| Evidence label | 3 for an identity, written proof or Lean record, 2 for a counterexample, 1 for a finite check. Choose one. |
| Replay material in `CHECKS` | 2 for a check script, Lean file or replay log. A README alone adds none. |
| Relevance | 2 for a flagship, otherwise 1 for a guided reading step or a project cited in the Atlas. |

Within each topic the order is flagships, then proofs and identities, then other work. The weighted score orders peers, selects a cited entry per project and orders suggested connections. The result labels come from the evidence. Neither rank measures mathematical correctness or search traffic.

## Before and after

Run `python3 wiki/audit.py /path/to/earlier-checkout .` to compare built HTML using this parser and the same archive list. With no arguments it audits the current tree.

| Reader graph | Original 73e1e4e | Wiki 04f4116 | Treasures ce2eaf8 | This patch |
| --- | ---: | ---: | ---: | ---: |
| Reachable from Home | 110/121 | 116/122 | 122/122 | 122/122 |
| Directed links | 1,136 | 1,191 | 1,252 | 1,298 |
| Pages with fewer than two incoming links | 21 | 7 | 0 | 0 |
| Dead ends outside the directories | 2 | 0 | 0 | 0 |
| Longest finite shortest path | 3 | 2 | 2 | 2 |

Home reaches 41 pages in one link and 80 in two. All 119 pages outside the three directories can return Home. The indexed-only audit remains separate and covers 114 pages with 1,224 links.

**Why the original chart showed twelve.** Holding its parser and 124 HTML paths fixed gives 112 reachable originally, 116 with the wiki, and 122 in both the updated Treasures draft and this revision. The wiki connected the Atlas section, research plan and two counterexamples. Treasures and Interactive link the six remaining experiments. This revision adds 46 directed links, including paths between the archive exhibits and their readers. The six experiments are phase slip, torus, threshold, Poincaré, Recamán and Recamán obstructions. The two remaining paths are a Grassmannian build template and an alternate copy of the logistic proof. The [published study](../atlas/grassmannian-15/) and [canonical proof](../atlas/proofs/logistic-collapse-vanishing.html) are linked. The reader graph also omits two standalone downloads and includes Reach and the wiki itself.

| Selected results | Incoming site pages, original → current | Ordinary → weighted rank on the current joint graph |
| --- | ---: | ---: |
| Alternating towers | 9 → 12 | 25 → 12 |
| Mixed towers | 5 → 8 | 36 → 14 |
| Collatz in two norms | 5 → 9 | 20 → 11 |

The last column compares two editorial settings on the same version of the site. It is independent of the change in inbound links over time.
