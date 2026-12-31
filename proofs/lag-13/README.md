# One rim, five exits

**EncapsulatorP · 30 December 2026 · Lag 13, depth three**

Open **Lag-13.html** in a browser. Choose any of the five seeds above the readings. Try 19 and 73 to freeze opposite histories, then 1016 to see why the parity convention matters. The experiment is self-contained. No site changes are needed.

## 1. Check the original definition first

The source is the 29 December Zeta-Mirrors archive. Its FractalSchedules.lean, reproduced byte for byte here, uses true for A and false for B. The bias of AB is +1, BA is −1, AA and BB both contribute zero. Its WordCounts.lean independently defines the same difference of counts. The file Original.lean proves agreement of the two actions and scores for every list of pairs and instantiates the lag-13 result directly in the original action.

Write z for the total number of AA and BB pairs. A prescribed D at length n and equal-pair count z is attainable exactly when

$$
|D| + z \le n,\qquad D \equiv n-z \pmod 2.
$$

Indeed the counts of AB and BA are $(n-z+D)/2$ and $(n-z-D)/2$. Both must be nonnegative integers. Conversely those counts plus z copies of AA construct a witness. Consequently D has the parity of n **if and only if z is even**. A single AA already disproves an unrestricted length-parity law. With arbitrary z every integer from −n through n is possible.

| D | AB | BA | AA | BB | Shifts | Fixed history pairs |
|---:|---:|---:|---:|---:|---|---|
| 18 | 39 | 21 | 0 | 0 | (−114, −6) | $2^{120}$ |
| 19 | 19 | 0 | 41 | 0 | (−117, −3) | $2^{120}$ |
| 20 | 20 | 0 | 40 | 0 | (−120, 0) | Uncountably many |
| 20 | 40 | 20 | 0 | 0 | (−120, 0) | Uncountably many |
| 21 | 21 | 0 | 39 | 0 | (−123, 3) | $2^{126}$ |
| 22 | 41 | 19 | 0 | 0 | (−126, 6) | $2^{132}$ |

All rows are valid for the original model. Restricting to mixed pairs leaves 18 and 22 as the immediate neighbours of 20. Holding z fixed also forces jumps of two, subject to the range bound. At the original witness z = 40, D = 20 is already the positive endpoint, so there is no upper neighbour with that exact z.

**Lean files** — FractalSchedules.lean, Original.lean, ParityAudit.lean, Boundary.lean and Schedule.lean. The separately named reconstruction theorem parity_of_D was not available for a line-by-line comparison.

## 2. Attach the two histories to the spinning top

I use the [top13 preset](https://github.com/EncapsulatorP/EncapsulatorP.github.io/blob/14bd875e69c84b55fd586117292db054d8a38a7e/interactive/riemann-hypersphere.js#L552-L555) and its [standard orbit and Hopf projection](https://github.com/EncapsulatorP/EncapsulatorP.github.io/blob/14bd875e69c84b55fd586117292db054d8a38a7e/interactive/riemann-hypersphere.js#L68-L184). The website defines the delay pair. **I chose** the following rule to make it drive the symbolic action. At round i read the parity of the earlier value first, then the parity of the delayed value. Odd selects A and even selects B. Each round advances both clocks one standard step. At depth three we read (0,13), (1,14), (2,15), then compare heights at 0 and 3. The inputs to the induced action are still arbitrary pairs of two-sided binary histories.

With $b_i=x_i\bmod2$ and $J_\tau(t)=\sum_{i=0}^{\tau-1} b_{t+i}$, cancellation of prefix sums gives

$$
D_n=\sum_{i=0}^{n-1}(b_i-b_{i+\tau})=J_\tau(0)-J_\tau(n),\qquad
(p,q)=(-n-3D_n,-n+3D_n).
$$

Thus the lag-13 score is always between −7 and 7 since no two consecutive inputs are odd. A whole history freezes if $n=3|D_n|$ for positive n. This gives the sharp ceiling 21, or 15 when $J_{13}(0)=5$. The examples 2,078,079 and 46,025 achieve these endpoints with counts 7→0 and 5→0 respectively. At n = 60 the original stationary schedule cannot arise from this lag-13 rule. A freeze means zero **net** shift at the selected depth. It does not imply persistence at the following round.

| Start | J at 0 → J at 3 | D | Shifts | Frozen history |
|---:|---|---:|---|---|
| 115 | 5 → 3 | +2 | (−9, +3) | Neither |
| 19 | 5 → 4 | +1 | (−6, 0) | Right |
| 9 | 5 → 5 | 0 | (−3, −3) | Neither |
| 73 | 5 → 6 | −1 | (0, −6) | Left |
| 1016 | 5 → 7 | −2 | (+3, −9) | Neither |
| 87 | 4 → 3 | +1 | (−6, 0) | Right |

The first five starts share an odd-count class. They have different actual heights. Seed 1016 reads BA, BB, BA. Its one neutral pair allows an even score at odd depth.

For each block considered as a map on full binary histories, the only continuous scalar eigenvalue is 1. Exactly when one shift is zero, the continuous invariants can be arbitrary continuous functions of that history. Otherwise they are constant. This comparison concerns the exact symbolic action. It does not independently recover the arithmetic eigenspace dimensions in GLN, establish a result about zeta zeros, or imply eventual convergence of Collatz orbits.

## 3. What the heights recover

Normalize the site's vertical coordinate by the corresponding shell radius, 0.76 or 1.24, before camera projection. At scale $s=1.02$ this gives $h_t=\tanh(s\log_2(x_t/x_{t+\tau}))$. The common center cancels. Keep the order of the two readings.

**For every lag and depth three.** Define

$$
Q=2^{(\operatorname{atanh}h_3-\operatorname{atanh}h_0)/s}
 =\frac{x_3 x_\tau}{x_0 x_{\tau+3}}.
$$

Compare Q with 1/18, 1/3, 3 and 18, in that order. Its five successive intervals give D equal to −2, −1, 0, +1, +2. No exact reading is on a boundary. This determines the whole action. For example, Q above 3 and below 18 freezes the right history. If a triple has w odd inputs, then $6^w x\le8x_3\le8^w x$, and $w\le2$. Dividing the two triples' bounds separates the five scores. Even multiplying Q by any factor between 3/4 and 4/3 preserves the answer. This margin applies to Q, not to rounded heights close to a pole.

**For every depth at lags through 18.** A single reading yields the odd count

$$
J_\tau(t)=\left\lfloor\frac{\tau-\operatorname{atanh}(h_t)/s}{\log_2 6}\right\rfloor .
$$

Each group of at most three steps contributes a factor between 1 and 4/3 to $2^\tau x_{t+\tau}/(6^{J_\tau(t)}x_t)$. Even six factors give $(4/3)^6<6$. The resulting interval proves the floor formula. At lag 13 two heights at times 0 and n therefore recover the original action for **any n**. The viewer uses integer cross-multiplication to avoid floating-point edge cases.

The floor formula first fails at lag 19 for start 1. An actual one-height ambiguity occurs at lag 23. Starts 3 and 39 end at 4 and 52, giving identical ratios and counts 8 and 9. Lean proves the positive range and these two failures. The independent finite check in top_residues.py rules out earlier exact height collisions between different counts, using the inverse tree of 1 and exact affine offsets. That last minimality check permits starts in the terminal cycle. The two-height quotient at depth three still works at lag 23.

## 4. What singles out lag 13

Compare **only** jumps in which advancing three steps increases the count by two to the largest possible count at odd lag $2k+3$, with $k\ge0$. That is $k\to k+2$. The overlap forces three even inputs followed by an alternating word. The exact classification is

$$
x_0=2^{k+5}m-8,\qquad x_{2k+3}=4\cdot3^k m-1,\qquad m=1,2,\ldots
$$

The ideal starting ring has ratio $8(2/3)^k$. It is uniquely closest to 1 on the logarithmic scale at k = 5. The stronger result includes the additive +1 at every odd step. **For every positive scale, the unique pair (lag, start) minimizing absolute normalized starting height in this family is (13, 1016)**. Here $x_{13}=971$. For every other member the ratio $x_0/x_{2k+3}$ lies strictly above $1016/971$ or strictly below $971/1016$. This is an exact comparison across infinitely many lags and starts.

The entire 5→7 class is $x_0\equiv1016\pmod{1024}$. The minimizing point's height is +0.066566. This differs from the ideal class bound +0.076541 and the numerically fitted bicone rim +0.061418. Neither the fitted shape nor all possible points on the sphere are the subject of this minimization. No priority claim is made.

## 5. Two different sampling laws

The pinned JavaScript uses seeds 2 through 1,024, states 0 through 64 inclusive. It counts 13,032 five-odd windows among 30,651 with delayed value greater than 4. We require two complete readings and both delayed values greater than 4 for the depth-three comparison. Of 27,865 such windows, 12,564 freeze. Among 12,205 starting on J = 5, 5,128 freeze. Each visit counts, so these are dependent observations.

Replaying the original JavaScript on **all 50,127** complete windows, including the terminal cycle, gave zero full-precision score mismatches. Six-decimal rounding made 539 readings invalid or wrong. Using shell-scaled Y directly did that to 19,780. Values and two explicit six-decimal counterexamples are in replay.json.

Over uniform integer starts, every bit after an even input is fair and an odd input forces an even one. This follows by processing the tokens E and OE on arithmetic progressions with odd stride. A free parity choice halves the progression. The halving in each token restores odd stride. Thus 16-bit windows are counted exactly by starts 1 to 65,536. The probability of a stationary leg at depth three for lag $\tau\ge3$ is

$$
P_\tau=\frac{11}{24}-\frac{5}{96}(-1/2)^{\tau-2}.
$$

The residual contracts by −1/2 for each unit increase in lag. This eigenvalue belongs to the two-state parity transition, distinct from the continuous spectrum of the symbolic action. At lag 13 the exact overall density is 30,039/65,536. Conditional on J = 5 it is 40/91. Among those starts 7,360 freeze the right leg and 2,880 the left. The site window counts reverse the ordering, 2,242 right and 2,886 left.

Lean proves the recurrence, conditional on that transition kernel. The progression argument is written above. Python independently enumerates every 16-bit residue and checks the joint tables.

## 6. Verification and replay

The clean log lean/verification.txt contains SHA-256 hashes, theorem dependencies and the central statements. The package has 201 theorem declarations across 24 modules including the import check. It includes the original 25 theorems from FractalSchedules.lean and 62 from the previous two-leg package. Lean 4.19.0 checked every module with warnings as errors. All reported dependencies are within propext, Classical.choice and Quot.sound.

| Look in | For |
|---|---|
| Original, ParityAudit | Score convention, equivalence, parity and attainable neighbours |
| Driver, Crossing, TopThirteen | Telescoping, sharp horizons, action and invariant tests |
| Growth, HopfRead, Decode | Exact shell normalization and robust depth-three decoder |
| Envelope, RingRead | Floor decoder bounds and counterexamples |
| Rare, Aim, Actual | Congruences, ideal and actual height minimizers |
| ParityLaw, ParityPartition | Two-state recurrence and exact rational probabilities |

From the package directory, using Python 3 and elan with the pinned Lean version, run

```sh
python3 top_residues.py
cd lean
lake exe cache get
lake env python3 verify.py
```

For the optional comparison against the [original page](https://encapsulatorp.com/interactive/?topic=riemann-hypersphere), save the [pinned script](https://raw.githubusercontent.com/EncapsulatorP/EncapsulatorP.github.io/14bd875e69c84b55fd586117292db054d8a38a7e/interactive/riemann-hypersphere.js) next to replay.cjs, then run the following from the package directory with Node 18 or newer. The replay checks the file hash before using its math core.

```sh
node replay.cjs riemann-hypersphere.js
```

The recorded build used a local Lean installation, matching cached Mathlib and a fresh temporary build directory. The browser experiment is an independent rendering of the preset and uses its own camera and highlighted tracks.

## What changes when you double a seed?

Zolton & ChatGPT (Codex) · 31 December 2026

Compare [9 and 18](Lag-13.html#doubling) at lag 13 and depth 3. Both shift the histories by (−3, −3), but their words are AB BA BB and BB AB BA. [Lag13Doubling](lean/Lag13Doubling.lean) proves this distinction. [LagDepthLaw](lean/LagDepthLaw.lean) counts the changed words among starts with matching heights.

With the same positive scale, positive start and positive odd stride, the limiting fraction is 24/25 exactly at depth 3 and lag at least 3, or at depth 4 and lag 3. The first block can have extra matches. At depth 3 the assertion about the first full block for every lag at least 3 is equivalent to excluding other positive cycles. That question remains open.

The [integer check](challenge.py) reproduces [the table](cases.csv). Run `python3 challenge.py --csv` from this directory. The count at lag 13 and depth 3 is 16,392 changed words among 17,075 matching pairs in 65,536 starts.

## Replaying the three Treasures

The original 24-module log above remains the record for the base package. Two new modules extend it. The verifier also checks the standalone [Water Bear](../water-bear-ring/WaterBearRingPirate.lean) and [Zetheon](../zetheon-sky/ZetheonSky.lean) sources against the same Lean 4.19 and locked Mathlib. From the repository root run the following commands.

```sh
cd proofs/lag-13/lean
lake exe cache get
lake env python3 verify.py
```

The verifier rebuilds from sources in an empty directory, treats warnings as errors, rejects admissions and checks all four modules against the [verification record](../treasure-verification.json). The kernel walk includes private and compiler-generated theorems. Each dependency must be one of propext, Classical.choice and Quot.sound. Source declaration counts exclude generated theorems. An explicit mathematical premise such as PrimeSupply remains a hypothesis. To refresh the record after reviewing source or toolchain changes, add `--refresh-treasures` to the final command.

Independent checks from the repository root use standard Python. The optional browser check needs Playwright and Chromium.

```sh
python3 proofs/water-bear-ring/reproduce.py | diff - proofs/water-bear-ring/evidence.json
python3 proofs/zetheon-sky/check_jet.py
python3 proofs/zetheon-sky/check_tapes.py
python3 proofs/zetheon-sky/sky_browser_test.py
```
