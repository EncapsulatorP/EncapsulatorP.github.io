"""Numerics for the trace. Exact rationals except for logarithms in the old estimate."""
from decimal import Decimal as D, getcontext, ROUND_CEILING
from fractions import Fraction as F
from math import isqrt
from itertools import product

getcontext().prec = 60
def dec(a):
    return D(a.numerator)/D(a.denominator)
def check(ok, note):
    if not ok:
        raise ValueError(note)
def prime(n):
    return n>1 and all(n%d for d in range(2,isqrt(n)+1))
def H(n):
    return (0 if n%11==0 else n if n%11 in (1,3,4,5,9) else -n)%19
def C(n):
    return n//2 if n%2==0 else (3*n+1)//2
def decode(y):
    record = []
    for n in (121,331,541,751):
        score=n**4*y
        one = score>=F(97,100)
        record.append((n,one,score))
        if one:
            y-=F(1,n**4)
    return record

N=751
L=D(N).ln()
T=int((16*(N+1)**2*L**3/D(2).ln()).to_integral_value(rounding=ROUND_CEILING))
print("Old shift and derivative order",T,int(T*L))
lanes=(1,79,109,121,151,169)
M=[m for m in range(8,N) if m%210 in lanes]
check(len(M)==20 and all(m%210 not in lanes for m in range(752,781)),"pool")
check(sum(F(N,N-m) for m in M) < 125 and F(751,781)**455<F(9,751**3),"leakage")
check([n for n in range(2,752) if n%210 in lanes and n%11 in (1,3,4,5,9) and n%19 in (2,10)]==[751],"selector")
print("Active nodes",M)
print("Degree-20 leakage factor <=",dec(F(9,751**3)))
print("Largest crude multiplier for shifted input at p=79 in base-10 log", 580*(D(751)/79).log10())
partial=sum(F(1,n**4) for n in range(121,21121,210) if prime(n))
upper=partial+F(1,630*20911**3)
y=F(991812,10**16)
check(max(abs(partial-y),abs(upper-y))<F(15,10**17),"sample precision")
print("Certified interval for Z_121(4)",dec(partial),dec(upper))
print("Actual sample rounded for the demonstration",dec(y))
for n,one,score in decode(y):
    print(n,int(one),dec(score))
    check(one==prime(n),"bit")
R=F(751,961)**4+F(751**4,630*961**3)
lower=sum(F(751,751+i*210)**3 for i in range(1,5))
check(R<F(942,1000) and lower>1,"thresholds")
print("Fourth-power upper bound",dec(R),"Third-power lower bound",dec(lower))
for digits in product((0,1),repeat=4):
    base=sum(F(d,(121+210*i)**4) for i,d in enumerate(digits))
    for noise in (-F(1,10**14),F(1,10**14)):
        for e in (0,R/751**4):
            check(tuple(int(t) for _,t,_ in decode(base+noise+e))==digits,"worst case")
print("All 16 binary prefixes passed both noise and tail extrema")
ties=[]
for x in range(209):
    even=lambda z:H(105*z)
    odd=lambda z:H(105*(3*z+1))
    j=int(even(x)==odd(x))
    if j:
        ties.append(x)
    check(even(x+j)!=odd(x+j),"detour")
    for n in (x,x+209):
        check(H(C(n+210*j))==[even(x+j),odd(x+j)][n%2],"probe")
print("Detour states",ties)
check(len(ties)==11,"tie count")
