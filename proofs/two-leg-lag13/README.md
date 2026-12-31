# Two legs and the lag-13 spinning top

Zolton · Claude · 30 December 2026

A Lean 4 file connecting the two-leg displacement law to the lag-13 ring of the
[Riemann hypersphere](https://encapsulatorp.com/interactive/riemann-hypersphere-deductions.html#b5b) exhibit.

## What is checked

1. **Mixed pairs only.** A pair AB moves the legs by (−4, +2) and a pair BA by (+2, −4). With n pairs and
   D = #AB − #BA the displacement is (−n − 3D, −n + 3D). The second leg is fixed exactly when 3D = n,
   that is #AB = 2·#BA, and this boundary exists for every n = 3k. Here `parity_of_D` proves
   that D has the parity of #AB + #BA. At n = 60 the neighbours of 20 are 18 and 22.
   In the [original model](../lag-13/README.md), z = #AA + #BB counts the pairs that each
   shift both histories by −1 and add zero to D. Then **D ≡ n − z (mod 2)**.
   At n = 60 the neighbours are 19 and 21 when z may vary. The
   [parity proof](../lag-13/lean/ParityAudit.lean) gives both witnesses and proves that
   D and n have the same parity exactly when z is even.
2. **No exact Collatz boundary.** 2^e = 3^j has no solution with j ≥ 1. Among windows with e halvings,
   j ≥ 1 triplings and e + j ≤ 30, (8, 5) uniquely minimises the absolute log ratio
   |e − j·log₂3|. Lean compares the larger of 2ᵉ/3ʲ and 3ʲ/2ᵉ by cross-multiplication.
   The integer gap at lag 13 is 2⁸ − 3⁵ = 13.
   (19, 12) at lag 31 is the next record.
3. **The ring on every orbit.** For the Standard map, a window with j ≥ 1 odd steps and e halvings
   satisfies 3^j·x < 2^e·x′. At lag 13 with five odd steps: 243·x < 256·x′. Seed 237 has such a window
   from 89 to 88, and seed 27 one from 142 to 137.

## Scope

- The two-leg moves are reconstructed from the displacement law; they are a choice of this file.
- The Collatz statements are elementary and classical. The file states the parallel exactly; it does
  not transfer any spectral statement from the two-leg system to Collatz.
- The Collatz conjecture is not used and not addressed.

## Reproduce

Lean 4.19.0, core library only (no Mathlib):

```sh
lean TwoLegLag13.lean
```

23 theorems, no `sorry`. `contrast` depends on `propext`, `Classical.choice`, `Quot.sound`;
`lag13_ring` on `propext`, `Quot.sound`; the finite checks (`lag13_is_nearest_miss`, the seed
windows) on no axioms.
