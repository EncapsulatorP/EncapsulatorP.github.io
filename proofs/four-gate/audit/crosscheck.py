"""Independent denominator enumeration and exact Dirichlet coefficient tests.

The direct check solves for the second denominator as the first increases.
It does not enumerate divisors or invoke the residue test. The coefficient
check multiplies truncated series as integer dictionaries, twice the target
to avoid any floating-point comparisons.
"""
from collections import Counter
from math import isqrt
from pathlib import Path
import json

from closure import STATE_FILE, verify

MAX_N = 1_000_000
DIRECT_N = 8_192
HERE = Path(__file__).resolve().parent


def direct(n, m):
    """First unordered pair for a=mn or None after exhaustive elimination."""
    b0, a0 = m*n, 4*m-1
    for b in range(b0//a0+1, (2*b0)//a0+1):
        den = a0*b-b0
        if b0*b % den == 0:
            c = b0*b // den
            if b > c or 4*m*b*c != b*c + n*m*(b+c):
                raise ArithmeticError((n, m, b, c))
            return [b, c]
    return None


def sieve():
    """Any prime divisor is enough to walk the stored automaton."""
    factor = [0]*(MAX_N+1)
    for p in range(2, isqrt(MAX_N)+1):
        if factor[p] == 0:
            start = p*p
            factor[start::p] = [p]*((MAX_N-start)//p+1)
    return factor


def sparse_product(primes):
    """Euler product coefficients at indices 1..MAX_N."""
    out = {1: 1}
    for p in primes:
        # All primes in this list are sorted. Snapshot before multiplying by p.
        keys = sorted(k for k in out if k <= MAX_N//p)
        for k in keys:
            n = k*p
            while n <= MAX_N:
                if n in out:
                    raise ArithmeticError(('duplicate product', n))
                out[n] = 1
                n *= p
    return Counter(out)


def convolution(a, b):
    out = Counter()
    js = sorted(b)
    for i, x in a.items():
        for j in js:
            if i*j > MAX_N:
                break
            out[i*j] += x*b[j]
    return out


def twice(a):
    return Counter({k: 2*v for k, v in a.items()})


def primes_by_type(factor):
    # The filters here use separate moduli, rather than the 105 wheel.
    h, j, t = [], [], []
    for p in range(2, MAX_N+1):
        if factor[p] or p % 3 != 1 or p % 5 not in (1, 4) or p % 7 not in (1, 2, 4):
            continue
        if p % 11 == 1:
            j.append(p)
        if p % 11 in (1, 3, 4, 5, 9):
            h.append(p)
        if p % 11 in (2, 6):
            t.append(p)
    return h, j, t


def series(factor):
    h, j, t = primes_by_type(factor)
    H, J, T = sparse_product(h), sparse_product(j), Counter(t)
    pair = convolution(T, T)
    diag = Counter(p*p for p in t if p*p <= MAX_N)
    answer = twice(H) + convolution(J, twice(T) + pair + diag)
    mutants = {
        'ignore_T': twice(H),
        'omit_the_diagonal': twice(H) + convolution(J, twice(T) + pair),
        'forbid_equal_T_factors': twice(H) + convolution(J, twice(T) + (pair-diag)),
        'permit_T_at_most_once': twice(H) + convolution(J, twice(T)),
        'allow_all_H_factors_beside_T': twice(H) + convolution(H, twice(T) + pair + diag),
        'remove_T_multiplicity_cap': twice(H) + twice(sparse_product(sorted(j+t))-J),
        'Euler_product_on_allowed_primes': twice(sparse_product(sorted(h+t))),
    }
    return answer, mutants


def all_states(record, factor):
    # 255 is the absorbing state. An arbitrary order is valid for divisors.
    edges = [dict(row['live_edges']) for row in record['rows']]
    states = bytearray(MAX_N+1)
    for n in range(2, MAX_N+1):
        p = factor[n] or n
        src = states[n//p]
        states[n] = 255 if src == 255 else edges[src].get(p % record['period'], 255)
    return states


def run():
    certificate = json.loads(STATE_FILE.read_text())
    closure = verify(certificate)
    factor = sieve()
    rhs, mutants = series(factor)
    states = all_states(certificate, factor)
    missing = lambda n: states[n] != 255
    for n in range(1, MAX_N+1):
        if rhs[n] != 2*missing(n):
            raise ArithmeticError(('coefficient mismatch', n, rhs[n], missing(n)))
    breaks = {}
    for label, alt in mutants.items():
        n = min(n for n in rhs.keys() | alt.keys() if rhs[n] != alt[n])
        breaks[label] = {'n': n, 'true_coefficient': rhs[n]//2, 'mutant_coefficient': alt[n]/2}
    extra = {1, 3, 5, 7, 11, 79, 211, 331, 379, 421, 2311, 2641, 79*79, 79*379, 79**3,
             79*211, 211**2, 331*379, 79*331, 1155, 1155*1155//3, 11**5, 3**12,
             7**6, 5**8, 22621, 36961}
    extra.update(v['n'] for v in breaks.values())
    extra.update(certificate['prime_representatives'].values())
    counts, singles, selected, tested = [0]*4, [0]*4, {}, 0
    for n in sorted(set(range(1, DIRECT_N+1)) | extra):
        pairs = [direct(n, m) for m in (1, 2, 3, 4)]
        tested += 1
        if missing(n) != (not any(pairs)):
            raise ArithmeticError(('direct mismatch', n, pairs, missing(n)))
        if n in extra:
            selected[n] = pairs
        if 2 <= n <= DIRECT_N:
            for i in range(4):
                counts[i] += not any(pairs[:i+1])
                singles[i] += pairs[i] is None
    # Compare identical aggregate residues with different answers.
    by_class = {}
    collision = None
    for n in range(3, DIRECT_N+1, 2):
        residue = n % 1155
        if residue in by_class and missing(by_class[residue]) != missing(n):
            collision = [by_class[residue], n]
            break
        by_class.setdefault(residue, n)
    if collision is None:
        raise ArithmeticError('no collision found')
    return dict(closure=closure,
                coefficient_product={'n_inclusive': [1, MAX_N], 'mismatches': 0,
                                     'misses_excluding_one': len(rhs)-1,
                                     'method': 'integer convolution doubled throughout'},
                killed_mutants=breaks,
                aggregate_residue_fails=dict(modulus=1155, same_residue=collision,
                                             miss_indicator=[int(missing(n)) for n in collision]),
                direct={'n_inclusive': [1, DIRECT_N], 'total_n_including_targeted': tested,
                        'gate_checks': 4*tested, 'disagreements': 0,
                        'single_misses_contiguous_excluding_one': singles,
                        'joint_misses_contiguous_excluding_one': counts,
                        'targeted_pairs_in_m_order_null_if_absent': selected})


if __name__ == '__main__':
    results = run()
    (HERE/'audit.json').write_text(json.dumps(results, indent=2)+'\n')
    del results['direct']['targeted_pairs_in_m_order_null_if_absent']
    print(json.dumps(results, indent=2))
