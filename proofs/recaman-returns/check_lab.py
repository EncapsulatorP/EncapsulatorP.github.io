#!/usr/bin/env python3
"""Check the offline lab against both replays. Usage: check_lab.py PAGE.html RESULTS_DIR"""
import argparse
import base64
import csv
import hashlib
import json
import re
from pathlib import Path

# The ordered conclusion of Recaman.five_from_one_prefix, independent of the CSVs.
HITS = [
    (394178473629476, 9168),
    (394178473630204, 8076),
    (394178473633594, 2991),
    (394178473633908, 2520),
    (394178473633984, 2406),
]


def require(ok, message):
    if not ok:
        raise ValueError(message)


def check(page, results):
    def rows(name):
        with (results / name).open(encoding="utf-8", newline="") as fp:
            reader = csv.reader(fp)
            next(reader, None)
            return [list(map(int, row)) for row in reader]

    source = page.read_text(encoding="utf-8")
    scripts = re.findall(r"<script>(.*?)</script>", source, re.S)
    require(len(scripts) == 1, "Expected one offline script")
    digest = base64.b64encode(hashlib.sha256(scripts[0].encode()).digest()).decode()
    require(f"script-src 'sha256-{digest}'" in source, "Update the inline script hash in the CSP")
    payload = re.findall(r"\bdata\s*=\s*(\{.*?\})\s*,\s*legs\s*=", source, re.S)
    require(len(payload) == 1, "Expected one embedded data object")
    data = json.loads(payload[0])
    prefix = rows("prefix.csv")
    barriers = rows("barriers.csv")
    require(len(prefix) == len(barriers) == 5, "Expected five forecasts and five barrier rows")
    require(data["legs"] == prefix, "The displayed forecasts differ from prefix.csv")
    require(data["why"] == barriers, "The displayed counts differ from barriers.csv")
    require(data["csv"].splitlines() == (results / "prefix.csv").read_text(encoding="utf-8").splitlines(),
            "The download differs from prefix.csv")
    for name in ("hits.csv", "small.csv"):
        hits = [(n, b) for n, b in rows(name) if n > 10**14]
        require(hits == HITS, f"{name} disagrees with the five first hits in Lean")

    s, h = 394178473627800, 11682
    for i, (e, b) in enumerate(HITS):
        _, _, _, k, *_ = prefix[i]
        x = h + s - 3
        expected = [s, h, b, k, h + 2*s + 2, x, x - k, 1, 1, 1, 1, 1, e]
        require(prefix[i] == expected, f"Leg {i+1} has a wrong guard, interval or endpoint")
        require(k >= 0 and b == h - 9 - 3*k and e == s + 6 + 2*k,
                f"Leg {i+1} violates the restart equations")
        require(3*e + 2*b == 1182535420906764, f"Leg {i+1} violates the time law")
        row = barriers[i]
        require(row[0] == b and row[6] == 1 and sum(row[2:7]) == row[1],
                f"Wrong target, hit count or obstruction total on leg {i+1}")
        s, h = e, b

    # When present, check the current formal statement as well as the fixed fixture.
    for name in ("lean/Five.lean", "RecamanReturns.lean"):
        path = results.parent / name
        if path.is_file():
            text = path.read_text(encoding="utf-8")
            statement = text.partition("theorem five_from_one_prefix")[2].partition(":= by")[0]
            matches = re.findall(r"FirstHit\s+canon\s+(\d+)\s+(\d+)", statement)
            require([(int(n), int(b)) for n, b in matches] == HITS, f"Unexpected conclusion in {name}")


if __name__ == "__main__":
    args = argparse.ArgumentParser(description=__doc__)
    args.add_argument("page", type=Path)
    args.add_argument("results", type=Path)
    ns = args.parse_args()
    try:
        check(ns.page, ns.results)
    except (OSError, ValueError, KeyError, TypeError, csv.Error) as exc:
        args.error(str(exc))
    print("PASS — five ordered hits, frozen guards, time law, obstruction counts and CSV export")
