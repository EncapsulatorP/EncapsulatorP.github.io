"""Global right-real cusp proof certificate, using the directed-interval
Euler–Maclaurin machinery in cusp_interval.py. No Lean attestation.
See global-cusp-certificate.md for the analytic reasoning and scope.
"""
from decimal import Decimal as D, localcontext
from fractions import Fraction as F
from math import factorial
import json
from cusp_interval import I, zeta_jet, evaluate

S_LO = "1.2090350357311478234982324"
S_HI = "1.2090350357311478234982326"
A_LO = "0.42064860945642361063288"
A_HI = "0.42064860945642361063302"
CENTRAL = ("1.18", "1.24")
COMPACT = ("1.125", "2")
ALPHA = I(A_LO, A_HI)
A0 = I(A_LO)
EXP_ONE = I(1).exp()

def exp_lower(x, n=16):
    return sum((x**i / factorial(i) for i in range(n+1)), F(0))

def exp_upper(x, n=16):
    # geometric bound on the positive Taylor tail (ratio <= x/(n+2))
    assert 0 < x < n+2
    return exp_lower(x,n)+x**(n+1)/factorial(n+1)/(1-x/F(n+2))

def analytic_constants():
    """Exact rational gates for exterior tails and small alpha."""
    c, d, a = F(11,20), F(46,125), F(21,50)
    z = 8+c  # s <= 9/8 -> z > 8+c
    y = z-c
    assert F(A_LO)>a
    assert a*z>1 and 2*y-a*(y*y+d)<0 and 2-2*a*y<0
    upper = a*(y*y+d)/exp_lower(a*z)
    assert upper<1
    # Far-tail s>=2: previous written bound, independent of alpha.
    assert (F(2)-F(1,2))**2+d < 2*exp_lower(F(1),7)
    # For alpha<=1/4 choose s=1+alpha/2; r<1/3, q>(23/26)*(-zeta').
    assert exp_lower(F(1),7)>2 and exp_upper(F(1))<3
    assert 3*F(5,6)**8<1  # 3^(-1/8)>5/6
    assert 2+F(27,104)<F(23,10)
    assert exp_upper(F(23,10))<10
    lower = 16*F(23,26)*F(5,6)/10
    assert lower>1
    return {"near_pole_mu_upper":str(upper),"small_alpha_mu_lower":str(lower)}

def derivatives(box):
    z, _ = zeta_jet(box)
    r = 1/(1+z.exp())
    # Stable form: G=exp(-zeta)*(1-r^3), so u=log G.
    u = -z+(1-r*r*r).log()
    return u.c[0],u.c[1],2*u.c[2],6*u.c[3]

def outside(box):
    u,q,qp,qpp=derivatives(box)
    L=-u
    if q.lo<=0 or L.lo<=0: return None
    # For alpha>=A_LO maximize alpha*exp(-alpha L) on that half-line.
    if (A0*L).lo>=1:
        bound=A0*q*(A0*u).exp()
    else:
        bound=q/(EXP_ONE*L)
    if bound.hi<1:return bound.hi
    return None

def central(box):
    u,q,qp,qpp=derivatives(box)
    if q.lo<=0 or (-A0*u).lo<=1:return None
    # Second s derivative of log multiplier at the actual cusp alpha.
    # q is positive so this derivative exists.
    curv=qpp/q-(qp/q)**2+ALPHA*qp
    if curv.hi<0:return curv.hi
    return None

def certify(l,r,rule,max_depth=22):
    stack=[(D(l),D(r),0)]
    accepted=[]
    while stack:
        lo,hi,depth=stack.pop()
        try: bound=rule(I(lo,hi))
        except AssertionError: bound=None  # interval too wide for safe division/log
        if bound is not None:
            accepted.append((lo,hi,bound));continue
        if depth>=max_depth:raise RuntimeError(f"Uncertified interval {lo}..{hi}")
        # Decimal endpoints are exact dyadic subdivisions in this bounded depth.
        with localcontext() as ctx:
            ctx.prec=75
            mid=(lo+hi)/2
            assert lo<mid<hi and 2*mid==lo+hi
        stack.extend([(mid,hi,depth+1),(lo,mid,depth+1)])
    accepted.sort()
    assert accepted[0][0]==D(l) and accepted[-1][1]==D(r)
    assert all(a[1]==b[0] for a,b in zip(accepted,accepted[1:]))
    return {"boxes":len(accepted),"max_upper":str(max(b[2] for b in accepted)),
            "coverage":[l,r]}

def main():
    if not __debug__:raise RuntimeError("Assertions must be enabled")
    tails=analytic_constants()
    lo,hi,whole=evaluate(I(S_LO)),evaluate(I(S_HI)),evaluate(I(S_LO,S_HI))
    assert lo["H"].lo>0 and hi["H"].hi<0 and whole["H_prime"].hi<0
    assert ALPHA.contains(whole["alpha"])
    assert D(CENTRAL[0])<D(S_LO)<D(S_HI)<D(CENTRAL[1])
    assert whole["q"].lo>0 and whole["B_salpha"].lo>0 and whole["B_sss_at_root"].lo>0
    u,q,_,_=derivatives(I(S_LO,S_HI))
    assert (-I("0.25")*u).lo>1 and A0.lo>D("0.25")
    # Consequence: alpha↦mu(s*,alpha) strictly decreases on [1/4,∞),
    # so below alpha* it is strictly >1 down to alpha=1/4.
    left=certify(COMPACT[0],CENTRAL[0],outside)
    right=certify(CENTRAL[1],COMPACT[1],outside)
    middle=certify(*CENTRAL,central)
    print(json.dumps({"scope":"global threshold on real s>1 only; written proof + directed intervals, not Lean",
      "alpha_star":[A_LO,A_HI],"s_star":[S_LO,S_HI],
      "tails":tails,"left":left,"right":right,"central":middle,
      "local_H_signs":[lo["H"].result(),hi["H"].result()],
      "local_H_prime":whole["H_prime"].result(),
      "quarter_alpha_L_lower":str((-I("0.25")*u).lo)},indent=2))

if __name__=="__main__":main()
