#!/usr/bin/env python3
"""Collect GitHub traffic for the org's PUBLIC repos into an append-only ledger.

Uses the authenticated `gh` CLI (traffic needs push access). GitHub keeps only
14 days of traffic, so run at least weekly. Re-running on the same day is safe:
daily rows are keyed by (repo, day) and newer values replace older partial ones;
referrer and path snapshots are kept per snapshot date (a same-day re-run
replaces only what it re-collected; other repos and earlier dates are never touched).

Usage: python3 tools/collect_traffic.py [--org EncapsulatorP] [--out planning/traffic] [--repos a,b,c]

Without --repos it lists the org's public repos; with --repos it reads just those
(private ones are skipped).
"""
import argparse, csv, datetime, json, os, subprocess, sys

def gh(path):
    r = subprocess.run(["gh", "api", path, "--paginate", "--slurp"], capture_output=True, text=True)
    if r.returncode != 0:
        print(f"skip {path}: {r.stderr.strip()[:120]}", file=sys.stderr)
        return None
    pages = json.loads(r.stdout)
    if len(pages) == 1:
        return pages[0]
    if all(isinstance(p, list) for p in pages):
        return [x for p in pages for x in p]
    return pages[0]

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--org", default="EncapsulatorP")
    ap.add_argument("--out", default="planning/traffic")
    ap.add_argument("--repos", default="")
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    today = datetime.date.today().isoformat()
    if a.repos:
        repos = [r for r in (gh(f"repos/{a.org}/{n}") for n in a.repos.split(",")) if r and not r["private"]]
    else:
        repos = [r for r in (gh(f"orgs/{a.org}/repos?per_page=100&type=public") or []) if not r["private"]]

    daily_path = os.path.join(a.out, "daily.csv")
    daily = {}
    if os.path.exists(daily_path):
        for row in csv.DictReader(open(daily_path)):
            daily[(row["repo"], row["day"])] = row
    snap_rows, summary, refreshed = [], [], set()
    for r in sorted(repos, key=lambda x: x["name"].lower()):
        n = r["name"]
        views = gh(f"repos/{a.org}/{n}/traffic/views")
        clones = gh(f"repos/{a.org}/{n}/traffic/clones")
        days = {}
        for v in (views or {}).get("views", []):
            days.setdefault(v["timestamp"][:10], {}).update(views=v["count"], view_uniques=v["uniques"])
        for c in (clones or {}).get("clones", []):
            days.setdefault(c["timestamp"][:10], {}).update(clones=c["count"], clone_uniques=c["uniques"])
        for d, vals in days.items():
            # start from what the ledger already holds, so a failed request
            # never overwrites recorded numbers with zeros
            row = {"repo": n, "day": d, "views": 0, "view_uniques": 0, "clones": 0, "clone_uniques": 0}
            row.update(daily.get((n, d), {}))
            row.update(vals)
            daily[(n, d)] = {k: str(v) for k, v in row.items()}
        for kind, key, ep in (("referrer", "referrer", "referrers"), ("path", "path", "paths")):
            got = gh(f"repos/{a.org}/{n}/traffic/popular/{ep}")
            if got is None:
                continue
            refreshed.add((n, kind))
            for x in got:
                snap_rows.append([today, n, kind, x[key], x["count"], x["uniques"]])
        views, clones = views or {}, clones or {}
        summary.append([n, views.get("count", 0), views.get("uniques", 0), clones.get("count", 0),
                        clones.get("uniques", 0), r["stargazers_count"], r["forks_count"]])

    cols = ["repo", "day", "views", "view_uniques", "clones", "clone_uniques"]
    with open(daily_path, "w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=cols); w.writeheader()
        for k in sorted(daily): w.writerow(daily[k])
    sp = os.path.join(a.out, "snapshots.csv")
    kept = []
    if os.path.exists(sp):
        kept = [r for r in list(csv.reader(open(sp)))[1:]
                if r and not (r[0] == today and (r[1], r[2]) in refreshed)]
    with open(sp, "w", newline="") as f:
        w = csv.writer(f)
        w.writerow(["snapshot", "repo", "kind", "key", "count", "uniques"])
        w.writerows(kept); w.writerows(snap_rows)
    summary.sort(key=lambda s: -s[1])
    with open(os.path.join(a.out, "latest.md"), "w") as f:
        f.write(f"# Traffic, last 14 days (snapshot {today})\n\nPublic repos of {a.org}. Source: GitHub traffic API.\n\n")
        f.write("| Repo | Views | Unique visitors | Clones | Unique cloners | Stars | Forks |\n|---|---:|---:|---:|---:|---:|---:|\n")
        for s in summary: f.write("| " + " | ".join(str(x) for x in s) + " |\n")
        f.write("\n## Referrers\n\n| Repo | Referrer | Views | Unique |\n|---|---|---:|---:|\n")
        for s in snap_rows:
            if s[2] == "referrer": f.write(f"| {s[1]} | {s[3]} | {s[4]} | {s[5]} |\n")
        f.write("\n## Most viewed paths\n\n| Repo | Path | Views | Unique |\n|---|---|---:|---:|\n")
        for s in snap_rows:
            if s[2] == "path": f.write(f"| {s[1]} | `{s[3]}` | {s[4]} | {s[5]} |\n")
    print(f"{len(repos)} repos, {len(daily)} daily rows, {len(snap_rows)} snapshot rows")

if __name__ == "__main__":
    main()
