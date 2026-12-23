#!/usr/bin/env python3
"""Independent checks for the mixed power tower note (atlas/proofs/mixed-tower-criterion.html).

    python3 atlas/verify_mixed_towers.py            print the results as JSON
    python3 atlas/verify_mixed_towers.py --write    also store them in atlas/mixed-tower-checks.json
    python3 atlas/verify_mixed_towers.py --check    fail if the stored results no longer match

Standard library only, double precision. The code was written from the
statements in the note and shares nothing with the scripts of the 23 December
2026 audit. These are numerical diagnostics. They support the statements and
may expose an error; they are not a proof and carry no interval certificates.
"""
import json
import math
import random
import sys
from pathlib import Path

SQ2 = math.sqrt(2)
LAM = 1 / SQ2                         # lambda_*
S = SQ2 - 1                           # s_*
T = SQ2 + 1                           # t_*
P_STAR = (3 - 2 * SQ2) * math.exp(2 * SQ2)
H0 = 8 - 4 * SQ2
INF = float("inf")
OUT = Path(__file__).resolve().parent / "mixed-tower-checks.json"


def require(ok, message):
    if not ok:
        raise ArithmeticError(message)


def minimise(log_caps):
    """Damped Newton on U_n with the tridiagonal Hessian. Returns (lambda, min U)."""
    n = len(log_caps)
    lam = [LAM] * n

    def value(l):
        total, prev = 0.0, LAM
        for a, cap in zip(l, log_caps):
            total += a * cap + (1 - a) * math.log((1 - a) / prev) + (1 + a) * math.log((1 + a) / a)
            prev = a
        return total

    current, stalled = value(lam), False
    for _ in range(500):
        grad, diag, off = [0.0] * n, [0.0] * n, [0.0] * (n - 1)
        for i, a in enumerate(lam):
            b = lam[i - 1] if i else LAM
            nxt = (1 - lam[i + 1]) / a if i < n - 1 else 0.0
            grad[i] = log_caps[i] - math.log((1 - a) / b) - 1 + math.log((1 + a) / a) - 1 / a - nxt
            diag[i] = 1 / (1 - a) + 1 / (a * a * (1 + a)) + nxt / a
            if i < n - 1:
                off[i] = 1 / a
        if max(abs(g) for g in grad) < 1e-11 or stalled:
            break
        ratio, rhs, pivot = [0.0] * n, [0.0] * n, diag[0]
        rhs[0] = -grad[0] / pivot
        for i in range(1, n):
            ratio[i - 1] = off[i - 1] / pivot
            pivot = diag[i] - off[i - 1] * ratio[i - 1]
            rhs[i] = (-grad[i] - off[i - 1] * rhs[i - 1]) / pivot
        step = rhs[:]
        for i in range(n - 2, -1, -1):
            step[i] = rhs[i] - ratio[i] * step[i + 1]
        # Stay inside (0, 1): go at most 90% of the way to the boundary, then backtrack (Armijo).
        scale = 1.0
        for a, s in zip(lam, step):
            if s > 0:
                scale = min(scale, 0.9 * (1 - a) / s)
            elif s < 0:
                scale = min(scale, 0.9 * a / -s)
        slope = sum(g * s for g, s in zip(grad, step))
        while True:
            trial = [a + scale * s for a, s in zip(lam, step)]
            new = value(trial)
            if new <= current + 1e-4 * scale * slope + 1e-15 * abs(current) or scale < 1e-14:
                break
            scale /= 2
        stalled = scale < 1e-14 or max(abs(scale * v) for v in step) < 1e-14
        lam, current = trial, new
    else:
        raise ArithmeticError("Newton iteration did not settle")
    return lam, current


def log_r(log_caps):
    """log R_n = log lambda_* + min U_n - 2n."""
    lam, minimum = minimise(log_caps)
    return math.log(LAM) + minimum - 2 * len(log_caps), lam


def caps(excess, n):
    return [math.log(P_STAR) + excess(i) for i in range(1, n + 1)]


def oscillation(alpha, beta, theta=math.pi):
    return lambda i: beta / i + alpha * math.cos(theta * i) / math.sqrt(i)


def symbol(theta):
    """Symbol of the bulk Hessian at the constant vector."""
    return 8 - 2 * SQ2 + 2 * SQ2 * math.cos(theta)


def exponent(alpha, beta, theta=math.pi):
    mean_square = alpha * alpha if abs(theta - math.pi) < 1e-12 else alpha * alpha / 2
    return SQ2 * beta - mean_square / symbol(theta)


def threshold_checks():
    c = 4 * (1 + LAM) / math.exp(-2 * LAM * S)
    limit = math.sqrt(12 / c)
    length, pair = T * math.exp(-S), P_STAR
    step = lambda x: 1.0 if x == INF else math.exp(pair * length * math.exp(-length * x))
    require(abs(step(math.exp(S)) - math.exp(S)) < 1e-12, "critical pair does not fix exp(s*)")
    lo, hi, n, rows = 1.0, INF, 0, []
    for target in (100, 1000, 10000, 100000):
        while n < target:
            a, b = step(hi), step(lo)
            lo, hi, n = min(a, b), max(a, b), n + 1
        width = lo ** -LAM - (0.0 if hi == INF else hi ** -LAM)
        rows.append({"pairs": n, "width": round(width, 9), "scaled": round(math.sqrt(n) * width, 9),
                     "gap_to_limit": round(limit - math.sqrt(n) * width, 6)})
    require(all(0 < r["gap_to_limit"] for r in rows), "scaled width passed the limit")
    require(rows[-1]["gap_to_limit"] < 1e-4, "scaled width is not approaching the limit")
    return {"P_star": round(P_STAR, 12), "lambda_star": round(LAM, 12),
            "scaled_width_limit": round(limit, 10), "stationary_word": rows}


def stationarity_check():
    """The minimiser satisfies equation (6) and its pairs map exp(Z_{i+1}) to exp(Z_i)."""
    rng = random.Random(11)
    worst_eq, worst_orbit = 0.0, 0.0
    for _ in range(40):
        n = rng.randint(1, 24)
        log_caps = [math.log(P_STAR) + rng.uniform(-6, 6) for _ in range(n)]
        _, lam = log_r(log_caps)
        z = [(1 - lam[i]) / (lam[i - 1] if i else LAM) for i in range(n)] + [0.0]
        t = [1 + 1 / a for a in lam]
        for i in range(n):
            worst_eq = max(worst_eq, abs(log_caps[i] - (math.log(z[i]) + z[i + 1] + t[i] - math.log(t[i]))))
            length = t[i] * math.exp(-z[i + 1])
            image = math.exp(log_caps[i]) * length * math.exp(-length * math.exp(z[i + 1]))
            worst_orbit = max(worst_orbit, abs(image - z[i]) / z[i])
    require(worst_eq < 1e-6 and worst_orbit < 1e-6, "stationarity equations failed")
    return {"profiles": 40, "largest_equation_6_residual": float(f"{worst_eq:.2e}"),
            "largest_relative_orbit_error": float(f"{worst_orbit:.2e}")}


def nelder_mead(fn, start, rng, iterations=4000):
    n = len(start)
    simplex = [start[:]] + [[v + (rng.uniform(0.2, 0.8) if j == i else 0.0) for j, v in enumerate(start)] for i in range(n)]
    scores = [fn(p) for p in simplex]
    for _ in range(iterations):
        order = sorted(range(n + 1), key=scores.__getitem__)
        simplex, scores = [simplex[i] for i in order], [scores[i] for i in order]
        if scores[-1] - scores[0] < 1e-14:
            break
        centre = [sum(p[j] for p in simplex[:-1]) / n for j in range(n)]
        point = lambda k: [c + k * (c - w) for c, w in zip(centre, simplex[-1])]
        reflected = point(1.0); fr = fn(reflected)
        if fr < scores[0]:
            expanded = point(2.0); fe = fn(expanded)
            simplex[-1], scores[-1] = (expanded, fe) if fe < fr else (reflected, fr)
        elif fr < scores[-2]:
            simplex[-1], scores[-1] = reflected, fr
        else:
            contracted = point(-0.5); fc = fn(contracted)
            if fc < scores[-1]:
                simplex[-1], scores[-1] = contracted, fc
            else:
                simplex = [simplex[0]] + [[(a + b) / 2 for a, b in zip(simplex[0], p)] for p in simplex[1:]]
                scores = [scores[0]] + [fn(p) for p in simplex[1:]]
    return min(scores)


def supremum_search():
    """Search all ratios, scales and inputs of short towers for a derivative above the formula."""
    rng = random.Random(7)

    def negative_log_derivative(params, log_caps):
        log_x, total = abs(params[0]), 0.0
        for i in range(len(log_caps) - 1, -1, -1):
            ratio = math.exp(log_caps[i]) / (1 + math.exp(-params[1 + 2 * i]))   # any 0 < p <= P_i
            scale = math.exp(min(params[2 + 2 * i], 50.0))                        # any L > 0
            z = ratio * scale * math.exp(-scale * math.exp(min(log_x, 50.0)))
            if z < 1e-300:
                return 1e9
            total += math.log(scale * z) + log_x                                  # |d log F / d log x|
            log_x = z
        return -(total + math.log(LAM) - LAM * log_x)

    rows, worst = [], -INF
    for _ in range(8):
        n = rng.randint(1, 4)
        log_caps = [math.log(P_STAR) + rng.uniform(-3, 3) for _ in range(n)]
        formula, _ = log_r(log_caps)
        best = -INF
        for _ in range(40):
            start = [rng.uniform(0, 1)] + [v for _ in range(n) for v in (rng.uniform(0, 6), rng.uniform(-2, 2))]
            fn = lambda q: negative_log_derivative(q, log_caps)
            found = -nelder_mead(fn, start, rng)
            best = max(best, found)
        worst = max(worst, best - formula)
        rows.append({"pairs": n, "formula_log_R": round(formula, 8), "search_log_R": round(best, 8)})
    require(worst < 1e-8, "a sampled derivative exceeded the formula")
    require(all(abs(r["formula_log_R"] - r["search_log_R"]) < 1e-6 for r in rows), "search did not reach the formula")
    return {"profiles": rows, "largest_search_minus_formula": float(f"{worst:.1e}")}


def doubling(excess, n):
    return 2 * (log_r(caps(excess, 2 * n))[0] - log_r(caps(excess, n))[0]) / math.log(2)


def oscillation_checks():
    alternating = []
    for alpha, beta in ((0, 1), (1, 1), (1, (1 + 1 / H0) / SQ2), (2, 1)):
        alternating.append({"alpha": alpha, "beta": round(beta, 5), "predicted": round(exponent(alpha, beta), 5),
                            "doubling": {str(n): round(doubling(oscillation(alpha, beta), n), 5) for n in (128, 2048, 32768)}})
    for row in alternating:
        require(abs(row["doubling"]["32768"] - row["predicted"]) < 0.003, "alternating exponent drifted")
    frequency = []
    for label, theta, alpha, beta in (("pi/2", math.pi / 2, 1, 1), ("2pi/3", 2 * math.pi / 3, 1.5, 1),
                                      ("1 rad", 1.0, 2, 1), ("2.5 rad", 2.5, 2, 1),
                                      ("pi/2, critical", math.pi / 2, 2, (1 + 2 / symbol(math.pi / 2)) / SQ2)):
        gamma = exponent(alpha, beta, theta)
        excess = oscillation(alpha, beta, theta)
        band = [log_r(caps(excess, n))[0] - gamma / 2 * math.log(n) for n in (1024, 4096, 16384, 65536)]
        frequency.append({"theta": label, "alpha": alpha, "beta": round(beta, 5), "symbol": round(symbol(theta), 5),
                          "predicted": round(gamma, 5),
                          "log_R_minus_half_gamma_log_n": [round(v, 4) for v in band],
                          "band_width": round(max(band) - min(band), 4)})
    require(all(row["band_width"] < 0.05 for row in frequency), "frequency law residual is not bounded")
    return {"h0": round(H0, 10), "alternating": alternating, "frequency": frequency}


def width_checks():
    """Width of the constructed tower against B_n^(-1/2)."""
    families = {"critical cap": lambda i: 0.0, "1/i": oscillation(0, 1),
                "1/i + (-1)^i/sqrt(i)": oscillation(1, 1), "1/i + 2(-1)^i/sqrt(i)": oscillation(2, 1)}
    rows, ratios = [], []
    for name, excess in families.items():
        b_n = 1.0
        for n in range(1, 401):
            log_caps = caps(excess, n)
            value, lam = log_r(log_caps)
            b_n += math.exp(-2 * value)
            if n in (25, 100, 400):
                z = [(1 - lam[i]) / (lam[i - 1] if i else LAM) for i in range(n)] + [0.0]
                ends = [1.0, INF]
                for i in range(n - 1, -1, -1):
                    length = (1 + 1 / lam[i]) * math.exp(-z[i + 1])
                    ends = [1.0 if x == INF else math.exp(math.exp(log_caps[i]) * length * math.exp(-length * x)) for x in ends]
                width = abs(ends[0] ** -LAM - ends[1] ** -LAM)
                ratios.append(width * math.sqrt(b_n))
                rows.append({"family": name, "pairs": n, "width": round(width, 6), "width_times_sqrt_B": round(ratios[-1], 4)})
    require(0.3 < min(ratios) and max(ratios) < 1.5, "constructed width left the expected band")
    return {"rows": rows, "ratio_range": [round(min(ratios), 4), round(max(ratios), 4)]}


def fixed_pair_example():
    """F(x) = exp(e^2 exp(-2x/e)) fixes e with slope -2; even truncations from 1 alternate."""
    step = lambda x: math.exp(math.e ** 2 * math.exp(-2 * x / math.e))
    slope = -2 / math.e * math.e ** 2 * math.exp(-2) * step(math.e)
    x, tail = 1.0, []
    for k in range(1, 51):
        x = step(x)
        if k >= 49:
            tail.append(round(x, 5))
    require(abs(step(math.e) - math.e) < 1e-12 and abs(slope + 2) < 1e-12, "fixed pair example failed")
    require(tail[0] > 30 and abs(tail[1] - 1) < 1e-4, "orbit did not alternate")
    return {"fixed_point": "e", "multiplier": round(slope, 12), "iterates_49_50": tail}


def run():
    return {
        "edition": "2026-12-23",
        "method": "standard library, double precision; diagnostics, not interval certificates",
        "threshold": threshold_checks(),
        "stationarity": stationarity_check(),
        "supremum_search": supremum_search(),
        "oscillation": oscillation_checks(),
        "constructed_widths": width_checks(),
        "fixed_pair_example": fixed_pair_example(),
        "status": "all checks passed",
    }


def main():
    results = run()
    text = json.dumps(results, ensure_ascii=False, indent=2) + "\n"
    if "--check" in sys.argv:
        require(OUT.read_text(encoding="utf-8") == text, "atlas/mixed-tower-checks.json is out of date")
        print("Mixed tower checks reproduce the stored results.")
        return
    if "--write" in sys.argv:
        OUT.write_text(text, encoding="utf-8")
    print(text, end="")


if __name__ == "__main__":
    main()
