# Prime-pair coefficient identities

## Shared structure: reflection versus translation

Let a(n) = 1 if n is prime, else 0, and P_X(z) = Σ_{p ≤ X, p prime} z^p.

| Problem | Exact count | Coefficient form | Required conclusion |
|---|---|---|---|
| Goldbach | G(N) = Σ_{n=2}^{N−2} a(n) a(N−n) | [z^N] P_N(z)² | G(N) > 0 for every even N ≥ 4 |
| Twin primes | T(X) = Σ_{n=2}^{X} a(n) a(n+2) | [z²] P_{X+2}(z) P_X(z⁻¹) | T(X) → ∞ |

G(N) counts ordered pairs. In the centre/half-gap coordinates of Treasure 002,
Goldbach fixes m and twins fix d = 1.

## Möbius inversion and the open bound

The identity Λ(n) = Σ_{d|n} μ(d) log(n/d) expands
R(N) = Σ_{n=1}^{N−1} Λ(n) Λ(N−n) into two coupled Möbius sums
(d | n, e | N−n). Positive R(N) alone allows prime-power representations.

An estimate G(N) = A(N) + E(N) with A(N) > |E(N)| would imply
G(N) > 0 throughout its range. Cancellation in Σ_{n≤x} μ(n) does not imply
the coupled cancellation needed here. Sieve methods face the parity obstruction.

## Related notes

Inverse tower T_c(z) = c^(c^(−z)), L_tower(c) = z₊(c) − 1, compared with the Brun
deficit 2 − B₂. The numerical match is tunable by the base (see the sign-flip
section of the site and `Some_playful_boundary_paths_…/notes/boundary_residue_notes.md`).

## Status

The identities have finite checks in `verify_roadmap.py`. Lean formalization remains pending. The correlation bound is open. These identities do not prove Goldbach, twin primes or RH.

    python3 lemmas/verify_roadmap.py
