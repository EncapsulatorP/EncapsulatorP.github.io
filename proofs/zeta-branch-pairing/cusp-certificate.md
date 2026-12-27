# Local right-hand cusp: an interval enclosure

For the specific kernel N=3, λ=1, on real s>1 write u=log G,
q=u', q'=u'', q''=u'''. Put B(s,α)=s−exp(αu(s)).
Then B_s=1−α q exp(αu) and
B_ss=−α exp(αu)(q'+α q²).
For α>0 and q>0 both vanish iff

    A(s) = −q'(s)/q(s)²,
    H(s) = A(s) q(s) exp(A(s)u(s)) − 1 = 0,
    α = A(s).

By differentiating and using q'+Aq²=0 identically,
A' = −q''/q² + 2(q')²/q³,
H' = exp(Au) A' q (1+A u).
At a zero of H, B_sα = −exp(Au) q(1+A u) and
B_sss = A exp(Au) q² A'.

## Enclosure

Run `python3 proofs/zeta-branch-pairing/cusp_interval.py`
from repo root (standard library only). Output is
`cusp-certificate.json`. This is a directed-interval computation;
in contrast to a high-precision point solve, all operations and
the series remainder are bounded over the entire input box.

- s ∈ [1.2090350357311478234982324, 1.2090350357311478234982326].
- α ∈ [0.42064860945642361063288, 0.42064860945642361063302].
- b ∈ [1.10483604815592571556214, 1.10483604815592571556222].
- x ∈ [0.00462578489346726372920483, 0.00462578489346726372920486].
- H(s_lower)>5.20e−25; H(s_upper)<−7.01e−25;
  H' ∈ (−6.108,−6.107) throughout the box.
- q>0, A>0, B_sα∈(2.998,3.000), B_sss∈(46.46,46.48).

H is continuous and strictly decreasing on the box (G is positive
and analytic on s>1 and q is enclosed away from zero). The intermediate
value theorem gives a unique zero there. At that zero both stated
nondegeneracy inequalities hold. The implicit function theorem
applied to B_s=0 yields a smooth α(s) locally; at the cusp
α'(s*)=0 and α''(s*)=−B_sss/B_sα<0 for **this fold curve**.
This proves a local maximum exponent at which the two nearby folds
coalesce. The auxiliary A(s) above is not that fold curve away
from the cusp; its A' is nonzero. This local certificate alone does not exclude other cusps or folds. The
separate [global proof](global-cusp-certificate.md) establishes the largest
real critical exponent for the default kernel; other λ,N and complex sheets
are outside both certificates.

## Rigorous Euler–Maclaurin derivative remainder

For s>1, M=128, m=8, write

    ζ(s) = Σ_{n=1}^{M−1} n^(−s) + M^(1−s)/(s−1) + M^(−s)/2
           + Σ_{k=1}^m B_(2k)/(2k)! · (s)_(2k−1) M^(1−s−2k) + R_m(s).

Here (s)_j is the rising factorial. The remainder is, up to sign,

    R_m(s) = (s)_(2m)/(2m)! ∫_M^∞ B̃_(2m)(x) x^(−s−2m) dx.

See [DLMF §25.2.9](https://dlmf.nist.gov/25.2.E9) and the standard
Euler–Maclaurin formula [§2.10.1](https://dlmf.nist.gov/2.10.E1).
For d=2m and x mod 1∈[0,1], the Bernoulli polynomial expansion gives
|B̃_d(x)|/d! ≤ K = Σ_{j=0}^d |binomial(d,j)B_j|/d!.
All B_j used in the code are exact fractions. For the kth normalized
derivative of x^(−s−d) bound its absolute integral over [M,∞)
using σ=min s in the box, ρ=σ+d−1>0:

    I_k = M^(−ρ)/k! Σ_{j=0}^k binomial(k,j)(log M)^(k−j) j!/ρ^(j+1).

Integration by parts gives this exact expression. Differentiation
under the integral is justified by x^(−σ−d)(log x)^k being integrable
on the common compact real box. Multiply by normalized derivative
bounds on the rising factorial and sum the Leibniz terms:
|R_m^(n)(s)|/n! ≤ K Σ_{j=0}^n [(s)_d]^(j)/j! · I_(n−j),
for n≤3. The rising-factorial derivatives are nonnegative for s>1.
The code widens the interval coefficients by those bounds (maximum
normalized remainder below 1.33e−30).

Taylor-coefficient operations are interval convolution, reciprocal,
exp and log recurrences, with directed arithmetic at precision 75.
Python Decimal's exp and ln are correctly rounded to nearest; each is
widened by one adjacent representable decimal in each direction.
All numeric inputs are decimal strings, integers or exact fractions.
The code rejects division by zero-containing intervals. Therefore
the computed signs and nondegeneracy enclosures do not rely on
unverified floating-point tolerances. This is a reproducible
computer-assisted interval argument, not an independently reviewed
or Lean-kernel-verified certificate.

## Lean scope

`CuspReduction.lean` proves (subject to compiling in the pinned
toolchain) the derivative relations, scalar reduction, unique-zero
criterion, and a conditional theorem for the explicit box using
Mathlib's true zeta kernel. The interval/analytic hypotheses of
`BoxCertificate` are transparent proof obligations, not axioms.
An unconditional Lean theorem requires formalization of the Euler–Maclaurin
derivative remainder and directed interval verifier inside Lean and construction
of that certificate. In particular, do not
replace it with an oracle, `sorry`, `admit`, or a decimal equality.
