# Proof of Annoyance

**Can an LLM be annoyed by irrational questions? Or does it just get hot?**

Undecided. Still computing mermaids.

Two irrational rotations separated by 1/1,024 return zero limiting correlation for every equal-frequency cosine test from 1 through 511. At 512 the waves are exact opposites on every odd prime. At 1,024 they coincide. A long run of zeros can make a poor stopping rule.

## What Lean checked

[KhinchinAudit.lean](KhinchinAudit.lean) is a standalone Mathlib module. The local run checked 138 named theorems with zero admissions. Its three foundational dependencies were propext, Classical.choice and Quot.sound. Mathematical inputs are visible in the theorem statements.

| Start here | Scope |
|---|---|
| Breakers.quarter_circle and Breakers.half_shift | Exact finite identities on odd integers |
| Phase.folded_iff and Phase.harmonic_depth | Mixed cosine tests for rational-affine dependence, under the classical prime Fourier law |
| Phase.shadow_breaks | Every approximation x − 1/(m+1) of an irrational x is dependent on x under that same law |
| Phase.khinchin_orders, Phase.anti_orders and Phase.blind_orders | Two orders of cosine limits at 0, ½ and ¼ under that law |
| Phase.khinchin_atMostOne and Phase.khinchin_joint | Pairwise exception and one global deletion under the prime law and two transcendence inputs |
| Phase.folded_orders | The adjacent folded mean-square limits 1/6 and 0 under those three inputs |
| Polarity.pi_tendsto_zero | Tie-aware polarity tends to zero if both empirical CDFs tend to uniform |

The series definition of K uses [Bailey, Borwein and Crandall, equation (1)](https://www.davidhbailey.com/dhbpapers/khinchine.pdf#page=2). The connection with continued fractions is external. Phase.PrimeLaw is the real part of [the prime Fourier law, equation (10)](https://arxiv.org/pdf/1701.00101#page=18) with its Ramanujan sum evaluated. AlgebraBridge.NoPiLogRelation and AlgebraBridge.ExponentialLift are supplied as consequences of the [complex Schanuel statement](https://math.mit.edu/~drew/schanuel/). This project does not import that formalization or decide whether K is irrational. A possible exceptional index need not exist.

## Recheck locally

From this directory with Lean managed by elan and Python 3.10 or later, run

```sh
lake update
lake exe cache get
lake env python3 verify.py
```

The check compiles the source in a temporary directory, treats warnings as errors, and asks Lean for the dependencies of every listed declaration. It checks all results against [verification.json](verification.json). That record is a compact summary of two local builds and six successful local Validatron adapter replays. The deliberately false control at the quarter-turn failed with a type mismatch. The connected server was fixture-only and labelled the local run a qualified observation. No production attestation was issued.

The title is playful. The proved statements concern prime averages, arithmetic and limits. Hardware temperature and subjective experience are outside the experiment.
