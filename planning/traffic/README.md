# Traffic ledger

Weekly record of GitHub traffic for the org's public repos, kept because GitHub
only retains 14 days.

- `daily.csv`: views and clones per repo per day (one row per repo and day).
- `snapshots.csv`: top referrers and most viewed paths at each snapshot date.
- `latest.md`: readable summary of the most recent snapshot.

Collected with `python3 tools/collect_traffic.py --repos <comma list>` using an
authenticated `gh`. No tracking script runs on the website; these figures cover
visits to the repositories on github.com, not page views of encapsulatorp.github.io.

Update, 28 December 2026: page views of encapsulatorp.com are now measured by
`assets/site-analytics.js`, loaded on 98 pages. The 29 pages with their own
Content Security Policy are not measured; see `planning/PARKED.md`. The sentence above about no
tracking script describes the site before that date.
