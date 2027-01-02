# Flight & Field

**Zolton & ChatGPT (Codex) · 2 January 2027**

Two ways a measurement can hide information. In a completed flight, identical Fourier power can conceal the ordering of its steps. In a six-arm graph, shifting the flight by two steps can reveal an obstruction to a three-colouring.

## Wall 17

[Explore the orbit](https://encapsulatorp.com/interactive/wall-17.html) · [Wall17.lean](Wall17.lean) · [Graph construction and certificate](https://github.com/EncapsulatorP/collatz_rupert_delay_embedding/blob/main/flight-field/Wall17.md)

The ordinary 3n − 1 orbit starts 17 → 50 → 25 and returns to 17 at tick 18. Hold the 7n + 1 flight at 29. Shift only the second start from 17 to 25. In the six-arm, six-visit graph, replacing 29–36 with 30–35 reduces the chromatic number from four to three. These numbers label cells. Read `Wall17.four_to_three` for the proof. The Lean argument applies to the two discrete graphs. Separate rational enclosures connect the logarithmic cut positions to those graphs.

## Cross-spectra

[Compare the flights](https://encapsulatorp.com/interactive/cross-spectra.html) · [CrossSpectra.lean](CrossSpectra.lean) · [Derivations](https://github.com/EncapsulatorP/collatz_rupert_delay_embedding/blob/main/flight-field/ProofNotes.md)

- `FlightTwins.infinite_twins` supplies two distinct odd starts with first hitting time 66 + 972k for every nonnegative k. All non-wrapping autocorrelations of their odd-to-odd durations agree. Expanding the squared Fourier magnitude gives equal power at every frequency.
- `TimeWave.recover` recovers block order when the remaining-time cross-correlation is retained with the autocorrelation and total time. It relies on knowing the endpoint.
- `OddChannels.independent` gives the criterion for two sign-sensitive character sums to vanish at an odd modulus. The partition-weighted count through one million is a separate computation. It makes no claim about the distribution of primes or the general Collatz conjecture.

## The exit wall

[Explore the census](../../interactive/exit-wall.html) · [Flight towers](../../interactive/flight-towers.html) · [Construction and code](https://github.com/EncapsulatorP/collatz_rupert_delay_embedding/tree/main/flight-field/exits)

- [Landscape.lean](Landscape.lean) proves recovery from reciprocal differences and the binary branch count. The real inverse and numerical tower fits are separate.
- [ExitLaw.lean](ExitLaw.lean) proves that two terminating odd flights share a state above 1 exactly when their exits coincide. Every third exit has a single possible start. All the others have infinitely many.
- [ExitWitness.lean](ExitWitness.lean) checks explicit disjoint examples, excludes exact equality with the decimal benchmark and constructs a match for every finite number of flights from five onward, allowing the seed limit to grow.
- [ExitBound.lean](ExitBound.lean) derives a lower bound on the length needed to escape, conditional on the per-exit bounds from a separate sweep. The finite counts and measured caps are reproducible computations.

## Where the dagger breaks

[Move the half-gap and inspect the escape bounds](../../interactive/dagger-and-exits.html) · [Arithmetic](Dagger.lean) · [Exit bridge](Bridge.lean)

At j = 9 the exit is isolated and the nearest half-gap jumps to 93. [Harmonic](Harmonic.lean), [Sharp](Sharp.lean) and [Adjacency](Adjacency.lean) test how much the order of odd visits matters. [Stop](Stop.lean) proves a conditional minimum of 1,288,747 combined visits before first entry below 2²⁶. [Escape](Escape.lean) raises this to 3,712,235 under the larger census. Both deductions use measured upper bounds as hypotheses. The [independent scans](https://github.com/EncapsulatorP/collatz_rupert_delay_embedding/tree/main/flight-field/esc) supply those data.

## Mersenne flights and shadows

[Compare a prime and a composite](../../interactive/mersenne-shadows.html) · [Mersenne](Mersenne.lean) · [Shadow](Shadow.lean) · [Six](Six.lean)

A run of six odd shortcut steps detects a residue class. The same run occurs at 2,047 and 8,191. The rank and coefficient examples test the effect of removing a block or inverting a product. The frequency survey and large rank calculations are separate experiments.

## Replay

Use Lean 4.24.0 with Std and Python 3.10 or later. From this directory run `python3 verify_lean.py`. This recompiles all 16 files with `--trust=0 -DwarningAsError=true` and compares their SHA-256 digests and selected axiom reports to [verification.json](verification.json). The declaration counts include supporting lemmas. The full [experiment sources](https://github.com/EncapsulatorP/collatz_rupert_delay_embedding/tree/main/flight-field) include the integer scans, rational enclosure check and an independent numerical Fourier check.
