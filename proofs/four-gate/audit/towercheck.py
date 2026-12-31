"""Exhaustive multiplication and power tests for the seven positive profiles.

From the kit root run: python -B audit/towercheck.py
Requires only Python 3.10+ and the adjacent closure.py / closure.json files.
The replay verifies the raw divisor certificate, builds a larger monoid from
it without using the proposed seven-row tables, and writes towercheck.json.
"""
from collections import deque
import json
from pathlib import Path

from closure import verify, STATE_FILE

ORDER = ('1', '2', 'J*', 'R+', 'T1', 'T2', 'D')
SMALL = (1, 2, 331, 379, 79, 79*79, 3)
OUTPUT = Path(__file__).with_suffix('.json')


def require(cond, detail):
    if not cond:
        raise ArithmeticError(detail)


# Candidate laws. The check below constructs the actual operations solely
# by appending prime letters to the raw divisor machine.
def proposed_product(a, b):
    if a == '1':
        return b
    if b == '1':
        return a
    if '2' in (a,b) or 'D' in (a,b):
        return 'D'
    if a == 'J*':
        return b
    if b == 'J*':
        return a
    if a == b == 'R+':
        return 'R+'
    if a == b == 'T1':
        return 'T2'
    return 'D'


def proposed_power(a, b):
    if b == '1' or a in ('1', 'J*', 'R+'):
        return a
    if b == '2' and a == 'T1':
        return 'T2'
    return 'D'


def raw_machine(record):
    # The seed and hit states need two extra copies for exact values 1 and 2.
    rows = record['rows']
    dead, one, two = range(len(rows), len(rows)+3)
    names = [row['label'] for row in rows] + ['D', '1', '2']
    edges = [dict(row['live_edges']) for row in rows]
    # Missing letters already hit at their prime, hence so do all multiples.
    # Keep p=2 distinct and take 3 as a witness for every other dead letter.
    reps = sorted(record['prime_representatives'].values())
    require(2 not in edges[0] and 3 not in edges[0], 'excluded small primes')
    require(all(set(row) <= edges[0].keys() for row in edges), 'dead letter revived')
    letters = reps + [2,3]

    def step(i, p):
        if i == one and p == 2:
            return two
        if i in (dead, two):
            return dead
        return edges[0 if i == one else i].get(p % record['period'], dead)

    steps = [[step(i, p) for p in letters] for i in range(len(names))]
    return names, one, steps, step


def raw_product(steps, one):
    """For fixed x traverse all y words, checking (y,xy) on every edge."""
    table = []
    for x in range(len(steps)):
        out = [None]*len(steps)
        out[one] = x
        todo = deque([one])
        while todo:
            y = todo.popleft()
            for yp, xyp in zip(steps[y], steps[out[y]]):
                if out[yp] is None:
                    out[yp] = xyp
                    todo.append(yp)
                require(out[yp] == xyp, ('inconsistent multiplication', x,y,yp))
        require(None not in out, 'unreachable state')
        table.append(out)
    return table


def run():
    record = json.loads(STATE_FILE.read_text())
    closure = verify(record)
    names, one, steps, step = raw_machine(record)
    tab = raw_product(steps, one)
    n = len(names)
    for x in range(n):
        for y in range(n):
            z = tab[x][y]
            require(z == tab[y][x], ('noncommutative', x,y))
            require(names[z] == proposed_product(names[x], names[y]), ('product',x,y))
            for t in range(n):
                require(tab[z][t] == tab[x][tab[y][t]], ('associativity',x,y,t))

    # Exhaust *all* positive exponents, independently of proposed_power.
    # For fixed x, the trajectory (x^e,min(e,3)) is finite and deterministic.
    # Stop only on exact repetition, which proves that no new cases can occur.
    tested = 0
    max_cycle = 0
    exponent_cells = set()
    for x in range(n):
        e, z, seen = 1, x, {}
        while (z, min(e,3)) not in seen:
            seen[z,min(e,3)] = e
            for b in ORDER:
                if (b == '1') != (e == 1) or (b == '2') != (e == 2):
                    continue
                require(names[z] == proposed_power(names[x],b), ('power', x,e,b))
                exponent_cells.add((names[x], b))
            tested += 1
            z = tab[z][x]
            e += 1
        max_cycle = max(max_cycle, e-seen[z,min(e,3)])
    require(len(exponent_cells) == 49, 'missing power cell')

    def power(x, e):
        # Exponents are actual Python integers. The lifted x^e is never built.
        z = one
        while e:
            if e & 1:
                z = tab[z][x]
            x = tab[x][x]
            e >>= 1
        return z

    # Raw states for the seven small examples. All listed factors are prime.
    a79, a379, a331 = (step(one,p) for p in (79,379,331))
    small_states = [one, step(one,2), a331, a379, a79, tab[a79][a79], step(one,3)]
    require(tuple(names[s] for s in small_states) == ORDER, 'small representatives')
    # Multiply the five non-singleton representatives by a huge J-only factor.
    k = 4096
    large_states = [s if i<2 else tab[s][power(a331,k)] for i,s in enumerate(small_states)]
    large = [v if i<2 else v*331**k for i,v in enumerate(SMALL)]
    require(tuple(names[s] for s in large_states) == ORDER, 'large representatives')
    stress = 0
    for bases in (small_states, large_states):
        for exps, values in ((small_states, SMALL), (large_states, large)):
            for i, x in enumerate(bases):
                for j, (y, e) in enumerate(zip(exps, values)):
                    require(names[tab[x][y]] == proposed_product(ORDER[i],ORDER[j]), ('stress product',i,j))
                    require(names[power(x,e)] == proposed_power(ORDER[i],ORDER[j]), ('stress power',i,j))
                    stress += 1

    probes = {}
    miss = lambda z: names[z] not in ('D','2')
    for i, x in enumerate(small_states):
        bits = [miss(x), miss(tab[a79][x]), miss(tab[a379][x]), miss(power(a79,SMALL[i]))]
        probes[ORDER[i]] = ''.join(str(int(b)) for b in bits)
    require(len(set(probes.values())) == len(ORDER), 'profiles indistinguishable')
    matrix = lambda op: [[op(a,b) for b in ORDER] for a in ORDER]
    return {
        'domain': 'Positive integers. Operands are ordered, columns are exponents for the power table.',
        'profiles': {'1':'exactly 1', '2':'exactly 2', 'J*':'J-only and greater than 1',
                     'R+':'all H with at least one H outside J', 'T1':'one T and all other factors J',
                     'T2':'two T with multiplicity and all other factors J', 'D':'hit, excluding 2'},
        'row_and_column_order': ORDER, 'small_representatives': SMALL,
        'probe_order': ['miss(x)', 'miss(79*x)', 'miss(379*x)', 'miss(79^x)'],
        'probe_bits': probes, 'distinct_pairs_separated': 21,
        'multiplication': matrix(proposed_product), 'power': matrix(proposed_power),
        'evidence': {
            'raw_certificate_edges': closure['checked_edges'], 'augmented_states': n,
            'letter_classes': len(steps[0]), 'synchronized_product_edges': n*n*len(steps[0]),
            'raw_products': n*n, 'raw_associativity_checks': n**3,
            'power_orbit_states_through_exact_repetition': tested, 'maximum_period': max_cycle,
            'profile_pairs_per_operation': len(exponent_cells),
            'stress_cases_per_operation': stress, 'stress_exponent_max_bits': max(large).bit_length(),
            'stress_rule': 'Keep 1 and 2 fixed. For each other representative use x and x*331^4096.',
            'disagreements': 0,
        },
        'interpretation': 'Both operations preserve profiles, hence so do all expressions built from positive constants, multiplication and exponentiation. The four displayed expressions distinguish every profile pair. This is an exhaustive Python check using the divisor certificate.',
    }


if __name__ == '__main__':
    results = run()
    OUTPUT.write_text(json.dumps(results, indent=2)+'\n', encoding='utf-8')
    print(results['probe_bits'])
    print(results['evidence'])
