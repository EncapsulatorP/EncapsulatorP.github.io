"""Independent finite numerical check; not interval-certified."""
import mpmath as m

m.mp.dps = 60

def G(s):
    r = 1 / (1 + m.exp(m.zeta(s)))
    return r + r*r + r**3

def B(s, a):
    return s - G(s)**a

def mu(s, a):
    return a * G(s)**(a-1) * m.diff(G, s)

def bracket(f, x, y):
    x, y = m.mpf(x), m.mpf(y)
    assert f(x)*f(y) < 0
    for _ in range(170):
        z = (x+y)/2
        if f(x)*f(z) <= 0:
            y = z
        else:
            x = z
    return (x+y)/2

for a, b in [(m.mpf('.25'), m.mpf('1.02')), (m.mpf('.35'), m.mpf('1.06'))]:
    print("alpha,b", a, b)
    for i, (lo, hi) in enumerate([('1.00000001','1.08'),('1.08','1.28'),('1.28','1.8')]):
        s = bracket(lambda s: B(s,a)-b,lo,hi)
        assert abs(B(s,a)-b)<m.mpf('1e-45')
        assert (abs(mu(s,a))<1)==(i!=1)
        print("x",m.nstr(G(s),25),"multiplier",m.nstr(mu(s,a),18))

s,a = m.findroot(lambda s,a: (mu(s,a)-1,m.diff(lambda u:mu(u,a),s)),(m.mpf('1.21'),m.mpf('.4')))
assert abs(mu(s,a)-1)<m.mpf('1e-45')
assert abs(m.diff(lambda u:mu(u,a),s))<m.mpf('1e-45')
print("candidate cusp", "s",m.nstr(s,25),"alpha",m.nstr(a,25),"b",m.nstr(B(s,a),25),"x",m.nstr(G(s),25))
print("B_sss",m.nstr(m.diff(lambda u:B(u,a),s,3),15),"B_salpha",m.nstr(m.diff(lambda v:m.diff(lambda u:B(u,v),s),a),15))
