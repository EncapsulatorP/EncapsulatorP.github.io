# Wansun · checks

Zolton · ChatGPT (page and Python check) · Claude (Lean check) · 30 December 2026

Checks for the [Wansun](https://encapsulatorp.com/interactive/wansun.html) page: the parity pattern of the
weight-one Sun–Wan sum, and the map obtained by putting its counting series in place of ζ.

## The statement

With q = 2^r, h = q/2 and M_q(n,z) = 2^(3 − ⌊n/h⌋) · Σ_{k ≡ z (mod q)} (−1)^k C(n,k) (k−z)/q:

    M_q(mq+u, z) is odd  ⇔  u ≥ h and (z AND u) = z        (m ≥ 2, 0 ≤ u, z < q)

so each block has 2·3^(r−1) odd cells.

## What each file checks

| File | Checks | Kind |
|---|---|---|
| `WansunCheck.lean` | Integrality and the parity rule from the defining sum, every cell, r = 1..4, m = 2..5 (1,360 cells); the row n = mq even at q = 8; the count 2·3^(r−1) for r = 1..6 | Lean kernel, finite |
| `Wansun-check.py` | The same rule for r = 1..8, m = 2..5 (349,520 cells, exact integers); the counting series 2/(2^s − 3); the inverse branches on 520 samples and 120 words | Python, exact integers then floating point |

## Scope

- Both files are finite checks. The rule for all r and m rests on Sun and Wan, Theorems 1.1 and 1.2
  ([arXiv:math/0512012](https://arxiv.org/abs/math/0512012)), as written out on the page; that argument is not formalized.
- The branch bounds on the page (Rouché step, contraction constants) are checked numerically on samples only.
- Replacing ζ by the counting series is a construction of this page. It makes no statement about the Riemann zeta function.

## Reproduce

```sh
lean WansunCheck.lean        # Lean 4.19.0, core library, about 30 s
python3 Wansun-check.py      # Python 3.10+, no packages
```

`WansunCheck.lean` has no `sorry` and no `native_decide`; its theorems depend on `propext` only.
