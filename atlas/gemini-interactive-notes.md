# Gemini’s interactive contributions

The collection now contains **fourteen supplied HTML exports and eleven distinct source widgets**. Nine sources are presented in ten views, each signed **Gemini · [topic]**. The Poincaré cobweb and compact Threshold view share one original source. Repeated torus and helix exports are consolidated.

The restoration recovers the standalone complex-tetration and Recamán-obstruction explorers, restores the Goldbach involution from the inventory, gives the Poincaré exhibit a clearly named route with visible stepping, and strengthens the torus overlap. Every live view links to its unchanged original topic script. Numerical corrections and scope limits appear beside the controls.

## Exhibits

| Exhibit | Preserved contribution | Evidence boundary |
| --- | --- | --- |
| [Complex tetration & sheet jumps](../interactive/complex-tetration.html) | Principal-branch basin palette, white orbit, blue/red stochastic ensemble, all four parameter ranges, complex seed and critical-base presets. | Finite tolerance and escape tests. The sheet-jump experiment is separately specified; finite survival is consistent with convergence; the proof is still open. |
| [Recamán · holes & Möbius](../interactive/recaman-obstructions.html) | Exact source delay and twisted Möbius coordinates, blue/green point split and red gap loci in the scene. | Exact finite sequence and gap counts in chosen coordinates, without a manifold or topological obstruction theorem. |
| [Goldbach involution](../interactive/goldbach-involution.html) | Original mirror-orbit plot, N range, projection energies E+, E− and ratio ρ. | Exact finite prime-indicator calculations, without a general Goldbach proof. |
| [Poincaré return map & cobweb](../interactive/poincare.html) | Five original parameter ranges, threshold rule, map/cobweb and orbit panels. | A defined return-map specimen, without a derivation from a physical flow. Original capped replay is labeled as a different recurrence. |
| [Bitemporal torus](../interactive/torus.html) | Rotating wireframe, accelerating particle and exact reset rule, with four retained colored pass trails. | Conceptual animation. The overlay shows successive passes, without a physical superposition, monodromy or Riemann-sheet claim. |
| [Goldbach mirror](../interactive/goldbach.html) | Central pole, symmetric radius, prime points, moving arch and pair table. | Exact pair arithmetic over even totals 20–200, without a general Goldbach proof. |
| [The period-three window](../interactive/logistic.html) | Two-panel logistic bifurcation and orbit explorer, parameters and sample counts. | Finite sampling; transient cutoffs and the parameter grid can hide narrow windows or slow approach. |
| [Recamán coordinates](../interactive/recaman.html) | Delay triples, normalized triples, time/value view and separate addition/subtraction colors. | Exact finite sequence in chosen coordinates, without a growth-rate or topology proof. |
| [Threshold branching](../interactive/threshold.html) | Compact piecewise map, cobweb and time series with editable parameters. | Defined speculative toy. The expanded Poincaré view above makes its iteration more visible. |
| [Phase slip & lifted helix](../interactive/phase-slip.html) | Circular path, reset burst, rising helix and accumulated trail. | Comparison of explicit reset/retention rules, not consequences forced by topology. |
| [RG lattice & Hopf detector](../interactive/rg-lattice-hopf.html) · Gemini (Neon) | 32 × 32 digit field, four coarse-graining layers, variance and information readouts; Hopf detector with three detectors, pump bias, floor and unit-digit drive. | Layer names are illustrative, the information figure is heuristic; the Hopf panel is the exact normal form with cycle radius √μ. |

## 23 November 2026 · Gemini’s display, Atlas palette

The live views had drifted from Gemini’s instruments: dark teal panels, thin pale strokes and a stage placed below the reading text made several exhibits harder to read than the supplied widgets. Every exhibit now follows Gemini’s display order — readouts, then a white instrument stage, then the controls, then the claim boundary and notes — with saturated marks in the site palette: sapphire `#284cad` (Gemini’s blue), violet `#6c46c4` (Gemini’s green), amber `#ee9a12` and coral `#e0364f` (Gemini’s red). Recamán’s obstruction scene opens on the paper scene, the torus passes use the same four colours, and the complex-tetration escape ramp is violet instead of orange-brown (the verifier checks that the escape brightness is unchanged).

## RG lattice & Hopf detector

Source: Gemini (Neon), tab 1 of <code>c3_2z_living_spec_prime_forms.html</code>. The 32 × 32 field is v = clamp(0.42 h<sub>A</sub> + 0.22 h<sub>B</sub> + 0.36 wave), seeded by the prime-factor tower heights of the digits of c in the chosen unit and by the Odd Mirror Knot amplitude √((r − 1)/e). Layers 0–3 average 1×1 to 8×8 blocks. The Hopf panel uses ṙ = μr − r³; with the digit wired in, μ = bias + 0.30 × (height − 2). Rules, ranges and defaults are unchanged; layer names are kept as Gemini’s labels and are not a physical renormalization.

- **Deductions.** The derivations for all five Prime Forms screens (digit towers and unit periods, lattice variance, Recamán walls and dedup, the odd mirror knot, Ω layers and the light loop, the Hopf detector) are on the [deductions page](../interactive/prime-forms-deductions.html), labelled proved here, finite computation, chosen or open. Check: `node interactive/verify_prime_forms_deductions.cjs`.

## Complex tetration

Recovered source: <code>gemini-code-1795274340354.html</code>. Original defaults: N = 64 updates, p = 0.08, σ = 0.015, M = 24 and c = 1.32 + 0.38i. The rectangle remains Re c in [−3.2, 3.8], Im c in [−2.6, 2.6]. The real presets remain e^(−e) and e^(1/e).

Every path begins at z₀ = c and iterates

\[
z_{n+1}=\exp\!\left(z_n[\ln|c|+i(\arg c+2\pi k_n)]\right).
\]

The white orbit and background use kₙ = 0. Each ensemble path receives **one fixed Gaussian perturbation of its base**, c + σ(ξ + iη). At each update kₙ is independently 0 with probability 1 − p, or −1 and +1 with probability p/2 each. The sheet index is not cumulative; noise is not injected into every state. Amber dots expose sampled nonzero choices.

The original “Convergent” and “Bounded” labels become finite observations: successive-step difference below 10⁻⁴, or no detected escape in N updates. The original radius cutoff |z|² > 10⁸ and exponential-real-part guard > 25 remain. Escape steps are one-based. The source’s near-zero cutoff |c| < 10⁻¹² is described as numerical exclusion; only zero has an undefined logarithm. Perturbed valid bases remain drawable when the nominal base is zero, and survival excludes invalid attempts from its denominator.

The background shows bases c, while orbit vertices are states z on the same complex scale. This distinction appears beside the image. Resizing preserves the random sample. Progressive rasterization and the shared visibility lifecycle keep the view responsive.

The mathematical convergence problem is described by I. N. Baker and P. J. Rippon in [*Convergence of infinite exponentials* (1983)](https://doi.org/10.5186/aasfm.1983.0805). Random sheet choices here are Gemini’s chosen experiment.

## Recamán obstruction explorer

Recovered source: <code>gemini-code-1795274358812.html</code>. The coordinate-only view remains available but no longer substitutes for this distinct explorer. **The original red-hole loci are restored inside both scenes**, with exact source coordinate formulas, modulo-6 offsets and sampling stride.

Red holes are sampled scalar values absent from the finite prefix. Their positions follow illustrative mappings; they are not observed delay triples. The Möbius trajectory wraps by sequence index, while the holes wrap by value divided by the prefix maximum. These distinct mappings are disclosed.

The 2,500-term prefix has maximum 10,163, 8,156 finite holes, smallest hole 19 and 1,242 backward transitions among 2,499 transitions. The source’s “Steps” control becomes “Terms,” and the backward ratio divides by N − 1. The original camera direction, holes toggle, theme and orbit controls remain. Narrow stages increase the camera distance to fit the entire cloud; relative user zoom is preserved across resize, and Reset uses the responsive baseline. Keyboard controls and a projected Canvas renderer preserve the same coordinates when WebGL is unavailable.

The sequence is named for **Bernardo Recamán Santos**; Gemini is credited for the visualization. The recurrence follows [OEIS A005132](https://oeis.org/A005132).

## Goldbach involution

Recovered from <code>interactive_visual_im_9df25cf48edc7ed6.html</code>, previously an alternate. For the prime indicator P on 1 through N − 1, the original definitions are

\[
E_\pm=\sum_{k=1}^{N-1}\left(\frac{P(k)\pm P(N-k)}2\right)^2,
\qquad \rho=\frac{E_-}{E_++E_-}.
\]

No extra normalization is introduced. With M = π(N − 1) and C = ΣP(k)P(N − k), E± = (M ± C)/2. The folded-orbit table makes multiplicity explicit: off-center orbits have two coordinates, while the midpoint is fixed. If G counts unordered prime pairs and D indicates a prime midpoint, C = 2G − D.

All even totals from 10 through 150 remain selectable. At the original N = 30 the readouts are **8.00, 2.00 and 0.2000**. “Non-prime” replaces “composite” because the displayed vector includes 1. Orbit inspection, the contribution table and exact pair list are additions that leave the energies unchanged.

## Poincaré cobweb and threshold recurrence

The source named its exhibit “Poincaré Map: Threshold Chaos.” The first adaptation folded it into Threshold branching. The dedicated route now restores that visible identity and both plots, with one-leg stepping: vertical to F(x), horizontal to y = x. The latest leg is gold, the revealed trace coral and the map mint.

The exact rule is

\[
F(x)=\begin{cases}
\lambda x/2,&\lfloor\lambda x/V_{\rm th}\rfloor\text{ even},\\
3\lambda x+V_{\rm shift},&\lfloor\lambda x/V_{\rm th}\rfloor\text{ odd}.
\end{cases}
\]

All five original defaults and ranges remain. **Raw recurrence** is the default: record the first value above 100, then stop, or complete N updates. This is a display cutoff, not a divergence or boundedness proof.

**Original capped replay** reproduces the original feedback min(F(x),100). Its original “stop above 100” condition could never trigger. At λ = 1, Vth = 2, shift = 1 and x₀ = 2, the raw orbit is **2 → 7 → 22 → 67 → 202**; capped replay instead gives **2 → 7 → 22 → 67 → 100 → 50 → 100…**. The comparison is labeled as a different recurrence.

“Orbit focus” fits the finite run; “Original 0–20” keeps the supplied window. Separate threshold intervals avoid false connections across jumps. The Poincaré name is retained with an explicit defined-toy boundary; no continuous physical-flow derivation or cosmological result is claimed.

## Torus: make the superposition visible

The torus retains R = 10 and r = 3.5. At v = π, the particle reaches the inner rim, R − r = 6.5 from the symmetry axis, not the hole center.

The chosen rules are m′ = g, w′ = Gm, v′ = w and u′ = s. The original **ordered finite-step update**, event test and pre-reset displayed position are preserved. At the event the counter increments, m and w reset, and v is assigned −π/2. Units are arbitrary.

The original local-z wireframe rotation at 0.05 radians per time unit is restored. Under the source’s Euler rotation it spins the lattice around the same torus surface without changing the recurrence.

Four recent passes remain visible as **thick teal, gold, pink and violet trails**. Overlay modes use a quieter reference mesh and stronger retained-trail contrast; Original view keeps its mesh. Responsive camera framing keeps the full torus visible on phones while preserving relative zoom. “Current pass” and “Original view” compare the same running state. **Catch next reset** pauses at the next unchanged event with bright endpoint rings and a dashed connector. The connector represents a prescribed jump, not integrated travel between its endpoints.

The original upload contained one particle and one rotating reference mesh. Retained pass trails are an Atlas visibility addition; the source’s single-path view remains available. WebGL and projected Canvas use the same update function. The bounded trail history is disposed as old passes are replaced.

## Earlier corrections retained

- **Goldbach mirror:** enumerate all integer radii independently of animation frames; include radius zero; label 1 non-prime; fit the number line and provide discrete stepping.
- **Logistic window:** retain 181 parameter values in 3.8–3.9, 500 transient iterations and 60 plotted values per parameter. The selected orbit shows iterations 51–150. Remove hard-coded period/chaos verdicts. The onset r = 1 + √8 is discussed by Cheng Zhang in [*Period Three Begins* (2010)](https://doi.org/10.4169/002557010x521859).
- **Recamán coordinates:** N steps contain N + 1 terms; normalized delay starts at n = 3 to exclude division by zero. Scale from observed finite ratios rather than assuming roughly 2n growth. The control says Coordinates rather than Topology; instancing reduces draw calls.
- **Phase slip:** both modes accumulate at q′ = μ. The circle explicitly resets after a turn; the helix retains height. The supplied mixed per-turn/per-time rates are corrected. The drawn helix is not called a constructed Riemann surface. At most 1,000 positions are retained, camera motion while paused preserves the trace, and the camera follows height.

## Source ledger

The [machine-readable inventory](../interactive/sources.json) records supplied filenames, full-file SHA-256 hashes, duplicate grouping, selections, corrections and original script paths. Original scripts are inspectable text archives, not loaded by live pages.

The three torus files are identical; the two phase-slip files are identical. Goldbach involution is now selected. The coordinate-only twisted Recamán export remains an alternate; the red-hole explorer has its own separately supplied source.

The threshold-burst/Poisson widget remains withheld. Its “High fit” label came from an event-count heuristic, not a goodness-of-fit test; its default can produce no bursts, and resets alter the process. It needs a specified statistical model and valid diagnostic before becoming an evidence-bearing exhibit.

## Runtime, integration and access

The remote widget scaffolds, unused libraries and Gemini message bridge are not executed. Local controls, Canvas rendering and vendored Three.js r146/OrbitControls provide the necessary behavior. The [MIT license](../interactive/vendor/THREE-LICENSE.txt) is included. Exhibit CSP sets connect-src to none; there are no remote fonts, analytics or data calls in the exhibits.

The hub mounts at <code>[data-interactive-space]</code>, loads one selected iframe and removes it when the topic changes. Source-and-origin-checked visibility messages suspend work when the room is hidden, a dialog covers it, the document is hidden or the frame is far offscreen. Embedded pages start inactive until the parent handshake. Back/forward cache restoration retains resources and renegotiates visibility.

Reduced motion starts continuous animations paused. The Poincaré trace starts paused for everyone. Keyboard and pointer controls remain available. The desktop topic chooser supports arrows, Home and End. Phones use a compact native topic selector so the instrument stays close; controls remain in document flow. 3D fallback notes and numerical content remain accessible.

Main deep links use <code>#interactive?topic=</code> followed by complex-tetration, recaman-obstructions, goldbach-involution, poincare, torus, goldbach, logistic, recaman, threshold or phase-slip, plus rg-lattice-hopf and zeta-branching. The [standalone hub](../interactive/index.html) accepts the same values in <code>?topic=</code>. Every topic also has a standalone HTML route.

## Reproducible verification

| Command | Main gate |
| --- | --- |
| node atlas/verify_goldbach_involution.cjs | All 71 even totals against the original, plus independent sieve/pair and midpoint-count checks. |
| node atlas/verify_recaman_obstructions.cjs | Prefix/gap fixtures at 200, 2,500 and 8,000 terms; 119,376 coordinate components against the original. |
| node atlas/verify_poincare.cjs | Raw escape fixture, cobweb leg order, step/pause/replay; 432 original capped parameter cases. |
| node atlas/verify_complex_tetration.cjs | 7,680 field/RGB samples, 72 seeded original ensemble paths, independent sheet/noise and endpoint checks. |
| node atlas/verify_torus_overlay.cjs | 12,000 source-equivalent frames/90 resets; retained-trail, pause/catch and renderer integration checks. |

These are source-fidelity and implementation checks, not proofs of conjectures. The renderer harnesses exercise geometry and drawing calls; browser pixels and responsive interaction are reviewed separately under <code>qa/</code>.

## 5 December 2026 · topic bar and Logistic swallows

**No more scrolling to change topic or control.** The hub's topic list is now a bar that parks under the site header and stays on screen, with previous/next buttons (a native menu on phones). Picking a topic aligns the exhibit under the bar. Inside every exhibit the view and its controls sit side by side on wide screens and directly under one another on phones, sized to the free height the hub reports (`atlas-interactive-viewport`). The full card index of all views remains under the exhibit.

**Logistic swallows** (`interactive/logistic.html`) joins Neon's Möbius origami flock to the map in four acts:

1. *Flight.* Each swallow is one orbit of x → r·x(1 − x); its lane across the band is xₙ, one iteration per gate. The half-twist sends x to 1 − x and the map is unchanged by that swap, so the dynamics are defined on the Möbius band.
2. *Unfold.* The band is a flattened tube; opening it gives the donut skin, where x = (1 − cos φ)/2. At r = 4 the map is φ → 2φ. The fold word bₙ = [xₙ > ½], read as Collatz parities, names one rational cycle c/(2ᵖ − 3ᵐ) (period p, m ones) or one residue mod 2ᵏ.
3. *Navier–Stokes.* The wakes, one cell wide and signed by face, become the initial vorticity of a 256 × 128 periodic 2D Navier–Stokes solve on the skin (Fourier Poisson and viscosity, Arakawa transport).
4. *Ocean.* Viscosity is raised to 4·10⁻³; the roughness readout max|∇ω| falls and the flock drifts as tracers.

Gemini's two-panel period-three window is unchanged at `interactive/logistic-period-three.html`.

| Command | Main gate |
| --- | --- |
| node interactive/verify_logistic.cjs | Collatz cycles for the words 110, 10 and the eleven-step word of −17; 200 random words close and match Terras residues; r = 4 angle doubling to 1e-12; Taylor–Green decay against exp(−2νt); shear-layer energy does not grow. |
| node interactive/verify_zeta_branching.cjs | ζ at seven known points; the two sheets at z = ¼ (0.140269 and 2.817643); 63 values sampled from the repository’s Python kernel to 1e-9; all 6,561 default-parameter orbits of an 81 × 81 grid rest at 0.0854776274; real-axis cycles of period 2 at b = 0.3 and 3 at b = 0.7. |
| node interactive/verify_twin_torus.cjs | 2,158 twin pairs below 200,000; logistic period rule for ten primes; seats 15 / 30 / 60 mod 210 / 420 / 840, 3 mod 30, 1 mod 6; bracelet splits at 227 and 431; 589 pairs to 40,000 against a Hardy–Littlewood 609. |
| node interactive/verify_goldbach_involutions.cjs | K(u + 2π, −v) = K(u, v) to 1e-12 (and u + π is a different point); 210 → 19 pairs, 12 double-twins; to 5000: every even number has a pair, 34 have no pair of twin primes, 12 multiples of 6 have no double-twin, the 3 , 5 rule matches 1666 of 1666, no prime divisor of 2N is ever paired. |

## 5 December 2026 · Zeta branching (Zolton · Claude)

[Zeta branching](../interactive/zeta-branching.html) is a new view, outside the Gemini inventory: the kernel of the [zeta_branching](https://github.com/EncapsulatorP/zeta_branching) repository run as an iterated map z → f(z).

- **Plane.** Every pixel is a starting point, coloured by fᵈ(z) or by the last step fᵈ(z) − fᵈ⁻¹(z). The branch cut is a control; a Play button turns it through 2π. Drawn on the graphics card in single precision, with a double-precision processor fallback.
- **Orbits.** A tapped point is followed for 240 steps in double precision; the readout names the resting point or cycle and its pull |f′|.
- **Real axis.** For each shift b the diagram shows where positive real orbits end. ζ’s pole reaches the axis at b = 1; above it there is one resting point, below it cycles.
- **Checked.** The JavaScript port agrees with the repository’s Python kernel on 61 × 61 grids for seven parameter sets at depths 1, 2 and 4 (largest relative difference 7.1e-8 away from ζ’s pole). The graphics-card picture was compared with the double-precision picture pixel by pixel for ten views; between 0.1% and 4.2% of pixels differ visibly, at band edges and in the finest fractal detail.
- **Still open.** A proof that every starting point reaches z* at the default parameters, and a description of the cycle windows for b < 1.

## 5 December 2026 · Twin primes on a torus (Zolton · Claude)

[Twin primes on a torus](../interactive/twin-torus.html) is a new view, outside the Gemini inventory: six seatings of the twin primes on a donut, each labelled exact, chosen or illustrative.

- **Doubling knots.** The logistic map at r = 4 is angle doubling; from 1/p the orbit closes after the least m with 2ᵐ ≡ ±1 (mod p). Exact.
- **Wheel lanes, Octave ring.** 15 seats mod 210 and three lanes mod 30. Exact seats; even filling and thinning are the Hardy–Littlewood expectation.
- **Delay ring.** An illustration of the orbit with twin-numbered steps lit.
- **Bracelet split.** Beads threaded at p mod 210; the donut divides at the first overlap (227, then 431) into four. Exact seats, with a splitting rule constructed for the page.
- **Nested traceback.** Donuts mod 840, 420, 210, 30 and 6, hole in hole; every twin traces back to 5 mod 6. Exact.

## 5 December 2026 · Goldbach involutions (Neon · Zolton · Claude)

[Goldbach involutions](../interactive/goldbach-involutions.html) is Neon's laboratory of twin-prime origami swallows on a surface morphing from a torus to a figure-8 Klein bottle, on a concept by Zolton.

- **Gluing.** The immersion closes after two laps of u and satisfies K(u + 2π, −v) = K(u, v). With v(p) = 0.88π (p − N)/N, the Goldbach partner 2N − p sits at −v(p), so a swallow and its partner one lap ahead are mirror birds on the torus and meet at one point on the Klein bottle. Claude's pass corrected the involution from u + π to u + 2π and added the partner swallows.
- **Options added.** Site colour theme, Centre on twins, Lone Primes, Composite Mirrors, live caption, pairs and midpoint readouts.
- **Pattern checks.** Live for the current 2N and, on request, for every even number to 5000: Goldbach pair (no break); pair of twin primes (breaks at 34 numbers, the published list ending at 4208); double-twin (when 6 does not divide 2N, exactly when 2N − 5 and 2N − 3 are twins; when 6 divides 2N, breaks at 12 numbers); a prime dividing 2N is never paired (theorem); a twin pair keeps both partners exactly when it belongs to a double-twin.

## 5 December 2026 · The swallow duels (Neon · Zolton · Claude)

[The swallow duels](../treasure-hunt/swallow-duels/) is Neon's Twin-Prime Infinite Arena, placed in the Treasure Hunt section after the Flying cubic quest, on a concept by Zolton. Twin-prime swallows fly a torus that folds into a figure-8 Klein bottle while 2N climbs by 2 each epoch; pairs duel when they meet in flight or when their primes add up to 2N.

- Exact: the primes and twin pairs (sieve of Eratosthenes) and the Goldbach meeting test `p₁ + p₂ = 2N`. The flight paths and the duel score `I(p, 2N)` are Neon's game rule and are labelled as such on the page.
- Claude's adaptation: site palette (blue, violet, pink), external script for the page's content-security policy, camera buttons keep their clicks, pinch-zoom of the page is allowed, the animation pauses when the tab is hidden, and the sieve resumes at the first odd `p` whose partner lay beyond the previous limit so every twin pair enters once.
- Check: `node treasure-hunt/swallow-duels/verify_swallow_duels.cjs` compares the growing sieve with trial division to 65536 (860 twin pairs, each once and in order).

The same change adds Interactive to the top menu beside Treasure Hunt and a start-here row at the top of the Interactive page (Goldbach involutions, Twin primes on a torus, Zeta branching, Logistic swallows, and a link to the duels); Goldbach involutions opens by default.

**Klein bottle slider (5 December 2026, later).** Logistic swallows has a "Donut → Klein bottle (figure-8)" slider for the Flight and Unfold acts. The tube's round section becomes a figure-8 in the frame that half-turns per lap; at 100% the surface is the figure-8 Klein bottle and one lap sends x to 1 − x. The surface is open along the seam between 0% and 100%. The fluid acts keep the donut.

## 8 December 2026 · Riemann hypersphere (Zolton · Claude · Gemini)

[Riemann hypersphere](../interactive/riemann-hypersphere.html) is a new view, outside the Gemini inventory: the supplied Recamán–Collatz delay atlas, kept with its orbit, embedding and Erdős–Straus functions unchanged ([supplied page](../interactive/sources/riemann-hypersphere-original.html.txt)).

- **Twin merge.** Seed 237 at step 23 and seed 325 at step 17 share (x, r, B) = (2, 10, 1656) and leave on different shells. The exhibit finds the shared state and shows seed 325 six steps behind, so the merge is on screen. Exact.
- **Readouts.** ∑X² and the two direction entropies are computed: 97 two-way states and 0.0084 bits for seeds 2..512, 0 bits once the visit bit is given. Exact, finite.
- **Möbius ribbon.** One half-twist per flip of the visit bit along each twin orbit. A drawing of an exact count.
- **Cone ladder, parity rings, base band, isochrones.** Level sets and time slices pushed through the same embedding. The parity-ring bound is checked for seeds 2..2048.
- **Kakeya needles (Gemini, Neon).** Each orbit step is a needle; Gemini measured how the needle directions fill the sphere ([analysis](../interactive/sources/neon-kakeya-needles-analysis.md.txt)). The exhibit recomputes his figures live: 22,862 distinct needles at the defaults, mean nearest gap 0.383° against 0.672° for uniform scatter (ratio 0.570), 12.9% of 1,000 equal-area cells empty, and a gap that falls as M^−0.526 from N = 256 to 4096. Exact finite statistics of the chosen picture; consistent with a two-dimensional set of directions.
- **Treasures.** A menu of eight named configurations (twin merge, spinning top at lags 5 and 13, pile of cones, parity drum, borealis ribbons, Noperthedron ring lock, seed-meridian fan). Each is a set of control values.
- **Closest known shape.** Eight reference shapes, fitted by a Nelder–Mead search drawn as it runs and ranked by a two-way mean gap: the spinning-top treasure ranks the bicone first (0.242), the parity drum the drum (0.249), the Riemann sphere view the pile of cones (0.280). The Noperthedron is rebuilt from the paper’s coordinates (90 vertices, 240 edges, 152 faces); Gemini’s [gap map](../interactive/sources/gemini-hopf-noperthedron-gap-map-original.html.txt) is kept as supplied. A ranking of a chosen library by a chosen distance.
- **Deductions.** Every definition, derivation, number and check is on the [deductions page](../interactive/riemann-hypersphere-deductions.html), labelled proved here, finite computation, chosen or open.
- **Rims at the convergents of log₂3.** A parity ring lies almost on the equator where a power of 3 is close to a power of 2: lags 3, 8, 19 (Shortcut) and 5, 13 (Standard). The lag slider now runs to 19; the ring holds 41.5%, 26.2%, 15.2% and 59.9%, 42.5% of the windows above the cycle. Under the Standard rule the picture is a spinning top at both lags (a second treasure opens lag 13); under the Shortcut rule the pile of cones stays closer.
- **Theme.** The dark Neon theme was removed; the exhibit keeps the site’s paper palette.
- **Chosen.** The coupling of the Recamán walk to a Collatz orbit, the parameters σ, ω, τ, δ and the S⁴ display projection.
- **Checked.** `node interactive/verify_riemann_hypersphere.cjs`.
- **Still open.** The Collatz and Erdős–Straus conjectures.

## 8 December 2026 · View 15b · Repunit towers & quarter witness (Zolton · Claude · Gemini)

[Repunit towers & the quarter-witness chain](../interactive/riemann-optative.html) is the companion to the Riemann hypersphere, built from three files supplied by Gemini: the [workbench](../interactive/sources/gemini-optative-cantor-original.html.txt), the [repunit identities](../interactive/sources/gemini-repunit-identities-analysis.md.txt) and the [quarter-witness analysis](../interactive/sources/gemini-quarter-witness-analysis.md.txt).

- **Exact.** 31 Collatz identities landing on repunits (base 3 tower, base 4 collapse, Mersenne targets, decimal repunits in one and two steps); the one-step criterion b^k ≡ b (mod 3(b − 1)), solvable in every base; witnesses for 237, 325, 73, 1009 and their shares summing to 1; depth 1 exactly when n ≢ 1 (mod 3), n ≤ 3000; Mersenne gates 2 → 7 → 9 to 512 → 2047 → 2729; base-3 repunits at exactly ½ under the digit map.
- **Chosen.** The two chains (plain, base 2; quarter witness, base 4), the shells, σ and the digit map itself. Gap, mean depth and long-run shares are computed for that rule: 237 → 0.5024, 325 → 0.4936, 73 → 0.4938, 1009 → 0.4933 at K = 10, σ = ½; plain chain 0.3337 at K = 12.
- **Adjusted from the supplied files.** One-step repunits exist in every base (the first table listed 3 ∤ b and b = 3). The depth-1 rule goes by n mod 3 (10 is even and has m = 2). 1009 is the Mordell-class preset (169 mod 840); 73 is outside those classes. The exhibit plots S itself, since the average of S and 1 − S is ½ for every number. A seed with no gate witness shows that in words. Site paper palette in place of the dark theme.
- **Hub.** Listed as 15b after view 15; the main count stays 15.
- **Checked.** `node interactive/verify_riemann_optative.cjs`; derivations in section G of the [deductions page](../interactive/riemann-hypersphere-deductions.html#g).
- **Still open.** Collatz, Erdős–Straus. The Riemann hypothesis has a Lean proof (Alpöge, 20 November 2026); nothing here uses it.

**15b, later the same day: multi-k gates and a Lyapunov search.** Gemini’s [multi-k atlas](../interactive/sources/gemini-multi-k-witness-mordell-atlas-original.html.txt) and its [analysis](../interactive/sources/gemini-multi-k-witness-mordell-analysis.md.txt) are added to 15b: a k selector (4, 5, 6, 7), a cross-k table, the witness triangle, the share-at-depth-0 curve and the Mordell-840 fold.

- **Exact, equal to Gemini’s runs.** Primes 7..50,000 at m ≤ 128: no gate miss at k = 4; 12601 at k = 5; 18 primes at k = 6; 8 at k = 7. Depth-1 share of depth 0 at σ = ½: 41.40, 47.86, 52.82, 56.73%; ceilings 45.77, 51.82, 56.29, 59.75%.
- **His closing question, answered to m ≤ 1500.** 12601 (k = 5) appears at m = 286; at k = 6 all but 1093 and 2521 appear; at k = 7, 127 (m = 490), 463 (860) and 44101 (195) appear and 7, 211, 421, 631, 12601 do not. All have decompositions of other forms (7/7 = 1/2 + 1/3 + 1/6). 7, 127 and 1093 are repunits; the other primes on the lists are not.
- **Chosen.** The fold’s spoke phase is assigned by residue class, so the classes sit apart by construction.
- **Lyapunov search (Claude).** (1) Exact: the parity rings of view 15 are level sets of the finite-time Lyapunov exponent (j·log₂3 − τ)/τ, and the rims at lags 3, 8, 19 are its neutral windows (+0.0566, −0.0094, +0.0010). (2) The chain’s gap tends to 1 − k^(−σ) as the truncation depth grows (plain: 0.3481 at K = 10, 0.2962 at K = 40, limit 0.2929), so its decay rate is σ·ln k and the witness moves it by under 0.01. (3) Gate depth against Collatz odd share over 5,130 primes: correlation 0.013 inside a ±0.028 band; independent at this size.

**15b map selector (8 December 2026, later).** A Map control switches 15b between 3n + 1, 3n − 1 and 5n + 1 (Zolton’s request).

- **Exact.** Straight falls to a power of two: 1, 5, 21, 85, 341 (3n + 1) and 1, 3, 11, 43, 171 (3n − 1), together the Jacobsthal numbers; 3, 51, 819, 13107 for 5n + 1.
- **Exact, finite (seeds 1..1000).** 3n − 1 has three cycles (1; 5 → 7 → 10; an 11-step cycle through 17) holding 349, 306 and 345 seeds. 5n + 1 has three cycles (through 1, 13, 17) holding 81, 63 and 23 seeds; the other 833 pass 10¹², the least being 7.
- **Lyapunov.** Fair-coin exponent −0.2075 for 3n ± 1 and +0.1610 for 5n + 1; measured means about −0.16, −0.32 to −0.21, and +0.194. The 5n + 1 neutral ring is at lag 7 (5³ ≈ 2⁷).
- **Three facts about six**, listed side by side with no link claimed: Euler’s 36 officers (Tarry 1900; quantum solution arXiv:2104.05122), no known sixth power that is a sum of six sixth powers, and the k = 6 gate’s 18 misses.
- **Still open.** Whether the 833 orbits of 5n + 1 grow without bound; whether 3n − 1 has further cycles.

**View 15: Burgers vortex funnel (8 December 2026, evening).** A ninth reference shape joins the closest-shape library: the stream surface r²·|z| = c of the Burgers vortex, an exact steady Navier–Stokes solution with inward spiral and axial stretching (Zolton’s comparison). With it the Riemann sphere view at the defaults ranks the funnel first (0.263, pile of cones 0.280); the Parity drum keeps the drum first (0.249) with the funnel second (0.258); the Spinning top keeps the bicone first. The match is of shape; no map between the two problems is known. Quest name chosen by Zolton for this material: “The Banquet after Conquest”.

## 8 December 2026 · View 16 · The Banquet after Conquest (Zolton · Claude)

[The Banquet after Conquest](../interactive/banquet-after-conquest.html) is Zolton’s name and comparison: the dinner sphere of the Collatz orbits beside a Burgers vortex.

- **Exact.** Arrival steps for seeds 2..1024: 3n + 1 seats all 1023, the last being 871 at step 112 (mean 39.1); 3n − 1 has three tables seating 356, 319 and 348; 5n + 1 seats 168 and 855 pass 10¹². The Burgers vortex is an exact steady Navier–Stokes solution; its vorticity equation is evaluated live.
- **Chosen.** The side-by-side comparison, and the sphere embedding (σ, ω, μ, δ as in view 15). They share a shape; no map between the two problems is known.
- **Checked.** `node interactive/verify_banquet_after_conquest.cjs`; derivations in section I of the deductions page.
- **Still open.** Collatz; Navier–Stokes regularity; whether the outbound 5n + 1 orbits grow without bound.

## 8 December 2026 · View 17 · The Tessellated Trade Routes (Zolton · Claude)

[The Tessellated Trade Routes](../interactive/trade-routes.html) is Zolton’s concept: fold the treasure maps back, hide the ports, and find a Fermat-surface Hilbert pattern and a flip for each of the shapes met in the interactive views.

- **Exact.** A Hilbert route tiles a square map; seven gluing patterns turn the map into a Fermat surface, torus, Klein bottle, Möbius band, drum, spinning top or Burgers funnel. Of the eight flips of the route, 8 close it on the Fermat surface and torus, 4 on the Klein bottle, drum, top and funnel, and 0 on the Möbius band. The four corner ports become 1, 1, 1, 2, 2, 2, 2 points. V − E + F of the glued tiling is 2, 0, 0, 0, 0, 2, 0.
- **Chosen.** Sizes of the shapes and the straight-line fold; route lengths depend on them.
- **Checked.** `node interactive/verify_trade_routes.cjs`; derivations in section J of the deductions page.
- **Still open.** The shortest or most even route on each shape, the question the atlas entry on Fermat paths also asks.

## 8 December 2026 · View 18 · Thirty-six officers, six sixth powers

[Thirty-six officers, six sixth powers](../interactive/thirty-six-officers.html) sets two problems about six side by side.

- **Acknowledgements.** The golden AME(4,6) matrix is by Suhail Ahmad Rather, Adam Burchardt, Wojciech Bruzda, Grzegorz Rajchel-Mieldzioć, Arul Lakshminarayan and Karol Życzkowski (*Physical Review Letters* 128, 080507; data from github.com/matrix-toolbox/AME_4_6, MIT License, kept with its licence text in `interactive/sources/golden-ame46-matrix.json`). Euler posed the officers problem and Tarry settled the classical case. Lander, Parkin and Selfridge surveyed the sixth-power question; Resta and Meyrignac searched it to 730,000; Brisse and Resta found the seven-term identity at 1141. The search program, method note and results were supplied by Zolton; exhibit and checks by Zolton and Claude.
- **Exact.** U, its reshuffle and its partial transpose are unitary, proved in exact arithmetic in ℚ(ζ₂₀); b/a is the golden ratio and a² + b² = ½; 112 non-zero entries.
- **Finite computation.** No sixth power up to 60,000⁶ is a sum of six sixth powers; the 7-adic filters leave 22 pairs to 730,000, smallest (128231, 25271). Rerun with identical output and cross-checked three ways.
- **Still open.** Six sixth powers; a real orthogonal 2-unitary of order 36. No link between the two problems is claimed.

**View 16: dinner on a spinning top (8 December 2026, evening).** At Zolton’s request the dinner sphere has a second shape, the Spinning top of view 15 (Standard rule, Hopf view of the values five steps apart). The same guests reach the same tables; under the Standard rule the last of the first 1024 is still 871, now at step 176. The rim of the top is the ring of two odd steps in five, where 3² is close to 2³.

**View 17: Collatz dinner top (8 December 2026, evening).** An eighth port in the trade routes: the spinning top of views 15 and 16 as a bicone with its rim on the parity ring at height −0.172 and its tips at the poles, with the orbit points of seeds 2..160 drawn faintly on it. Glued like the spinning top: 4 closing flips, 2 ports, V − E + F = 2.

**Views 16 and 17: lag 13 (8 December 2026, evening).** Both now also carry the spinning top at lag 13, the one in view 15’s “Spinning top · lag 13” treasure: rim at +0.077, the ring of five odd steps in thirteen (3⁵ ≈ 2⁸), close to the equator.

**View 17: one day’s sail (8 December 2026, evening).** At Zolton’s request the trade routes gain a second mode built on the Erdős unit-distance problem: how many pairs of n ports can be exactly distance 1 apart. A search like the closest-shape search of view 15 ranks eight placements (line, square grid, triangular lattice, each lattice at its best scale, and the rings ℤ[ζ₅], ℤ[ζ₈], ℤ[ζ₁₂]) and draws the chosen one.

- **Acknowledgements.** Paul Erdős (1946, the problem and conjecture); an OpenAI model (May 2026, the disproof) and the “Remarks” by Alon, Bloom, Gowers, Litt, Sawin, Shankar, Tsimerman, Wang and Wood; Will Sawin (arXiv:2605.20579, explicit exponent above 1.014, points from rings of integers of number fields); Spencer, Szemerédi and Trotter (upper bound); Alexeev, Mixon and Parshall (exact maxima to 21 points).
- **Exact.** Every route is certified by integer arithmetic in the ring. The library reaches the proved maximum for 3 to 8 ports and never exceeds it; 81 routes for 30 ports, 170 for 50 (twelve-fold ring), 413 for 100 and 669 for 150 (triangular lattice at scale √7).
- **Not shown.** The gain of the 2026 construction, which needs number fields of large degree and astronomically many points.

**View 17: routes from n − 1 to n + 2 (8 December 2026, evening).** Two switches at Zolton’s request. *Skip chords* draws, for every step n of the Hilbert route, the chord from cell n − 1 to cell n + 2 through space on the folded shape: on the flat map only 1 in 60 runs straight, 2 in 3 round one corner and 19 in 60 cross a U-turn; on the shapes a chord is 60% to 71% as long as the steps it replaces. *Ports in 3D* places n − 1, n, n + 1 and n + 2 ports along the route and joins those within a day’s sail: on the Fermat sphere 23, 24, 25, 26 ports give 7, 26, 9, 6 routes, while the drum stays at 21 to 23.
