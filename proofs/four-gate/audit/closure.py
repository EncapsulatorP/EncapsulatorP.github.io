"""Exact finite closure for all prime words. Uses only Python's standard library.

Run this file to emit closure.json. Run with --verify to check the saved
certificate, including all transitions not stored in its sparse rows.
"""
from collections import Counter, deque
from pathlib import Path
from math import isqrt, lcm
import json
import sys

MODS = (3, 7, 11, 15)
Q = lcm(*MODS)
STATE_FILE = Path(__file__).with_name('closure.json')
# Absence from this table means the word no longer misses all four choices.
# J* = all J factors. R+ = all H with at least one in H outside J.
# T1, T2 = exactly one or two T factors, every other factor in J.
RULE = {
    'J*': {'J': 'J*', 'R': 'R+', 'T': 'T1'},
    'R+': {'J': 'R+', 'R': 'R+'},
    'T1': {'J': 'T1', 'T': 'T2'},
    'T2': {'J': 'T2'},
}


def letter(a):
    if a % 105 not in {1, 4, 16, 46, 64, 79}:
        return 'outside'
    r = a % 11
    if r == 1:
        return 'J'
    if r in {3, 4, 5, 9}:
        return 'R'
    if r in {2, 6}:
        return 'T'
    return 'outside'


def initial():
    """For each m, B=m and (d,e) runs over ordered positive factors of m²."""
    return tuple((m, tuple(sorted({(d % a, m*m//d % a)
                                   for d in range(1, m*m+1) if m*m % d == 0})))
                 for m, a in enumerate(MODS, 1))


def advance(state, p):
    """Unreduced divisor-pair dynamics. None denotes a permanent hit."""
    result = []
    for (b, pairs), a in zip(state, MODS):
        t = p % a
        c = b*t % a
        updated = set()
        for u, v in pairs:
            updated.add((u, v*t*t % a))
            updated.add((u*t % a, v*t % a))
            updated.add((u*t*t % a, v))
        if (-c % a, -c % a) in updated:
            return None
        result.append((c, tuple(sorted(updated))))
    return tuple(result)


def prime_representative(a):
    # Called only on the 42 unit classes admitted from the initial state.
    for p in range(a, 1_000_000, Q):
        if p > 1 and all(p % d for d in range(2, isqrt(p)+1)):
            return p
    raise RuntimeError('No representative in search range')


def require(cond, context):
    if not cond:
        raise ValueError(context)


def generate():
    pool = [initial()]
    numbers = {pool[0]: 0}
    tags = ['J*']
    rows = []
    for i, state in enumerate(pool):
        row = []
        for a in range(Q):
            nxt = advance(state, a)
            expected = RULE[tags[i]].get(letter(a))
            require((nxt is None) == (expected is None), (i, a, nxt, expected))
            if nxt is None:
                continue
            if nxt not in numbers:
                numbers[nxt] = len(pool)
                pool.append(nxt)
                tags.append(expected)
            k = numbers[nxt]
            require(tags[k] == expected, (i, a, k, expected))
            row.append((a, k))
        rows.append({'label': tags[i], 'projections': state, 'live_edges': row})
    return {
        'moduli': MODS, 'period': Q, 'initial': 0,
        'legend': 'Row indices start at 0. Each projection is [B mod A, [[d mod A,e mod A], ...]]. Entries in live_edges are [letter, destination]. Every omitted letter leads to an absorbing hit.',
        'prime_representatives': {r: prime_representative(r) for r, _ in rows[0]['live_edges']},
        'rows': rows,
    }


def verify(record):
    """Replay all edges via allocating p^i to d and p^(2-i) to e."""
    require(record['moduli'] == list(MODS) and record['period'] == Q, 'bad period')
    require(record['initial'] == 0, 'bad root')
    rows = record['rows']
    nodes = [tuple((b, tuple(map(tuple, pairs))) for b, pairs in row['projections'])
             for row in rows]
    require(len(nodes) == len(set(nodes)), 'duplicate nodes')
    require(nodes[0] == initial() and rows[0]['label'] == 'J*', 'bad seed')
    reps = {int(a): p for a, p in record['prime_representatives'].items()}
    for a, p in reps.items():
        require(1 < p and p % Q == a and all(p % j for j in range(2, isqrt(p)+1)), ('prime', a, p))
    labels, live = Counter(), 0
    for i, node in enumerate(nodes):
        label = rows[i]['label']
        labels[label] += 1
        edges = dict(rows[i]['live_edges'])
        require(len(edges) == len(rows[i]['live_edges']) and set(edges) <= reps.keys(), ('edge set', i))
        require(len(node) == len(MODS), ('projection count', i))
        for (b, pairs), a in zip(node, MODS):
            require((-b % a, -b % a) not in pairs, ('already hit', i, a))
        for r in range(Q):
            target = []
            for (b, pairs), a in zip(node, MODS):
                values = {(d*pow(r, j, a) % a, e*pow(r, 2-j, a) % a)
                          for j in range(3) for d, e in pairs}
                if any((u+r*b) % a == 0 and (v+r*b) % a == 0 for u, v in values):
                    break
                target.append((b*r % a, tuple(sorted(values))))
            hit = len(target) != len(MODS)
            prediction = RULE[label].get(letter(r))
            require(hit == (prediction is None) == (r not in edges), ('hit disagreement', i, r))
            if not hit:
                j = edges[r]
                require(0 <= j < len(nodes) and tuple(target) == nodes[j], ('bad destination', i, r))
                require(rows[j]['label'] == prediction, ('bad label', i, r))
                live += 1
    reached, todo = {0}, deque([0])
    while todo:
        for r, j in rows[todo.popleft()]['live_edges']:
            if j not in reached:
                reached.add(j)
                todo.append(j)
    require(len(reached) == len(rows), 'unreachable node')
    tests = len(rows)*Q
    return dict(raw_live_states=len(rows), raw_state_counts=dict(labels),
                live_letter_count=len(reps), alphabet_size=Q, checked_edges=tests,
                live_edges=live, absorbing_hit_edges=tests-live, disagreements=0)


if __name__ == '__main__':
    if sys.argv[1:] not in ([], ['--verify']):
        raise SystemExit('usage: python closure.py [--verify]')
    if not sys.argv[1:]:
        STATE_FILE.write_text(json.dumps(generate(), separators=(',', ':'))+'\n')
    print(json.dumps(verify(json.loads(STATE_FILE.read_text())), indent=2))
