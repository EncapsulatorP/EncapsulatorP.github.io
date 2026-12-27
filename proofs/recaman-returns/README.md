# Pirates Grand Prix — The Recamán Challenge

The Recamán problem and the dynamical experiment have different evidence.
The first is an exact integer recurrence. The second uses a chosen coupling
from four waiting times into a five-site Hamiltonian. Open [the interactive lab](../../interactive/pirates-grand-prix.html)
in a browser to explore both. Its calculations run offline. The standalone Lean file uses Std alone.

## Check the five visits from zero

The [Lean project in the Recamán repository](https://github.com/EncapsulatorP/recaman/tree/791b303f72d16a8465de590d81cf2e8a2fede916/lean) discharges the
`Snapshot canon` premise of this standalone file. From that checkout, enter
`lean/`, run `lake build` and then `lake env lean Audit.lean`. No C++ output
or prefix file is required. The large computations use `native_decide`
and depend on `Lean.ofReduceBool` under Lean 4.19.0. The general jump
proof and the first-visit example for 19 use standard logical axioms alone.

[Exact intervals and the proof boundary](https://github.com/EncapsulatorP/recaman/tree/791b303f72d16a8465de590d81cf2e8a2fede916/outputs/five_holes)
cover all positive values through 10,163. The table distinguishes the five
first visits from the diagnostic reversal counts computed here.

## Reproduce the standalone criterion and C++ diagnostics

Use Lean 4.19.0 on PATH and Python 3.10 or later. From `proofs/recaman-returns/` in the checkout run

    lean RecamanReturns.lean
    python3 verify.py --lean-only
    python3 verify.py
    python3 verify.py --full

The first command checks the standalone proof. The second builds it in a
temporary folder and checks 27 axiom reports. The third adds the lab data,
the stored integer cross-checks, the rational contraction proof and
640 trajectory tests. The last additionally rebuilds both interval replays
with a C++17 compiler and runs the NumPy/SciPy matrix checks. Allow 3 GB of
free RAM for the sequential full replay. Leave assertions enabled. The
reference run used NumPy 2.3.5 and SciPy 1.17.0. The scripts do not download
dependencies. A quick data check without Lean is available with
`python3 check_lab.py ../../interactive/pirates-grand-prix.html results`.

## 1. Which hole came next?

Start at a₀ = 0. Subtract step n if the result is positive and new. Otherwise
add n, allowing repeats. We follow the holes in the original range 1…10,163,
defined by the maximum of the first 2,500 terms. The reference computation
previously stopped at step 100,000,000,000,000 with five of them unfilled.

| First visit n | Value h | Gap since previous row | Waiting pairs k |
|---:|---:|---:|---:|
| 394,178,473,627,800 | 11,682 | — | — |
| 394,178,473,629,476 | 9,168 | 1,676 | 835 |
| 394,178,473,630,204 | 8,076 | 728 | 361 |
| 394,178,473,633,594 | 2,991 | 3,390 | 1,692 |
| 394,178,473,633,908 | 2,520 | 314 | 154 |
| 394,178,473,633,984 | 2,406 | 76 | 35 |

The first row is the reference origin outside the band. It was selected by
examining the event log retrospectively. The five predictions can then be
made from the prefix at that row, with no use of subsequent terms. This is
a retrospective certificate. The five values by themselves do not determine
their next hitting times. Sloane reports Wilks's earlier computation to 10¹⁵
and the same arrival step for 2,406 in [A Handbook of Integer Sequences Fifty
Years Later](https://link.springer.com/article/10.1007/s00283-023-10266-6).
The numbers are reported here as a replay and structural explanation.

### Why they survived

All five targets b have b−1 and b+1 visited well before the cutoff. After
step n > b an addition cannot hit b. In a +,− pair the second landing is
exactly one below the value before the pair. If this would land on b, it
would require b+1 two steps earlier. That small value can no longer be
visited by addition or repeated by subtraction. Each target therefore
requires a second consecutive subtraction.

From a low position x reached by subtraction at n, let j = 0, 1, … .
An alternating continuation tests

    Qⱼ = x − n − 1 − 3j
    Pⱼ = x − 1 − j

Each complete pair needs Q blocked, then P open. An open Q reaches a new
low by a second subtraction. An earlier blocked P forces a second addition.
For a target b, the only eligible j is (x−n−1−b)/3, a nonnegative integer.
Both the modular alignment and all earlier occupancy checks matter. We can
freeze the visited set at the start of each run because newly visited
positions before each candidate are greater than that candidate.

| Cause for 9,168 | Count after 10¹⁴ |
|---|---:|
| Q₀ below the target | 2,275,449 |
| Q₀ high enough but wrong remainder | 5,863,588 |
| Another Q was open first | 2,700,580 |
| The P path was blocked earlier | 232,001 |
| Successful start | 1 |

The accounting uses the low-start partition in trace.cpp. It takes maximal
(+,-) pairs until a failure, advances through any additional + moves and
resumes on the next downward landing. It includes a low state at the cutoff
if appropriate. These exclusive counts are specific to this partition.
In the closest aligned failed run by candidate value, 11,682 opened first
and started the successful chain. The five are all multiples of three.
They became reachable on the same series of restarted Q paths.

### One prefix, five predictions

Suppose step s reaches a small h by subtraction. Assume h−1 is blocked,
and Y = h+2s+2 and X = h+s−3 are open. The next five moves are +++−−.
The wall forces the first addition. The candidate h−1 forces the second.
The third candidate h+s returns to the position at s−1. The next two moves
reach Y and X. From X at step s+5 the Q path begins at h−9.

If X down to X−k are open at the original prefix and the k tests
h−9, h−12, …, h−9−3(k−1) are blocked, an open b = h−9−3k is hit at
e = s+6+2k. Therefore

    3e + 2b = 3s + 2h = 1,182,535,420,906,764.

For the five successive legs, all tests are verified against the same
history at r = 394,178,473,627,800. The Lean proof propagates agreement
in just the regions of the history needed at the next leg. Arithmetic
separation in Guard keeps the high visits out of future test regions.
The affine invariant holds on qualifying arrivals. It is not a conserved
quantity of the entire orbit.

### What is formal

- `canon` constructs the sequence. `canon_isRecaman` and `unique` prove the recurrence and uniqueness.
- `wait_iff` and `gate_iff` prove the frozen-prefix tests. `isolated_return_iff` shows that
  a missing h with h+1 seen by cutoff−2, cutoff ≥ h+3, can return iff a
  successful stride-three window exists at the cutoff or a later reversal.
- The general theorem is `any_target`. For any 0 < h ≤ cutoff, a hit
  at r after the cutoff is equivalent to an ordinary or stride-three window
  certifying r. A successful late hit is unique. The test for a window uses
  only its own starting prefix. The existence of a future successful window
  is a different question, so this does not prove universal coverage.
- `restart`, `cascade` and `time_law` give the restart and time law.
  `five_from_one_prefix` has the explicit premise `Snapshot canon`.
  That premise fixes two old positions and five sets of occupancy checks,
  all at the same prefix. The C++ replay checks them separately. The
  linked Lean project proves `snapshot_canon` and `five_hits` from zero.

### Replay evidence

- trace.cpp extracts open multiples of 3 below 11,682 at the chosen origin,
  checks every Guard, emits the predictions, then continues the sequence.
  The target list is used for diagnostics and cross-checks only.
- replay.cpp uses a second partition at phase reversals and logs each local
  event. Both programs use ordered interval unions and share the underlying
  alternating-run identity. Both reach step 10¹⁵, ending at 1,875,298,927,349,170
  with maximum 8,653,588,407,700,319 and 52,243,437 phase reversals.
- results/prefix.csv contains the frozen tests. barriers.csv gives all five
  obstruction counts. runs.csv includes low candidate passes near the band
  and cluster.csv records nearby events. small.csv and hits.csv are the
  independently emitted first visits below 10,164 after step 250,000.
  checks.csv and checkpoints.csv contain matching orbit checkpoints.

## 2. Two attracting pairs, then a five-site circuit

The [original paired Collatzscape equations](https://github.com/EncapsulatorP/EncapsulatorP.github.io/blob/4f3cbdec124b747b4f078ceca9093f1e767c92ed/atlas/mathematical-notes.md#paired-cancellation)
have antisymmetric term iB with B = γ[tanh(Re C(z))−tanh(Re C(w))]/2 at
direction +1. We take α=0, c real and positive, and update both coordinates
simultaneously. Conjugate inputs give B=0. For an asymmetric test we chose
two unequal real coordinates near stationary points, then solved for c and γ.
See models/attractor.md for the construction, derivative proof and bounds.
The two attracting points at the exact parameters are (1.15,1.983) and its
swap. They have opposite B of magnitude about 0.3272814841. The two complex
polydisks of radius 0.005 stay contracting throughout the specified parameter
rectangle. The contraction proof uses rational enclosures, separate from Lean.

### A deliberate model choice

The path has five sites in arrival order. With gaps g = (728,3390,314,76),
take symmetric nearest-neighbour links Jᵢ = √(geometric mean(g)/gᵢ) and a
zero diagonal in H. This is a modeling choice. Each lap uses the old pair's
B and a fixed loss mask D = diag(0,1,0,1,0). For an adjustable gain η > 0,

    Γ = 2η |B|                   K = H − iΓD/2
    ψ' = exp(−iH − η |B|D) ψ.

The absolute value makes both paired attractors dissipative. With a signed
loss instead, swapping the inputs could drive gain. There is no feedback
into Recamán. The four measured gaps influence the choice of links only.

### Why a dark state attracts

Let d be the unit normalization of (1,0,−J₁/J₂,0,J₁J₃/(J₂J₄)).
Then Hd = Dd = 0, and d*ψ is constant. For any constant positive loss,
the power derivative within a lap is −Γ‖Dψ‖². Equality throughout an entire
lap requires zero even components throughout. The even-site equations then
force the odd components to lie along d. On the orthogonal complement every
unit input therefore contracts strictly over one lap. Compactness makes this
uniform over the unit sphere and over any closed bounded positive range of Γ.

In the two certified neighborhoods |B|>0.326, so any fixed η>0 gives that
uniform decay even when B changes on each lap. Thus ψ tends to d(d*ψ₀).
The unnormalized dynamics have an attracting subspace. With nonzero overlap
the normalized ray tends to d. Orthogonal inputs decay to zero. This argument
does not require the coupled system to have a single global attractor.

The conditional powers on sites 1,3,5 are proportional to (g₁g₃,g₂g₃,g₂g₄),
or exactly (57148,266115,64410)/387673. Site 3 carries 68.64419% of the
surviving power. Starting on site 1, only 14.74129% of the initial power
survives. Equal links give equal shares, which exposes the effect of the
chosen gap weighting. Uniform loss scales the whole state without aligning it.

For the limiting constant loss, write σ for a singular value of the odd-even
coupling matrix. Each nonzero mode pair has amplitude rates from
λ² + Γλ/2 + σ² = 0. The best asymptotic decay exponent on the complement
is σ_min at Γ = 4σ_min ≈ 3.55663158, hence η ≈ 5.43359731 for the asymmetric
anchor. Critical decay can include a linear prefactor. This optimizes the
asymptotic exponent, with no claim of minimum transient error at every time.

The browser uses a real staggered basis and a truncated exponential action.
The 44 default laps were compared to SciPy matrix exponentials at every lap.
The chart suppresses normalized shares below total power 10⁻²². The conjugate
control holds the same conjugate pair at each lap. The measured-gap signal,
swapped orientation, uniform loss, zero loss and equal links are selectable.
The companion scripts in models/ also exercise complex inputs and orthogonal
starts, with summary.txt, spectrum.csv, controls.csv and laps.csv as evidence.
