"""Check the six-step prime flight table using exact integer arithmetic."""
import csv
from math import isqrt
from pathlib import Path


def prime(n):
    return n >= 2 and all(n % d for d in range(2, isqrt(n) + 1))


def fly(n):
    tape = ""
    for _ in range(6):
        tape += str(n % 2)
        n = (3*n + 1) // 2 if n % 2 else n // 2
    return tape, n


def check():
    seen = set()
    with Path(__file__).with_name("PrimeTapes.csv").open() as f:
        for i, row in enumerate(csv.reader(f)):
            if i == 0:
                continue
            a, t, p, bits, odd, end0, slope, result = map(int, row)
            seed = 751 + 43890*a
            if not (a == i - 1 and 0 <= t <= 8 and p == seed + 43890*32*t
                    and prime(p) and p < 12_000_000
                    and all(not prime(seed + 43890*32*s) for s in range(t))
                    and fly(seed) == (str(bits), end0)
                    and fly(p) == (str(bits), result)
                    and odd == str(bits).count("1") and bits not in seen
                    and slope == 21945*3**odd and result == end0 + slope*t):
                raise ValueError(row)
            seen.add(bits)
    if len(seen) != 32:
        raise ValueError("Incomplete table")
    print("All 32 six-step prime tapes verified.")


if __name__ == "__main__":
    check()
