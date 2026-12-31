#!/usr/bin/env python3
"""Independent integer checks for the lag/depth doubling law. Python 3.9+.

    python3 challenge.py         # concise summary, no files written
    python3 challenge.py --csv   # every tested progression, one row per block

Iterate both orbits directly through 1. Use exact ratios for the two
normalized heights at a common positive scale. The only closed-form
predictions tested are for complete blocks with odd stride.
"""
import argparse
import csv
import sys
from collections import defaultdict
from fractions import Fraction
from typing import NamedTuple


def J(n):
    """Evaluate from the characteristic roots, independently of the recurrence."""
    return (2 ** (n + 1) + (-1) ** n) // 3


def orbit(x, n):
    values = [x]
    for _ in range(n):
        x = 3 * x + 1 if x & 1 else x // 2
        values.append(x)
    return values, bytes(y & 1 for y in values)


def require(test, context):
    if not test:
        raise AssertionError(context)


class Row(NamedTuple):
    lag: int
    depth: int
    start: int
    stride: int
    size: int
    base: int
    excess: int
    heights: int
    same_word: int
    changed: int
    fraction: str
    first_excess: int


def blocks(n, start, stride, lags):
    """Reuse direct orbit evaluations across lags of equal total length."""
    size = 1 << n
    shape = [(t, n - t, 1 << (n - t)) for t in sorted(lags)]
    counters = {t: [0] * 6 for t in lags}
    for x in range(start, start + stride * size, stride):
        u, p = orbit(x, n)
        v, q = orbit(2 * x, n)
        for t, d, power in shape:
            matched = u[0] * v[t] == v[0] * u[t] and u[d] * v[n] == v[d] * u[n]
            # Equality of the two columns is equality of the ordered pairs.
            early, late = p[:d], p[t:n]
            early2, late2 = q[:d], q[t:n]
            same = early == early2 and late == late2

            base = not (p[t - 1] or p[d - 1] or p[n - 1])
            extra = not p[t - 1] and p[d - 1] == 1 and u[d - 1] == u[n - 1]
            all_even = not any(early) and not any(p[t - 1:n])
            divides = x % power == 0 and u[t - 1] % (power * 2) == 0
            if matched != (base or extra) or (base and extra):
                raise AssertionError(("heights", t, d, x, u, v))
            if same != all_even or same != divides or (same and not base):
                raise AssertionError(("word", t, d, x, u, v))
            if matched and sum(early) - sum(late) != sum(early2) - sum(late2):
                raise AssertionError(("induced score", t, d, x, u, v))

            c = counters[t]
            c[0] += base
            c[1] += extra
            c[2] += matched
            c[3] += same
            c[4] += matched and not same
            if extra and x >= 1 << (n - 1):
                raise AssertionError(("extra outside half block", t, d, x))
            if extra and not c[5]:
                c[5] = x

    for t, d, _ in shape:
        base, excess, heights, same, changed, first = counters[t]
        case = (t, d, start, stride)
        require(heights == base + excess == same + changed, case)
        predicted = J(min(t, d)) ** 2 * J(abs(t - d)), J(max(t - d, 0))
        if stride & 1:
            require((base, same) == predicted, ("counts", case, counters[t], predicted))
            rule = (d == 3 and t >= 3) or (t == 3 and d == 4)
            require((base == 25 * same) == rule, ("classification", case))
            require((heights == 25 * same) == (rule and excess == 0), ("finite fraction", case))
            if start >= 1 << (t+d-1):
                require(excess == 0, ("large starts", case))
        else:
            require((base, same) != predicted, ("even-stride control", case))
        ratio = str(Fraction(changed, heights)) if heights else "undefined"
        yield Row(t, d, start, stride, size, base, excess, heights, same, changed, ratio, first)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--csv", action="store_true", help="emit exact block counts")
    args = parser.parse_args()
    groups = defaultdict(set)
    for n in range(2, 18):
        groups[n, 1, 1].update(range(1, n))
    for d in range(1, 6):
        groups[13 + d, 1, 1].add(13)
    for d in (2, 4):
        groups[3 + d, 1 + (1 << (3 + d)), 1].add(3)
    # Include the first start at the half-block threshold.
    for t, d, b in [(3, 1, 1), (3, 2, 1), (3, 4, 1), (3, 2, 3), (3, 4, 5),
                    (6, 5, 7), (5, 6, 11), (7, 7, 13), (13, 3, 17)]:
        groups[t + d, 1 << (t+d-1), b].add(t)
    groups[16, 1, 2].add(13)  # all odd starts, hence no unchanged word
    rows = [r for (n, a, b), lags in groups.items() for r in blocks(n, a, b, lags)]
    index = {(r.lag, r.depth, r.start, r.stride): r for r in rows}
    for key, expected in [((3, 2, 1, 1), (9, 1, 1, 2)), ((3, 2, 16, 1), (9, 0, 1, 0)),
                          ((3, 4, 1, 1), (25, 2, 1, 1)), ((3, 4, 64, 1), (25, 0, 1, 0)),
                          ((13, 3, 1, 1), (17075, 0, 683, 0))]:
        r = index[key]
        require((r.base, r.excess, r.same_word, r.first_excess) == expected, (r, expected))

    if args.csv:
        writer = csv.writer(sys.stdout, lineterminator="\n")
        writer.writerow(Row._fields)
        writer.writerows(rows)
        return
    print(f"{len(rows)} blocks, {sum(r.size for r in rows):,} doubled comparisons, "
          "all positive lag + depth <= 17 and targeted controls")
    print("lag depth start stride   base extra heights same changed fraction first_extra")
    for r in rows:
        if (r.lag == 13 or (r.lag == 3 and r.depth in (2, 3, 4))) and r.stride <= 2:
            print(f"{r.lag:3} {r.depth:5} {r.start:5} {r.stride:6} {r.base:6} "
                  f"{r.excess:5} {r.heights:7} {r.same_word:4} {r.changed:7} "
                  f"{r.fraction:>8} {r.first_excess or '-':>11}")
    print("PASS: exact finite checks. The final even-stride control must break the count law.")


if __name__ == "__main__":
    main()
