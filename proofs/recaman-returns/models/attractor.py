#!/usr/bin/env python3
"""A rational contraction certificate for the simultaneous alpha=0 twin map.

No third-party packages. In certify(), integer and Fraction arithmetic determine
every bound. Floating-point simulation is a separate, optional sanity check.
"""
import cmath
from fractions import Fraction as F
from math import factorial, floor, ceil, log, pi, tanh
import sys

# Pointwise bounds. Boundaries of interval operations are rounded outwards.
S = 10**30

class I:
    def __init__(self, lo, hi=None):
        if hi is None:
            hi = lo
        assert not isinstance(lo, float) and not isinstance(hi, float)
        assert lo <= hi
        self.l = F(floor(F(lo)*S), S)
        self.u = F(ceil(F(hi)*S), S)

    def __neg__(self):
        return I(-self.u, -self.l)

    def __add__(self, other):
        y = wrap(other)
        return I(self.l + y.l, self.u + y.u)

    __radd__ = __add__

    def __sub__(self, other):
        return self + (-wrap(other))

    def __rsub__(self, other):
        return wrap(other) + (-self)

    def __mul__(self, other):
        y = wrap(other)
        p = [a*b for a in (self.l, self.u) for b in (y.l, y.u)]
        return I(min(p), max(p))

    __rmul__ = __mul__

    def __truediv__(self, other):
        y = wrap(other)
        assert y.l > 0
        return self * I(1/y.u, 1/y.l)

    def magnitude(self):
        return max(abs(self.l), abs(self.u))

    def decimal(self, places=18):
        scale = 10**places
        a, b = floor(self.l*scale), ceil(self.u*scale)
        def render(z):
            return ('-' if z<0 else '') + str(abs(z)//scale) + '.' + str(abs(z)%scale).zfill(places)
        return '[' + render(a) + ', ' + render(b) + ']'

def wrap(a):
    return a if isinstance(a, I) else I(a)

def alternating(x, kind):
    # On [0, 1/2] all three Taylor series alternate with decreasing magnitudes.
    assert 0 <= x <= F(1,2)
    first = int(kind != 'cos')
    def term(k):
        m = 2*k+first
        return (-1)**k * x**m / (m if kind == 'atan' else factorial(m))
    p = sum(term(k) for k in range(26))
    return I(p, p+term(26))

def sincos(angle):
    sin = I(alternating(angle.l, 'sin').l, alternating(angle.u, 'sin').u)
    cos = I(alternating(angle.u, 'cos').l, alternating(angle.l, 'cos').u)
    return sin, cos

def ln(a):
    # log(a) = 2 atanh(t). The first omitted denominator bounds the tail.
    t = (a-1)/(a+1)
    assert 0 < t < 1
    n = 40
    p = 2*sum(t**(2*k+1)/(2*k+1) for k in range(n))
    return I(p, p + 2*t**(2*n+1)/((2*n+1)*(1-t*t)))

def exp_bound(t):
    assert 0 <= t <= 9
    n = 80
    p = sum(t**k / factorial(k) for k in range(n))
    return I(p, p + t**n / factorial(n) / (1-t/(n+1)))

def exp_iv(z):
    return I(exp_bound(z.l).l, exp_bound(z.u).u)

def th(z):
    e = exp_iv(2*z)
    return (e-1)/(e+1)

def certify():
    # Machin's identity followed by angle reduction at the rational centres.
    P = 16*alternating(F(1,5),'atan')-4*alternating(F(1,239),'atan')
    x, y = F('1.15'), F('1.983')
    def C_and_D(t, angle, sign):
        s, c = sincos(angle)
        # sin(pi*t) = -s in both cases.
        return ((2+7*t-(2+5*t)*sign*c)/4,
                (7-5*sign*c-(2+5*t)*P*s)/4)
    X, Dx = C_and_D(x, P*(x-1), -1)
    Y, Dy = C_and_D(y, P*(2-y), 1)
    A, B = ln(x)/X, ln(y)/Y
    L = (A+B)/2
    difference = th(X)-th(Y)
    gamma = (B-A)/difference
    c = exp_iv(L)
    for name, value in [('c', c), ('gamma',gamma), ('half-kick',(B-A)/2)]:
        print(name, value.decimal())
    assert 0 < difference.l and difference.u < F('.24')
    assert (B-A).l > F('.65')
    assert 0 < A.l and A.u < F('.033')
    assert 0 < B.l and B.u < F('.688')
    # At the real anchor the imaginary and real variations decouple.
    rho = x*A*Dx
    assert F('.003806') < rho.l <= rho.u < F('.003807')
    assert (y*B*Dy).magnitude() < F('.003048')
    ax = gamma*Dx*(1-th(X)*th(X))/2
    ay = gamma*Dy*(1-th(Y)*th(Y))/2
    rowx = (x*(A*Dx-X*ax)).magnitude() + F('.08')*(x*X*ay).magnitude()
    rowy = (y*(B*Dy-Y*ay)).magnitude() + (y*Y*ax).magnitude()/F('.08')
    assert max(rowx, rowy) < F('.00376')
    print('anchor spectral radius', rho.decimal())

    # Parameter perturbation at the centres, for the entire rectangle.
    cs = I('1.4335','1.4339')
    gs = I('2.728','2.731')
    assert cs.l < c.l <= c.u < cs.u
    assert gs.l < gamma.l <= gamma.u < gs.u
    assert (cs-c).magnitude()/cs.l < F('.00015')
    assert (gs-gamma).magnitude() < F('.002')
    eps = F('.00039')
    assert F('.00015') + F('.002')*difference.u/2 < eps

    # Closed polydisk in the complex max norm. M bounds |C'|, W bounds |C|,
    # H bounds sech^2(Re C). The norm of either differential dA or dB is D.
    r = F('0.005')
    assert 1/(1-P.u*r) < F('1.02')
    D = F('.118')
    variables = [
        (x, X, Dx, A, F('.245'), F('4.25'), F('.001'), F('1.16')),
        (y, Y, Dy, B, F('.2'), F('1'), F('.43'), F('2')),
    ]
    assert gs.u/2 * sum(M*H for _,_,_,_,M,_,H,_ in variables) < D
    assert (B-A).l/2 - eps - D*r > F('.326')
    for t, V, derivative, U, M, W, H, image in variables:
        second = F('1.02')*(10*P.u+(2+5*(t+r))*P.u**2)/4
        assert derivative.magnitude()+r*second < M
        assert V.u+M*r < W
        lower = V.l-M*r
        assert lower > 0 and 1-th(I(lower)).l**2 < H
        # |exp(w)-1| <= |w|/(1-|w|) for |w|<1.
        assert W*eps < 1
        shift = t*W*eps/(1-W*eps)
        assert shift < F('0.002')
        dev = M*r*U.u + W*(eps+D*r)
        assert dev < 1 and t/(1-dev) < image
        row = image*((U.u+eps+D*r)*M+W*D)
        assert row < F('.6')
        assert shift + row*r < r
        print('centre', t, 'max drift <', I(shift).decimal(8),
              'row bound', I(row).decimal(8))
    print('PASS: q < 3/5 on each complex polydisk of radius 1/200.')

def simulate():
    # Floating-point tests are deliberately separate from the certificate.
    def C(z):
        return (2+7*z-(2+5*z)*cmath.cos(pi*z))/4
    def step(z, w, c, g):
        Z, W = C(z), C(w)
        kick = g*(tanh(Z.real)-tanh(W.real))/2
        return (cmath.exp(Z*(log(c)-kick)), cmath.exp(W*(log(c)+kick)))
    x, y = 1.15, 1.983
    defaults = (1.4336925837788569, 2.7298290025318253)
    assert max(abs(a-b) for a,b in zip(step(x,y,*defaults),(x,y))) < 1e-13
    checks = 0
    for c,g in [defaults]+[(c,g) for c in (1.4335,1.4339) for g in (2.728,2.731)]:
        for X,Y in ((x,y),(y,x)):
            for j in range(8):
                for k in range(8):
                    z=X+.00499*cmath.exp(1j*pi*j/4)
                    w=Y+.00499*cmath.exp(1j*pi*k/4)
                    for _ in range(20):
                        z,w = step(z,w,c,g)
                        assert max(abs(z-X),abs(w-Y)) < .005
                    Z,W = step(z,w,c,g)
                    assert max(abs(z-Z),abs(w-W)) < 1e-12
                    checks += 1
    print('PASS:',checks,'complex trajectories, including the four parameter corners.')

if __name__ == '__main__':
    if not __debug__:
        sys.exit('Rerun with Python assertions enabled.')
    certify()
    simulate()
