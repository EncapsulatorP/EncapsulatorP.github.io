#!/usr/bin/env python3
"""Recreate the pivot data using exact rational brackets. Run with Python 3.

The Lean files prove the trapping and monotonicity facts used to isolate roots.
Here each reported digit is checked at both endpoints of its own bracket.
A null miss records a pass through bit 128. Infinite survival uses Lean.
"""
from fractions import Fraction as Q
import json

DEPTH = 128
PLACES = 32
HALF = Q(1, 2)


def row(r):
    return (5 * r - 8) / 12


def residual(r, x):
    y = x
    for _ in range(3):
        y = r * y * (1 - y)
    return y - x


def isolate(g, lo, hi):
    """Enclose a zero of the continuous residual between opposite signs."""
    if not (lo < hi and g(lo) > 0 > g(hi)):
        raise ArithmeticError("invalid starting bracket")
    for _ in range(DEPTH + 64):
        mid = (lo + hi) / 2
        sign = g(mid)
        if sign == 0:
            return mid, mid
        if sign > 0:
            lo = mid
        else:
            hi = mid
    return lo, hi


def prefix(bounds, scale):
    """Integer part after rescaling, with no rounding or midpoint guessing."""
    lo, hi = bounds
    low, high = (lo * scale) // 1, (hi * scale) // 1
    if lo > hi or low != high:
        raise ArithmeticError("refine bracket before printing digits")
    return low


def decimal(bounds, places=PLACES):
    scale = 10**places
    whole, rest = divmod(prefix(bounds, scale), scale)
    suffix = "" if bounds[0] == bounds[1] and (bounds[0] * scale) % 1 == 0 else "…"
    return f"{whole}.{rest:0{places}d}{suffix}"


def bits(bounds):
    if not 0 <= bounds[0] <= bounds[1] < 1:
        raise ArithmeticError("coordinate outside [0, 1)")
    return f"{prefix(bounds, 1 << DEPTH):0{DEPTH}b}"


def record(key, label, rb, xb, places=PLACES, shift=Q(0)):
    ab = tuple(row(r) - shift for r in rb)
    a, x = bits(ab), bits(xb)
    miss = next((k for k, pair in enumerate(zip(a, x), 1) if pair == ("0", "1")), None)
    return dict(id=key, label=label, r=decimal(rb, places),
                x="0.5" if xb == (HALF, HALF) else decimal(xb), a=decimal(ab),
                aBits=a, xBits=x, miss=miss)


def fixed(key, label, r, places):
    xb = isolate(lambda x: residual(r, x), Q("0.49"), Q("0.51"))
    return record(key, label, (r, r), xb, places)


def records():
    yield fixed("left", "Original left", Q(383, 100), 4)
    yield fixed("right", "Original right", Q(1533, 400), 4)
    phase = lambda r: row(r) - Q(55, 128)
    matched = isolate(lambda r: residual(r, phase(r)), Q("3.83177087217"), Q("3.83177087218"))
    yield record("matched", "Matched tails", matched, tuple(map(phase, matched)))
    center = isolate(lambda r: residual(r, HALF), Q("3.83187405528"), Q("3.83187405529"))
    yield record("center", "Superstable centre", center, (HALF, HALF))
    previous = None
    for places in range(4, 29):
        scale = 10**places
        cut = Q(prefix(matched, scale), scale)
        if cut >= matched[0]:
            raise ArithmeticError("truncation must be strictly below matched root")
        if cut != previous:
            yield fixed(f"cut{places}", f"Truncated to {places} places", cut, places)
        previous = cut


    for power in (14, 19, 24, 32, 48, 64, 91, 96, 116, 128):
        yield record(f"shift{power}", f"Row minus 2^(-{power})", matched,
                     tuple(map(phase, matched)), shift=Q(1, 2**power))


if __name__ == "__main__":
    print(json.dumps(list(records()), ensure_ascii=False, indent=2))
