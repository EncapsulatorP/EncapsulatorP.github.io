#!/usr/bin/env python3
"""Run with Python 3.10+. No packages or network required.

Exact integer tests cover finite blocks of the weight-one Sun–Wan sum
(https://arxiv.org/abs/math/0512012, equation 1.0). The scale series and
complex inverse tests use floating point. These checks are not proofs.
"""

import cmath
import math
from itertools import product


LOG2 = math.log(2)
D = math.log2(3)
C = 7 / 8


def parity_row(q, n):
    """Compute all z in [0,q) directly from the signed binomial sum."""
    sums = [0] * q
    choose = 1
    for k in range(n + 1):
        weight, z = divmod(k, q)  # weight = (k-z)/q
        sums[z] += (-choose if k & 1 else choose) * weight
        choose = choose * (n - k) // (k + 1)

    divisor = 1 << (n // (q // 2) - 3)  # n >= 2q throughout
    row = []
    for z, value in enumerate(sums):
        normalized, remainder = divmod(value, divisor)
        if remainder:
            raise ArithmeticError(f"Nonintegral M at {q=}, {n=}, {z=}")
        row.append(normalized % 2)
    return row


def check_blocks():
    counts = []
    tested = 0
    for r in range(1, 9):
        q = 1 << r
        half = q // 2
        for m in range(2, 6):
            odd = 0
            for u in range(q):
                row = parity_row(q, m * q + u)
                for z, actual in enumerate(row):
                    predicted = int(u >= half and (u & z) == z)
                    if actual != predicted:
                        raise AssertionError(f"Mask mismatch at {q=}, {m=}, {u=}, {z=}")
                odd += sum(row)
                tested += len(row)
            if odd != 2 * 3 ** (r - 1):
                raise AssertionError(f"Count mismatch at {q=}, {m=}")
        counts.append(odd)
        print(f"q={q:3}   odd per block={odd:5,}   tested m=2,3,4,5")
    print(f"Checked {tested:,} normalized coefficients in exact integers")
    return counts


def scale(s):
    """Meromorphic continuation of the odd-cell counting series."""
    return 2 / (cmath.exp(LOG2 * s) - 3)


def check_series(counts):
    for s in (2, 3, 2 + 1j, D + 0.1 - 0.35j):
        x = cmath.exp(-LOG2 * s)
        partial = sum(count * x**r for r, count in enumerate(counts, 1))
        tail = 2 * x * (3 * x) ** len(counts) / (1 - 3 * x)
        if not cmath.isclose(partial + tail, scale(s), abs_tol=1e-12, rel_tol=1e-12):
            raise AssertionError(f"Scale series mismatch at {s=}")


def W(z):
    """Translate the real pole from D to C."""
    return 2 / (3 * (cmath.exp(LOG2 * (z - C)) - 1))


def F(z):
    v = 1 / (1 + cmath.exp(W(z)))
    return v + v**2 + v**3


def branch(y, k):
    """Local inverse B_k of F for |y-C| <= 0.22 and nonzero integer k."""
    if k == 0 or abs(y - C) > 0.22 + 1e-14:
        raise ValueError("Outside the tested branch domain")
    # Solve P(1/2 + v) = y on |v| < 0.1 by fixed-point iteration.
    v = 0j
    for _ in range(25):
        v = (4 / 11) * (y - C - 2.5 * v**2 - v**3)
    a = cmath.log((0.5 - v) / (0.5 + v)) + 2j * math.pi * k
    return C + cmath.log(1 + 2 / (3 * a)) / LOG2


def encode(word):
    """Outer branch first. Applying F should remove the first symbol."""
    y = C
    for k in reversed(word):
        y = branch(y, k)
    return y


def check_dynamics():
    errors = []
    samples = [C] + [C + cmath.rect(r, math.tau * j / 32)
                     for r in (0.11, 0.22) for j in range(32)]
    for y in samples:
        for k in (-13, -3, -2, -1, 1, 2, 3, 13):
            z = branch(y, k)
            if abs(z - C) >= 0.187 / abs(k) or z.imag * k >= 0:
                raise AssertionError(f"Branch outside expected region at {y=}, {k=}")
            if not cmath.isclose(W(z), scale(D + z - C), rel_tol=1e-11):
                raise AssertionError(f"Pole translation mismatch at {z=}")
            errors.append(abs(F(z) - y))

    sheets = len(errors)
    for length in range(1, 5):
        words = product((-1, 1, 2), repeat=length)
        for word in words:
            errors.append(abs(F(encode(word)) - encode(word[1:])))
    for error in errors:
        if not error < 1e-10:
            raise AssertionError(f"One-step inverse error too large: {error}")
    print(f"Checked {sheets} sheet samples and {len(errors) - sheets} words")
    print(f"Maximum one-step inverse error = {max(errors):.3g}")


if __name__ == "__main__":
    check_series(check_blocks())
    check_dynamics()
    print("PASS: parity, counts, series with geometric tail, inverse sheets and words")
