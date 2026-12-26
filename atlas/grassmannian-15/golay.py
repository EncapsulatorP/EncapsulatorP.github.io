"""A 24-point action from periodic five-site Rule 150. Python 3.10+, stdlib only.
Masks are little-endian. The first four bits of an even five-bit state index
its coordinate in positions 0..15. Octad coordinates 16..23 come from orbits.
"""
from collections import Counter
from itertools import combinations
from math import gcd
import json


def shift(x):
    return ((x << 1) & 31) | (x >> 4)


def rule(x):
    return x ^ shift(x) ^ (x >> 1) ^ ((x & 1) << 4)


def mul(x):
    return shift(rule(x))


def power(f, x, k):
    for _ in range(k):
        x = f(x)
    return x


def orbits(points, f):
    pool = set(points)
    out = []
    while pool:
        a = min(pool)
        orbit = []
        b = a
        while b in pool:
            pool.remove(b)
            orbit.append(b)
            b = f(b)
        assert b == a
        out.append(orbit)
    return out


def span(basis):
    words = [0]
    for b in basis:
        words += [w ^ b for w in words]
    return words


def perm(mask, sigma):
    return sum(1 << sigma[i] for i in range(len(sigma)) if mask >> i & 1)


def support(items):
    return sum(1 << x for x in items)


def positions(x):
    return [i for i in range(x.bit_length()) if (x >> i) & 1]


def eta_coefficients(cycles, cutoff):
    # eta(d tau) for each cycle length d. Shift by sum(d)/24 = 1.
    assert sum(cycles) == 24
    c = [0, 1] + [0]*(cutoff-1)
    for d in cycles:
        for n in range(d, cutoff, d):
            for k in range(cutoff, n, -1):
                c[k] -= c[k-n]
    return c


def main():
    H = [i | ((i.bit_count() & 1) << 4) for i in range(16)]
    assert all(power(rule, x, 3) == x for x in range(32))
    assert all(rule(shift(x)) == shift(rule(x)) for x in range(32))
    assert [x for x in range(32) if rule(x) == x] == [0,31]
    # A single 15-cycle on the nonzero points, together with two quotient sets.
    extra = orbits(H[1:], rule) + orbits(H[1:], shift)
    ix = {frozenset(a):i for i,a in enumerate(extra)}
    P = [mul(h) & 15 for h in H]
    T = [ix[frozenset(map(mul, orbit))] for orbit in extra]
    g = P + [16+i for i in T]
    cycles = orbits(range(24),g.__getitem__)
    lengths = sorted(map(len,cycles))
    assert lengths == [1,3,5,15]
    assert all(H[power(P.__getitem__,i,6)] == shift(x) for i,x in enumerate(H))
    assert all(H[power(P.__getitem__,i,10)] == rule(x) for i,x in enumerate(H))

    # Restrict the second rule to the same five-cell parity space.
    def ninety(x):
        return rule(x)^x
    assert all(ninety(x)==rule(rule(x)) for x in H)
    polynomials=[]
    for exponent, term in [(1,1),(11,3)]:
        f=lambda x: power(mul,x,exponent)
        assert all(power(f,x,4) ^ power(f,x,term) ^ x==0 for x in H)
        assert len(set(span([power(f,H[1],k) for k in range(4)])))==16
        polynomials.append([4,term,0])
    assert all(power(mul,x,11)==shift(ninety(x)) for x in H)
    def ninety4(x):
        return (((x<<1)&15)|(x>>3)) ^ ((x>>1)|((x&1)<<3))
    assert all(ninety4(ninety4(x))==0 for x in range(16))

    # W = RM(2,4) / RM(1,4). Quadratic monomials use pairs in lexicographic order.
    linear = [support(x for x in range(16) if x>>i & 1) for i in range(4)]
    affine = [65535]+linear
    monomials = [a & b for a,b in combinations(linear,2)]
    representatives = span(monomials)
    quotient = {r^l:i for i,r in enumerate(representatives) for l in span(affine)}
    assert len(quotient)==2048
    Q = [r.bit_count()//2 % 2 for r in representatives]
    for word,i in quotient.items():
        assert word.bit_count()//2%2 == Q[i]
    for i in range(64):
        a,b,c,d,e,f = [(i>>j)&1 for j in range(6)]
        assert Q[i] == ((a*f) ^ (b*e) ^ (c*d))
    action = [quotient[perm(r,P)] for r in representatives]
    # V = even words on the octad modulo complementation.
    def reduce8(x):
        return min(x,x^255)
    even8 = [x for x in range(128) if x.bit_count()%2 == 0]
    def oct_action(x):
        return reduce8(perm(x,T))
    def six_steps(x,f):
        return span([power(f,x,j) for j in range(6)])
    domain = next(z for i in range(1,64) if len(set(z:=six_steps(i,action.__getitem__)))==64)
    # A cyclic basis means the image of its first vector determines every map.
    glues = []
    for seed in even8:
        codomain = six_steps(seed,oct_action)
        if len(set(codomain))<64:
            continue
        phi = dict(zip(domain,codomain))
        if all(phi[action[x]] == oct_action(phi[x]) and
               phi[x].bit_count()//2%2==Q[x] for x in range(64)):
            glues.append([phi[x] for x in range(64)])
    assert glues
    def generator(glue):
        return affine + [255<<16] + [r | glue[1<<i]<<16 for i,r in enumerate(monomials)]
    hist = {0:1,8:759,12:2576,16:759,24:1}
    for glue in glues:
        words = set(span(generator(glue)))
        assert len(words) == 4096 and Counter(w.bit_count() for w in words) == hist
        assert all(perm(w,g) in words for w in words)
    glue = glues[0]
    rows = generator(glue)
    code = set(span(rows))
    assert all((a&b).bit_count()%2 == 0 for a in rows for b in rows)
    # The 35 2-planes. Indicators of linear planes are degree-two polynomials.
    planes = sorted({support([0,a,b,a^b]) for a,b in combinations(range(1,16),2)})
    assert len(planes)==35
    plane_index = {p:i for i,p in enumerate(planes)}
    plane_action = [plane_index[perm(p,P)] for p in planes]
    plane_cycles = orbits(range(35),plane_action.__getitem__)
    assert sorted(map(len,plane_cycles)) == [5,15,15]
    splits = [glue[quotient[p]] for p in planes]
    assert len(set(splits)) == 35 and all(x.bit_count()==4 for x in splits)
    assert all((p | (b<<16)) in code and (p | ((255^b)<<16)) in code
               for p,b in zip(planes,splits))
    pencil = [i for i,p in enumerate(planes) if (p>>15)&1 and
              all(x.bit_count()%2==0 for x in positions(p))]
    invariant = [i for i in pencil if power(plane_action.__getitem__,i,10)==i]
    assert len(pencil)==3 and len(invariant)==1
    # Compare primal Pluecker symbols in the three-point pencil.
    def primal(p):
        a,b=positions(p)[1:3]
        return ''.join(str(((a>>i & 1)*(b>>j & 1))^((a>>j & 1)*(b>>i & 1)))
                       for i,j in combinations(range(4),2))
    symbols=[primal(p) for p in planes]
    assert len(set(symbols))==35 and symbols[invariant[0]]=='110011'
    assert set(symbols[i] for i in pencil)=={'110011','011110','101101'}
    assert {x for x in code if x<65536}==set(span(affine))
    # Traces in the coordinate representation and fixed codewords.

    table = {}
    for k in (1,3,5,15,11):
        h=[power(g.__getitem__,i,k) for i in range(24)]
        fixed=[w for w in code if perm(w,h)==w]
        table[k]={'cycle_lengths':sorted(map(len,orbits(range(24),h.__getitem__))),
                  'trace_on_24':sum(i==v for i,v in enumerate(h)),
                  'fixed_words':len(fixed),'fixed_octads':sum(w.bit_count()==8 for w in fixed)}
    assert [v['trace_on_24'] for v in table.values()] == [1,4,6,24,1]
    # A permutation with the same cycle lengths need not preserve THIS code.
    swap = list(range(24))
    swap[16],swap[17]=swap[17],swap[16]
    wrong=[swap[g[swap[i]]] for i in range(24)]
    assert sorted(map(len,orbits(range(24),wrong.__getitem__)))==lengths
    negative=sum(perm(w,wrong) in code for w in code)
    assert negative < 4096
    q=eta_coefficients(lengths,100)
    # LMFDB 15.2.a.a, coefficients a(1)..a(25), specified independently.
    assert q[1:26]==[1,-1,-1,-1,1,1,0,3,1,-1,-4,1,-2,0,-1,-1,2,-1,4,-1,0,4,0,-3,1]
    assert all(q[a*b]==q[a]*q[b] for a in range(1,101) for b in range(1,100//a+1) if gcd(a,b)==1)
    return dict(symbols=symbols,polynomials=polynomials,states=H,quotient_orbits=extra,permutation=g,cycles=cycles,
        equivariant_glues=len(glues),generator_hex=[f'{x:06x}' for x in rows],
        weights=hist,negative_retained=negative,powers=table,
        planes=[positions(p) for p in planes],dual_plucker_masks=[quotient[p] for p in planes],
        octad_halves=[positions(b) for b in splits],plane_orbits=plane_cycles,
        pencil=pencil,rule_fixed_in_pencil=invariant,eta=q[1:])


if __name__=='__main__':
    result=main()
    with open('golay.json','w') as f:
        json.dump(result,f,indent=2)
    for name in ['cycles','equivariant_glues','generator_hex','weights','negative_retained',
                 'powers','plane_orbits','pencil','rule_fixed_in_pencil']:
        print(name,result[name])
