# Zeta natural folding: an explicit no-fold region

**Evidence:** analytical estimates, exact rational checks, and directed
interval proof of the global real critical exponent. Finite geometry
illustrations are separate. The conditional Lean reduction compiled in [pinned CI](https://github.com/EncapsulatorP/EncapsulatorP.github.io/actions/runs/52098209662); the analytic premises are not kernel-verified. No priority claim.

[Interactive natural-fold surface](../interactive/zeta-natural-folding.html) ·
[Boundary atlas](../interactive/zeta-boundary-atlas.html) ·
[Branch pairing](zeta-branch-pairing.md)

## Global critical exponent

For the real default kernel on s>1, the global threshold is the unique
α* for which a negative B_s exists exactly when 0<α<α*.
The directed interval certificate and analytic exterior bounds give

    0.42064860945642361063288 ≤ α* ≤ 0.42064860945642361063302.

At α* the sole equality μ=1 occurs at s*≈1.2090350357311478235;
all other states satisfy μ<1. Above α*, μ<1 everywhere. Below α*,
some state satisfies μ>1. Thus the gap to 0.434 is closed for
the specified real kernel (not the complex sheets).

[Global proof and certificate](../proofs/zeta-branch-pairing/global-cusp-certificate.md) ·
[Certificate output](../proofs/zeta-branch-pairing/global-cusp-certificate.json) ·
[Conditional Lean reduction](../proofs/zeta-branch-pairing/GlobalCritical.lean)

## 1. The fold gate

Fix the repository defaults a=0, λ=1, N=3, α>0. For **real s>1** put

    r(s)=1/(1+exp(ζ(s)))
    G(s)=r+r²+r³
    L(s)=−log G(s), q(s)=G'(s)/G(s)
    B(s,α)=s−G(s)^α, μ(s,α)=αq(s)exp(−αL(s)).

Here 0<G(s)<exp(−ζ(s))<1, q>0, and B_s=1−μ. The fixed-point
curve is (b,x)=(B(s,α),G(s)). At a regular point B_s≠0 there is
locally one branch by the inverse function theorem. A nondegenerate
fold requires B_s=0, B_ss≠0. The cusp requires B_s=B_ss=0 together
with the nondegeneracy and unfolding conditions B_sss≠0, B_sα≠0.

For fixed s, the maximum of μ over all α>0 is exactly

    M(s)=q(s)/(e L(s)), attained at α=1/L(s).

Thus M<1 excludes a fold at this state for **every** α. If M=1
there is one exponent satisfying μ=1, and if M>1 there are two:

    α₋=−W₀(−L/q)/L, α₊=−W₋₁(−L/q)/L.

These are solutions of the first derivative condition, not automatically
nondegenerate folds. A tangency in the α direction is not a cusp in s.
Numerical values of M and the ridge are shown as estimates in the lab.

## 2. Written theorem: α ≥ 217/500 = 0.434 excludes all real folds on s>1

For every real s>1 and α≥217/500, we have 0<μ(s,α)<1.
Consequently B_s>0 throughout s>1. For b>1 the real nonnegative
iteration has exactly one fixed point, and every real nonnegative
starting point converges to it. This assertion is only for the
specified kernel and real positive dynamics; no complex analogue or
claim about the Riemann hypothesis follows.

### Step A. Bound the logarithmic derivative

Write z=ζ(s)>1. The geometric sum gives
G=e^(−z)(1−r³). Differentiating and using r'>0 yields

    0<q=−ζ'−3r²r'/(1−r³)<−ζ',  L>z.

For the unimodal function f(x)=log(x)x^(−s), x≥1, the sum of
its values on the positive integers is at most its integral plus its
maximum (compare unit intervals on each monotone side of the maximum).
Thus

    −ζ'(s) ≤ 1/(s−1)² + 1/(es) < 1/(s−1)² + d,

where d=46/125=0.368>1/e. All series involved are absolutely
convergent at s>1.

Trapezoidal integration of the convex function x^(−s) shows
ζ(s)≥1/(s−1)+1/2. Moreover, for 1<s≤2 its second derivative on
[1,2] dominates that of x^(−1). Indeed,
s(s+1)x^(1−s)≥s(s+1)2^(1−s)≥2, since
1/s+1/(s+1)−log 2>0 for 1≤s≤2.
The first trapezoidal excess is therefore at least
3/4−log 2>1/20. Consequently

    z > 1/(s−1)+c,  c=11/20, for 1<s≤2.

For s≥2, z<2 by the integral comparison for the decreasing
Dirichlet summand, including at s=2. Use c=1/2 in that case.

### Step B. Exclude all α above the new threshold

For either applicable c, the preceding bounds imply

    μ < α[(z−c)²+d] exp(−αz).

For z≤18/5 and 1<s≤2 use the maximum over all α:
[(z−c)²+d]/(ez). This function is increasing for z≥1, because
c²+d<1. Evaluating at z=18/5 gives an upper bound below 0.989.
For s≥2 use c=1/2 and z<2, obtaining a bound below 0.482.
These inequalities follow from e>Σ(k=0..7)1/k!.

It remains to consider z≥18/5, which entails s<2. Put
a₀=217/500. Since a₀z>1, α exp(−αz) is decreasing for α≥a₀.
The upper bound is therefore at most

    a₀(y²+d) exp(−a₀(y+c)),  y=z−c≥61/20.

Its derivative has the sign of P(y)=2y−a₀(y²+d). On
y≥61/20, P strictly decreases. Its unique zero lies between
l=4527/1000 and u=452701/100000 (the polynomial has opposite
signs at these rational endpoints). The maximum is bounded above by

    a₀(u²+d) / Σ(k=0..12)[(a₀(l+c))^k/k!] < 1.

The last inequality is an **exact rational check**; its numerical
value is about 0.999793. The included Python script checks the
rational arithmetic, not floating-point samples of ζ. Hence μ<1
throughout s>1 for α≥217/500, as claimed.

### Step C. The dynamical consequence

The state coordinate s=b+x^α conjugates the real nonnegative
iteration to T(s)=b+G(s)^α. For b>1, its forward image lies in
the compact interval [b,b+U^α], U=P₃(1/(1+e)). On that
interval the derivative μ is continuous and strictly between 0 and
1, giving a uniform contraction. Banach's theorem supplies the
unique fixed point and convergence from every real nonnegative seed.
For every α>0, independently of the contraction bound, the real map
is increasing for b>1, so periods greater than one are impossible
on this real invariant domain.

The elementary sufficient bound improves 4/(e²−1)≈0.62607 to 0.434.
The global interval proof above sharpens it to the implicitly defined
critical exponent α*, including the unique equality point. The 0.434
argument is retained as an independent rational-only constant check.

## 3. Complex and geometric qualifications

The pole-preimage condition is z^α=1−b on a specified logarithm
sheet. For b>1, principal-sheet arguments satisfy α arg(z)=(2k+1)π.
If 0<α<1 there is no such principal-sheet route; if α=2, the two
routes are perpendicular, z=±i√(b−1). These are preimages of a
singularity, not attracting cycles. A simple zero of ζ does not
break an analytic phase curve. Threshold masks, geometric hinges,
complementary fits and finite-height time scans are separate
explorations and do not establish invariant attractors or infinite
escape.

The optional uploaded phase-scan interactive on the original zeta
page plots ζ(s) and a geometrically coupled ζ(1−s) path, with
a simulated finite t sweep. Its fit distance is not an orbit-return
residual. It is deliberately labelled **exploratory geometry**.

## Reproduce

    python3 proofs/zeta-branch-pairing/global_cusp_interval.py
    python3 proofs/zeta-branch-pairing/verify_fold_exclusion.py
    node interactive/verify_zeta_perpendicular_lift.cjs
    node interactive/verify_zeta_natural_folding.cjs
    node interactive/verify_zeta_optional_labs.cjs

The rational proof checks are separate from the sampled numerical and
DOM tests. The Lean reduction retains the analytic estimates as explicit hypotheses; it is not an unconditional Lean proof.
