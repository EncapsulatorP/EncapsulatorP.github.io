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

## The never-stopping flight (3D lab)

The [3D lab](../interactive/zeta-collatz-flight-3d.html), shown on the [zeta branching page](../interactive/zeta-branching.html) beneath the optional 3D experiment, adds a flight with infinite stopping time, so the flight can keep running beside ζ lap after lap.

**Definition.** Write a flight as blocks: one odd step n → 3n+1 followed by a_j ≥ 1 halvings. After j blocks, with A_j = a_1+…+a_j,

`2^(A_j) · n_j = 3^j · n_0 + S_j,   S_j = Σ_{i<j} 3^(j−1−i) · 2^(A_i).`

For a slope 1 ≤ θ ≤ log₂3 take the Beatty word A_j = ⌊jθ⌋, that is a_j = ⌊jθ⌋ − ⌊(j−1)θ⌋ ∈ {1, 2}. The never-stopping flight N(θ) is the unique 2-adic integer whose blocks follow this word. It exists and is unique because the congruence 3^J·x + S_J ≡ 2^(A_J) (mod 2^(A_J+1)) has exactly one solution x_J for each J (3^J is invertible), and the solutions are compatible as J grows.

**Proposition (elementary).** For every J ≥ 1 the positive integer x_J(θ) < 2^(A_J+1) stays above its start for its first J blocks, so its stopping time is larger than J + A_J. Proof: ⌊jθ⌋ ≤ jθ ≤ j·log₂3, with equality impossible for j ≥ 1 because 2^a = 3^j has no solution, so 2^(A_j) < 3^j and n_j = (3^j·x_J + S_j)/2^(A_j) > x_J for 1 ≤ j ≤ J; the values inside a block are larger than the value that ends it. ∎

Stopping times of ordinary integers are therefore unbounded along x_1, x_2, …, and the limit N(θ) has infinite stopping time in ℤ₂. This is the classical 2-adic picture of the 3x+1 map (every parity word is realised by exactly one 2-adic integer); it says nothing about whether a positive integer can have infinite stopping time. If N(θ) were itself a positive integer it would be a Collatz counterexample. Every truncation tested does land on 1.

**Two slopes are old friends.** θ = 1 gives a_j = 1 always, N(1) = −1 (the cycle −1 → −2 → −1) and x_J = 2^(J+1) − 1. θ = 3/2 gives the word 1, 2, 1, 2, …, N(3/2) = −5 (the cycle −5 → −14 → −7 → −20 → −10 → −5) and x_J = 2^(A_J+1) − 5 for J ≥ 2: 11, 27, 123, 251, 1019, … So 27 = 2⁵ − 5 is the five-bit shadow of −5, and its long flight starts by copying that cycle. θ = log₂3 is the lowest never-stopping Beatty flight: there 3^j/2^(A_j) stays between 1 and 2, so the flight hovers. Its first truncations agree with those of −5 (3, 11, 27, 123, 251, 1019) and then part: 3067, 7163, 23547, …

**Display.** Lap k covers t ∈ [48k, 48k+48] and blocks 22k+1 … 22k+22. The lap shows the smallest positive integer that follows those 22 blocks exactly (the orbit point of N(θ) reduced mod 2^(M+1), M the halvings of the lap), so every value is below 2⁵³ and every radical is exact. Consecutive laps are consecutive blocks of one 2-adic flight; the integers shown are re-lifted at each lap. "Relay" is the other way to keep going: each seed lands on 1 and the next integer takes off.

**abc on a never-stopping flight.** By the exact criterion above, q(n) > 1 needs 2^(v−1)·m/rad(m) > rad(3n). On a Beatty flight v ≤ 2 at every step, so a spike would need m/rad(m) > rad(3n)/2. On the first 400 hover laps the largest quality found is q ≈ 0.601 (lap 1, n = 16491568123). High quality at an odd step is a deep chute of halvings; a never-stopping flight is one that never takes a deep chute. This is an observation on finite laps, not a bound.

**ζ at any height.** The 3D lab evaluates ζ(σ+it), ζ′(σ+it) and ζ(1−σ+it) by Euler–Maclaurin with ⌈|t|/2⌉+16 terms and six Bernoulli corrections. Against mpmath (40 digits) the error is below 5·10⁻⁹ for t ≤ 70 and below 5·10⁻⁷ at t = 5000 and 20000 in double precision. The sigmoid windows, the lift of the orbit and the shared coordinate t remain display choices, as above.

`node interactive/verify_zeta_collatz_flight_3d.cjs` checks the zeta references, agreement of the exact abc data with `zeta-collatz-abc-math.js` on seeds 2–3000, the guard 2^⌊jθ⌋ < 3^j for j ≤ 3000, the proposition for J ≤ 40 at four slopes (exact replay, stopping time, landing on 1), the identities for −1 and −5, the laps, the lazy panel, and the application code under a Three.js/DOM double. Browser rendering was checked once by hand in headless Chromium (software WebGL), all three flight modes, several laps.

## Klein bottle view: the flight without a seam

In the straight view each lap replaces the last. The Klein bottle view removes that cut. A point (p, q) of the lab's cross-section at height t is placed at longitude U = 2πt/48 in a frame that makes half a twist per turn:

`R = a + s·(p·cos U/2 − q·sin U/2),   K(U, p, q) = (R·cos U,  s·(p·sin U/2 + q·cos U/2),  R·sin U).`

Then K(U+2π, p, q) = K(U, −p, −q) exactly, and with (p, q) = (sin v, sin 2v) this is the figure-8 immersion of the Klein bottle, whose gluing is K(u+2π, v) = K(u, −v). So the end of one lap and the start of the next are the same point of space, with the frame reversed: a climb drawn outward on one lap is drawn as a plunge one turn later, and "above" has no meaning that survives a full turn. The faint curves are the lap just flown.

For a never-stopping flight the height drawn is the phase of the halving schedule: at block j it equals the fractional part of jθ, it stays in [0, 1 + log₂3), and it is the same number on both sides of a lap seam. It is not the log of the integers shown. The drift-adjusted log height of a lap is this phase minus the lap's starting phase, plus Σ log₂(1 + 1/(3n)) over its odd steps, a term below 5·10⁻⁶ bits for every 22-block lap. Together with the continuity of ζ in t this makes the never-stopping flight one unbroken curve that winds round the bottle for as long as it is flown and, since ζ does not repeat, never closes. The bottle is a display frame; nothing here says ζ or the Collatz map lives on a Klein bottle. The check file verifies the two identities and the seam equality of h for 60 laps at four slopes.
