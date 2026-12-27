# Two attracting fixed points for the simultaneous Collatzscape map

Use α = 0, δ = +1 and real c > 0. Define

    C(z) = [2 + 7z − (2 + 5z) cos(πz)] / 4
    H(z) = tanh(Re C(z))                 K = γ [H(z) − H(w)] / 2
    F(z,w) = (exp(C(z)(log c − K)), exp(C(w)(log c + K))).

Both coordinates use the old pair. The model is a real differentiable map
of four real variables, since H depends on the real part.

## Choose the target first

Set x = 23/20, y = 1983/1000, X = C(x), Y = C(y). Write A = log(x)/X
and B = log(y)/Y. Choose

    c₀ = exp((A+B)/2)                         ≈ 1.433692583778856863
    γ₀ = (B−A)/(H(x)−H(y))                     ≈ 2.729829002531825347.

At (x,y), K = (B−A)/2 ≈ 0.327281484058886953. Substitution proves that
(x,y) is fixed. Exchange symmetry gives (y,x) with the opposite kick.
The values were chosen near two stationary points of C. Small derivatives
make both real and imaginary perturbations decay.

At this real fixed point the imaginary part of the Jacobian action is diagonal
with entries x A C′(x) and y B C′(y). Put a = γ₀ H′(x)/2 and b = γ₀ H′(y)/2,
where the derivatives of H are along the real axis. The real block is

    [ x (A C′(x) − X a)         x X b             ]
    [ y Y a                     y (B C′(y) − Y b) ].

In the norm max(|u|, |v|/0.08), its operator norm is less than 0.00376.
The second imaginary multiplier has absolute value below 0.003048.
The first imaginary multiplier therefore gives the full spectral radius,
approximately 0.003806648052684. These bounds apply at the exact anchor.

## Basin and parameter bounds

For every c ∈ [1.4335, 1.4339] and γ ∈ [2.728, 2.731], each closed
polydisk of radius r = 1/200 centred at (x,y) or (y,x) contains a unique
fixed point, attracting the entire polydisk. The kick has magnitude greater
than 0.326 there. The fixed points can shift away from the rational targets
when the parameters move. This is a local result, with no global basin claim.

Here is the contraction argument, using max(|Δz|, |Δw|). The companion
Python script checks every numerical bound using rational enclosures.
For centres t equal to x and y respectively, take the following upper bounds.

| Quantity | x | y |
|---|---:|---:|
| M ≥ sup ‖C′‖ | 0.245 | 0.200 |
| W ≥ sup ‖C‖ | 4.25 | 1 |
| S ≥ sup sech²(Re C) | 0.001 | 0.43 |
| R ≥ sup modulus of output | 1.16 | 2 |

For complex arguments with imaginary part at most r in magnitude, both
trigonometric factors are bounded by exp(πr) < 1.02 in modulus. Hence

    |C″| ≤ 1.02 [10π + (2 + 5(t+r))π²] / 4.

Adding r times this bound to |C′(t)| gives M. Use |C(t)| + Mr for W
and sech²(C(t)−Mr) for S, since C(t)−Mr is positive. The derivative norm
of the kick is bounded by D = 0.118 from γ(SₓMₓ + SᵧMᵧ)/2.

At the centre the perturbation in either log factor is bounded by
ε = 0.00039, using |log c − log c₀| < 0.00015, |γ−γ₀| < 0.002 and
|H(x)−H(y)| < 0.24. The variation through the disk adds at most Dr.
Thus the kick stays within ε + Dr of its signed anchor value. With U = A
or B, the variation of the exponent from its exact anchor is at most

    E = Mr |U| + W(ε+Dr).

The modulus of the output is at most t/(1−E), proving the displayed R bounds.
At the centre the output moves by at most t W ε/(1−W ε) < 0.002, using
|exp(u)−1| ≤ |u|/(1−|u|) for |u| < 1. Differentiating the output gives
the operator row bound

    R [(|U|+ε+Dr) M + W D].

This is less than 0.591390 and 0.511406 respectively. Each polydisk is
convex. The derivative bound implies Lipschitz factor below 3/5, and
0.002 + (3/5)r = r guarantees invariance. Apply the contraction principle.
Exchange symmetry transfers the proof to the other disk.

## Replay

Run `python3 attractor.py` with assertions enabled. The proof calculations
use Python's exact fractions, bounding π by Machin's arctangent identity,
sine and cosine by alternating series on [0,1/2], and log and exp by
positive series with geometric tail bounds. A separate floating-point
check iterates 640 complex initial conditions across the centre parameters
and four parameter corners. The numerical tests illustrate the proof.
This arithmetic certificate is separate from the Lean return criterion.
