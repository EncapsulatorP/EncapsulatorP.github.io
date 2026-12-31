"""Enclose two local multiplier matches. Python 3.10+, standard library only.

All intervals use outward-rounded integer arithmetic at scale 10^80. Only
exp, ln, sqrt use Decimal, correctly rounded to 100 significant digits.
For 0.1 <= s <= 3 set A_n = sum (-1)^k binom(n,k) (1+k)^(-s).
The Laplace integral gives A_n as a Gamma(s,1) average of (1-exp(-t))^n,
so 0 <= A_n <= 1. Geometric summation gives eta(s)=sum A_n/2^(n+1).
The finite difference integral on [0,1]^n also gives
A_n = (s)(s+1)...(s+n-1) integral (1+sum u)^(-s-n) du.
Differentiation bounds |A_n'| <= A_n (n/s + log(1+n)) <= 11n.
The two omitted tails are bounded by 2^-N and 11(N+1)2^-N.

The strict opposite signs of return(x)-x at a common pair of endpoints,
together with 0 < return'(x) < 1 on the box, give a unique root in that
box for every parameter. It varies continuously by the implicit function
theorem. At the two ends of the parameter interval, bound that SAME root
in smaller nested intervals. Opposite multiplier errors give existence
by the intermediate value theorem. All iterates in each cycle are in
disjoint boxes, away from the cut and zeta pole. No global claim follows.
"""
from decimal import Decimal, getcontext
from math import comb
from fractions import Fraction

getcontext().prec = 100
S, N = 10**80, 144

def require(ok):
    if not ok:
        raise ArithmeticError("interval check failed")

def ceildiv(x, y):
    return -((-x) // y)

class I:
    def __init__(self, lo, hi):
        require(lo <= hi)
        self.lo, self.hi = lo, hi

    def __add__(a,b):
        b = box(b)
        return I(a.lo+b.lo, a.hi+b.hi)
    __radd__ = __add__

    def __neg__(a):
        return I(-a.hi,-a.lo)

    def __sub__(a,b):
        return a + (-box(b))

    def __rsub__(a,b):
        return box(b) + (-a)

    def __mul__(a,b):
        if isinstance(b,int):
            x,y = a.lo*b,a.hi*b
            return I(min(x,y), max(x,y))
        b = box(b)
        products = [x*y for x in (a.lo,a.hi) for y in (b.lo,b.hi)]
        return I(min(products)//S,ceildiv(max(products),S))
    __rmul__ = __mul__

    def __truediv__(a,b):
        b = box(b)
        require(b.lo*b.hi > 0)
        return I(min(x*S//y for x in (a.lo,a.hi) for y in (b.lo,b.hi)),
                 max(ceildiv(x*S,y) for x in (a.lo,a.hi) for y in (b.lo,b.hi)))

    def __rtruediv__(a,b):
        return box(b)/a

    def fn(a, name):
        def endpoint(v):
            require(abs(v) < 1000*S)
            # Scaling the finite decimal input is exact with this precision.
            y = getattr(Decimal(v).scaleb(-80),name)()
            require(y.is_finite() and abs(y) < 10**10)
            # Absolute rounding error < 10^-89. Convert y exactly.
            p,q = y.as_integer_ratio()
            return p*S//q
        return I(endpoint(a.lo)-1, endpoint(a.hi)+2)

    def __str__(a):
        return '[%s, %s]' % (Decimal(a.lo).scaleb(-80), Decimal(a.hi).scaleb(-80))

def box(x):
    if isinstance(x,I):
        return x
    v = Fraction(x)*S
    require(v.denominator == 1)
    return I(v.numerator,v.numerator)

def sector(a,b):
    return I(box(a).lo,box(b).hi)

def centred(x,r):
    y,d = box(x),box(r)
    return I(y.lo-d.hi,y.hi+d.hi)

logs = [box(k+1).fn('ln') for k in range(N)]
coeffs = [(-1)**k * sum(comb(n,k)*2**(N-1-n) for n in range(k,N)) for k in range(N)]

def zeta(s):
    require(s.lo >= S//10 and s.hi <= 3*S)
    a,d = box(0),box(0)
    for l,c in zip(logs,coeffs):
        term = (-s*l).fn('exp')*c
        a,d = a+term,d-term*l
    a,d = (a+sector(0,1))/(2**N),(d+centred(0,11*(N+1)))/(2**N)
    u = ((1-s)*logs[1]).fn('exp')
    z = a/(1-u)
    return z,(d-z*u*logs[1])/(1-u)

def kernel(x,b,n):
    require(x.lo > 0)
    root = x.fn('sqrt')
    if n == 8:
        root = root.fn('sqrt')
    z,zp = zeta(root+b)
    e = z.fn('exp')
    r = box('1.2' if n == 8 else 1)/(1+e)
    dr = -r*e/(1+e)*zp*root/((4 if n==8 else 2)*x)
    v,h = box(0),box(0)
    for _ in range(n):
        v,h = (1+v)*r, (1+v)*dr+h*r
    return v,h

def period2(x,b):
    return kernel(x,b,8)

def period3(x,b):
    return kernel(x,b,3)

def quad(x,c):
    return x*x+c,2*x

def certify(step,k,param,x):
    def orbit(y):
        starts = []
        derivative = box(1)
        for _ in range(k):
            require(all(y.lo>t.hi or y.hi<t.lo for t in starts))
            starts.append(y)
            y,dy = step(y,param)
            derivative = derivative*dy
        return y,derivative
    _,mu = orbit(x)
    require(0 < mu.lo and mu.hi < S)
    require(orbit(I(x.lo,x.lo))[0].lo > x.lo)
    require(orbit(I(x.hi,x.hi))[0].hi < x.hi)
    return mu

def bracket(step,k,params,outer,guesses,target):
    certify(step,k,sector(*params),outer)
    for i,(p,g) in enumerate(zip(params,guesses)):
        tiny = centred(g,'1e-30')
        require(outer.lo < tiny.lo <= tiny.hi < outer.hi)
        diff = certify(step,k,box(p),tiny)-target
        print('parameter',p,'multiplier minus target',diff)
        require(diff.hi < 0 if i==0 else diff.lo>0)

if __name__ == '__main__':
    m = certify(period3,3,box('0.7'),centred('0.247123203910103979776159506343','1e-29'))
    print('zeta period 3 multiplier',m)
    bracket(quad,3,('-1.754272429162371','-1.754272429162370'),
            centred('-0.003531785680636','1e-11'),
            ('-0.003531785680635070621377267318','-0.003531785680641104674955631088'),m)
    bracket(period2,2,('-0.131685397740632','-0.131685397740631'),
            centred('0.003257179107217','1e-9'),
            ('0.003257179107217092751272667884','0.003257179107217624246292381449'),box('0.75'))
    print('Both multiplier brackets certified.')
