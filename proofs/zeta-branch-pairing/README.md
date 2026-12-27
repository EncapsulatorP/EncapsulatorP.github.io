# Zeta branch pairing: Lean source

Scope: algebraic equivalence (both directions), fixed parameter transfer,
finite-cycle sum, conditional unique right partner, reflection conjugacy, and
specialization to Mathlib's real-axis Riemann-zeta kernel. The pole is excluded
from the specialized statement. No `sorry`, `admit`, or custom axioms.

Reproduce from this directory with Elan and the pinned toolchain:

```sh
lake update
lake exe cache get
lake build
lake env lean BranchPairing.lean
lake env lean CuspReduction.lean
```

Inspect the printed axiom dependencies. Do not mark as kernel-verified until
these commands succeed. The present editing environment lacks Lean/Elan and
the available Validatron corpus is fixture-only, so no real kernel attestation
has been obtained. The analytic Cantor construction, pole bounds and numerical
folds are outside this Lean source's proof scope.

## Local cusp follow-up

The independent directed-interval certificate passes with standard-library Python: `python3 cusp_interval.py`. See [cusp-certificate.md](cusp-certificate.md) for the Euler–Maclaurin derivative bound and local uniqueness argument. `CuspReduction.lean` supplies the exact reduction, derivative lemmas and conditional local enclosure. Its certificate hypotheses remain explicitly unproved in Lean; the Python result is not imported as a kernel attestation.
