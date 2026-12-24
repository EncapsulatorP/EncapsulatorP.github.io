# Collatz in two norms: the Mahler–Mellin obstruction

**Exact finite-difference identity · written analytic consequences**

Research direction: Zolton / EncapsulatorP; verification and derivation with ChatGPT · 24 December 2026.

## One-step integer data

Let T(x)=x/2 for even x and T(x)=(3x+1)/2 for odd x. This is the shortcut map, not the unaccelerated map C used in the related integer-spine entry. Put Δf(x)=f(x+1)−f(x), aₙ=ΔⁿT(0), and ε(x)=1 on even integers and −1 on odd integers.

```text
T(x)=x+1/4−(2x+1)ε(x)/4
ΔⁿT(x)=−ε(x)(2x+n+1)(−2)ⁿ⁻²  (n≥2)
a₀=0, a₁=2, aₙ=−(n+1)(−2)ⁿ⁻²  (n≥2)
```

Direct substitution into the two parity branches gives Δ²T(x)=−ε(x)(2x+3). For the induction, subtract the displayed expression at x from its value at x+1, using ε(x+1)=−ε(x). This multiplies the power by −2 and increases n by one. The Lean proof verifies the identity for every integer x and every order n≥2, not merely a bounded sample.

## Two norms and the obstruction

Let v₂ be the exponent of 2 dividing a nonzero integer; use |m|₂=2⁻ᵛ²⁽ᵐ⁾. The exact coefficient formula gives the following identities.

```text
v₂(aₙ)=n−2+v₂(n+1)
|aₙ|₂ ≤ 2⁻⁽ⁿ⁻²⁾  → 0
|aₙ|=(n+1)2ⁿ⁻²  → ∞
```

The shortcut map on the 2-adic integers is continuous and affine on each parity class. By Mahler’s theorem the binomial series with these coefficients converges uniformly on ℤ₂. The finite Newton interpolation sum already recovers T(N) for every nonnegative integer N. It does not need any supplementary terms from complex zeros.

For every fixed complex s, |aₙ n⁻ˢ|=(n+1)2ⁿ⁻² n⁻ᴿᵉ⁽ˢ⁾ tends to infinity. Thus Σ aₙ n⁻ˢ does not converge anywhere; the proposed raw Dirichlet series has no half-plane of convergence. Any summation or regularization must be defined as a new construction.

## A valid analytic bridge

The classical Taylor–Newton basis change on polynomials uses the Stirling numbers of the second kind: xᵐ=Σⱼ S(m,j) j! binom(x,j). Equivalently, on polynomials the finite shift is exp(D) with D=d/dx, so Δ=exp(D)−1. This identity does not identify a p-adic function with an arbitrary complex Mellin transform.

```text
A(z)=Σₙ≥₀ aₙzⁿ = 2z − z²(3+4z)/(1+2z)²  (|z|<1/2)
B(t)=Σₙ≥₀ aₙtⁿ/n! = 1/4+t−(1−2t)e⁻²ᵗ/4
```

The ordinary generating function follows from Σ(k+3)rᵏ=(3−2r)/(1−r)², with r=−2z. The exponential generating function follows from Σ(n+1)uⁿ/n!=(1+u)eᵘ with u=−2t and the corrections at n=0,1. The first is rational with a double pole at −1/2; the second is entire. The factor 2ⁿ in the raw coefficients is an explicit choice of norm-sensitive carrier.

Normalize the higher coefficients by removing their signed geometric factor: bₙ=aₙ/(−2)ⁿ⁻²=−(n+1) for n≥2. The normalized series now has a genuine half-plane of absolute convergence:

```text
F_b(s)=Σₙ≥₂ bₙ n⁻ˢ = 2−ζ(s−1)−ζ(s)   (Re s>2)
H(t)=Σₙ≥₂ bₙ e⁻ⁿᵗ
Γ(s)F_b(s)=∫₀∞ H(t)tˢ⁻¹dt   (Re s>2)
```

The last equality follows by absolute convergence and the substitution u=nt in the gamma integral. This is a Mellin–Dirichlet bridge for the explicitly normalized coefficient sequence. It extends meromorphically using zeta; its poles and zeros cannot be identified with stopping-time statistics on the basis of this calculation.

## A direct zeta identity for the map itself

There is also a separate transform of the original values, convergent absolutely for Re s>2. Splitting the even and odd contributions gives

```text
D_T(s)=Σₙ≥₁ T(n)n⁻ˢ
=(3/2−2¹⁻ˢ)ζ(s−1)+(1/2−2⁻ˢ⁻¹)ζ(s).
```

For even n use T(n)=n/2; for odd n use 3n/2+1/2. The even part of Σ n^{1−s} is 2^{1−s}ζ(s−1), and the odd part of Σ n^{-s} is (1−2^{-s})ζ(s). The expression describes a one-step arithmetic map, not its iterates.

## Evidence boundary and the next experiment

Lean 4.24.0 checked the finite-difference formula, dyadic divisibility 2ᵏ ∣ aₖ₊₂ and ordinary integer magnitude |aₖ₊₂|=(k+3)2ᵏ, with warnings treated as errors. Axiom reports contain only propext, Classical.choice and Quot.sound. Mahler convergence and complex-transform identities are written consequences; their analytic steps have not been formalized in this module.

This is an elementary result new to the atlas, not a claim of priority in the mathematical literature. The suggested identification of zeta functional equations, Koenigs fixed points, Grometron B-symbols, the Nevanlinna δ(−1) value, or torsion with these coefficients is unproved. A zero of a holomorphic transform does not generate a residue contribution unless a separately defined inverse transform has a pole there. The Stieltjes constants are not known in general to be transcendental.

Next: replace T by Tʳ for fixed r, and test whether parity-class affine structure gives a coefficient recurrence with a predictable 2-adic divisibility bound. Keep r fixed during each proof; an estimate uniform in r or an orbit stopping-time theorem would require new arguments.

## Reproduce

- [Lean source](CollatzMahler.lean), run with Lean 4.24.0 and the pinned Mathlib dependency used by Validatron: f897ebcf72cd16f89ab4577d0c826cd14afaafc7.
- `lake env lean -DwarningAsError=true CollatzMahler.lean`
- [Keith Conrad, Mahler expansions](https://kconrad.math.uconn.edu/blurbs/gradnumthy/mahlerexpansions.pdf)
- [NIST DLMF, Riemann zeta function](https://dlmf.nist.gov/25.2)
- [Related integer-spine entry](entries/collatz-integer-spine.html)
