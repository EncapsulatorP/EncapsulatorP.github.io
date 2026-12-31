"""Prime pair and tower classification. Run with Python 3.10+."""
from collections import Counter
import csv
import json
from math import comb, isqrt
from pathlib import Path

root=Path(__file__).resolve().parent
LIMIT=1_000_000


def sieve(n):
    prime=bytearray([1])*(n+1)
    prime[:2]=b'\0\0'
    for p in range(2,isqrt(n)+1):
        if prime[p]:
            prime[p*p::p]=b'\0'*((n-p*p)//p+1)
    return [n for n,x in enumerate(prime) if x]


def kind(p):
    """Precondition for the prime interpretation: p is prime."""
    if p%105 not in (1,4,16,46,64,79):
        return 'D'
    r=p%11
    if r==1:
        return 'J'
    if r in (3,4,5,9):
        return 'R'
    if r in (2,6):
        return 'T'
    return 'D'


def divisor_check(factors,m):
    """Exact direct gate check given the prime factors including multiplicity."""
    n=1
    for p in factors:
        n*=p
    d={1}
    for p in list(factors)+{1:[],2:[2],3:[3],4:[2,2]}[m]:
        d={z*t for z in d for t in (1,p,p*p)}
    A,B=4*m-1,n*m
    for v in sorted(d):
        e=B*B//v
        if (B+v)%A==0 and (B+e)%A==0:
            b,c=(B+v)//A,(B+e)//A
            assert A*b*c==B*(b+c)
            return [B,b,c]
    return None


def classify(p,q):
    """Precondition: p,q are distinct primes. Friendship includes siblings and benefits."""
    if p==q:
        raise ValueError('choose distinct primes')
    a,b=kind(p),kind(q)
    return {'twin':abs(p-q)==2,'cousin':abs(p-q)==4,
            'friendly':'D' not in (a,b),'sibling':a==b!='D',
            'benefits':{a,b}=={'R','T'}}


def run():
    primes=sieve(LIMIT)
    d={p:kind(p) for p in primes}
    groups=Counter(d.values())
    friendly_n=len(primes)-groups['D']
    pairs={'twin':sum(p+2 in d for p in primes),
           'cousin':sum(p+4 in d for p in primes),
           'friendly':comb(friendly_n,2),
           'sibling':sum(comb(groups[a],2) for a in 'JRT'),
           'benefits':groups['R']*groups['T']}
    pairs['friendly_other']=pairs['friendly']-pairs['sibling']-pairs['benefits']
    probes={'D':(False,False,False),'J':(True,True,True),'R':(True,False,True),'T':(True,True,False)}
    def miss(fs):
        return not any(divisor_check(fs,m) for m in range(1,5))
    with (root/'primes.csv').open('w',newline='') as f:
        w=csv.writer(f)
        w.writerow(['prime','class','miss_p','miss_79p','miss_379p','first_hit_power','first_hit_tower_height'])
        for p,a in d.items():
            check=miss([p]),miss([p,79]),miss([p,379])
            assert check==probes[a],(p,check,a)
            w.writerow([p,a,*map(int,check),{'D':1,'T':3}.get(a,'never'),{'D':1,'T':2}.get(a,'never')])
    pairs12=[(p,p+12) for p in primes if p+12 in d and classify(p,p+12)['friendly']]
    bonus=[x for x in pairs12 if classify(*x)['benefits']]
    assert bonus[0]==(739,751)
    for p,q in pairs12:
        hits=[m for m in range(1,5) if divisor_check([p,q],m)]
        assert hits==([3] if classify(p,q)['benefits'] else [])
    results={'max_prime_inclusive':LIMIT,'total':len(primes),'counts':dict(groups),
      'distinct_unordered_pairs':pairs,'friendly_gap_12':len(pairs12),'benefits_gap_12':len(bonus),
      'first_benefit_gap_12':bonus[0],'witness':divisor_check(bonus[0],3),
      'residue_counts':dict(Counter(kind(a) for a in range(1155) if __import__('math').gcd(a,1155)==1)),
      'probes_checked':len(primes)*3,'mismatches':0}
    (root/'classification.json').write_text(json.dumps(results,indent=2)+'\n')
    print(results)


if __name__=='__main__':
    run()
