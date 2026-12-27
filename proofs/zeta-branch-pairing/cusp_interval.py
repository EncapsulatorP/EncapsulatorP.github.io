"""Directed-decimal enclosure of the local right-hand cusp, N=3, lambda=1.

No external libraries. Decimal basic arithmetic uses directed rounding;
exp and ln are correctly rounded to nearest by Decimal and are widened by
one adjacent representable number on each side. Analytic remainder bounds
are documented in cusp-certificate.md. This is an independent executable
interval certificate, NOT a Lean kernel certificate.
"""
from decimal import Decimal as D, Context, ROUND_FLOOR, ROUND_CEILING, ROUND_HALF_EVEN
from fractions import Fraction
from math import comb, factorial
import json

PREC = 75
DOWN = Context(prec=PREC, rounding=ROUND_FLOOR)
UP = Context(prec=PREC, rounding=ROUND_CEILING)
NEAR = Context(prec=PREC, rounding=ROUND_HALF_EVEN)

class I:
    def __init__(self, lo, hi=None):
        self.lo = D(lo)
        self.hi = D(lo if hi is None else hi)
        assert self.lo <= self.hi
    def __add__(self, other):
        b = iv(other)
        return I(DOWN.add(self.lo,b.lo), UP.add(self.hi,b.hi))
    __radd__ = __add__
    def __neg__(self):
        # Decimal unary - otherwise rounds in the default context.
        return I(self.hi.copy_negate(),self.lo.copy_negate())
    def __sub__(self, other): return self + (-iv(other))
    def __rsub__(self, other): return iv(other) + (-self)
    def __mul__(self, other):
        b=iv(other)
        return I(min(DOWN.multiply(x,y) for x in (self.lo,self.hi) for y in (b.lo,b.hi)),
                 max(UP.multiply(x,y) for x in (self.lo,self.hi) for y in (b.lo,b.hi)))
    __rmul__ = __mul__
    def reciprocal(self):
        assert self.lo > 0 or self.hi < 0, "division by interval containing zero"
        return I(DOWN.divide(D(1),self.hi),UP.divide(D(1),self.lo))
    def __truediv__(self,other): return self*iv(other).reciprocal()
    def __rtruediv__(self,other): return iv(other)*self.reciprocal()
    def __pow__(self,n):
        assert isinstance(n,int) and n>=0
        y=I(1)
        for _ in range(n): y=y*self
        return y
    def exp(self):
        return I(NEAR.next_minus(NEAR.exp(self.lo)),NEAR.next_plus(NEAR.exp(self.hi)))
    def log(self):
        assert self.lo>0
        return I(NEAR.next_minus(NEAR.ln(self.lo)),NEAR.next_plus(NEAR.ln(self.hi)))
    def contains(self, other):
        b=iv(other)
        return self.lo<=b.lo and b.hi<=self.hi
    def __repr__(self): return f"[{self.lo}, {self.hi}]"
    def result(self): return [str(self.lo),str(self.hi)]

def iv(x):
    if isinstance(x,I): return x
    if isinstance(x,Fraction): return I(x.numerator)/I(x.denominator)
    # Disallow binary floating-point inputs.
    assert not isinstance(x,float)
    return I(x)

ORDER=3
class J:
    """Interval Taylor coefficients f^(k)/k! at points in an input interval."""
    def __init__(self, co):
        self.c=list(map(iv,co))
        self.c += [I(0)]*(ORDER+1-len(self.c))
        assert len(self.c)==ORDER+1
    def __add__(self, other):
        b=jet(other)
        return J([x+y for x,y in zip(self.c,b.c)])
    __radd__=__add__
    def __neg__(self): return J([-x for x in self.c])
    def __sub__(self,other): return self+(-jet(other))
    def __rsub__(self,other): return jet(other)+(-self)
    def __mul__(self,other):
        b=jet(other)
        return J([sum(self.c[k]*b.c[n-k] for k in range(n+1)) for n in range(ORDER+1)])
    __rmul__=__mul__
    def inv(self):
        a=self.c
        y=[1/a[0]]
        for n in range(1,ORDER+1):
            y.append(-y[0]*sum(a[k]*y[n-k] for k in range(1,n+1)))
        return J(y)
    def __truediv__(self,other): return self*jet(other).inv()
    def __rtruediv__(self,other): return jet(other)*self.inv()
    def exp(self):
        a=self.c
        y=[a[0].exp()]
        for n in range(1,ORDER+1):
            y.append(sum(a[k]*k*y[n-k] for k in range(1,n+1))/n)
        return J(y)
    def log(self):
        a=self.c
        v=self.inv().c
        return J([a[0].log()]+[sum(a[k]*k*v[n-k] for k in range(1,n+1))/n for n in range(1,ORDER+1)])

def jet(x): return x if isinstance(x,J) else J([x])

BERNOULLI={0:Fraction(1),1:Fraction(-1,2),2:Fraction(1,6),4:Fraction(-1,30),
  6:Fraction(1,42),8:Fraction(-1,30),10:Fraction(5,66),12:Fraction(-691,2730),
  14:Fraction(7,6),16:Fraction(-3617,510)}
M=128
M_ORDER=8
def rising(s,n):
    out=jet(1)
    for k in range(n):out=out*(s+k)
    return out

def zeta_jet(box):
    s=J([box,1]); lm=I(M).log()
    # Euler–Maclaurin including B_16.
    zz=jet(0)
    for n in range(1,M):
        zz=zz+(-s*I(n).log()).exp()
    zz=zz+((1-s)*lm).exp()/(s-1)+(-s*lm).exp()/2
    for k in range(1,M_ORDER+1):
        ck=BERNOULLI[2*k]/factorial(2*k)
        zz=zz+rising(s,2*k-1)*((1-s-2*k)*lm).exp()*ck
    # Uniform |periodic B_16|/16! bounded by sum of absolute coefficients.
    d=2*M_ORDER
    K=sum(abs(Fraction(comb(d,j))*BERNOULLI.get(j,Fraction(0))) for j in range(d+1))/factorial(d)
    p=rising(s,d).c
    rho=I(box.lo)+d-1
    pref=(-rho*lm).exp()
    # Integral of x^(-s-d) (ln x)^k / k! for x>=M.
    integ=[]
    for k in range(ORDER+1):
        integ.append(pref*sum(lm**(k-j)*comb(k,j)*factorial(j)/rho**(j+1) for j in range(k+1))/factorial(k))
    err=[(iv(K)*sum(p[j]*integ[n-j] for j in range(n+1))).hi for n in range(ORDER+1)]
    return J([z+I(e.copy_negate(),e) for z,e in zip(zz.c,err)]),err

def evaluate(box):
    z,remainder=zeta_jet(box)
    r=1/(1+z.exp())
    g=r+r*r+r*r*r
    u=g.log().c
    q=u[1]; qp=u[2]*2; qpp=u[3]*6
    alpha=-qp/q**2
    a_prime=-qpp/q**2+2*qp**2/q**3
    ea=(alpha*u[0]).exp()
    H=alpha*q*ea-1
    mixed=-ea*q*(1+alpha*u[0])
    third=alpha*ea*q**2*a_prime
    derivative=ea*a_prime*q*(1+alpha*u[0])
    return {"s":box,"alpha":alpha,"b":box-ea,"x":g.c[0],"q":q,"H":H,"H_prime":derivative,
      "alpha_prime":a_prime,"B_salpha":mixed,"B_sss_at_root":third,
      "remainder_max":I(0,max(remainder))}

def main():
    if not __debug__: raise RuntimeError("Run without -O: assertions enforce the certificate")
    # Deliberately finite box, not a global count of cusp points.
    l="1.2090350357311478234982324"
    r="1.2090350357311478234982326"
    lo=evaluate(I(l)); hi=evaluate(I(r)); whole=evaluate(I(l,r))
    assert lo["H"].lo>0 and hi["H"].hi<0, "no certified sign change"
    assert whole["H_prime"].hi<0 and whole["alpha"].lo>0 and whole["q"].lo>0
    assert whole["B_salpha"].lo>0 and whole["B_sss_at_root"].lo>0
    # Explicit outward decimal bounds suitable for citation.
    bounds={"s":I(l,r),"alpha":I("0.42064860945642361063288","0.42064860945642361063302"),
      "b":I("1.10483604815592571556214","1.10483604815592571556222"),
      "x":I("0.00462578489346726372920483","0.00462578489346726372920486")}
    for name,b in bounds.items():assert b.contains(whole[name]),(name,b,whole[name])
    result={"method":"Decimal directed intervals; Euler–Maclaurin B16 and derivative remainder",
      "scope":"unique local nondegenerate cusp for N=3, lambda=1; not global",
      "bounds":{k:v.result() for k,v in bounds.items()},
      "H_lower_endpoint":lo["H"].result(),"H_upper_endpoint":hi["H"].result(),
      "intervals":{k:v.result() for k,v in whole.items()}}
    print(json.dumps(result,indent=2))

if __name__=="__main__":main()
