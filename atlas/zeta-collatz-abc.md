# Shared Collatz flight and the cubic fold atlas

**Evidence:** exact elementary identities; finite computations; numerical cubic candidates; exploratory display alignment. This note neither modifies the Riemann zeta function nor establishes a new connection between zeta zeros, Collatz convergence and the abc conjecture.

## Exact odd-transition quality decomposition

Let n be a positive odd integer, let c = 3n+1 = 2^v m with m odd, and write R(k) = rad(k), the product of distinct primes dividing k. The triple (1, 3n, c) is coprime. Since gcd(3n,c)=1, gcd(3n,m)=1; since n and m are odd, 2 divides neither. Consequently

`rad(3n c) = 2 R(3n) R(m).`

The usual quality is q(n)=log(c)/log(rad(3n c)). The denominator is positive. Strict monotonicity of log now gives

`q(n)>1 ↔ c>2 R(3n) R(m) ↔ 2^(v−1)·(m/R(m)) > R(3n).`

The last comparison is exact integer arithmetic. It separates the dyadic valuation of the flight, repeated prime powers in the next odd state, and the radical of the previous state. For example, n=2133 gives c=6400=2^8·25, R(3n)=237, R(25)=5; the exact compared values are 640 and 237 and q≈1.127841. Once two Collatz trajectories reach the same odd n, the entire subsequent deterministic flight and these local quality data are identical, regardless of seed. This is an elementary recurrence identity, not a proof of eventual coalescence.

## Finite cohort

Standard unaccelerated iteration on seeds 2 through 10,000, inclusive, stopping at 1 (or the explicit 512-transition/10^10-state cap). All seeds reached 1 within the cap. Every odd occurrence above one is included; distinct states are deduplicated separately.

- 282,022 odd occurrences, 7,924 distinct odd states.
- 55 occurrences with exact q>1; nine distinct such states.
- Seed 27: 111 transitions, 41 odd states above one, no q>1.

| n | Next odd m | v | rad(3n(3n+1)) | q, rounded |
|---:|---:|---:|---:|---:|
| 9375 | 14063 | 1 | 8610 | 1.130649151 |
| 2133 | 25 | 8 | 2370 | 1.127841126 |
| 405 | 19 | 6 | 570 | 1.119402635 |
| 21 | 1 | 6 | 42 | 1.112694140 |
| 225 | 169 | 2 | 390 | 1.092194571 |
| 7317 | 343 | 6 | 11382 | 1.070325479 |
| 3549 | 1331 | 3 | 6006 | 1.065813709 |
| 1365 | 1 | 12 | 2730 | 1.051277346 |
| 3125 | 293 | 5 | 8790 | 1.007106694 |

## Cubic family: folds versus cusps

For fixed real σ, set s=σ+it, a=Re ζ′(s)−α, b=Im ζ(s), and consider the *auxiliary* cubic x³+ax+b. A repeated root x=u satisfies a=−3u², b=2u³. Eliminating u yields the exact fold boundary

`α_fold(t) = Re ζ′(s) + 3 (|Im ζ(s)|/2)^(2/3).`

The cubic has three distinct real roots for α>α_fold, one for α<α_fold. On the boundary it has a double and a simple root unless a=b=0; only then does it have a triple root. Thus at a zero t_c of b, α_c=Re ζ′(σ+it_c). The coefficient-map Jacobian determinant in coordinates (α,t) is −Re ζ′(s), by the Cauchy–Riemann equations. If nonzero, the inverse function theorem gives the usual local nondegenerate cubic cusp. This α is a cubic offset, not the exponent of the prior right-real iterative kernel.

More precisely, if b has a simple zero and d(t)=Re ζ′(σ+it), then

`α_fold(t)−d(t) ~ 3 (|d(t_c)|/2)^(2/3) |t−t_c|^(2/3).`

This follows from b(t)=d(t_c)(t−t_c)+o(t−t_c). The relation provides a local morphology rather than arbitrary interpolation.

Using the existing repository Euler–Maclaurin zeta evaluator, fourth-order central differences and a finite sign-change grid with root refinement, for σ=1/2 on [0,48] we locate 18 interior cusp candidates (plus the t=0 boundary) and 19 fold crossings at α=0. These are numerical detections, not an exhaustive interval proof. At t≈3.43621822608696, α≈0.171263161477414 and |ζ|≈0.564151, so the cubic cusp is not even a zeta zero. At t≈14.13472514173469, α≈0.783296511867031; at t≈45.59302898150352, α≈−3.62967624215889. These three values were also computed independently with mpmath at 50 decimal digits (no interval certificate).

## Alignment test, not an arithmetic association

In the display, assign t_i=48i/N to finite Collatz steps, with N the last step index. This is a choice. The mean absolute distance of q-spikes to the selected numerical fold crossings can be compared with all circular rotations of the spike mask on odd-step slots. This preserves the slot positions and spike count. It does not provide exchangeability of arithmetic events, correct parameter-search bias, or establish a statistical law. For σ=0.5, α=0, q>1 and seed 405, the observed mean distance is 0.267844; the mean over the seven rotations is 0.773461 and rank 2/7 with ties included. The experiment is inconclusive, not a claimed special alignment.

The uploaded prototype also used finite Euler-accelerated eta with N=18 and clipped zeta magnitude. At σ=0.5,t=48 its discrepancy from the repository evaluator is approximately 0.721 in complex absolute distance; the reference value is −0.006058168095159−0.005369758200078i. The revised display uses the existing Euler–Maclaurin evaluator without that clipping. The sigmoid windows are only the continuous visual blend; they are not a holomorphic continuation or the prior logistic conjugacy.

## Reproduce

`node interactive/verify_zeta_collatz_abc.cjs` checks the independent numerical reference values, fold/cusp classification, exact finite cohort and quality decisions, alignment comparator, and UI execution under a canvas/DOM double. Open [the local interactive](../interactive/zeta-collatz-abc-lab.html) to inspect all controls. Actual browser rendering was not verified in the execution environment. No Lean certificate or literature-priority claim is asserted for this note.
