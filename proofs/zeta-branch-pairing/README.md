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
lake env lean GlobalCritical.lean
```

Inspect the printed axiom dependencies. The pinned Lean build and a fresh
check of GlobalCritical.lean succeeded in [GitHub CI](https://github.com/EncapsulatorP/EncapsulatorP.github.io/actions/runs/52098209662) at commit c53cd7e32d956d21fb9a97b8101384f144b9a589.
The new conditional theorems and uniqueness report only propext, Classical.choice,
and Quot.sound. There is no sorryAx. This attests the Lean reduction, not a
construction of its analytic certificate hypotheses. The analytic Cantor construction, pole bounds and numerical
folds are outside this Lean source's proof scope.

## Local cusp follow-up

The independent directed-interval certificate passes with standard-library Python: `python3 cusp_interval.py`. See [cusp-certificate.md](cusp-certificate.md) for the Euler–Maclaurin derivative bound and local uniqueness argument. `CuspReduction.lean` supplies the exact reduction, derivative lemmas and conditional local enclosure. Its certificate hypotheses remain explicitly unproved in Lean; the Python result is not imported as a kernel attestation.


## Global critical exponent

The written global threshold proof and independent directed-interval verifier
are in [global-cusp-certificate.md](global-cusp-certificate.md).
Run `python3 global_cusp_interval.py` from this directory.
The characteristic property is exact, not a decimal equality:
a negative slope of the real fixed-point shift exists exactly for positive
exponents below α*. `GlobalCritical.lean` supplies the conditional global
reduction and uniqueness, but the analytic obligations have not been
constructed in Lean.
