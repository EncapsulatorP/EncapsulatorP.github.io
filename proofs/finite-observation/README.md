# What a finite observation can hide

**Zolton & ChatGPT (Codex) · 2 January 2027** · copied to the site by Claude on the same day

[Obstructions.lean](Obstructions.lean) · [Verification record](verification.json) · [Replay script](verify_lean.py)

One Lean file, Std only. An observer sees a compressed state and has to predict an outcome. Two states with the same observation and different outcomes rule out every decoder of that observation.

## What the file proves

| Section | Statement | Rank |
|---|---|---|
| `FlightPrecision.word_sharp` | For 3n + 1, 3n − 1, 5n + 1, 7n + 1 and (3n + 1)/2, the first N parity samples of a positive seed are fixed by the seed modulo m exactly when 2ᴺ divides m. | Proof · classical fact |
| `FlightPrecision.no_tail_predictor` | Every seed has a strictly larger twin with the same sampled residues, beyond any threshold. | Proof |
| `MertensGaps.many_exits`, `unbounded_error` | The index modulo m and w + 1 consecutive Mertens levels can hide arbitrarily many different waits for the next change, arbitrarily late. Any natural-valued predictor of this form has unbounded worst-case error. | Proof · classical mechanism |
| `MertensGaps.indistinguishable_support` | 4M(n) − M(⌊n/2⌋) and 2M(n) − M(⌊n/2⌋) change at exactly the same indices. | Proof |
| `FiniteHyperbola.hyperbola`, `mobius_unique` | The hyperbola identity and Möbius inversion at every finite cutoff. | Proof · textbook result |
| `Six.six_sharp`, `moving_sharp` | In one six-arm, six-visit layout, one marked contact needs all 36 parity bits, or 36 + h after a shift of h ticks. | Curiosity · one chosen model |

## Scope

- The Mertens statements are worst-case. They say nothing about average error.
- The six-arm statements concern one seam at the overlap threshold 10⁻¹⁰.
- `FiniteHyperbola` defines Möbius by divisor inversion and `MertensGaps` by prime factors. The file does not prove the two definitions equal.
- The first part of `MertensGaps` also appears in [CrossSpectra.lean](../flight-field/CrossSpectra.lean). The two files compile separately.
- Nothing here bears on the convergence of Collatz orbits or on zeta zeros.

## Replay

Use Lean 4.24.0 and Python 3.10 or later. From this directory run `python3 verify_lean.py`. It recompiles the file with `--trust=0 -DwarningAsError=true` and compares its SHA-256 digest and axiom reports with the verification record. The 88 theorem declarations include supporting lemmas.

The source comes from the Obstruction-Theory research repository, where the companion browser lab stays.
