# Pilot consistency ledger · 2026-12-04 · claude

Base: `333873efae7e78e80755b13b5be8fbfdea1efd55` (origin/dev head on 2026-12-04).
Branch: `agents/pilot-consistency`. Scope: stated counts, internal links, repository register facts, wording locations. Site files changed: three, four lines in total.

## What the data says (counts)

| Source | Entries | Exact | Notes |
|---|---|---|---|
| `atlas/catalog.json` (the file the generators read) | 47 | 29 | 4 finite, 1 reported, 2 conjectural, 9 exploratory, 2 tooling; five families |
| `atlas/entries/*.html` | 47 pages | 29 | all 47 are in `sitemap.xml` and `assets/site-titles.json` |
| `atlas/README.html` (complete HTML atlas) | states 47 | states 29 | agrees with the catalogue |
| `assets/research-atlas-data.js` (what the home page atlas displays) | 46 | 28 | holds every catalogue entry except `grassmannian-shear-invariance` (exact) |
| `atlas/README.md` (generated Markdown) | 46 listed | states 28 | same generation as the data script |

The catalogue and the home data script are two generations of the same data. The catalogue has one more entry. The data script has seven newer `detail` sentences (the 4 December open-wording pass) that the catalogue does not yet carry: `beta-catalan-disk`, `logarithmic-transport`, `binary-repunit-flight`, `kesten-regimes`, `composite-vanishing`, `determinant-towers`, `forced-collatzscape`. Running `atlas/build_catalog.py` today would add the 47th entry and also replace those seven sentences with the catalogue's earlier text.

Home page "Twelve exact results": the grid holds 12 cards. Ten link to catalogue entries, all labelled exact; two link to Grassmannian sections (`atlas/grassmannian.html#inverse-flights`, `#finite-fields`). The number is right. "Twelve" counts the selection on the home page and "29 exact entries" counts the catalogue, so they count different things and both were left as they are.

## Fixed

| File | Old → new | Evidence |
|---|---|---|
| `index.html:14` (meta description) | `45 source-linked mathematical threads` → `46 source-linked mathematical threads` | The same page's body states 46 entries and its data script holds 46. 45 matches no current source. |
| `README.md:50` | `45 entries in five families` → `46 entries in five families` | Same README states 46 at lines 35 and 118, with 28 exact, which is the home data script's count. |
| `index.html:622` (repository shelves) | `Catalan_ruelle_mayer` badge `Private` → `Public` | Org list of 2026-12-04: public, last push 2026-06-13. `planning/repository-snapshot.json`, `planning/roadmap.json` and `assets/pirates-plan-data.js` already say public. |
| `atlas/section.html:21` | `href="#pirate-chest"` → `href="../#pirate-chest"` | `atlas/section.html` has no `pirate-chest` target or hash router; the home page routes `#pirate-chest`. The neighbouring links in the same row already use `../#…`. |

No content was removed. The region before `</body>` in `index.html` is untouched.

## Needs owner decision

1. **46 or 47 entries, 28 or 29 exact.** One decision settles every remaining count. Option A, publish the 47th entry on the home atlas: add `grassmannian-shear-invariance` to `assets/research-atlas-data.js` and carry the seven newer sentences into `atlas/catalog.json` before any rebuild; then set 47 in `index.html:14`, `index.html:90`, `README.md:35/50/118`, `assets/site-titles.json:96`, `atlas/traps.json:4`, and 29 in `README.md:50/119` and `treasure-hunt/index.html:23`. Option B, keep the home atlas at 46: then `index.html:52` and `index.html:74` ("29 exact entries", linking to the home atlas, which shows 28) and `atlas/README.html` (47 / 29) are the lines to align. Places and their current values:
   - 46: `index.html:14` (after this change), `index.html:90`, `README.md:35`, `README.md:50` (after this change), `README.md:118`, `assets/site-titles.json:96`, `atlas/traps.json:4`
   - 47: `atlas/README.html:5`, `:30`, `:44`, caption "47 entries · 29 exact results"
   - 28 exact: `README.md:50` ("Twenty-eight"), `README.md:119`, `atlas/README.md:15`, `treasure-hunt/index.html:23`
   - 29 exact: `index.html:52`, `index.html:74`, `atlas/README.html`
   - 45 in dated notes, left as written: `atlas/living-rooms.md:18`, `atlas/design-qa.md:112` (with 28 exact)
2. **`atlas/verify_reader.cjs` expects 46 entry pages.** `npm run check:reader` stops at "The current atlas must retain all 46 entry pages" because 47 exist. `atlas/verify_html_semantics.py:373` also names "original 46 records". Both follow from decision 1.
3. **`erdos_schnitzel` card (`index.html:625`).** The card reads: "erdos_schnitzel · Private · New · Erdős line · not yet described · An early private research direction. A problem statement and supporting materials will accompany its public introduction. · Unlabeled". The org has no repository of that name. It has `Erdos-Straus-Schinzel`, public, last push 2026-06-05, which the plan data describes as "Generalized Egyptian-fraction compression gates and Goldbach channel diagnostics" and which the atlas entry `egyptian-factor-gate` already cites. Is the card the same repository? If yes, the card can take the real name, the Public badge, a link and that description.
4. **Shelf cards for public repositories without a link.** `Catalan_ruelle_mayer` and `zeta_branching` are public and their cards are plain `<div>`s; the other public cards are links to GitHub. Turning them into links changes markup, so it is listed here.
5. **Shelf coverage.** The home shelves show 8 repositories plus Validatron. The org has 32 (20 public). Public ones with no shelf card: `rolt-phi-kappa3_expand`, `c3._2z`, `Some_playful_boundary_paths_and_brun_twin_prime_sign_flipping_towers`, `zp-program`, `Periodic-Table-of-Primes-210`, `prime-tower-diagnostics`, `recaman`, `Erdos-Straus-Schinzel`, `prime-polarity`, `collatz_lift`, `collatz_quasi_particle_by_forced_tetration`, `collatz_backoff`, `Gaussian_Unitary_Ensemble`. The full register is on the Pirates Plan page.
6. **`planning/repository-snapshot.json`.** Names and visibility match the org for all 32 repositories. Its `asOf` is 2026-11-21; `EncapsulatorP.github.io`, `.github`, `prime_tower_decomposition`, `rolt-phi-kappa3_expand`, `mertens_counterexamples`, `YPer` and `Obstruction-Theory` have pushes after that date, so their pinned commits are older than the current heads. Refresh or keep as a dated snapshot.
7. **Links to private repositories.** `planning/next-treasures-hunt.md`, `planning/repository-audit.md`, `planning/roadmap.json` and `assets/pirates-plan-data.js` link to the 12 private repositories (labelled private); `treasure-hunt/hunt.js` links to `Obstruction-Theory`. Visitors without access see GitHub's 404 page.
8. **`collatz_kesten-goldie` wording.** The phrase "reads off the heavy-tail exponent" is not on the site at this commit. Current descriptions:
   - `index.html:72` (home, ideas list): "Kesten–Goldie Collatz-derived multipliers in an affine recursion: moment roots against tail fits."
   - `index.html:619` (shelf card): "Collatz × Kesten–Goldie · Collatz-derived multipliers drive an affine experiment; compare moment roots with measured tail fits. · Empirical"
   - `planning/roadmap.json:677–694`, `assets/pirates-plan-data.js`, `planning/next-treasures-hunt.md`: purpose "Affine-recursion regime/tail comparisons for Collatz-like maps"; keywords include "heavy tails"
   - `atlas/catalog.json` and `assets/research-atlas-data.js`, entry `kesten-regimes` (also `atlas/entries/kesten-regimes.html`, `atlas/README.html`, `atlas/README.md`): summary "An established heavy-tail theorem meets a concrete affine experiment: see the mechanism first, then distinguish the exact comparison law from the reported Collatz-driven results."
   - `assets/kesten-goldie.js:24` and `:131`: table rows and the paragraph on the 7x+1 SSI, 5x+1 SSI and 3x+1 raw runs

   None of these states the repository's regime table (`results.md`: canonical 3x+1 SSI pinned; 3x+1 raw critical; 5x+1 and 7x+1 SSI intermittent; r=8 SSI and 5x+1 raw explosive). Proposed sentence for the shelf card and the plan purpose, for the owner to accept or edit:

   > The scanner classifies affine recursions with Collatz-type multipliers into pinned, critical, intermittent and explosive regimes; it places canonical 3x+1 in the pinned regime in the SSI gauge and on the critical line in the raw gauge, and its Kesten–Goldie exponents are checked on the heavy-tailed controls (7x+1 SSI: 0.343 predicted, 0.345 measured).

   The 5x+1 SSI control in `results.md` reads 2.764 predicted and 2.434 measured, so the sentence quotes the 7x+1 row. The earlier phrase may still be in the org profile README (`.github`), which this lane did not read.
9. **Hash targets that open a room at its top.** `#paper-table` (from `recaman/index.html:22`, `interactive/phase-slip.html:23`, `interactive/torus.html:25`, `map/index.html:38`) routes to the atlas room and `#pirate-chest` routes to the Pirate Chest room; neither has an element with that id, so the page opens at the top of the room. If a specific section is meant, name the target.

## Links (crawl result)

98 HTML files (qa/ and *preview* files skipped), 9,614 internal `href`/`src`/`poster` references.
- Missing files: 0.
- Anchors in non-home pages: 1 without a target (`atlas/section.html` `#pirate-chest`, fixed above).
- Home hash routes (`#atlas`, `#atlas?entry=…`, `#collatz`, `#towers`, `#home`, `#buried-…`, `#pirate-chest`, `#paper-table`): all resolve through the home router or its story panels. Every `?entry=` id used in links exists in the home data script.
- `sitemap.xml`: 88 URLs, all files present.
- GitHub links: every `github.com/EncapsulatorP/<name>` on the site names a repository in the org list, with matching case.

## Wording occurrences (report only, nothing edited)

Searched: "does not support", "doesn't support", "fails to" (also "fail to", "failed to"), "merely", "nothing more than", "no evidence". Found: 0 × "does not support", 0 × "doesn't support", 0 × "nothing more than", 0 × "no evidence", 8 × "merely", 3 × "fail(ed) to".

| Location | Sentence |
|---|---|
| `assets/kesten-goldie.js:115` | "Its stationary mean is infinite; no extra logarithmic factor follows merely from E[M] = 1." |
| `planning/roadmap.json:3788`, `assets/pirates-plan-data.js:2`, `planning/next-treasures-hunt.md:1365` | "The shared Dirichlet-beta object is explicit in existing code, not merely a name similarity." |
| `planning/README.md:25` | "…the current audit does not certify any cross-repository equivalence merely from a shared object or working code." |
| `atlas/recovery-notes.md:81` | "No spectral interpretation or analytic continuation is inferred merely from the name." |
| `atlas/shape-lab-sources.md:26` | "Scenic landmarks do not acquire new mathematical coordinates merely because their carrier changes shape." |
| `atlas/rendering-experiment.md:24` | "Do not send research reading histories or personal identifiers merely to compare the art direction." (privacy instruction) |
| `atlas/logistic-collapse-vanishing.md:49`, `atlas/proofs/logistic-collapse-vanishing.md:49` | "Independently rounded implementations may fail to preserve exact equality." (numerical remark) |
| `atlas/verify_stress_tests.py:148` | "Tower: the positive gap failed to decrease." (assertion message in a test script) |

Related, outside the requested list: `atlas/catalog.json` still has the earlier form of the seven sentences listed under "What the data says" (five use "does not establish"); the home data script already has the newer form. They return to the home page if the catalogue is rebuilt before it is updated.

## Not checked

- External links other than `github.com/EncapsulatorP/*` names (no HTTP requests were made).
- qa/ and *preview* files; `node_modules/`, `atlas/vendor/`.
- Anchors created only by scripts at run time on pages other than the home page; links inside JavaScript strings and Markdown files.
- Rendering in a browser; nothing was opened visually.
- Repository descriptions in the org (the org list supplied had name, visibility and last push only).
- The org profile README in `.github` and the READMEs of other repositories.
- Text inside images, SVG and PDF files; HTML where a phrase is split across elements.
- CI: not observed for this branch.

## Checks

- `npm run check:reader` before (pristine export of the base commit) and after: the same result both times, `FAIL AssertionError: The current atlas must retain all 46 entry pages.` (see decision 2). It needed `npm ci` first; `node_modules/` is git-ignored.
- `git diff --stat` for site files: `README.md | 2 +-`, `atlas/section.html | 2 +-`, `index.html | 4 ++--`.
