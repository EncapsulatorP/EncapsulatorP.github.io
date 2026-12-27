# Global real critical exponent of the default zeta kernel

**Evidence:** analytical proof with directed-decimal interval arithmetic on a
compact domain, exact rational tail inequalities. The conditional Lean reduction
compiled in [pinned CI](https://github.com/EncapsulatorP/EncapsulatorP.github.io/actions/runs/52098209662); its analytic certificate hypotheses are not yet kernel-verified. The theorem is for real s>1,
a=0, N=3, λ=1 only. It does not classify complex-sheet attractors.

Let z=ζ(s), r=(1+exp z)⁻¹, G=r+r²+r³, u=log G, L=−u,
q=u′>0, and μ(s,α)=α q exp(αu). The shift is B=s−exp(αu) and B_s=1−μ.
Define an exact critical exponent α* by the property

    (∃ s>1 : B_s(s,α)<0)  ⇔  0<α<α*       (α>0).

The local cusp certificate determines s* as the unique root in its stated
box of H(s)=A(s)q(s)exp(A(s)u(s))−1 with A=−q′/q².
Set α*=A(s*) exactly, not equal to a rounded decimal.

## Enclosure and classification

The local interval is

    1.2090350357311478234982324 ≤ s* ≤ 1.2090350357311478234982326
    0.42064860945642361063288 ≤ α* ≤ 0.42064860945642361063302.

The following proves this local cusp is the global critical exponent:

- α>α*: μ(s,α)<1 for every s>1.
- α=α*: μ(s,α)≤1, with equality **only** at s=s*.
- 0<α<α*: μ(s,α)>1 at some s>1 (the real shift curve is not monotone).
- At the critical point B_s=B_ss=0; the local certificate proves
  B_sss>0 and B_sα>0. This is a nondegenerate cusp, not an ordinary fold.

Thus the former sufficient bound 0.434 can be replaced by the exact
implicitly defined threshold, with a certified enclosure of width 1.4e−22.
This is a global classification of the **sign of B_s** and of the
highest exponent admitting a negative-slope region, not a count of all
stationary points below the threshold.

## Proof

Write a₀=0.42064860945642361063288 (the lower enclosure endpoint).
We show that all states outside J=[1.18,1.24] satisfy μ<1 whenever
α≥a₀, and inside J the multiplier at α* has a unique maximum.

### Exterior: near-pole and large-state tails

The previous no-fold proof gives for 1<s≤2, with c=11/20 and d=46/125,

    μ(s,α)< α[(z−c)²+d] exp(−α z),  z>1/(s−1)+c.

For 1<s≤9/8, z>8+c. Since a₀>21/50=:a and az>1, the expression
α exp(−α z) decreases for α≥a; replace α by a. For y=z−c≥8, the
derivative of (y²+d) exp(−a(y+c)) has sign 2y−a(y²+d), negative at
8 and strictly decreasing on [8,∞). The rational check of the truncated
positive exponential series proves a(64+d)exp(−a(8+c))<1
(the upper bound is below 0.746). This excludes every state in the pole tail.

For s≥2, the integral comparison gives 1<z<2, and using c=1/2,
maximizing over positive α gives μ<[(z−c)²+d]/(ez)<0.482,
as in the elementary sufficient bound.

### Exterior: compact complement

On each interval in [9/8,1.18] and [1.24,2], evaluate u,q,q′,q″
from the directed Euler–Maclaurin jet (see [local certificate](cusp-certificate.md)).
The stable expression used is u=−ζ+log(1−r³).
If a₀ L≥1 over the box, the maximum of α exp(−αL) for α≥a₀
is attained at a₀; enclose a₀q exp(a₀u). Otherwise use the global
envelope q/(eL). Each accepted box has interval upper bound below 1.
The directed calculation verifies a gap-free cover by 15 and 18 boxes,
respectively, with the largest computed upper bounds below 0.995390
and 0.998920. Subdivision does not replace the continuous domain by samples.

### Center: the actual cusp is the unique maximum

On J the certificate verifies a₀L>1 and q>0, and, for every α in the
local exponent enclosure,

    ∂²_s log μ = q″/q − (q′/q)² + α q′ < 0.

Eight closed interval boxes cover J; the largest computed upper bound
on this second derivative is below −3.7185.
At s*, μ(s*,α*)=1 and ∂_s log μ(s*,α*)=q′/q+α*q=0
by the defining cusp equations. Strict concavity gives the unique global
maximum on J at s*. In particular μ(s,α*)<1 for s∈J other than s*.
Since a₀L>1, μ(s,α) strictly decreases in α on [a₀,∞) throughout J.
Together with the exterior proof, this gives strict exclusion for
every α>α*, and only one equality point at α*.

### Exponents below the cusp

At s* the certificate gives L/4>1.344, so μ(s*,α) strictly decreases
on [1/4,∞). As μ(s*,α*)=1, it exceeds 1 for 1/4≤α<α*.

For 0<α≤1/4 take s=1+α/2. The Dirichlet integral bound gives
ζ(s)≤1+2/α and r<1/3. Using the geometric-sum identity

    q = (−ζ′) [1−3r³(1−r)/(1−r³)] > (23/26)(−ζ′),
    L = ζ−log(1−r³) < ζ+1/26.

The second inequality follows by integrating 1/(1−x) on [0,r³].
Since log(x)x^(−s) decreases for x≥3 (e<3), summing from n=3
dominates its integral there. Integration by parts yields

    −ζ′(s) ≥ 3^(1−s)[log(3)/(s−1)+1/(s−1)²]
            > (5/6)·4/α²,

where 3^(−α/2)≥3^(−1/8)>5/6. Thus αL<2+27/104<2.3,
and exp(2.3)<10 via a rational Taylor upper bound. Consequently

    μ(s,α)> α·(23/26)·(5/6)·4/α² /10 ≥ 46/39 >1.

This completes the threshold characterization for every positive α.
Uniqueness follows immediately from the equivalence: two distinct critical
exponents would disagree on the larger/smaller boundary test.

## Fixed-point consequence

For b>1 and α≥α*, B is strictly increasing (at equality its derivative
vanishes at only one state), tends to 1 as s→1+, and tends to infinity
as s→∞. Therefore exactly one real nonnegative fixed point exists.
The s-map T(s)=b+G(s)^α is increasing and maps into a bounded positive
interval. Its iterates from either side of the fixed point are monotone
after their first update and bounded, and continuity forces their limit
to be the unique fixed point. For α>α* the previous uniform-contraction
argument applies on the forward compact interval; at α* one must not
claim a strict contraction at the critical shift.

## Reproduction and scope

From repository root:
    
    python3 proofs/zeta-branch-pairing/global_cusp_interval.py
    python3 proofs/zeta-branch-pairing/cusp_interval.py

The prior interval implementation uses 75-digit directed Decimal
arithmetic, a rigorous Euler–Maclaurin derivative remainder, and outward
rounding for exp/log. Exact rational checks cover the new exterior and
small-alpha constants. The script rejects non-covering subdivisions or
any interval failing the required sign. The checked output is
[global-cusp-certificate.json](global-cusp-certificate.json).

[GlobalCritical.lean](GlobalCritical.lean) states the exact critical
property, proves its uniqueness and reduces its existence and enclosure
to an explicit GlobalCertificate (including analytic tails, monotonicity
and the local box). The interval proof supplies independent evidence for
those obligations; **it has not constructed GlobalCertificate inside Lean**.
The CI build and fresh Lean check passed with only propext, Classical.choice
and Quot.sound; no sorryAx. No unconditional analytic kernel theorem or priority
claim is made.
