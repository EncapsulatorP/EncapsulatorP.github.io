"""The three points of the saturated inverse-flight pencil over F2.
Numbering of cells 0,1,2,3,4 is cyclic, with the last cell used for parity.
Python 3.10+ with the standard library only.
"""
import json
from fractions import Fraction as F
from itertools import combinations
from math import gcd, prod
from collections import Counter

A,B,C='110011','011110','101101'
PAIRS=list(combinations(range(4),2))
U=(-3,-1,1,3)


def wedge(z):
    v=[4*c-sum(z) for c in z]
    p=[U[i]*v[j]-U[j]*v[i] for i,j in PAIRS]
    assert p[0]*p[5]-p[1]*p[4]+p[2]*p[3]==0
    return p


def project(z):
    p=wedge(z)
    div=gcd(*p)
    if not div:
        return None
    v=[x//div for x in p]
    label=''.join(str(x%2) for x in v)
    assert label in (A,B,C)
    return {'raw':p,'content':div,'primitive':v,'symbol':label}


def valuation(x,p):
    e=0
    while x%p==0:
        x//=p
        e+=1
    return e


def flight(t):
    assert t>=0
    return [(2**k*(6*t+5)-1)//3 for k in (1,3,5,7)]


def classify(distance,h):
    if distance==2:
        return {1:A,5:B}.get(h%8,C)
    assert distance==3
    return {3:A,1:B}.get(h%4,C)


def density():
    # Each entry gives the unconditional probability of the exceptional
    # symbol A or B from a particular prime. All probabilities are exact.
    law={}
    for p in [3,5,7]:
        def progression(h,period):
            return F(2*(p-1),p**h)/(1-F(1,p**period))
        exactly=F(p-2,p)
        if p==5:
            a=F(2,p)*(exactly+progression(9,8))
            b=F(2,p)*progression(5,8)
        else:
            a=F(1,p)*progression(3,4)
            b=F(1,p)*(exactly+progression(5,4))
        law[p]=(a,b)
    no_a=prod(1-a for a,b in law.values())
    no_b=prod(1-b for a,b in law.values())
    neither=prod(1-a-b for a,b in law.values())
    return (1-no_a-no_b+neither),law


def main(samples=100000):
    for i in range(4):
        assert project([int(j==i) for j in range(4)])['symbol']==C
    assert project([64,16,4,1])['symbol']==C
    # The raw wedge depends linearly on h. Its reduction modulo 16
    # already determines the normalized parity if some entry is nonzero mod 16.
    for i,j in [(0,2),(1,3),(0,3)]:
        for h in range(1,17):
            for u,v in [(1,h),(h,1)]:
                z=[0]*4
                z[i],z[j]=u,v
                r=project(z)
                assert any(x%16 for x in r['raw'])
                assert r['symbol']==classify(j-i,h)
    factors=[3,5,7,13,73,167,487]
    xs=flight(22)
    assert xs==[91,365,1461,5845]
    assert all(prod(p**valuation(x,p) for p in factors)==x for x in xs)
    seed={p:project([valuation(x,p) for x in xs]) for p in factors}
    assert seed[5]['symbol']==A and seed[7]['symbol']==B
    assert {r['symbol'] for r in seed.values()}=={A,B,C}
    hits=Counter()
    for t in range(samples):
        xs=flight(t)
        assert all(y==4*x+1 for x,y in zip(xs,xs[1:]))
        # At least one of the two coprime middle entries has a singleton prime.
        found={C}
        for p in (3,5,7):
            z=[valuation(x,p) for x in xs]
            indices=[i for i,y in enumerate(z) if y]
            if len(indices)<2:
                continue
            i,j=indices
            assert min(z[i],z[j])==1
            label=project(z)['symbol']
            assert label==classify(j-i,max(z))
            found.add(label)
        hits[''.join(k for k,s in zip('ABC',(A,B,C)) if s in found)]+=1
    density_all,law=density()
    return dict(seed=seed,seedless=project([64,16,4,1]),density=str(density_all),
                density_decimal=float(density_all),law={p:list(map(str,v)) for p,v in law.items()},
                samples=samples,hits=dict(hits))


if __name__=='__main__':
    r=main()
    print('density',r['density'], r['density_decimal'],r['law'])
    print('first',r['samples'],r['hits'])
    with open('flights.json','w') as f:
        json.dump(r,f,indent=2)
