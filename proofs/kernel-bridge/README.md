# Kernel bridge · checks

Zolton · Claude · 30 December 2026

A Lean 4 file behind the [Kernel map](https://encapsulatorp.com/kernels/): the repunit's first flight is a slope at a
fixed point, read in two norms.

## What is checked

The shortcut step on odd integers is x ↦ (3x + 1)/2, written without division as 2·y = 3·x + 1.

1. **Fixed point.** −1 is fixed by the step, and it is the only fixed point.
2. **Exact linearization.** −1 + 2t ↦ −1 + 3t for every integer t: slope 3/2 with no remainder.
3. **The flight.** For every j and m, j steps take 2^(j+m) − 1 to 3^j·2^m − 1. With k = j + m this is
   S^j(2^k − 1) = 3^j·2^(k−j) − 1, and after k steps the flight lands on 3^k − 1.
4. **Two norms.** The distance to −1 after j steps is 3^j·2^m. It is divisible by 2^m and not by 2^(m+1), and
   twice the next distance is three times the current one.
5. **Worked case.** 31 → 47 → 71 → 107 → 161 → 242 = 3⁵ − 1.

## Scope

- The closed form of the repunit flight is classical. The file states it as a linearization at the fixed point −1,
  which is how it joins the fixed-point results for towers and the logistic map on the Kernel map.
- The two normal forms on the Kernel map (slope +1 gives 1/n, slope −1 gives n^(−1/2)) are hand derivations.
  They are not in this file.
- The file covers the ladder from a repunit down to 3^k − 1. It makes no statement about the orbit after that,
  and the Collatz conjecture is not used.

## Reproduce

```sh
lean KernelBridge.lean        # Lean 4.19.0, core library, a few seconds
```

12 theorems, no `sorry`, no `native_decide`. `repunit_flight`, `distance_two_power` and `linear_at_minus_one`
depend on `propext` and `Quot.sound` only.
