# Research wiki

Zolton & ChatGPT (Codex) · 31 December 2026

Open [the wiki](https://encapsulatorp.com/wiki/) or the [reach chart](https://encapsulatorp.com/map/reach/). The reader can follow a question, browse all topics or find code by repository name. Every page has an ordinary HTML link. JavaScript adds search, filters, history and up to three links each way under **Connections**.

## Rebuild and check

From the repository root with Python 3.10+ and Node, run the following commands.

```sh
npm run build:wiki
npm run check:wiki
python3 atlas/verify_html_semantics.py
```

Optional browser checks use Playwright with local page fixtures and no external requests. Set `CHROMIUM` to an installed browser binary if needed, then run `python3 wiki/browser_check.py`.

- Edit `guide.py` for topics, questions and the five related projects without Atlas file citations. Add every new site page to a topic. Keep each status and qualification in its source. The wiki reads the catalog, proof library and flagships, with a handful of explicit scope notes in `build.py`.
- Edit `atlas/next-reading.json` for links out of a reader. These are outside the reviewed source and GIF text. Regenerate the affected readers using the Atlas build and its Zyntalic cache before rebuilding the wiki.
- The dated repository snapshot in `readmes.json` records links in the public default-branch READMEs on 31 December 2026, before the wiki and profile edits. To refresh, put only verified public checkouts in a clean directory named by project, including the site and .github. Run `python3 wiki/snapshot.py /path/to/checkouts > /tmp/readmes.json`, review the diff against this file and replace it. Profile links come from `.github/profile/README.md`. The extractor covers inline Markdown and HTML links. Review unusual markup by hand. Site links use paths, project links use repository names. Empty arrays mean no observed outgoing links in this scope.
- See `assets/build_sitemap.py` for public scope. The eight older noindex exhibits are available in the archive. Redirect stubs resolve to their targets. QA, templates, duplicated offline exports, assets and source files are outside the page count. The original four-gate calculator remains downloadable and unchanged.

## What the rankings mean

The chart computes PageRank on unique directed site links with damping 0.85, uniform restarts and uniform redistribution from pages without outgoing edges. It also counts the exhibits selectable in Interactive. It ignores links out of the wiki, site map and reach chart, as well as shared navigation injected by JavaScript. Shortest paths count page transitions, collapsing fragments, queries and host aliases. A collapsed section or a room inside Home can take an extra interaction to open.

The wiki adds one node per public repository and uses the same PageRank algorithm. It counts actual GitHub anchors on site pages and the README snapshot. A link to a project file goes to its repository node. Topic order prioritizes the three homepage flagships, then identities and proofs. PageRank sorts within each tier and chooses which cited entry to show for a project. This measures discoverability. Only evidence records determine status. Connections use the site graph for direction and the combined graph for ordering, skipping general navigation hubs.

## Before and after

Using the same public scope and link parser on main at `73e1e4e` and this change, with directory outlinks omitted, gives the following counts.

| Metric | Before | With wiki |
| --- | ---: | ---: |
| Indexed pages | 113 | 114 |
| Distinct links | 1,107 | 1,162 |
| Reachable from Home | 108 | 114 |
| Exactly one incoming link | 9 | 0 |
| Dead ends outside the three directories | 2 | 0 |
| Longest finite shortest path | 3 | 2 |

The two counterexamples, interactive Atlas, research plan and reach chart previously lacked incoming links outside directories. The two 3D zeta labs lacked return links. Every indexed page now has at least two distinct incoming links. The site map already listed all indexed pages before this work.

| Flagship | Inbound pages | Internal PageRank × 1,000 |
| --- | --- | --- |
| Alternating towers | 9 → 11 | 7.918 → 8.851 |
| Mixed towers | 5 → 8 | 6.764 → 7.724 |
| Collatz in two norms | 5 → 9 | 6.930 → 9.718 |

The site-only scores describe the checked-out HTML. They give no estimate of search traffic, external rankings or mathematical correctness.
