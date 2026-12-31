#!/usr/bin/env python3
"""Exact lag-window counts and a separate replay of the finite orbit sample.

Write S_i = x_i mod 2 for the standard map on positive integers. A round
reads (S_i, S_{i+lag}), using A for 1 and B for 0. The bias at depth n
equals J(0) - J(n), where J(t) is the number of 1s in S_t,...,S_{t+lag-1}.
One symbolic history is stationary exactly when 3 |bias| = n > 0.

Uniform integer starts and finite orbit windows are different populations.
For a fixed L-bit parity prefix, all admissible words are the binary words
without adjacent 1s. The first bit is fair. After a 0 the next bit is fair,
and after a 1 the next bit is forced to be 0. This is exact for starts
uniform modulo 2^L and hence for the natural density over positive starts.
To see it, process the word as tokens 0 and 10 (allow a trailing 1).
On the current arithmetic progression of odd stride, parity cuts out one
half. For chosen parity 0 the map x/2 restores odd stride. For 1, applying
3x+1 and the forced halving produces (3x+1)/2 with odd stride. Each token
therefore costs one fair bit including any trailing 1. The count of a word
modulo 2^L is 2^(number of 1s before its final bit).

For n=3, each three-step block has 0, 1, or 2 odd entries, so the freeze
indicator equals the XOR of the parity W_i of the two block weights.
The transition matrix on S is P = [[1/2,1/2],[1,0]]. Conditional on S_i,
Pr(W_i=1) is q = (3/4, 1/2). The joint masses for (W_0,S_2) are the
rows (1,2)/8 and (4,1)/8. Thus with u = P^(lag-2) q, the density is
5/8 - 3u[0]/8 + u[1]/8. Since q=(2/3,2/3)+(1/12,-1/6), P fixes the
first summand and multiplies the second by -1/2. See freeze_density().

Only the Python standard library is used. Run with python3 top_residues.py.
"""

from collections import Counter
from fractions import Fraction
from math import log2
from typing import NamedTuple


class Window(NamedTuple):
    seed: int
    lag: int
    depth: int
    before: int
    after: int
    x0: int
    xlag: int
    xn: int
    xend: int


def orbit(x, steps):
    """Return x_0 through x_steps inclusive, keeping the terminal cycle."""
    values = [x]
    for _ in range(steps):
        x = 3 * x + 1 if x & 1 else x // 2
        values.append(x)
    return values


def window(seed, lag=13, depth=3):
    xs = orbit(seed, lag + depth)
    bits = [x & 1 for x in xs[:-1]]
    before, after = sum(bits[:lag]), sum(bits[depth:])
    bias = sum(bits[i] - bits[i+lag] for i in range(depth))
    assert before - after == bias
    return Window(seed, lag, depth, before, after, seed, xs[lag], xs[depth], xs[-1])


def freeze_density(lag):
    """Uniform-start density at depth three, all lags >=3."""
    if lag < 3:
        raise ValueError("Non-overlapping triples require lag >= 3")
    return Fraction(11, 24) + Fraction(5 * (-1) ** (lag - 3), 24 * 2**lag)


def residue_table(lag, depth):
    """Count the joint law J(0), J(depth) modulo 2^(lag+depth) by DP."""
    if min(lag, depth) < 1:
        raise ValueError("Lag and depth must be positive")
    # At i=0 the fictitious preceding 0 generates a fresh fair bit.
    layer = Counter({(0, 0, 0): 1})
    for i in range(lag + depth):
        nxt = Counter()
        for (s, a, b), m in layer.items():
            # One forced 0 has weight two. A free bit has one way per value.
            nxt[0, a, b] += m * (1 + s)
            if not s:
                nxt[1, a + (i < lag), b + (i >= depth)] += m
        layer = nxt
    table = Counter()
    for (_, a, b), m in layer.items():
        table[a, b] += m
    assert sum(table.values()) == 2 ** (lag + depth)
    return table


def decode(lag, first, last):
    """Exact floor decoder from last/first, the ratio encoded by Hopf height."""
    scaled = (2 ** lag) * last
    j = 0
    while scaled >= first * 6 ** (j+1):
        j += 1
    return j


def offsets(length, ones):
    """Offsets b for 2^L*x_L = 6^J*x_0+b. All isolated-odd words."""
    def visit(i, left, prev_odd, b):
        if left == 0:
            yield b
            return
        if length-i < 2*left-1+int(prev_odd):
            return
        yield from visit(i+1, left, False, b)
        if not prev_odd:
            yield from visit(i+1, left-1, True, 6*b + 2**(i+1))
    yield from visit(0, ones, False, 0)


def check_first_alias():
    """Check the first unrestricted lag with two J values at the same height.

    The multiplicative error E=2^L*x_L/(6^J*x_0) is the product over odd
    states of 1+1/(3x_i). Any three-step block contributes at most 4/3.
    Two odds force OEO with x_i>=3 and x_{i+2}>=5, giving at most 32/27.
    Thus through L=18, E <= (4/3)^6 < 6 and the floor decoder is exact.
    Seed 1 at L=19 breaks that decoder.

    For 19..23, any alias needs E>=6 on the smaller-J side. That side
    must visit 1 before L because otherwise E <= (10/9)^12 < 6. Enumerate
    the complete backward tree of 1 through L-1 to find all such candidates.
    Since E <= (4/3)^8 < 36 they can only collide with J+1. Given the
    first ratio r, every larger-J candidate satisfies
             y_0 (2^L*r - 6^(J+1)) = b
    for an enumerated positive offset b. Test all integral candidates
    on the actual orbit. This excludes arbitrarily large starting integers
    as well as small seeds. These finite checks use exact integers.
    """
    assert Fraction(4,3)**6 < 6 < Fraction(4,3)**7
    assert Fraction(4,3)**8 < 36 and Fraction(10,9)**17 < 6
    assert decode(19, 1, 4) == 8 and window(1, 19).before == 7
    pool = {1}
    found = set()
    for lag in range(2, 24):
        pool = pool | {2*x for x in pool} | {(x-1)//3 for x in pool if x % 6 == 4}
        if lag < 19:
            continue
        for x in sorted(pool):
            w = window(x, lag)
            higher = w.before + 1
            den = (2 ** lag) * w.xlag - 6 ** higher * x
            if den <= 0:
                continue
            for b in offsets(lag, higher):
                y, rem = divmod(b*x, den)
                if rem:
                    continue
                candidate = window(y, lag)
                if candidate.before == higher and candidate.xlag*x == w.xlag*y:
                    found.add((lag, x, y))
    assert (23, 3, 39) in found and min(row[0] for row in found) == 23
    return sorted(found)


def direct_check():
    """Enumerate all starting residues without using the transition matrix."""
    table = Counter()
    rare = []
    for seed in range(1, 2**16 + 1):
        w = window(seed)
        assert decode(13, w.x0, w.xlag) == w.before
        assert decode(13, w.xn, w.xend) == w.after
        table[w.before, w.after] += 1
        if (w.before, w.after) == (5, 7):
            rare.append(seed)
    assert table == residue_table(13, 3)
    # 5->7 forces 000 followed by 1010101010101. With x0=8y,
    # the next seven odd positions every two steps require y=-1 mod 128.
    # Indeed ((3y+1)/2)+1=3(y+1)/2 on odd y.
    assert rare == list(range(1016, 2**16, 1024))
    assert [table[5, i] for i in range(3, 8)] == [1120, 7360, 11872, 2880, 64]
    assert summary(table, 3, 5) == (65536, 30039, 23296, 10240)
    return table


def sample_tables(lag=13, max_seed=1024, steps=64):
    """Mirror 2..N, 0..64, with both complete windows above the cycle."""
    depths = [0] + list(range(3, 25, 3))
    tables = {d: Counter() for d in depths}
    for seed in range(2, max_seed + 1):
        xs = orbit(seed, steps)
        cumulative = [0]
        for x in xs:
            cumulative.append(cumulative[-1] + (x & 1))
        js = [cumulative[t+lag] - cumulative[t] for t in range(len(xs) - lag)]
        for depth, table in tables.items():
            for t in range(len(js) - depth):
                if xs[t + depth + lag] > 4:
                    # {1,2,3,4} is not forward invariant (3 maps to 10).
                    # Require the first delayed endpoint independently too.
                    if xs[t + lag] > 4:
                        table[js[t], js[t+depth]] += 1
    return tables


def summary(table, depth, rim):
    """Return total, freezes, initial ring total, and freezes in that ring."""
    def count(matches):
        return sum(m for (a, b), m in table.items() if matches(a, b))
    def frozen(a, b):
        return depth > 0 and 3 * abs(a-b) == depth
    return (sum(table.values()), count(frozen), count(lambda a, b: a == rim),
            count(lambda a, b: a == rim and frozen(a, b)))


def examples():
    # Initial J=5 can lead to every final class 3..7. Seed 87 freezes
    # while neither window belongs to J=5. Last four cases give both
    # directions at the sharp lag-13 horizons for initial J=5 or unrestricted.
    for seed, depth, before, after in [
        (115, 3, 5, 3), (19, 3, 5, 4), (9, 3, 5, 5), (73, 3, 5, 6),
        (1016, 3, 5, 7), (87, 3, 4, 3),
        (46025, 15, 5, 0), (73728, 15, 0, 5),
        (2078079, 21, 7, 0), (7372800, 21, 0, 7)
    ]:
        w = window(seed, 13, depth)
        assert (w.before, w.after) == (before, after)
        assert min(w.xlag, w.xend) > 4
        yield w


def main():
    if not __debug__:
        raise SystemExit("Run without -O to keep assertions enabled.")
    exact = direct_check()
    print("All 65,536 starting residues verified directly against the recurrence.")
    print("Unrestricted normalized-height aliases (lag, start, other start) through 23", check_first_alias())
    print("Depth 3, uniform starting residues. Initial ring nearest the equator.")
    print("lag  ring  ring share    freeze share   freeze given ring")
    for lag in [3, 4, 5, 6, 8, 12, 13, 14, 19, 31]:
        ring = round(lag / (1 + log2(3)))
        total, hits, band, sub = summary(residue_table(lag, 3), 3, ring)
        assert Fraction(hits, total) == freeze_density(lag)
        print(f"{lag:>3}  {ring:>4}  {str(Fraction(band,total)):>10}  "
              f"{str(Fraction(hits,total)):>15}  {Fraction(sub,band)}")
    samples = sample_tables()
    total, _, band, _ = summary(samples[0], 0, 5)
    assert round(100 * band / total, 1) == 42.5
    print(f"\nOriginal single-window sample J=5, {band}/{total}.")
    print("Lag 13, depth 3. Initial J=5, final J=3,4,5,6,7.")
    print("Uniform residues", [exact[5, i] for i in range(3, 8)])
    print("Orbit windows   ", [samples[3][5, i] for i in range(3, 8)])
    print("\nLag 13. Exact densities and finite sample counts use distinct populations.")
    print("depth   exact freeze   exact given J=5   sample freeze   sample given J=5")
    for n in range(3, 25, 3):
        total, hits, band, sub = summary(residue_table(13, n), n, 5)
        t, h, b, s = summary(samples[n], n, 5)
        print(f"{n:>5}  {str(Fraction(hits,total)):>15}  {str(Fraction(sub,band)):>16}"
              f"  {str(h)+'/'+str(t):>14}  {s}/{b}")
        if n == 21:
            assert Fraction(hits, total) == Fraction(513, 2**28)
        if n == 15:
            assert Fraction(sub, band) == Fraction(35, 212992)
        if n == 24:
            assert hits == 0
    print("\nWitnesses. Here xlag=x13 and xend=x(n+13).")
    for w in examples():
        print(w)


if __name__ == "__main__":
    main()
