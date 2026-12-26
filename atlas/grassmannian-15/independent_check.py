# Independent checks of the Grassmannian-15 claims. Reads only the page's embedded JSON as data.
import json, re, sys
from fractions import Fraction as F
from math import gcd
from itertools import combinations
html = open(sys.argv[1], encoding='utf-8').read()
D = json.loads(re.search(r'<script id="study" type="application/json">(.*?)</script>', html, re.S).group(1))
G = D['golay']

# ---- A. the five-cell automaton ----
def shift(x):  # cell i -> i+1 on 5 cells, bit i = cell i
    return ((x << 1) | (x >> 4)) & 31
def inv(x): return ((x >> 1) | ((x & 1) << 4)) & 31
M = lambda x: x ^ shift(x) ^ inv(x)          # Rule 150
N = lambda x: shift(x) ^ inv(x)              # Rule 90
H = [x for x in range(32) if bin(x).count('1') % 2 == 0]
assert len(H) == 16 and all(M(x) in H and shift(x) in H for x in H)
g = lambda x: shift(M(x)); g90 = lambda x: shift(N(x))
def order_orbits(f, pts):
    seen, orbs = set(), []
    for p in pts:
        if p in seen: continue
        o = [p]; q = f(p)
        while q != p: o.append(q); q = f(q)
        seen |= set(o); orbs.append(o)
    return orbs
nz = [x for x in H if x]
assert sorted(map(len, order_orbits(g, nz))) == [15]
assert sorted(map(len, order_orbits(M, nz))) == [3] * 5
assert sorted(map(len, order_orbits(shift, nz))) == [5] * 3
assert all(N(x) == M(M(x)) for x in H)
def power(f, k):
    def h(x):
        for _ in range(k): x = f(x)
        return x
    return h
assert all(g90(x) == power(g, 11)(x) for x in H)
assert all(power(g, 6)(x) == shift(x) and power(g, 10)(x) == M(x) for x in H)
# four cells: Rule 90 squares to zero
s4 = lambda x: ((x << 1) | (x >> 3)) & 15; i4 = lambda x: ((x >> 1) | ((x & 1) << 3)) & 15
assert all((lambda y: s4(y) ^ i4(y))(s4(x) ^ i4(x)) == 0 for x in range(16))
# the 24-point permutation rebuilt from the automaton matches the published one
states = G['states']; assert sorted(states) == H
Morb = [frozenset(o) for o in order_orbits(M, nz)]; Sorb = [frozenset(o) for o in order_orbits(shift, nz)]
pubM = [frozenset(o) for o in G['quotient_orbits'][:5]]; pubS = [frozenset(o) for o in G['quotient_orbits'][5:]]
assert set(pubM) == set(Morb) and set(pubS) == set(Sorb)
perm = G['permutation']
for i, x in enumerate(states): assert states[perm[i]] == g(x)
for k, o in enumerate(pubM): assert pubM[perm[16 + k] - 16] == frozenset(g(x) for x in o)
for k, o in enumerate(pubS): assert pubS[perm[21 + k] - 21] == frozenset(g(x) for x in o)
cyc = sorted(len(o) for o in order_orbits(lambda i: perm[i], range(24)))
assert cyc == [1, 3, 5, 15]

# ---- B. the code ----
gens = [int(h, 16) for h in G['generator_hex']]
code = {0}
for v in gens: code |= {c ^ v for c in code}
assert len(code) == 4096
wt = {}
for c in code: wt[bin(c).count('1')] = wt.get(bin(c).count('1'), 0) + 1
assert wt == {0: 1, 8: 759, 12: 2576, 16: 759, 24: 1}
# self-dual and doubly even
assert all(bin(a & b).count('1') % 2 == 0 for a in gens for b in gens)
def act(p, c):
    out = 0
    for i in range(24):
        if c >> i & 1: out |= 1 << p[i]
    return out
kept = sum(act(perm, c) in code for c in code); assert kept == 4096
p11 = list(range(24))
for _ in range(11): p11 = [perm[i] for i in p11]
assert all(act(p11, c) in code for c in code)
sw = {16: 17, 17: 16}; conj = [sw.get(perm[sw.get(i, i)], perm[sw.get(i, i)]) for i in range(24)]
neg = sum(act(conj, c) in code for c in code)
fixed_words = sum(act(perm, c) == c for c in code)
octads = [c for c in code if bin(c).count('1') == 8]
fixed_oct = sum(act(perm, c) == c for c in octads)
print('A/B: automaton and code checks pass · kept', kept, '· control kept', neg, '· fixed words', fixed_words, '· fixed octads', fixed_oct)
assert neg == G['negative_retained'] == 1024 and fixed_words == 4 and fixed_oct == 1
# uniqueness up to equivalence is classical: a binary [24,12,8] code is the extended Golay code (Pless 1968).

# minimal polynomials on H: x^4+x+1 for g, x^4+x^3+1 for g^11
def polyval(f, coeffs, x):  # sum over set bits k of f^k(x)
    acc = 0
    for k in coeffs: acc ^= power(f, k)(x)
    return acc
assert all(polyval(g, [4, 1, 0], x) == 0 for x in H) and all(polyval(g90, [4, 3, 0], x) == 0 for x in H)
assert not all(polyval(g90, [4, 1, 0], x) == 0 for x in H)

# ---- C. eta product ----
NQ = 101
def mul(a, b):
    out = [0] * NQ
    for i, x in enumerate(a):
        if x:
            for j, y in enumerate(b):
                if i + j >= NQ: break
                out[i + j] += x * y
    return out
prod_ = [1] + [0] * (NQ - 1)
for d in (1, 3, 5, 15):
    for n in range(1, NQ):
        if n * d >= NQ: break
        f = [0] * NQ; f[0] = 1; f[n * d] = -1; prod_ = mul(prod_, f)
eta = prod_[:100]            # coefficient of q^(k+1) is eta[k] after the shift by q
assert eta == G['eta'], 'eta coefficients'
# Hecke multiplicativity and the known a_p of the elliptic curve 15a
a = [0] + eta
assert [a[p] for p in (2, 3, 5, 7, 11, 13, 17, 19, 23, 29)] == [-1, -1, 1, 0, -4, -2, 2, 4, 0, -2]
assert all(a[m * n] == a[m] * a[n] for m in range(1, 11) for n in range(1, 11) if gcd(m, n) == 1 and m * n <= 100)
# symmetric trace = 1/prod
invp = [0] * NQ; invp[0] = 1
for n in range(1, NQ): invp[n] = -sum(prod_[k] * invp[n - k] for k in range(1, n + 1))
assert invp[:100] == D['modular']['symmetric_trace']
print('C: eta product equals the published list, is multiplicative, and matches a_p of 15a; trace series matches')

# ---- D. flights ----
u = [-3, -1, 1, 3]
def symbol(z):
    s = sum(z); v = [4 * x - s for x in z]
    w = [u[i] * v[j] - u[j] * v[i] for i, j in combinations(range(4), 2)]
    d = 0
    for x in w: d = gcd(d, x)
    return ''.join(str(abs(x // d) % 2) for x in w) if d else None
def factor(x):
    out = {}; p = 2
    while p * p <= x:
        while x % p == 0: out[p] = out.get(p, 0) + 1; x //= p
        p += 1 if p == 2 else 2
    if x > 1: out[x] = out.get(x, 0) + 1
    return out
names = {'110011': 'A', '011110': 'B', '101101': 'C'}
def cover(m):
    xs = [(m * 2 ** k - 1) // 3 for k in (1, 3, 5, 7)]
    assert all((m * 2 ** k - 1) % 3 == 0 for k in (1, 3, 5, 7))
    fs = [factor(x) for x in xs]; out = set(); detail = {}
    for p in set().union(*fs):
        z = [f.get(p, 0) for f in fs]; s = symbol(z); assert s in names, (m, p, z, s)
        out.add(names[s]); detail[p] = names[s]
    return ''.join(sorted(out)), detail
c137, d137 = cover(137)
assert c137 == 'ABC' and d137 == {5: 'A', 7: 'B', 3: 'C', 13: 'C', 73: 'C', 167: 'C', 487: 'C'}, d137
tally = {}
LIMIT = int(sys.argv[2]) if len(sys.argv) > 2 else 100000
for t in range(LIMIT):
    k = cover(6 * t + 5)[0]; tally[k] = tally.get(k, 0) + 1
print('D: seed 137 planes', d137, '· tally over', LIMIT, 'seeds', tally)
if LIMIT == 100000: assert tally == D['flights']['hits'], tally
law = {3: (F(1, 20), F(7, 60)), 5: (F(29297, 122070), F(25, 24414)), 7: (F(1, 200), F(143, 1400))}
pa = pb = pab = F(1)
for p, (x, y) in law.items(): pa *= 1 - x; pb *= 1 - y; pab *= 1 - x - y
dens = 1 - pa - pb + pab
assert dens == F(277006591, 5126940000), dens
print('D: inclusion-exclusion gives', dens, '=', float(dens), '· observed', tally.get('ABC', 0) / LIMIT)
