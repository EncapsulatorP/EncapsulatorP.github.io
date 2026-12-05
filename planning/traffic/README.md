# Traffic ledger

Weekly record of GitHub traffic for the org's public repos, kept because GitHub
only retains 14 days.

- `daily.csv`: views and clones per repo per day (one row per repo and day).
- `snapshots.csv`: top referrers and most viewed paths at each snapshot date.
- `latest.md`: readable summary of the most recent snapshot.

Collected with `python3 tools/collect_traffic.py --repos <comma list>` using an
authenticated `gh`. No tracking script runs on the website; these figures cover
visits to the repositories on github.com, not page views of encapsulatorp.github.io.
