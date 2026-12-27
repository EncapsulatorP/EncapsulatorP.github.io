# Zeta branch pairing, pole recovery and inverse Cantor sets

**Evidence:** exact algebraic identities; analytical local constructions under stated
hypotheses; finite numerical fold/cusp experiment. No claim about zeta zeros,
gravitational lensing, global uniqueness, or novelty of the general theory.

## Real-axis equation and pairing

For N ≥ 1, λ > 0, α > 0, put P(r)=Σ_{j=1}^N r^j,
G(s)=P(λ/(1+exp(ζ(s)))) and T(s)=G(s)^α. This is the real
positive-axis branch of the source kernel, with a=0 and cut=0.
Use s=b+x^α. Then s_next=b+T(s). Away from poles the following
equivalences are exact:

* Fixed point curve: (b,x)=(s−T(s),G(s)).
* Two-cycle level: C(s)=s+T(s); (s,t) is a closed two-step orbit iff
  C(s)=C(t) and b=s+t−C(s). Distinct s,t give exact period two.
  On s>1, ζ is strictly decreasing by the absolutely convergent
  Dirichlet series, so G and C are strictly increasing. C tends to 1
  at 1+ and infinity at infinity. Every s<1 with finite C(s)>1 has a
  unique partner t>1; b is reconstructed from them. Pair exchange
  squares to the identity; it is not itself a branching fractal.
* For a closed n-step orbit, n b=Σ (s_i−T(s_i)) by telescoping.
  This is necessary, not sufficient without the cyclic constraints.
* At constant s and x, changing α→β shears the fixed curve by
  b_β=b_α+x^α−x^β. No preservation of stability is asserted.
* R(s)=2−s is an involution. R∘(b+T)∘R is conjugate to the original
  iteration; ζ itself does not possess this reflection symmetry.
  On compatible local logarithm sheets with real parameters,
  ordinary complex conjugation gives the genuine conjugate orbit.

The source is a translation family b+T(s), so the level identity is elementary
and applies to many maps. Lean source covers this algebraic core including
the converse, not the analytic results. See [BranchPairing.lean](../proofs/zeta-branch-pairing/BranchPairing.lean).

## What actually vanishes at b=1?

The pole preimage on the positive real axis for b<1 is
x_p=(1−b)^(1/α). Let A=P(λ) and U=P(λ/(1+e)).
Via ζ(s)>1 on s>1, 0<G(s)<U. Hence for b>1 every nonnegative
real orbit enters (0,U) after one step. There cannot be a real
positive attractor above U. This does not establish unique fixed
points below U. The one-sided values of G at 1 are A and 0,
so C(1−)−C(1+)=A^α. This is a discontinuity in s, not a gap-width
in b. At b=1 the mathematical expression at x=0 is undefined;
its right-limit extension is 0. For x→0+ it obeys
G(1+x^α)~λ exp(−γ_E) exp(−x^(−α)).
The exponent uses the Laurent expansion at the simple pole.
It is flatter than every positive power of x; a plot rounded to zero
loses the rate. For b=1+ε the tiny fixed branch similarly has
x~λ exp(−γ_E−1/ε) as ε→0+, whenever following the small root:
x^α/ε² tends to zero. For existence, put E=λ exp(−γ_E−1/ε); F(0)/E→1 and F(2E)/E→1 since (2E)^α/ε²→0. By continuity F(x)−x has opposite signs at 0 and 2E for sufficiently small ε. Every root in that interval satisfies x/E→1 by the same uniform estimate. This does not continue the upper orbit.

For 0≤b<1 the left input s∈[b,1) has ζ(s)<0 (alternating eta series
on 0<s<1 and ζ(0)=−1/2); thus G(s)>P(λ/2). The interval
(U,P(λ/2)) is omitted by the real map, excluding the pole itself.
One open gap does NOT establish a Cantor set.

For b>1, to access the upper one-sided values again choose s=1−δ
and a lifted logarithm of s−b. Its power preimage on a compatible
sheet is z=(b−1+δ)^(1/α) exp(i(2k+1)π/α).
As δ→0+ the image tends to A. This recovers a one-step value in a
complex or lifted sheet, not the vanished positive-axis cycle.
In the complex s-plane the sigmoid develops infinitely many poles
accumulating at 1: ζ(s_k)=i(2k+1)π. Near 1, 1/ζ(1+u) has a simple
zero with derivative 1 and hence an analytic local inverse h.
Consequently s_k=1+h(1/[i(2k+1)π]), tending to 1; the leading
displacement is the reciprocal of i(2k+1)π. The simple sigmoid
poles yield poles of order N in G. More generally, for r≠0,λ,
take ζ(s_k)=Log(λ/r−1)+2πik. Then G(s_k)=P(r) exactly.
Since P is a nonconstant polynomial, P(C\{0,λ}) is dense in C,
and arbitrarily large values are obtained too. The meromorphic
cluster set at 1 is therefore the whole Riemann sphere. This
explains why the complex picture does not have a single continuation
through the collapse.

## Hidden folds: finite numerical evidence

Set N=3, λ=1, B(s,α)=s−G(s)^α on s>1. Its derivative is
B_s=1−μ with μ=α G(s)^(α−1) G'(s), the fixed-point multiplier.
Thus folds can occur at μ=1; simultaneous B_s=B_ss=0 is the
candidate cusp condition. At α=0.35,b=1.06 independent 60-digit
mpmath root bracketing finds x≈7.534146856882388e−8,
0.0032488419979579963, 0.04186408905672223 and multipliers
0.2813757401, 1.2406139740, 0.7523378118. It is bistable;
the single-seed plot misses the other attractor and repeller.
At α=0.25,b=1.02 the roots are approximately
1.0901099194983371e−22, 6.9118785073597513e−5, 0.09454910441763108.
The smallest one cannot be seen on ordinary linear scale.

Solving B_s=B_ss=0 at 48 decimal digits gives the exploratory cusp:
s=1.2090350357311478235, α=0.42064860945642361063,
b=1.10483604815592571556, x=0.00462578489346726373.
At this numerical solution, B_sss≈46.467116 and B_sα≈2.998828.
These nonzero numerics suggest a nondegenerate cusp, not an
interval-certified root or proof of uniqueness of the cusp.
The derivative equations provide a sharp next proof target.

## A real complex Cantor subsystem (local existence argument)

This is more precise than describing plotted dark gaps as "complex Cantors".
For N≥1, λ>0, α>0, 0≤b<1 and p=(1−b)^(1/α)∈(0,P(λ)),
work on the local positive-real logarithm sheet near p. Since P strictly
increases on (0,λ), there is a unique r0 in (0,λ) with P(r0)=p, and
P'(r0)>0. The holomorphic inverse function theorem furnishes an analytic
r(y) close to r0 on an open disk D about p; shrink D so its closure lies
within that inverse domain, excludes r=0,λ in the image, and avoids z=0.
Choose an analytic logarithm L(y)=Log(λ/r(y)−1) on a neighborhood of D̄,
real at p; shrink so its imaginary range has width <π. Let h be the
analytic inverse near zero of u↦1/ζ(1+u). For sufficiently large |k|,
define local inverse branches

    φ_k(y) = (1−b+h(1/(L(y)+2πik)))^(1/α)

with the local power branch selected to approach p. This is defined
on a common neighborhood of D̄, and F(φ_k(y))=y. Uniformly on D̄,
φ_k(y)→p and φ'_k(y)=O(k^(−2)); this follows by differentiating:
the logarithm and power derivatives and h' are bounded there while
the derivative of the reciprocal carries the factor (L+2πik)^(-2).
Thus for sufficiently large k>0, φ_{+k},φ_{−k} each map D̄ into its
interior and have derivative norm bounded by one common q<1.
Their images are disjoint: equal φ values would force equal local
s values, then equal L(y)+2πik, incompatible with the bounded
imaginary range of L for distinct k. They are injective since F∘φ=id.

The two contractions therefore define a compact limit set

    K = ⋂_{n≥1} ⋃_{w∈{+k,−k}^n} φ_w(D̄).

Disjointness and contraction give a unique point per infinite binary
word and a homeomorphism with the two-symbol Cantor space. On K the
forward map deletes the first symbol (full one-sided binary shift).
K avoids the singular point: already the first two compact images
avoid p, as 1/ζ(s)=0 at s=1 cannot equal a finite nonzero reciprocal.
The inverse contraction also gives |F'|>1 on K, so this is a local
repelling Cantor subsystem. This argument proves existence for some
sufficiently large k, not that the finite displayed k is certified,
nor that all image gaps or the full Julia set are Cantor sets.
The finite visualization samples inverse containment, separation and
forward residuals. A uniform interval certificate for concrete
parameters and a rigorous dimension estimate are next experiments.

## Novelty assessment (bounded literature search, 2026-12-27)

* Standard foundation: A. Granados, L. Alsedà, M. Krupa,
  *The period adding and incrementing bifurcations: from rotation
  theory to applications*, SIAM Review, [DOI 10.1137/140996598](https://doi.org/10.1137/140996598).
  Translation families, symbolic itineraries and border collisions
  have substantial prior literature. Do not label all windows "Farey"
  before checking hypotheses and itineraries.
* Regularized maps and periodic windows: Pring & Budd,
  [DOI 10.1137/080743123](https://doi.org/10.1137/080743123).
* Inverse branches and conformal IFS in meromorphic dynamics:
  Kotus & Urbański, [DOI 10.1017/9781009215985.010](https://doi.org/10.1017/9781009215985.010).
  The inverse-branch technique is standard; the explicit zeta-logistic
  construction and its parameter region are model-specific.
* Zeta pole and Laurent expansion: [NIST DLMF §25.2](https://dlmf.nist.gov/25.2).

No specific matching zeta-logistic pairing/cusp calculation was located
in this bounded search; that is not proof of priority. The pairing
identity alone has low mathematical novelty. The best substantive
targets are a certified cusp/critical exponent, symbolic window
classification for this family, and quantitative Cantor inverse
contraction/dimension estimates. No physical shear interpretation
is justified by resemblance of a fixed-point ordinate to a lensing
shear measurement.

Reproduce JS: `node interactive/verify_zeta_branch_pairing.cjs`.
Reproduce high precision: `python interactive/verify_zeta_branching_high_precision.py`
(mpmath). Lean reproduction is documented separately; no real kernel
attestation was available in the editing environment.
