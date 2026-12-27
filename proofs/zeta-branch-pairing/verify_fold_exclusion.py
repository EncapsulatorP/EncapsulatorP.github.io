"""Exact rational checks for the written real no-fold theorem.

Does not verify the analytic series/trapezoid inequalities in a proof kernel.
"""
from fractions import Fraction as F
from math import factorial

def exp_lower(x, n):
    assert x > 0
    return sum((x**i / factorial(i) for i in range(n + 1)), F(0))

a, c, d = F(217, 500), F(11, 20), F(46, 125)
z0, lo, hi = F(18, 5), F(4527, 1000), F(452701, 100000)
e_lo = exp_lower(F(1), 7)
assert 1 / e_lo < d
assert exp_lower(F(7, 10), 5) > 2  # log 2 < 0.7
assert F(1,2) + F(1,3) > F(7,10)
assert F(3,4) - F(7,10) == F(1,20)
assert c**2 + d < 1
assert (z0-c)**2 + d < z0*e_lo
assert (F(2)-F(1,2))**2 + d < 2*e_lo
assert a*z0 > 1
p = lambda y: 2*y-a*(y*y+d)
assert 2-2*a*(z0-c) < 0
assert z0-c < lo < hi
assert p(lo) > 0 > p(hi)
upper = a*(hi**2+d)/exp_lower(a*(lo+c),12)
assert upper < 1
assert upper < F(999793, 1000000)
print("PASS: exact rational constant checks")
print("a0 =", a, "rational upper bound =", float(upper))
