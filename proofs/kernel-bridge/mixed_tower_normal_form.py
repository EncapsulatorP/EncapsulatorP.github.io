"""The critical mixed-tower pair is the slope -1 normal form.

Standard library only. Run: python3 mixed_tower_normal_form.py

In the coordinate u = x^(-lambda*), lambda* = 1/sqrt(2), the critical repeating
pair F(x) = exp(P* L e^(-L x)) becomes G(u) = F(u^(-1/lambda*))^(-lambda*).
Expanding G at its fixed point u* as  -(u - u*) + a (u - u*)^2 + b (u - u*)^3
this script checks, with third-order Taylor arithmetic in double precision:

  1. G(u*) = u* and G'(u*) = -1;
  2. a^2 + b = c/6 with c = 4 (1 + lambda*) e^(2 lambda* s*), s* = sqrt(2) - 1;
  3. the width constant 2 / sqrt(2 (a^2 + b)) equals sqrt(12/c) = 0.9890730646...,
     the limit of sqrt(n) * width stated on the mixed-tower page.
"""
import math

N = 4  # coefficients kept: orders 0..3


def mul(p, q):
    r = [0.0] * N
    for i, x in enumerate(p):
        for j, y in enumerate(q):
            if i + j < N:
                r[i + j] += x * y
    return r


def scale(p, k):
    return [k * x for x in p]


def exp_series(p):
    """exp of a truncated series, by the recurrence e' = p' e."""
    e = [math.exp(p[0])] + [0.0] * (N - 1)
    for n in range(1, N):
        e[n] = sum(k * p[k] * e[n - k] for k in range(1, n + 1)) / n
    return e


def log_series(p):
    """log of a truncated series with positive constant term."""
    l = [math.log(p[0])] + [0.0] * (N - 1)
    for n in range(1, N):
        l[n] = (p[n] - sum(k * l[k] * p[n - k] for k in range(1, n)) / n) / p[0]
    return l


def power(p, alpha):
    return exp_series(scale(log_series(p), alpha))


def main():
    s = math.sqrt(2) - 1
    lam = 1 / math.sqrt(2)
    cap = (3 - 2 * math.sqrt(2)) * math.exp(2 * math.sqrt(2))
    L = (s + 2) * math.exp(-s)
    u_star = math.exp(s) ** (-lam)

    u = [u_star, 1.0, 0.0, 0.0]
    x = power(u, -1 / lam)
    inner = scale(exp_series(scale(x, -L)), cap * L)   # log F(x)
    g = exp_series(scale(inner, -lam))                 # F(x)^(-lambda*)

    a, b = g[2], g[3]
    c = 4 * (1 + lam) * math.exp(2 * lam * s)
    width = 2 / math.sqrt(2 * (a * a + b))
    rows = [
        ("G(u*) - u*", g[0] - u_star, 0.0),
        ("G'(u*)", g[1], -1.0),
        ("a^2 + b", a * a + b, c / 6),
        ("sqrt(n) * width", width, math.sqrt(12 / c)),
    ]
    ok = True
    for name, got, want in rows:
        good = abs(got - want) < 1e-10
        ok = ok and good
        print(f"{name:18s} {got: .12f}   expected {want: .12f}   {'ok' if good else 'MISMATCH'}")
    raise SystemExit(0 if ok else 1)


if __name__ == "__main__":
    main()
